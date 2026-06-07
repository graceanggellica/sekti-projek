-- CreateTable
CREATE TABLE "public"."user_metrics" (
    "user_id" TEXT NOT NULL,
    "Error_SemicolonExpected" INTEGER NOT NULL DEFAULT 0,
    "Error_IdentifierExpected" INTEGER NOT NULL DEFAULT 0,
    "Error_CannotFindSymbol" INTEGER NOT NULL DEFAULT 0,
    "Error_Constructor" INTEGER NOT NULL DEFAULT 0,
    "Error_RuntimeException" INTEGER NOT NULL DEFAULT 0,
    "Error_IllegalStartOfType" INTEGER NOT NULL DEFAULT 0,
    "Weighted_Error_Score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_error_types" INTEGER NOT NULL DEFAULT 0,
    "error_submission_ratio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_submissions" INTEGER NOT NULL DEFAULT 0,
    "cluster" INTEGER,
    "performance" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_metrics_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "public"."model_metadata" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "optimal_k" INTEGER,
    "silhouette_scores" DOUBLE PRECISION[],
    "last_retrained_at" TIMESTAMP(3),

    CONSTRAINT "model_metadata_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."user_metrics" ADD CONSTRAINT "user_metrics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
