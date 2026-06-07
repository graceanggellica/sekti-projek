-- DropIndex
DROP INDEX "public"."idx_user_metrics_history_user_id";

-- AddForeignKey
ALTER TABLE "public"."user_metrics_history" ADD CONSTRAINT "user_metrics_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
