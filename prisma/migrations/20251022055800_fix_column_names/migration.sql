/*
  Warnings:

  - You are about to drop the column `Error_CannotFindSymbol` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Error_Constructor` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Error_IdentifierExpected` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Error_IllegalStartOfType` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Error_RuntimeException` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Error_SemicolonExpected` on the `user_metrics` table. All the data in the column will be lost.
  - You are about to drop the column `Weighted_Error_Score` on the `user_metrics` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."user_metrics" DROP COLUMN "Error_CannotFindSymbol",
DROP COLUMN "Error_Constructor",
DROP COLUMN "Error_IdentifierExpected",
DROP COLUMN "Error_IllegalStartOfType",
DROP COLUMN "Error_RuntimeException",
DROP COLUMN "Error_SemicolonExpected",
DROP COLUMN "Weighted_Error_Score",
ADD COLUMN     "error_cannot_find_symbol" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_constructor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_identifier_expected" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_illegal_start_of_type" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_runtime_exception" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_semicolon_expected" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "weighted_error_score" DOUBLE PRECISION NOT NULL DEFAULT 0;
