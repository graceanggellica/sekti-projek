/*
  Warnings:

  - You are about to drop the `eq_scores` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."eq_scores" DROP CONSTRAINT "eq_scores_user_id_fkey";

-- DropTable
DROP TABLE "public"."eq_scores";
