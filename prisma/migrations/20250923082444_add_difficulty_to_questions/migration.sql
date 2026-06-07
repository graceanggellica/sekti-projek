-- CreateEnum
CREATE TYPE "public"."DifficultyLevel" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- AlterTable
ALTER TABLE "public"."coding_task_questions" ADD COLUMN     "difficulty" "public"."DifficultyLevel" DEFAULT 'EASY';
