/*
  Warnings:

  - You are about to drop the `EqMetric` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `EqMetricHistory` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."EqMetric" DROP CONSTRAINT "EqMetric_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."EqMetricHistory" DROP CONSTRAINT "EqMetricHistory_user_id_fkey";

-- DropTable
DROP TABLE "public"."EqMetric";

-- DropTable
DROP TABLE "public"."EqMetricHistory";
