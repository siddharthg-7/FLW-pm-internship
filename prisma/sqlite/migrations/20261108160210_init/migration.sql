-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionTokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActiveAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SecurityOtp" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "keyedHmac" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "resendCooldown" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usedAt" DATETIME,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "SecurityOtp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "contactNumber" TEXT,
    "city" TEXT,
    "state" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AcademicProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentProfileId" TEXT NOT NULL,
    "collegeName" TEXT,
    "degree" TEXT,
    "specialization" TEXT,
    "currentYear" TEXT,
    "academicScoreValue" REAL,
    "academicScoreType" TEXT,
    "academicScoreScale" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AcademicProfile_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentPreference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentProfileId" TEXT NOT NULL,
    "expectedMinStipend" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudentPreference_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentSkill" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentProfileId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudentSkill_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentInterest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentProfileId" TEXT NOT NULL,
    "sectorName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudentInterest_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentPreferredLocation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "preferenceId" TEXT NOT NULL,
    "locationName" TEXT NOT NULL,
    CONSTRAINT "StudentPreferredLocation_preferenceId_fkey" FOREIGN KEY ("preferenceId") REFERENCES "StudentPreference" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentPreferredWorkMode" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "preferenceId" TEXT NOT NULL,
    "workMode" TEXT NOT NULL,
    CONSTRAINT "StudentPreferredWorkMode_preferenceId_fkey" FOREIGN KEY ("preferenceId") REFERENCES "StudentPreference" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentPreferredWorkSchedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "preferenceId" TEXT NOT NULL,
    "workSchedule" TEXT NOT NULL,
    CONSTRAINT "StudentPreferredWorkSchedule_preferenceId_fkey" FOREIGN KEY ("preferenceId") REFERENCES "StudentPreference" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Internship" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "organizationType" TEXT NOT NULL DEFAULT 'CORPORATE',
    "description" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "workMode" TEXT NOT NULL DEFAULT 'ONSITE',
    "location" TEXT,
    "engagementType" TEXT NOT NULL DEFAULT 'INTERNSHIP',
    "workSchedule" TEXT NOT NULL DEFAULT 'FULL_TIME',
    "duration" TEXT NOT NULL,
    "stipendAmount" INTEGER,
    "stipendCurrency" TEXT NOT NULL DEFAULT 'INR',
    "stipendPeriod" TEXT NOT NULL DEFAULT 'month',
    "isPaid" BOOLEAN,
    "stipendRaw" TEXT,
    "applicationDeadline" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "postedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "sourceOrganization" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "applicationUrl" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "lastVerifiedAt" DATETIME,
    "verifiedByAdminId" TEXT,
    "verificationEvidenceUrl" TEXT,
    "verificationNotes" TEXT,
    CONSTRAINT "Internship_verifiedByAdminId_fkey" FOREIGN KEY ("verifiedByAdminId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InternshipSkill" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "internshipId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    CONSTRAINT "InternshipSkill_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InternshipMandatoryEducation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "internshipId" TEXT NOT NULL,
    "degreeName" TEXT NOT NULL,
    CONSTRAINT "InternshipMandatoryEducation_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InternshipPreferredEducation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "internshipId" TEXT NOT NULL,
    "degreeName" TEXT NOT NULL,
    CONSTRAINT "InternshipPreferredEducation_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InternshipAcademicYear" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "internshipId" TEXT NOT NULL,
    "yearName" TEXT NOT NULL,
    CONSTRAINT "InternshipAcademicYear_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SavedInternship" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentProfileId" TEXT NOT NULL,
    "internshipId" TEXT NOT NULL,
    "savedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    CONSTRAINT "SavedInternship_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SavedInternship_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminId" TEXT,
    "adminEmail" TEXT NOT NULL,
    "adminRole" TEXT NOT NULL,
    "internshipId" TEXT,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminAuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AdminAuditLog_internshipId_fkey" FOREIGN KEY ("internshipId") REFERENCES "Internship" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionTokenHash_key" ON "Session"("sessionTokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_sessionTokenHash_idx" ON "Session"("sessionTokenHash");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "SecurityOtp_userId_idx" ON "SecurityOtp"("userId");

-- CreateIndex
CREATE INDEX "SecurityOtp_keyedHmac_idx" ON "SecurityOtp"("keyedHmac");

-- CreateIndex
CREATE INDEX "SecurityOtp_expiresAt_idx" ON "SecurityOtp"("expiresAt");

-- CreateIndex
CREATE INDEX "SecurityOtp_purpose_idx" ON "SecurityOtp"("purpose");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_userId_key" ON "StudentProfile"("userId");

-- CreateIndex
CREATE INDEX "StudentProfile_userId_idx" ON "StudentProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicProfile_studentProfileId_key" ON "AcademicProfile"("studentProfileId");

-- CreateIndex
CREATE INDEX "AcademicProfile_studentProfileId_idx" ON "AcademicProfile"("studentProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentPreference_studentProfileId_key" ON "StudentPreference"("studentProfileId");

-- CreateIndex
CREATE INDEX "StudentPreference_studentProfileId_idx" ON "StudentPreference"("studentProfileId");

-- CreateIndex
CREATE INDEX "StudentSkill_skillName_idx" ON "StudentSkill"("skillName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentSkill_studentProfileId_skillName_key" ON "StudentSkill"("studentProfileId", "skillName");

-- CreateIndex
CREATE INDEX "StudentInterest_sectorName_idx" ON "StudentInterest"("sectorName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentInterest_studentProfileId_sectorName_key" ON "StudentInterest"("studentProfileId", "sectorName");

-- CreateIndex
CREATE INDEX "StudentPreferredLocation_locationName_idx" ON "StudentPreferredLocation"("locationName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentPreferredLocation_preferenceId_locationName_key" ON "StudentPreferredLocation"("preferenceId", "locationName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentPreferredWorkMode_preferenceId_workMode_key" ON "StudentPreferredWorkMode"("preferenceId", "workMode");

-- CreateIndex
CREATE UNIQUE INDEX "StudentPreferredWorkSchedule_preferenceId_workSchedule_key" ON "StudentPreferredWorkSchedule"("preferenceId", "workSchedule");

-- CreateIndex
CREATE INDEX "Internship_status_idx" ON "Internship"("status");

-- CreateIndex
CREATE INDEX "Internship_organizationType_idx" ON "Internship"("organizationType");

-- CreateIndex
CREATE INDEX "Internship_workMode_idx" ON "Internship"("workMode");

-- CreateIndex
CREATE INDEX "Internship_sector_idx" ON "Internship"("sector");

-- CreateIndex
CREATE INDEX "Internship_verifiedByAdminId_idx" ON "Internship"("verifiedByAdminId");

-- CreateIndex
CREATE INDEX "InternshipSkill_skillName_idx" ON "InternshipSkill"("skillName");

-- CreateIndex
CREATE UNIQUE INDEX "InternshipSkill_internshipId_skillName_key" ON "InternshipSkill"("internshipId", "skillName");

-- CreateIndex
CREATE INDEX "InternshipMandatoryEducation_degreeName_idx" ON "InternshipMandatoryEducation"("degreeName");

-- CreateIndex
CREATE UNIQUE INDEX "InternshipMandatoryEducation_internshipId_degreeName_key" ON "InternshipMandatoryEducation"("internshipId", "degreeName");

-- CreateIndex
CREATE INDEX "InternshipPreferredEducation_degreeName_idx" ON "InternshipPreferredEducation"("degreeName");

-- CreateIndex
CREATE UNIQUE INDEX "InternshipPreferredEducation_internshipId_degreeName_key" ON "InternshipPreferredEducation"("internshipId", "degreeName");

-- CreateIndex
CREATE INDEX "InternshipAcademicYear_yearName_idx" ON "InternshipAcademicYear"("yearName");

-- CreateIndex
CREATE UNIQUE INDEX "InternshipAcademicYear_internshipId_yearName_key" ON "InternshipAcademicYear"("internshipId", "yearName");

-- CreateIndex
CREATE INDEX "SavedInternship_studentProfileId_idx" ON "SavedInternship"("studentProfileId");

-- CreateIndex
CREATE INDEX "SavedInternship_internshipId_idx" ON "SavedInternship"("internshipId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedInternship_studentProfileId_internshipId_key" ON "SavedInternship"("studentProfileId", "internshipId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_adminId_idx" ON "AdminAuditLog"("adminId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_adminEmail_idx" ON "AdminAuditLog"("adminEmail");

-- CreateIndex
CREATE INDEX "AdminAuditLog_internshipId_idx" ON "AdminAuditLog"("internshipId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_action_idx" ON "AdminAuditLog"("action");

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");
