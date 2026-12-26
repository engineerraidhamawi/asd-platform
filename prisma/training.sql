CREATE TABLE "TrainingTask" (
 id TEXT PRIMARY KEY,
 "learnerId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 "tutorId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 lesson INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 score INTEGER,
 feedback TEXT NOT NULL DEFAULT '',
 "passedAt" TIMESTAMP(3),
 CONSTRAINT "TrainingTask_learnerId_lesson_key" UNIQUE ("learnerId",lesson)
);
CREATE INDEX "TrainingTask_tutorId_idx" ON "TrainingTask"("tutorId");