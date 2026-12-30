CREATE TABLE "RemoteReview" ("id" TEXT PRIMARY KEY, "patientId" TEXT NOT NULL REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE, "specialistId" TEXT NOT NULL, "guardianId" TEXT NOT NULL,"studentId" TEXT,"schoolId" TEXT,"revision" INTEGER NOT NULL DEFAULT 0,"state" TEXT NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "RemoteReview_specialistId_idx" ON "RemoteReview"("specialistId");
CREATE INDEX "RemoteReview_guardianId_idx" ON "RemoteReview"("guardianId");
CREATE INDEX "RemoteReview_studentId_idx" ON "RemoteReview"("studentId");
CREATE INDEX "RemoteReview_schoolId_idx" ON "RemoteReview"("schoolId");