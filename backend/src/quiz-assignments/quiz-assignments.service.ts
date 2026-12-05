import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ModuleType, Prisma, XpActivity } from '@prisma/client';
import { randomBytes } from 'crypto';
import { ExperienceService } from '../experience/experience.service';
import { ASSIGNMENT_POINTS } from '../experience/experience.math';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuizAssignmentDto } from './dto/create-quiz-assignment.dto';
import {
  ASSIGNMENT_CODE_ALPHABET,
  ASSIGNMENT_CODE_LENGTH,
  ASSIGNMENT_MAX_DEADLINE_DAYS,
} from './quiz-assignment.constants';

export const MODULE_ACCESS_OFF = 'Module access is off';
export const LIVE_CODE_EXISTS = 'This module already has a live code';

export type QuizAssignmentSummary = {
  id: string;
  code: string;
  moduleId: string;
  moduleTitle: string;
  deadline: string;
  createdAt: string;
  attemptCount: number;
  closed: boolean;
  closedReason: AssignmentClosedReason;
};

export type QuizAssignmentAttempt = {
  id: string;
  userId: string;
  username: string | null;
  email: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  pointsEarned: number | null;
  pointsMax: number | null;
  completedAt: string | null;
};

export type QuizAssignmentDetail = QuizAssignmentSummary & {
  attempts: QuizAssignmentAttempt[];
};

export type AssignmentClosedReason = 'deadline' | 'revoked' | null;

export type QuizAssignmentJoin = {
  id: string;
  code: string;
  moduleId: string;
  moduleTitle: string;
  moduleType: 'QUIZ' | 'FLASHCARD';
  ownerName: string;
  deadline: string;
  questionCount: number;
  itemCount: number;
  closed: boolean;
  closedReason: AssignmentClosedReason;
  saved: boolean;
};

export type ModuleAccessState = {
  supported: boolean;
  assignment: QuizAssignmentSummary | null;
};

export type SavedQuizAssignment = {
  id: string;
  code: string;
  moduleId: string;
  moduleTitle: string;
  moduleType: 'QUIZ' | 'FLASHCARD';
  ownerName: string;
  deadline: string;
  questionCount: number;
  itemCount: number;
  closed: boolean;
  closedReason: AssignmentClosedReason;
  savedAt: string;
};

function isDeadlinePast(deadline: Date, now = new Date()): boolean {
  return deadline.getTime() <= now.getTime();
}

function isAccessClosed(
  deadline: Date,
  revokedAt?: Date | null,
  now = new Date(),
): boolean {
  return revokedAt != null || isDeadlinePast(deadline, now);
}

function closedReasonOf(
  deadline: Date,
  revokedAt?: Date | null,
  now = new Date(),
): AssignmentClosedReason {
  if (revokedAt != null) return 'revoked';
  if (isDeadlinePast(deadline, now)) return 'deadline';
  return null;
}

function ownerLabel(user: { username: string | null; email: string }): string {
  const name = user.username?.trim();
  if (name) return name;
  const local = user.email.split('@')[0]?.trim();
  return local && local.length > 0 ? local : user.email;
}

function moduleKind(type: ModuleType | undefined): 'QUIZ' | 'FLASHCARD' {
  return type === ModuleType.FLASHCARD ? 'FLASHCARD' : 'QUIZ';
}

export function normalizeAssignmentCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

type ListedAssignment = {
  id: string;
  moduleId: string;
  deadline: Date;
  revokedAt?: Date | null;
  createdAt: Date;
  _count: { sessions: number };
};

const assignmentSummaryInclude = {
  module: { select: { title: true } },
  _count: { select: { sessions: true } },
} as const;

/** Один текущий код на модуль. Заменённые и пустые истёкшие дубли в список не попадают. */
export function visibleQuizAssignments<T extends ListedAssignment>(
  rows: T[],
  now = new Date(),
): T[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.moduleId);
    if (group) group.push(row);
    else groups.set(row.moduleId, [row]);
  }
  const visible: T[] = [];
  for (const group of groups.values()) {
    const ordered = [...group].sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );
    const currentId = ordered[0]?.id;
    for (const row of ordered) {
      const attempts = row._count.sessions;
      if (row.id !== currentId && row.revokedAt != null) continue;
      const expired =
        row.revokedAt == null && isDeadlinePast(row.deadline, now);
      if (expired && attempts === 0 && row.id !== currentId) continue;
      const extraLive =
        row.id !== currentId &&
        row.revokedAt == null &&
        !expired &&
        attempts === 0;
      if (extraLive) continue;
      visible.push(row);
    }
  }
  visible.sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  );
  return visible;
}

