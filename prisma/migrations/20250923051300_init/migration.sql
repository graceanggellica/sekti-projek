-- CreateEnum
CREATE TYPE "public"."Role" AS ENUM ('MAHASISWA', 'DOSEN', 'ADMIN');

-- CreateEnum
CREATE TYPE "public"."AttemptStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'TIMEOUT', 'CANCELED');

-- CreateEnum
CREATE TYPE "public"."workspace_type" AS ENUM ('tugas', 'materi');

-- CreateEnum
CREATE TYPE "public"."workspace_visibility" AS ENUM ('private', 'public');

-- CreateEnum
CREATE TYPE "public"."CodingTaskStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'GRADED');

-- CreateEnum
CREATE TYPE "public"."ClassType" AS ENUM ('A', 'B');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "public"."Role" NOT NULL DEFAULT 'MAHASISWA',
    "kelas" TEXT,
    "github" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."mahasiswa" (
    "nim" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "major" TEXT,
    "semester" INTEGER,
    "faculty" TEXT,
    "phone" TEXT,
    "avatarDataUrl" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "className" TEXT,

    CONSTRAINT "mahasiswa_pkey" PRIMARY KEY ("nim")
);

-- CreateTable
CREATE TABLE "public"."dosen" (
    "nidn" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "jabatan" TEXT,
    "departemen" TEXT,
    "phone" TEXT,
    "avatarDataUrl" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dosen_pkey" PRIMARY KEY ("nidn")
);

-- CreateTable
CREATE TABLE "public"."user_material_progress" (
    "user_id" TEXT NOT NULL,
    "material_slug" TEXT NOT NULL,
    "last_slide" INTEGER NOT NULL DEFAULT 0,
    "total_slides" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "user_material_progress_pkey" PRIMARY KEY ("user_id","material_slug")
);

