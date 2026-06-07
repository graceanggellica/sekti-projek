-- CreateTable
CREATE TABLE "public"."EqMetric" (
    "user_id" TEXT NOT NULL,
    "average_eq_score" DOUBLE PRECISION NOT NULL,
    "total_sessions" INTEGER NOT NULL,
    "cluster" INTEGER,
    "performance" TEXT,
    "updated_at" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "EqMetric_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "public"."EqMetricHistory" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "session_start_time" TIMESTAMP(6) NOT NULL,
    "session_end_time" TIMESTAMP(6) NOT NULL,
    "session_event_count" INTEGER NOT NULL,
    "session_eq_score" DOUBLE PRECISION NOT NULL,
    "cumulative_average_eq_score" DOUBLE PRECISION NOT NULL,
    "cluster" INTEGER,
    "performance" TEXT,
    "recorded_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EqMetricHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EqMetricHistory_user_id_session_start_time_idx" ON "public"."EqMetricHistory"("user_id", "session_start_time");

-- AddForeignKey
ALTER TABLE "public"."EqMetric" ADD CONSTRAINT "EqMetric_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EqMetricHistory" ADD CONSTRAINT "EqMetricHistory_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
