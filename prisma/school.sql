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
CREATE TABLE "SchoolSite" (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, manager TEXT UNIQUE NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT);
CREATE TABLE "SchoolStaff" (teacher TEXT PRIMARY KEY REFERENCES "User"(id) ON DELETE RESTRICT, site TEXT NOT NULL REFERENCES "SchoolSite"(id));
CREATE TABLE "SchoolEnrollment" (child TEXT PRIMARY KEY REFERENCES "Patient"(id) ON DELETE RESTRICT, site TEXT NOT NULL REFERENCES "SchoolSite"(id), guardian TEXT NOT NULL REFERENCES "User"(id), doctor TEXT NOT NULL REFERENCES "User"(id));
CREATE INDEX "SchoolStaff_site" ON "SchoolStaff"(site);
CREATE INDEX "SchoolEnrollment_site" ON "SchoolEnrollment"(site);