-- CreateTable
CREATE TABLE "public"."user_quiz_attempts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "quiz_id" TEXT NOT NULL,
    "status" "public"."AttemptStatus" NOT NULL DEFAULT 'DRAFT',
    "score" INTEGER,
    "correct" INTEGER,
    "total" INTEGER,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."materials" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "deckFile" TEXT,
    "pdfUrl" TEXT,
    "totalSlides" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "className" TEXT,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "public"."quizzes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "time_limit" INTEGER,
    "className" TEXT,

    CONSTRAINT "quizzes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."questions" (
    "id" SERIAL NOT NULL,
    "quiz_id" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "answer_type" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."answers" (
    "id" SERIAL NOT NULL,
    "question_id" INTEGER NOT NULL,
    "answer_text" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."videos" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT NOT NULL,
    "durationSec" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "className" TEXT,

    CONSTRAINT "videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_video_progress" (
    "user_id" TEXT NOT NULL,
    "video_id" TEXT NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_video_progress_pkey" PRIMARY KEY ("user_id","video_id")
);

-- CreateTable
CREATE TABLE "public"."weeks" (
    "id" SERIAL NOT NULL,
    "order" INTEGER,
    "slug" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "material_slug" TEXT,
    "quiz_id" TEXT,
    "video_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."week_feedbacks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "week_id" INTEGER NOT NULL,
    "form_link" TEXT,
    "screenshot_url" TEXT,
    "screenshot_data_url" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "className" TEXT,

    CONSTRAINT "week_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."workspace_projects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "visibility" "public"."workspace_visibility" NOT NULL DEFAULT 'private',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workspace_projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."workspace" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "code_content" TEXT,
    "type" "public"."workspace_type" NOT NULL,
    "visibility" "public"."workspace_visibility" NOT NULL DEFAULT 'private',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "project_id" UUID NOT NULL,
    "active_file" TEXT,
    "order" TEXT,

    CONSTRAINT "workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."verbs" (
    "id" TEXT NOT NULL,
    "display" JSONB,

    CONSTRAINT "verbs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."activities" (
    "id" TEXT NOT NULL,
    "type" TEXT,
    "display" JSONB,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "login_at" TIMESTAMPTZ(6) NOT NULL,
    "logout_at" TIMESTAMPTZ(6),
    "user_agent" TEXT,
    "ip" TEXT,
    "device" JSONB,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."xapi_statements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT,
    "session_id" UUID,
    "verb_id" TEXT NOT NULL,
    "object_id" TEXT NOT NULL,
    "object_type" TEXT,
    "timestamp" TIMESTAMPTZ(6) NOT NULL,
    "local_timestamp" TEXT,
    "result" JSONB,
    "context" JSONB,
    "raw" JSONB NOT NULL,
    "inserted_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "xapi_statements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."form_feedbacks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "form_link" TEXT NOT NULL,
    "week_id" INTEGER NOT NULL,

    CONSTRAINT "form_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."coding_task_definitions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "week_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "coding_task_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."coding_task_questions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "task_definition_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "question_order" INTEGER NOT NULL,
    "className" "public"."ClassType",

    CONSTRAINT "coding_task_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."coding_task_submissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" TEXT NOT NULL,
    "question_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "status" "public"."CodingTaskStatus" NOT NULL DEFAULT 'DRAFT',
    "grade" INTEGER,
    "feedback" TEXT,
    "submitted_at" TIMESTAMP(3),
    "graded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coding_task_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_user_id_key" ON "public"."mahasiswa"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "dosen_user_id_key" ON "public"."dosen"("user_id");

-- CreateIndex
CREATE INDEX "user_quiz_attempts_user_quiz_idx" ON "public"."user_quiz_attempts"("user_id", "quiz_id");

-- CreateIndex
CREATE INDEX "quizzes_created_at_idx" ON "public"."quizzes"("created_at" DESC);

-- CreateIndex
CREATE INDEX "questions_quiz_idx" ON "public"."questions"("quiz_id");

-- CreateIndex
CREATE INDEX "answers_question_idx" ON "public"."answers"("question_id");

-- CreateIndex
CREATE INDEX "uvp_user_idx" ON "public"."user_video_progress"("user_id");

-- CreateIndex
CREATE INDEX "uvp_video_idx" ON "public"."user_video_progress"("video_id");

-- CreateIndex
CREATE UNIQUE INDEX "weeks_slug_key" ON "public"."weeks"("slug");

-- CreateIndex
CREATE INDEX "week_feedback_user_week_idx" ON "public"."week_feedbacks"("user_id", "week_id");

-- CreateIndex
CREATE INDEX "workspace_project_owner_idx" ON "public"."workspace_projects"("owner_id");

-- CreateIndex
CREATE INDEX "workspace_owner_idx" ON "public"."workspace"("owner_id");

-- CreateIndex
CREATE INDEX "workspace_visibility_idx" ON "public"."workspace"("visibility");

-- CreateIndex
CREATE INDEX "workspace_project_idx" ON "public"."workspace"("project_id");

-- CreateIndex
CREATE INDEX "session_user_idx" ON "public"."sessions"("user_id");

-- CreateIndex
CREATE INDEX "xapi_user_time_idx" ON "public"."xapi_statements"("user_id", "timestamp");

-- CreateIndex
CREATE INDEX "xapi_time_idx" ON "public"."xapi_statements"("timestamp");

-- CreateIndex
CREATE INDEX "xapi_verb_time_idx" ON "public"."xapi_statements"("verb_id", "timestamp");

-- CreateIndex
CREATE INDEX "xapi_session_idx" ON "public"."xapi_statements"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "form_feedbacks_form_link_key" ON "public"."form_feedbacks"("form_link");

-- CreateIndex
CREATE INDEX "idx_form_feedbacks_form_link" ON "public"."form_feedbacks"("form_link");

-- CreateIndex
CREATE UNIQUE INDEX "coding_task_definitions_week_id_key" ON "public"."coding_task_definitions"("week_id");

-- CreateIndex
CREATE UNIQUE INDEX "coding_task_submissions_user_id_question_id_key" ON "public"."coding_task_submissions"("user_id", "question_id");

-- AddForeignKey
ALTER TABLE "public"."mahasiswa" ADD CONSTRAINT "mahasiswa_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."dosen" ADD CONSTRAINT "dosen_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_material_progress" ADD CONSTRAINT "user_material_progress_material_fk" FOREIGN KEY ("material_slug") REFERENCES "public"."materials"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_material_progress" ADD CONSTRAINT "user_material_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_quiz_attempts" ADD CONSTRAINT "user_quiz_attempts_quiz_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_quiz_attempts" ADD CONSTRAINT "user_quiz_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."questions" ADD CONSTRAINT "questions_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."answers" ADD CONSTRAINT "answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."user_video_progress" ADD CONSTRAINT "uvp_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."user_video_progress" ADD CONSTRAINT "uvp_video_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."weeks" ADD CONSTRAINT "weeks_material_fk" FOREIGN KEY ("material_slug") REFERENCES "public"."materials"("slug") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weeks" ADD CONSTRAINT "weeks_quiz_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weeks" ADD CONSTRAINT "weeks_video_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."week_feedbacks" ADD CONSTRAINT "week_feedbacks_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."week_feedbacks" ADD CONSTRAINT "week_feedbacks_week_fk" FOREIGN KEY ("week_id") REFERENCES "public"."weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workspace_projects" ADD CONSTRAINT "workspace_projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."workspace" ADD CONSTRAINT "workspace_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."workspace" ADD CONSTRAINT "workspace_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."workspace_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."xapi_statements" ADD CONSTRAINT "xapi_statements_object_id_fkey" FOREIGN KEY ("object_id") REFERENCES "public"."activities"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."xapi_statements" ADD CONSTRAINT "xapi_statements_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."xapi_statements" ADD CONSTRAINT "xapi_statements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."xapi_statements" ADD CONSTRAINT "xapi_statements_verb_id_fkey" FOREIGN KEY ("verb_id") REFERENCES "public"."verbs"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."form_feedbacks" ADD CONSTRAINT "form_feedbacks_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "public"."weeks"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "public"."coding_task_definitions" ADD CONSTRAINT "coding_task_definitions_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "public"."weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."coding_task_questions" ADD CONSTRAINT "coding_task_questions_task_definition_id_fkey" FOREIGN KEY ("task_definition_id") REFERENCES "public"."coding_task_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."coding_task_submissions" ADD CONSTRAINT "coding_task_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."coding_task_submissions" ADD CONSTRAINT "coding_task_submissions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."coding_task_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."coding_task_submissions" ADD CONSTRAINT "coding_task_submissions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."workspace_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
