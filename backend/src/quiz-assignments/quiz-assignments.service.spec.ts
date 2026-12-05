import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ModuleType } from '@prisma/client';
import { ExperienceService } from '../experience/experience.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  LIVE_CODE_EXISTS,
  MODULE_ACCESS_OFF,
  QuizAssignmentsService,
} from './quiz-assignments.service';

function createPrismaMock() {
  const prisma = {
    user: { findUnique: jest.fn() },
    module: { findFirst: jest.fn() },
    quizAssignment: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    quizAssignmentSave: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(
    async (callback: (tx: typeof prisma) => Promise<unknown>) =>
      callback(prisma),
  );
  return prisma as unknown as PrismaService;
}

describe('QuizAssignmentsService', () => {
  let service: QuizAssignmentsService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(() => {
    prisma = createPrismaMock();
    prisma.user.findUnique = jest.fn().mockResolvedValue({ role: 'USER' });
    service = new QuizAssignmentsService(prisma, {
      record: jest.fn(),
    } as unknown as ExperienceService);
  });

  it('rejects an admin', async () => {
    prisma.user.findUnique = jest.fn().mockResolvedValue({ role: 'ADMIN' });

    await expect(service.list('admin')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects a flashcard module', async () => {
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.module.findFirst = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Cards',
      type: ModuleType.FLASHCARD,
      _count: { questions: 0 },
    });

    await expect(
      service.create('u1', {
        moduleId: 'm1',
        deadline: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects turning access on for a quiz without questions', async () => {
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.module.findFirst = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Empty',
      type: ModuleType.QUIZ,
      _count: { questions: 0 },
    });

    await expect(
      service.enableModule(
        'u1',
        'm1',
        new Date(Date.now() + 86_400_000).toISOString(),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a deadline in the past', async () => {
    const findModule = jest.fn();
    prisma.module.findFirst = findModule;

    await expect(
      service.create('u1', {
        moduleId: 'm1',
        deadline: new Date(Date.now() - 60_000).toISOString(),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findModule).not.toHaveBeenCalled();
  });

  it('issues one code when access is turned on', async () => {
    prisma.module.findFirst = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Biology',
      type: ModuleType.QUIZ,
      _count: { questions: 1 },
    });
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue(null);
    prisma.quizAssignment.create = jest
      .fn()
      .mockImplementation((args: { data: { code: string; deadline: Date } }) =>
        Promise.resolve({
          id: 'a1',
          code: args.data.code,
          moduleId: 'm1',
          deadline: args.data.deadline,
          revokedAt: null,
          createdAt: new Date('2026-11-06T12:00:00.000Z'),
          module: { title: 'Biology' },
          _count: { sessions: 0 },
        }),
      );

    const created = await service.enableModule(
      'u1',
      'm1',
      new Date(Date.now() + 86_400_000).toISOString(),
    );

    expect(created.code).toHaveLength(6);
    expect(created.moduleTitle).toBe('Biology');
    expect(created.attemptCount).toBe(0);
    expect(created.closed).toBe(false);
    expect(created.closedReason).toBeNull();
    expect(prisma.quizAssignment.create).toHaveBeenCalledTimes(1);
  });

  it('removes empty duplicate codes for that module and keeps ones with attempts', async () => {
    quizModule();
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue(null);
    prisma.quizAssignment.create = jest
      .fn()
      .mockImplementation((args: { data: { code: string; deadline: Date } }) =>
        Promise.resolve({
          id: 'a1',
          code: args.data.code,
          moduleId: 'm1',
          deadline: args.data.deadline,
          revokedAt: null,
          createdAt: new Date(),
          module: { title: 'Biology' },
          _count: { sessions: 0 },
        }),
      );
    prisma.quizAssignment.findMany = jest.fn().mockResolvedValue([
      {
        id: 'empty-old',
        deadline: new Date(Date.now() - 86_400_000),
        revokedAt: new Date(),
        _count: { sessions: 0 },
      },
      {
        id: 'with-attempts',
        deadline: new Date(Date.now() - 86_400_000),
        revokedAt: null,
        _count: { sessions: 2 },
      },
    ]);
    const deleteMany = jest.fn().mockResolvedValue({ count: 1 });
    prisma.quizAssignment.deleteMany = deleteMany;

    await service.enableModule(
      'u1',
      'm1',
      new Date(Date.now() + 86_400_000).toISOString(),
    );

    expect(deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['empty-old'] } },
    });
    expect(prisma.quizAssignment.updateMany).not.toHaveBeenCalled();
  });

  function quizModule() {
    prisma.module.findFirst = jest.fn().mockResolvedValue({
      id: 'm1',
      title: 'Biology',
      type: ModuleType.QUIZ,
      _count: { questions: 1 },
    });
  }

  function future(days = 7) {
    return new Date(Date.now() + days * 86_400_000);
  }

  it('does not create a code while access is off, even for a quiz with one question', async () => {
    quizModule();
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue(null);

    await expect(
      service.create('u1', {
        moduleId: 'm1',
        deadline: future().toISOString(),
      }),
    ).rejects.toMatchObject({ message: MODULE_ACCESS_OFF });
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses a second live code for the same module', async () => {
    quizModule();
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({ id: 'a1' });

    await expect(
      service.create('u1', {
        moduleId: 'm1',
        deadline: future().toISOString(),
      }),
    ).rejects.toMatchObject({ message: LIVE_CODE_EXISTS });
    expect(create).not.toHaveBeenCalled();
  });

  it('updates the deadline of the same code when access is already on', async () => {
    quizModule();
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      moduleId: 'm1',
      deadline: future(2),
      revokedAt: null,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      module: { title: 'Biology' },
      _count: { sessions: 0 },
    });
    prisma.quizAssignment.update = jest
      .fn()
      .mockImplementation((args: { data: { deadline: Date } }) =>
        Promise.resolve({
          id: 'a1',
          code: 'AB23CD',
          moduleId: 'm1',
          deadline: args.data.deadline,
          revokedAt: null,
          createdAt: new Date('2026-11-01T00:00:00.000Z'),
          module: { title: 'Biology' },
          _count: { sessions: 0 },
        }),
      );

    const updated = await service.enableModule(
      'u1',
      'm1',
      future(30).toISOString(),
    );

    expect(updated.id).toBe('a1');
    expect(updated.code).toBe('AB23CD');
    expect(updated.closed).toBe(false);
    expect(create).not.toHaveBeenCalled();
    expect(prisma.quizAssignment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'a1' },
        data: { deadline: expect.any(Date) },
      }),
    );
  });

  it('reopens the same code when access is turned back on before the deadline', async () => {
    quizModule();
    const create = jest.fn();
    prisma.quizAssignment.create = create;
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      moduleId: 'm1',
      deadline: future(3),
      revokedAt: new Date(),
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      module: { title: 'Biology' },
      _count: { sessions: 0 },
    });
    prisma.quizAssignment.update = jest
      .fn()
      .mockImplementation(
        (args: { data: { deadline: Date; revokedAt: null } }) =>
          Promise.resolve({
            id: 'a1',
            code: 'AB23CD',
            moduleId: 'm1',
            deadline: args.data.deadline,
            revokedAt: null,
            createdAt: new Date('2026-11-01T00:00:00.000Z'),
            module: { title: 'Biology' },
            _count: { sessions: 0 },
          }),
      );

    const reopened = await service.enableModule(
      'u1',
      'm1',
      future(7).toISOString(),
    );

    expect(reopened.code).toBe('AB23CD');
    expect(reopened.closed).toBe(false);
    expect(create).not.toHaveBeenCalled();
    expect(prisma.quizAssignment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'a1' },
        data: { revokedAt: null, deadline: expect.any(Date) },
      }),
    );
  });

  it('replaces the live code and drops the previous one when it has no attempts', async () => {
    quizModule();
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      id: 'old',
      code: 'OLDCOD',
      moduleId: 'm1',
      deadline: future(2),
      revokedAt: null,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      module: { title: 'Biology' },
      _count: { sessions: 0 },
    });
    const remove = jest.fn().mockResolvedValue({ id: 'old' });
    prisma.quizAssignment.delete = remove;
    prisma.quizAssignment.create = jest
      .fn()
      .mockImplementation((args: { data: { code: string; deadline: Date } }) =>
        Promise.resolve({
          id: 'new',
          code: args.data.code,
          moduleId: 'm1',
          deadline: args.data.deadline,
          revokedAt: null,
          createdAt: new Date(),
          module: { title: 'Biology' },
          _count: { sessions: 0 },
        }),
      );

    const issued = await service.reissueModule(
      'u1',
      'm1',
      future(7).toISOString(),
    );

    expect(remove).toHaveBeenCalledWith({ where: { id: 'old' } });
    expect(issued.id).toBe('new');
    expect(issued.code).not.toBe('OLDCOD');
    expect(issued.closed).toBe(false);
  });

  it('keeps a replaced code that already has attempts', async () => {
    quizModule();
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      id: 'old',
      code: 'OLDCOD',
      moduleId: 'm1',
      deadline: future(2),
      revokedAt: null,
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      module: { title: 'Biology' },
      _count: { sessions: 2 },
    });
    const remove = jest.fn();
    prisma.quizAssignment.delete = remove;
    const update = jest.fn().mockResolvedValue({ id: 'old' });
    prisma.quizAssignment.update = update;
    prisma.quizAssignment.create = jest
      .fn()
      .mockImplementation((args: { data: { code: string; deadline: Date } }) =>
        Promise.resolve({
          id: 'new',
          code: args.data.code,
          moduleId: 'm1',
          deadline: args.data.deadline,
          revokedAt: null,
          createdAt: new Date(),
          module: { title: 'Biology' },
          _count: { sessions: 0 },
        }),
      );

    await service.reissueModule('u1', 'm1', future(7).toISOString());

    expect(remove).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'old' },
        data: { revokedAt: expect.any(Date) },
      }),
    );
  });

  it('hides replaced codes and empty expired duplicates, and keeps attempts', async () => {
    const now = Date.now();
    prisma.quizAssignment.findMany = jest.fn().mockResolvedValue([
      {
        id: 'live',
        code: 'LIVELY',
        moduleId: 'm1',
        deadline: new Date(now + 86_400_000),
        revokedAt: null,
        createdAt: new Date(now),
        module: { title: 'Biology' },
        _count: { sessions: 0 },
      },
      {
        id: 'replaced',
        code: 'OLDREV',
        moduleId: 'm1',
        deadline: new Date(now + 86_400_000),
        revokedAt: new Date(now - 1000),
        createdAt: new Date(now - 50_000),
        module: { title: 'Biology' },
        _count: { sessions: 3 },
      },
      {
        id: 'empty-expired',
        code: 'EMPTY1',
        moduleId: 'm1',
        deadline: new Date(now - 86_400_000),
        revokedAt: null,
        createdAt: new Date(now - 90_000),
        module: { title: 'Biology' },
        _count: { sessions: 0 },
      },
      {
        id: 'expired-attempts',
        code: 'KEPT01',
        moduleId: 'm1',
        deadline: new Date(now - 86_400_000),
        revokedAt: null,
        createdAt: new Date(now - 80_000),
        module: { title: 'Biology' },
        _count: { sessions: 1 },
      },
      {
        id: 'other-module',
        code: 'OTHER1',
        moduleId: 'm2',
        deadline: new Date(now - 86_400_000),
        revokedAt: null,
        createdAt: new Date(now - 10_000),
        module: { title: 'History' },
        _count: { sessions: 0 },
      },
    ]);

    const listed = await service.list('u1');
    const codes = listed.map((row) => row.code);

    expect(codes).toEqual(['LIVELY', 'OTHER1', 'KEPT01']);
    expect(codes).not.toContain('OLDREV');
    expect(codes).not.toContain('EMPTY1');
  });

  it('hides an unknown code', async () => {
    prisma.quizAssignment.findUnique = jest.fn().mockResolvedValue(null);

    await expect(service.findByCode('u1', 'zzzzzz')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('marks a past deadline as closed and names the author', async () => {
    prisma.quizAssignment.findUnique = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      deadline: new Date('2020-01-01T00:00:00.000Z'),
      revokedAt: null,
      saves: [],
      module: {
        id: 'm1',
        title: 'Biology',
        type: ModuleType.QUIZ,
        user: { username: 'Ann', email: 'ann@example.com' },
        _count: { questions: 3, cards: 0 },
      },
    });

    const found = await service.findByCode('u1', 'ab23cd');

    expect(found.closed).toBe(true);
    expect(found.closedReason).toBe('deadline');
    expect(found.questionCount).toBe(3);
    expect(found.moduleType).toBe('QUIZ');
    expect(found.ownerName).toBe('Ann');
    expect(found.saved).toBe(false);
  });

  it('keeps a revoked code visible and closed', async () => {
    prisma.quizAssignment.findUnique = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      deadline: new Date('2026-12-31T00:00:00.000Z'),
      revokedAt: new Date('2026-12-01T00:00:00.000Z'),
      saves: [{ id: 'save-1' }],
      module: {
        id: 'm1',
        title: 'Biology',
        type: ModuleType.QUIZ,
        user: { username: null, email: 'ann@example.com' },
        _count: { questions: 2, cards: 0 },
      },
    });

    const found = await service.findByCode('u1', 'AB23CD');

    expect(found.closed).toBe(true);
    expect(found.closedReason).toBe('revoked');
    expect(found.ownerName).toBe('ann');
    expect(found.saved).toBe(true);
  });

  it('revokes every open code for the module', async () => {
    prisma.module.findFirst = jest.fn().mockResolvedValue({ id: 'm1' });
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    prisma.quizAssignment.updateMany = updateMany;

    await expect(service.revokeModule('u1', 'm1')).resolves.toEqual({
      ok: true,
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', moduleId: 'm1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('does not create a second save for the same code', async () => {
    prisma.quizAssignment.findUnique = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      deadline: new Date('2026-12-31T00:00:00.000Z'),
      revokedAt: null,
      saves: [{ id: 'save-1' }],
      module: {
        id: 'm1',
        title: 'Biology',
        type: ModuleType.QUIZ,
        user: { username: 'Ann', email: 'ann@example.com' },
        _count: { questions: 2, cards: 0 },
      },
    });
    prisma.quizAssignmentSave.findUnique = jest
      .fn()
      .mockResolvedValue({ id: 'save-1' });
    const createSave = jest.fn();
    prisma.quizAssignmentSave.create = createSave;

    const saved = await service.save('u1', 'a1');

    expect(createSave).not.toHaveBeenCalled();
    expect(saved.saved).toBe(true);
    expect(saved.moduleTitle).toBe('Biology');
  });

  it('rounds weighted attempt points and keeps an old attempt empty', async () => {
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      id: 'a1',
      code: 'AB23CD',
      moduleId: 'm1',
      deadline: new Date('2026-12-01T00:00:00.000Z'),
      createdAt: new Date('2026-11-06T00:00:00.000Z'),
      module: { title: 'Biology' },
      sessions: [
        {
          id: 's1',
          correctCount: 1,
          totalQuestions: 2,
          scorePercent: 80,
          pointsEarned: 2.25,
          pointsMax: 5,
          completedAt: new Date('2026-11-06T12:00:00.000Z'),
          user: { id: 'u2', username: 'ann', email: 'ann@example.com' },
        },
        {
          id: 's2',
          correctCount: 1,
          totalQuestions: 1,
          scorePercent: 100,
          pointsEarned: null,
          pointsMax: null,
          completedAt: null,
          user: { id: 'u3', username: null, email: 'bob@example.com' },
        },
      ],
    });

    const detail = await service.getOne('u1', 'a1');

    expect(detail.attempts[0]).toMatchObject({
      username: 'ann',
      pointsEarned: 2.3,
      pointsMax: 5,
      scorePercent: 80,
    });
    expect(detail.attempts[1]).toMatchObject({
      pointsEarned: null,
      pointsMax: null,
      scorePercent: 100,
    });
  });

  it('does not show another author the journal', async () => {
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue(null);

    await expect(service.getOne('u2', 'a1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects study after the deadline', async () => {
    prisma.quizAssignment.findFirst = jest.fn().mockResolvedValue({
      deadline: new Date('2020-01-01T00:00:00.000Z'),
    });

    await expect(service.assertOpen('a1', 'm1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
