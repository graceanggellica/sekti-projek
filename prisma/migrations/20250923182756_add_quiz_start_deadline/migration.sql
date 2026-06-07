-- AlterTable
ALTER TABLE "public"."quizzes" ADD COLUMN     "deadline" TIMESTAMPTZ(6),
ADD COLUMN     "start_time" TIMESTAMPTZ(6);
