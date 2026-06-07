/*
  Warnings:
*/

-- AlterEnum
BEGIN;
CREATE TYPE "public"."ClassType_new" AS ENUM ('IT', 'DS');
ALTER TABLE "public"."coding_task_questions" ALTER COLUMN "className" TYPE "public"."ClassType_new" USING ("className"::text::"public"."ClassType_new");
ALTER TYPE "public"."ClassType" RENAME TO "ClassType_old";
ALTER TYPE "public"."ClassType_new" RENAME TO "ClassType";
DROP TYPE "public"."ClassType_old";
COMMIT;
