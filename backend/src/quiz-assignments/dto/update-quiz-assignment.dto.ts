import { IsISO8601 } from 'class-validator';

export class UpdateQuizAssignmentDto {
  @IsISO8601()
  deadline!: string;
}
