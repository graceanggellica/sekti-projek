-- CreateEnum
CREATE TYPE "public"."PerformanceLevel" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "performance" "public"."PerformanceLevel";
