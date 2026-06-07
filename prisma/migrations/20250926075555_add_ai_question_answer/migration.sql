-- CreateTable
CREATE TABLE "public"."ai_assists" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "project_id" UUID,
    "code_snapshot" TEXT,
    "instruction" TEXT NOT NULL,
    "response_content" TEXT NOT NULL,
    "rating" INTEGER,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_assists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ai_question_answers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "project_id" UUID,
    "question" TEXT NOT NULL,
    "answer_content" TEXT NOT NULL,
    "rating" INTEGER,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_question_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_assists_user_id_idx" ON "public"."ai_assists"("user_id");

-- CreateIndex
CREATE INDEX "ai_assists_project_id_idx" ON "public"."ai_assists"("project_id");

-- CreateIndex
CREATE INDEX "ai_question_answers_user_id_idx" ON "public"."ai_question_answers"("user_id");

-- CreateIndex
CREATE INDEX "ai_question_answers_project_id_idx" ON "public"."ai_question_answers"("project_id");

-- AddForeignKey
ALTER TABLE "public"."ai_assists" ADD CONSTRAINT "ai_assists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_assists" ADD CONSTRAINT "ai_assists_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."workspace_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_question_answers" ADD CONSTRAINT "ai_question_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_question_answers" ADD CONSTRAINT "ai_question_answers_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."workspace_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
