-- Add slide metadata columns to materials
ALTER TABLE "materials"
  ADD COLUMN "slides_ready" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "slides_count" INTEGER;

-- Create table to store rendered slide images
CREATE TABLE "material_slides" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "material_slug" TEXT NOT NULL,
  "page_index" INTEGER NOT NULL,
  "image_url" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT "material_slides_material_slug_fkey"
    FOREIGN KEY ("material_slug") REFERENCES "materials"("slug") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "material_slides_material_slug_page_index_key"
  ON "material_slides" ("material_slug", "page_index");

CREATE INDEX "material_slides_material_slug_idx"
  ON "material_slides" ("material_slug");
