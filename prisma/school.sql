CREATE TABLE "SchoolRound" (
 "id" TEXT PRIMARY KEY,
 "patientId" TEXT NOT NULL REFERENCES "Patient"("id") ON DELETE RESTRICT,
 "doctorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "parentId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "teacherId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "state" TEXT NOT NULL DEFAULT 'pending',
 "version" TEXT NOT NULL DEFAULT 'school-v1',
 "permissions" JSONB,
 "responses" JSONB NOT NULL DEFAULT '{}',
 "closedAt" TIMESTAMP(3)
);
CREATE INDEX "SchoolRound_teacher" ON "SchoolRound"("teacherId","expiresAt");
CREATE INDEX "SchoolRound_patient" ON "SchoolRound"("patientId","expiresAt");
CREATE INDEX "SchoolRound_parent" ON "SchoolRound"("parentId","expiresAt");
CREATE INDEX "SchoolRound_doctor" ON "SchoolRound"("doctorId","expiresAt");