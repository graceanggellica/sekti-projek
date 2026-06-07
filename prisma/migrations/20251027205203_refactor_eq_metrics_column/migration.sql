-- AlterTable
ALTER TABLE "public"."eq_metrics" ADD COLUMN     "error_cannot_find_symbol" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_constructor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_identifier_expected" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_illegal_start_of_type" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_runtime_exception" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_semicolon_expected" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "public"."eq_metrics_history" ADD COLUMN     "error_cannot_find_symbol" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_constructor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_identifier_expected" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_illegal_start_of_type" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_runtime_exception" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error_semicolon_expected" INTEGER NOT NULL DEFAULT 0;
