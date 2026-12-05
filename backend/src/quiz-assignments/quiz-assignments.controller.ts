import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { CreateQuizAssignmentDto } from './dto/create-quiz-assignment.dto';
import { UpdateQuizAssignmentDto } from './dto/update-quiz-assignment.dto';
import { QuizAssignmentsService } from './quiz-assignments.service';

@Controller('quiz-assignments')
export class QuizAssignmentsController {
  constructor(private readonly assignments: QuizAssignmentsService) {}

  @Get()
  list(@CurrentUserId() userId: string) {
    return this.assignments.list(userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUserId() userId: string,
    @Body() body: CreateQuizAssignmentDto,
  ) {
    return this.assignments.create(userId, body);
  }

  @Get('saved')
  listSaved(@CurrentUserId() userId: string) {
    return this.assignments.listSaved(userId);
  }

  @Get('by-code/:code')
  findByCode(@CurrentUserId() userId: string, @Param('code') code: string) {
    return this.assignments.findByCode(userId, code);
  }

  @Get('modules/:moduleId')
  moduleAccess(
    @CurrentUserId() userId: string,
    @Param('moduleId') moduleId: string,
  ) {
    return this.assignments.moduleAccess(userId, moduleId);
  }

  @Post('modules/:moduleId/revoke')
  @HttpCode(HttpStatus.OK)
  revokeModule(
    @CurrentUserId() userId: string,
    @Param('moduleId') moduleId: string,
  ) {
    return this.assignments.revokeModule(userId, moduleId);
  }

  @Post('modules/:moduleId/enable')
  @HttpCode(HttpStatus.OK)
  enableModule(
    @CurrentUserId() userId: string,
    @Param('moduleId') moduleId: string,
    @Body() body: UpdateQuizAssignmentDto,
  ) {
    return this.assignments.enableModule(userId, moduleId, body.deadline);
  }

  @Post('modules/:moduleId/reissue')
  @HttpCode(HttpStatus.OK)
  reissueModule(
    @CurrentUserId() userId: string,
    @Param('moduleId') moduleId: string,
    @Body() body: UpdateQuizAssignmentDto,
  ) {
    return this.assignments.reissueModule(userId, moduleId, body.deadline);
  }

  @Post(':assignmentId/save')
  @HttpCode(HttpStatus.OK)
  save(
    @CurrentUserId() userId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.assignments.save(userId, assignmentId);
  }

  @Patch(':assignmentId')
  updateDeadline(
    @CurrentUserId() userId: string,
    @Param('assignmentId') assignmentId: string,
    @Body() body: UpdateQuizAssignmentDto,
  ) {
    return this.assignments.updateDeadline(userId, assignmentId, body.deadline);
  }

  @Get(':assignmentId')
  getOne(
    @CurrentUserId() userId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.assignments.getOne(userId, assignmentId);
  }

  @Delete(':assignmentId')
  remove(
    @CurrentUserId() userId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.assignments.remove(userId, assignmentId);
  }
}
