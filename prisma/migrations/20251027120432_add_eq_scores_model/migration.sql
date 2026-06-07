-- CreateTable
CREATE TABLE "public"."eq_scores" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "project_id" TEXT,
    "eq_score" DECIMAL(5,3) NOT NULL,
    "performance_cluster" TEXT,
    "total_compilations" INTEGER NOT NULL DEFAULT 0,
    "total_error_compilations" INTEGER NOT NULL DEFAULT 0,
    "error_cannot_find_symbol" INTEGER NOT NULL DEFAULT 0,
    "error_semicolon_expected" INTEGER NOT NULL DEFAULT 0,
    "error_runtime_exception" INTEGER NOT NULL DEFAULT 0,
    "error_constructor" INTEGER NOT NULL DEFAULT 0,
    "error_identifier_expected" INTEGER NOT NULL DEFAULT 0,
    "error_illegal_start_of_type" INTEGER NOT NULL DEFAULT 0,
    "total_distinct_error_types" INTEGER NOT NULL DEFAULT 0,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eq_scores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "eq_scores_user_id_idx" ON "public"."eq_scores"("user_id");

-- CreateIndex
CREATE INDEX "eq_scores_project_id_idx" ON "public"."eq_scores"("project_id");

-- CreateIndex
CREATE INDEX "eq_scores_calculated_at_idx" ON "public"."eq_scores"("calculated_at");

-- AddForeignKey
ALTER TABLE "public"."eq_scores" ADD CONSTRAINT "eq_scores_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
