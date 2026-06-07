-- CreateTable
CREATE TABLE "public"."activity_descriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "statement_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_descriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "activity_descriptions_statement_id_key" ON "public"."activity_descriptions"("statement_id");

-- AddForeignKey
ALTER TABLE "public"."activity_descriptions" ADD CONSTRAINT "activity_descriptions_statement_id_fkey" FOREIGN KEY ("statement_id") REFERENCES "public"."xapi_statements"("id") ON DELETE CASCADE ON UPDATE CASCADE;
