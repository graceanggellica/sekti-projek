-- CreateTable
CREATE TABLE "public"."week_feedback_links" (
    "id" SERIAL NOT NULL,
    "week_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "description" TEXT,
    "class_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "week_feedback_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "week_feedback_links_week_idx" ON "public"."week_feedback_links"("week_id");

-- AddForeignKey
ALTER TABLE "public"."week_feedback_links" ADD CONSTRAINT "week_feedback_links_week_fk" FOREIGN KEY ("week_id") REFERENCES "public"."weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