function randomCode(): string {
  const bytes = randomBytes(ASSIGNMENT_CODE_LENGTH);
  let code = '';
  for (let index = 0; index < ASSIGNMENT_CODE_LENGTH; index += 1) {
    const alphabetIndex = bytes[index] % ASSIGNMENT_CODE_ALPHABET.length;
    code += ASSIGNMENT_CODE_ALPHABET[alphabetIndex];
  }
  return code;
}

function parseDeadline(raw: string): Date {
  const deadline = new Date(raw);
  if (Number.isNaN(deadline.getTime())) {
    throw new BadRequestException('deadline is invalid');
  }
  const now = Date.now();
  if (deadline.getTime() <= now) {
    throw new BadRequestException('deadline must be in the future');
  }
  const max = now + ASSIGNMENT_MAX_DEADLINE_DAYS * 24 * 60 * 60 * 1000;
  if (deadline.getTime() > max) {
    throw new BadRequestException('deadline is too far in the future');
  }
  return deadline;
}

@Injectable()
export class QuizAssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly experience: ExperienceService,
  ) {}

  async list(userId: string): Promise<QuizAssignmentSummary[]> {
    await this.assertLearner(userId);
    const rows = await this.prisma.quizAssignment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: assignmentSummaryInclude,
    });
    return visibleQuizAssignments(rows).map((row) => this.toSummary(row));
  }

  /**
   * Диалог «Новое занятие» и любой прямой POST.
   * Без уже включённого доступа код не создаётся.
   * Если живой код есть — второй код тоже не создаётся.
   */
  async create(
    userId: string,
    body: CreateQuizAssignmentDto,
  ): Promise<QuizAssignmentSummary> {
    await this.assertLearner(userId);
    parseDeadline(body.deadline);
    const module = await this.quizModule(userId, body.moduleId);
    await this.withModuleLock(module.id, async (tx) => {
      const live = await this.findLive(tx, userId, module.id);
      if (!live) {
        throw new BadRequestException(MODULE_ACCESS_OFF);
      }
      throw new ConflictException(LIVE_CODE_EXISTS);
    });
    throw new ConflictException(LIVE_CODE_EXISTS);
  }

  async enableModule(
    userId: string,
    moduleId: string,
    rawDeadline: string,
  ): Promise<QuizAssignmentSummary> {
    await this.assertLearner(userId);
    const deadline = parseDeadline(rawDeadline);
    const module = await this.shareableQuiz(userId, moduleId);
    return this.allocateCode(module.id, async (tx) => {
      const latest = await tx.quizAssignment.findFirst({
        where: { userId, moduleId: module.id },
        orderBy: { createdAt: 'desc' },
        include: assignmentSummaryInclude,
      });
      const now = new Date();
      if (latest && !isAccessClosed(latest.deadline, latest.revokedAt, now)) {
        const updated = await tx.quizAssignment.update({
          where: { id: latest.id },
          data: { deadline },
          include: assignmentSummaryInclude,
        });
        await this.dropEmptyDuplicates(tx, userId, module.id, updated.id);
        return this.toSummary(updated);
      }
      if (
        latest &&
        latest.revokedAt != null &&
        !isDeadlinePast(latest.deadline, now)
      ) {
        const reopened = await tx.quizAssignment.update({
          where: { id: latest.id },
          data: { revokedAt: null, deadline },
          include: assignmentSummaryInclude,
        });
        await this.dropEmptyDuplicates(tx, userId, module.id, reopened.id);
        return this.toSummary(reopened);
      }
      const created = await this.insertCode(tx, {
        userId,
        moduleId: module.id,
        deadline,
      });
      await this.experience.record(tx, {
        userId,
        activity: XpActivity.ASSIGNMENT,
        sourceId: created.id,
        points: ASSIGNMENT_POINTS,
      });
      await this.dropEmptyDuplicates(tx, userId, module.id, created.id);
      return this.toSummary(created);
    });
  }

  async reissueModule(
    userId: string,
    moduleId: string,
    rawDeadline: string,
  ): Promise<QuizAssignmentSummary> {
    await this.assertLearner(userId);
    const deadline = parseDeadline(rawDeadline);
    const module = await this.shareableQuiz(userId, moduleId);
    return this.allocateCode(module.id, async (tx) => {
      const now = new Date();
      const live = await tx.quizAssignment.findFirst({
        where: {
          userId,
          moduleId: module.id,
          revokedAt: null,
          deadline: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
        include: assignmentSummaryInclude,
      });
      if (!live) {
        throw new BadRequestException(MODULE_ACCESS_OFF);
      }
      if (live._count.sessions === 0) {
        await tx.quizAssignment.delete({ where: { id: live.id } });
      } else {
        await tx.quizAssignment.update({
          where: { id: live.id },
          data: { revokedAt: now },
        });
      }
      const created = await this.insertCode(tx, {
        userId,
        moduleId: module.id,
        deadline,
      });
      await this.experience.record(tx, {
        userId,
        activity: XpActivity.ASSIGNMENT,
        sourceId: created.id,
        points: ASSIGNMENT_POINTS,
      });
      await this.dropEmptyDuplicates(tx, userId, module.id, created.id);
      return this.toSummary(created);
    });
  }

  async getOne(
    userId: string,
    assignmentId: string,
  ): Promise<QuizAssignmentDetail> {
    await this.assertLearner(userId);
    const row = await this.prisma.quizAssignment.findFirst({
      where: { id: assignmentId, userId },
      include: {
        module: { select: { title: true } },
        sessions: {
          orderBy: { completedAt: 'desc' },
          include: {
            user: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    return {
      ...this.toSummary({
        ...row,
        _count: { sessions: row.sessions.length },
      }),
      attempts: row.sessions.map((session) => ({
        id: session.id,
        userId: session.user.id,
        username: session.user.username,
        email: session.user.email,
        correctCount: session.correctCount,
        totalQuestions: session.totalQuestions,
        scorePercent: Math.round(session.scorePercent * 10) / 10,
        pointsEarned:
          session.pointsEarned == null
            ? null
            : Math.round(session.pointsEarned * 10) / 10,
        pointsMax: session.pointsMax,
        completedAt: session.completedAt?.toISOString() ?? null,
      })),
    };
  }

  async remove(userId: string, assignmentId: string) {
    await this.assertLearner(userId);
    const row = await this.prisma.quizAssignment.findFirst({
      where: { id: assignmentId, userId },
      select: { id: true },
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    await this.prisma.quizAssignment.delete({ where: { id: row.id } });
    return { ok: true as const };
  }

  async moduleAccess(
    userId: string,
    moduleId: string,
  ): Promise<ModuleAccessState> {
    await this.assertLearner(userId);
    const module = await this.prisma.module.findFirst({
      where: { id: moduleId, userId },
      select: { id: true, type: true },
    });
    if (!module) {
      throw new NotFoundException('Module not found');
    }
    if (module.type !== ModuleType.QUIZ) {
      return { supported: false, assignment: null };
    }
    const rows = await this.prisma.quizAssignment.findMany({
      where: { userId, moduleId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        module: { select: { title: true } },
        _count: { select: { sessions: true } },
      },
    });
    const open = rows.find((row) => !isDeadlinePast(row.deadline));
    const chosen = open ?? rows[0] ?? null;
    return {
      supported: true,
      assignment: chosen ? this.toSummary(chosen) : null,
    };
  }

  async revokeModule(userId: string, moduleId: string) {
    await this.assertLearner(userId);
    const module = await this.prisma.module.findFirst({
      where: { id: moduleId, userId },
      select: { id: true },
    });
    if (!module) {
      throw new NotFoundException('Module not found');
    }
    await this.prisma.quizAssignment.updateMany({
      where: { userId, moduleId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true as const };
  }

  async updateDeadline(
    userId: string,
    assignmentId: string,
    rawDeadline: string,
  ): Promise<QuizAssignmentSummary> {
    await this.assertLearner(userId);
    const deadline = parseDeadline(rawDeadline);
    const row = await this.prisma.quizAssignment.findFirst({
      where: { id: assignmentId, userId, revokedAt: null },
      select: { id: true },
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    const updated = await this.prisma.quizAssignment.update({
      where: { id: row.id },
      data: { deadline },
      include: {
        module: { select: { title: true } },
        _count: { select: { sessions: true } },
      },
    });
    return this.toSummary(updated);
  }

  async listSaved(userId: string): Promise<SavedQuizAssignment[]> {
    await this.assertLearner(userId);
    const rows = await this.prisma.quizAssignmentSave.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignment: {
          include: {
            module: {
              select: {
                id: true,
                title: true,
                type: true,
                user: { select: { username: true, email: true } },
                _count: { select: { questions: true, cards: true } },
              },
            },
          },
        },
      },
    });
    return rows.map((row) => {
      const preview = this.toJoin(row.assignment, false);
      return {
        id: preview.id,
        code: preview.code,
        moduleId: preview.moduleId,
        moduleTitle: preview.moduleTitle,
        moduleType: preview.moduleType,
        ownerName: preview.ownerName,
        deadline: preview.deadline,
        questionCount: preview.questionCount,
        itemCount: preview.itemCount,
        closed: preview.closed,
        closedReason: preview.closedReason,
        savedAt: row.createdAt.toISOString(),
      };
    });
  }

  async save(
    userId: string,
    assignmentId: string,
  ): Promise<QuizAssignmentJoin> {
    await this.assertLearner(userId);
    const row = await this.prisma.quizAssignment.findUnique({
      where: { id: assignmentId },
      include: this.previewInclude(userId),
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    const existing = await this.prisma.quizAssignmentSave.findUnique({
      where: { userId_assignmentId: { userId, assignmentId: row.id } },
      select: { id: true },
    });
    if (!existing) {
      await this.prisma.quizAssignmentSave.create({
        data: { userId, assignmentId: row.id },
      });
    }
    return this.toJoin(row, true);
  }

  async findByCode(
    userId: string,
    rawCode: string,
  ): Promise<QuizAssignmentJoin> {
    await this.assertLearner(userId);
    const code = normalizeAssignmentCode(rawCode);
    if (code.length !== ASSIGNMENT_CODE_LENGTH) {
      throw new NotFoundException('Assignment not found');
    }
    const row = await this.prisma.quizAssignment.findUnique({
      where: { code },
      include: this.previewInclude(userId),
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    return this.toJoin(row, (row.saves?.length ?? 0) > 0);
  }

  async assertOpen(assignmentId: string, moduleId: string): Promise<void> {
    const row = await this.prisma.quizAssignment.findFirst({
      where: { id: assignmentId, moduleId },
      select: { deadline: true, revokedAt: true },
    });
    if (!row) {
      throw new NotFoundException('Assignment not found');
    }
    if (isAccessClosed(row.deadline, row.revokedAt)) {
      throw new ForbiddenException('Assignment deadline has passed');
    }
  }

  private previewInclude(userId: string) {
    return {
      module: {
        select: {
          id: true,
          title: true,
          type: true,
          user: { select: { username: true, email: true } },
          _count: { select: { questions: true, cards: true } },
        },
      },
      saves: {
        where: { userId },
        select: { id: true },
      },
    } as const;
  }

  private toJoin(
    row: {
      id: string;
      code: string;
      deadline: Date;
      revokedAt?: Date | null;
      module: {
        id: string;
        title: string;
        type?: ModuleType;
        user: { username: string | null; email: string };
        _count: { questions: number; cards?: number };
      };
    },
    saved: boolean,
  ): QuizAssignmentJoin {
    const kind = moduleKind(row.module.type);
    const questionCount = row.module._count.questions;
    const cardCount = row.module._count.cards ?? 0;
    return {
      id: row.id,
      code: row.code,
      moduleId: row.module.id,
      moduleTitle: row.module.title,
      moduleType: kind,
      ownerName: ownerLabel(row.module.user),
      deadline: row.deadline.toISOString(),
      questionCount,
      itemCount: kind === 'FLASHCARD' ? cardCount : questionCount,
      closed: isAccessClosed(row.deadline, row.revokedAt),
      closedReason: closedReasonOf(row.deadline, row.revokedAt),
      saved,
    };
  }

  private toSummary(row: {
    id: string;
    code: string;
    moduleId: string;
    deadline: Date;
    revokedAt?: Date | null;
    createdAt: Date;
    module: { title: string };
    _count: { sessions: number };
  }): QuizAssignmentSummary {
    return {
      id: row.id,
      code: row.code,
      moduleId: row.moduleId,
      moduleTitle: row.module.title,
      deadline: row.deadline.toISOString(),
      createdAt: row.createdAt.toISOString(),
      attemptCount: row._count.sessions,
      closed: isAccessClosed(row.deadline, row.revokedAt),
      closedReason: closedReasonOf(row.deadline, row.revokedAt),
    };
  }

  private async ownedModule(userId: string, moduleId: string) {
    const module = await this.prisma.module.findFirst({
      where: { id: moduleId.trim(), userId },
      select: {
        id: true,
        title: true,
        type: true,
        _count: { select: { questions: true } },
      },
    });
    if (!module) {
      throw new NotFoundException('Module not found');
    }
    return module;
  }

  private async quizModule(userId: string, moduleId: string) {
    const module = await this.ownedModule(userId, moduleId);
    if (module.type !== ModuleType.QUIZ) {
      throw new BadRequestException('Only quiz modules can have an assignment');
    }
    return module;
  }

  private async shareableQuiz(userId: string, moduleId: string) {
    const module = await this.quizModule(userId, moduleId);
    if (module._count.questions < 1) {
      throw new BadRequestException('Quiz has no questions');
    }
    return module;
  }

  private async withModuleLock<T>(
    moduleId: string,
    run: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM modules WHERE id = ${moduleId} FOR UPDATE`;
      return run(tx);
    });
  }

  private async allocateCode<T>(
    moduleId: string,
    run: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        return await this.withModuleLock(moduleId, run);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          continue;
        }
        throw error;
      }
    }
    throw new ConflictException('Could not allocate an assignment code');
  }

  private findLive(
    tx: Prisma.TransactionClient,
    userId: string,
    moduleId: string,
    now = new Date(),
  ) {
    return tx.quizAssignment.findFirst({
      where: {
        userId,
        moduleId,
        revokedAt: null,
        deadline: { gt: now },
      },
      select: { id: true },
    });
  }

  private async insertCode(
    tx: Prisma.TransactionClient,
    data: { userId: string; moduleId: string; deadline: Date },
  ) {
    return tx.quizAssignment.create({
      data: {
        userId: data.userId,
        moduleId: data.moduleId,
        code: randomCode(),
        deadline: data.deadline,
      },
      include: assignmentSummaryInclude,
    });
  }

  /** Пустые коды того же модуля убираем. Коды с попытками не удаляем. */
  private async dropEmptyDuplicates(
    tx: Prisma.TransactionClient,
    userId: string,
    moduleId: string,
    keepId: string,
  ) {
    const others = await tx.quizAssignment.findMany({
      where: { userId, moduleId, NOT: { id: keepId } },
      select: {
        id: true,
        deadline: true,
        revokedAt: true,
        _count: { select: { sessions: true } },
      },
    });
    const now = new Date();
    const emptyIds: string[] = [];
    const extraLiveIds: string[] = [];
    for (const row of others) {
      if (row._count.sessions === 0) {
        emptyIds.push(row.id);
        continue;
      }
      const stillLive =
        row.revokedAt == null && row.deadline.getTime() > now.getTime();
      if (stillLive) extraLiveIds.push(row.id);
    }
    if (emptyIds.length > 0) {
      await tx.quizAssignment.deleteMany({ where: { id: { in: emptyIds } } });
    }
    if (extraLiveIds.length > 0) {
      await tx.quizAssignment.updateMany({
        where: { id: { in: extraLiveIds } },
        data: { revokedAt: now },
      });
    }
  }

  private async assertLearner(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Admin cannot manage quiz assignments');
    }
  }
}
