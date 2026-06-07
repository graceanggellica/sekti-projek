/*
  Warnings:

  - You are about to drop the column `deadline` on the `quizzes` table. All the data in the column will be lost.
  - You are about to drop the column `start_time` on the `quizzes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."quizzes" DROP COLUMN "deadline",
DROP COLUMN "start_time";

-- CreateTable
CREATE TABLE "public"."quiz_schedules" (
    "id" TEXT NOT NULL,
    "start_time" TIMESTAMPTZ(6) NOT NULL,
    "deadline" TIMESTAMPTZ(6) NOT NULL,
    "quizId" TEXT NOT NULL,
    "className" TEXT NOT NULL,

    CONSTRAINT "quiz_schedules_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."quiz_schedules" ADD CONSTRAINT "quiz_schedules_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "public"."quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
