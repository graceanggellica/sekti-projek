-- CreateTable
CREATE TABLE "public"."ai_automated_feedbacks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "project_id" UUID NOT NULL,
    "error_snapshot" TEXT NOT NULL,
    "code_snapshot" JSONB NOT NULL,
    "feedback_content" TEXT NOT NULL,
    "rating" INTEGER,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_automated_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_automated_feedbacks_user_id_idx" ON "public"."ai_automated_feedbacks"("user_id");

-- CreateIndex
CREATE INDEX "ai_automated_feedbacks_project_id_idx" ON "public"."ai_automated_feedbacks"("project_id");

-- AddForeignKey
ALTER TABLE "public"."ai_automated_feedbacks" ADD CONSTRAINT "ai_automated_feedbacks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ai_automated_feedbacks" ADD CONSTRAINT "ai_automated_feedbacks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."workspace_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
