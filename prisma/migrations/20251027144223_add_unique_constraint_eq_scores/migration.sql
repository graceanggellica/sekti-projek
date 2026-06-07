/*
  Warnings:

  - A unique constraint covering the columns `[user_id,project_id]` on the table `eq_scores` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "eq_scores_user_id_project_id_key" ON "public"."eq_scores"("user_id", "project_id");
