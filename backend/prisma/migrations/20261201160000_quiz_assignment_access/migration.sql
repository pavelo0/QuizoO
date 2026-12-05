-- AlterTable
ALTER TABLE "quiz_assignments" ADD COLUMN "revokedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "quiz_assignment_saves" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quiz_assignment_saves_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "quiz_assignment_saves_userId_assignmentId_key" ON "quiz_assignment_saves"("userId", "assignmentId");

-- CreateIndex
CREATE INDEX "quiz_assignment_saves_userId_idx" ON "quiz_assignment_saves"("userId");

-- AddForeignKey
ALTER TABLE "quiz_assignment_saves" ADD CONSTRAINT "quiz_assignment_saves_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_assignment_saves" ADD CONSTRAINT "quiz_assignment_saves_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "quiz_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
