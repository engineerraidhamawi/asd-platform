BEGIN;
CREATE TABLE "LoginSession" (
  digest TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "LoginSession_expiresAt_idx" ON "LoginSession" ("expiresAt");
CREATE INDEX "LoginSession_userId_idx" ON "LoginSession" ("userId");
CREATE INDEX "Patient_createdById_createdAt_idx" ON "Patient" ("createdById","createdAt");
CREATE INDEX "Patient_parentId_createdAt_idx" ON "Patient" ("parentId","createdAt");
CREATE INDEX "Session_patientId_createdAt_idx" ON "Session" ("patientId","createdAt");
CREATE INDEX "Assessment_sessionId_type_idx" ON "Assessment" ("sessionId","type");
COMMIT;
