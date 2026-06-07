-- CreateTable
CREATE TABLE "public"."eq_metrics" (
    "user_id" TEXT NOT NULL,
    "average_eq_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_sessions_analyzed" INTEGER NOT NULL DEFAULT 0,
    "cluster" INTEGER,
    "performance" TEXT,
    "last_calculated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "eq_metrics_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "public"."eq_metrics_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "session_eq_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "session_start_time" TIMESTAMP(3),
    "session_end_time" TIMESTAMP(3),
    "session_compilations" INTEGER,
    "cluster" INTEGER,
    "performance" TEXT,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eq_metrics_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "eq_metrics_history_user_id_recorded_at_idx" ON "public"."eq_metrics_history"("user_id", "recorded_at");

-- AddForeignKey
ALTER TABLE "public"."eq_metrics" ADD CONSTRAINT "eq_metrics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."eq_metrics_history" ADD CONSTRAINT "eq_metrics_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
