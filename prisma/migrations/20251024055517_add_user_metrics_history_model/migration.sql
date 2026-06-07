-- CreateTable
CREATE TABLE "public"."user_metrics_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "error_semicolon_expected" INTEGER NOT NULL DEFAULT 0,
    "error_identifier_expected" INTEGER NOT NULL DEFAULT 0,
    "error_cannot_find_symbol" INTEGER NOT NULL DEFAULT 0,
    "error_constructor" INTEGER NOT NULL DEFAULT 0,
    "error_runtime_exception" INTEGER NOT NULL DEFAULT 0,
    "error_illegal_start_of_type" INTEGER NOT NULL DEFAULT 0,
    "weighted_error_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_error_types" INTEGER NOT NULL DEFAULT 0,
    "error_submission_ratio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_submissions" INTEGER NOT NULL DEFAULT 0,
    "cluster" INTEGER,
    "performance" TEXT,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_metrics_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_user_metrics_history_user_id" ON "public"."user_metrics_history"("user_id");
