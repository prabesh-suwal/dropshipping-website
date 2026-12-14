-- CreateEnum
CREATE TYPE "VisitEnquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'CONFIRMED', 'CLOSED');

-- CreateTable
CREATE TABLE "VisitEnquiry" (
    "id" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "status" "VisitEnquiryStatus" NOT NULL DEFAULT 'NEW',
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "company" TEXT,
    "preferredDates" TEXT NOT NULL,
    "groupSize" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisitEnquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VisitEnquiry_ref_key" ON "VisitEnquiry"("ref");

-- CreateIndex
CREATE INDEX "VisitEnquiry_status_createdAt_idx" ON "VisitEnquiry"("status", "createdAt");
