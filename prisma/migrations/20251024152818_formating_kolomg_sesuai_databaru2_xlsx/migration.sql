/*
  Warnings:

  - You are about to drop the column `total_submissions` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `total_submissions` on the `user_metrics_history` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."user_metrics" DROP COLUMN "total_submissions",
ADD COLUMN     "feedback_easy" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "feedback_hard" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "feedback_medium" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "jumlah_feedback_dibutuhkan" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_5_jenis_error" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_error_submissions" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "public"."user_metrics_history" DROP COLUMN "total_submissions",
ADD COLUMN     "feedback_easy" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "feedback_hard" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "feedback_medium" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "jumlah_feedback_dibutuhkan" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_5_jenis_error" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "total_error_submissions" INTEGER NOT NULL DEFAULT 0;
