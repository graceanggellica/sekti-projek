/*
  Warnings:

  - You are about to drop the column `slides_count` on the `materials` table. All the data in the column will be lost.
  - You are about to drop the column `slides_ready` on the `materials` table. All the data in the column will be lost.
  - Added the required column `updated_at` to the `material_slides` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."MaterialSlideKind" AS ENUM ('PDF_PAGE', 'CODE_EMBED', 'HTML_EMBED', 'MEDIA');

-- DropForeignKey
ALTER TABLE "public"."material_slides" DROP CONSTRAINT "material_slides_material_slug_fkey";

-- AlterTable
ALTER TABLE "public"."material_slides" ADD COLUMN     "kind" "public"."MaterialSlideKind" NOT NULL DEFAULT 'PDF_PAGE',
ADD COLUMN     "payload" JSONB,
ADD COLUMN     "updated_at" TIMESTAMPTZ(6) NOT NULL,
ALTER COLUMN "image_url" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."materials" DROP COLUMN "slides_count",
DROP COLUMN "slides_ready";

-- AddForeignKey
ALTER TABLE "public"."material_slides" ADD CONSTRAINT "material_slides_material_slug_fkey" FOREIGN KEY ("material_slug") REFERENCES "public"."materials"("slug") ON DELETE CASCADE ON UPDATE CASCADE;
