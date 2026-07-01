/*
  Seeds DB tables quizzes, questions, answers from a JSON file in public/quizzes.
  Usage: node scripts/seed_quiz_from_json.js intro-oop
*/
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

async function main() {
  const slug = process.argv[2] || 'intro-oop';
  const file = path.join(process.cwd(), 'public', 'quizzes', `${slug}.json`);
  if (!fs.existsSync(file)) {
    console.error('File not found:', file);
    process.exit(1);
  }
  const raw = fs.readFileSync(file, 'utf-8');
  const data = JSON.parse(raw);

  const prisma = new PrismaClient();
  try {
    // Create tables if not exist (neutral to existing state)
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.quizzes (
        id text PRIMARY KEY,
        title text NOT NULL,
        description text,
        time_limit integer,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    // Ensure column time_limit exists on older schemas
    await prisma.$executeRawUnsafe('ALTER TABLE public.quizzes ADD COLUMN IF NOT EXISTS time_limit integer;');
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.questions (
        id serial PRIMARY KEY,
        quiz_id text NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
        question_text text NOT NULL,
        answer_type text,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.answers (
        id serial PRIMARY KEY,
        question_id integer NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
        answer_text text NOT NULL,
        is_correct boolean NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    // Upsert quiz row
    const timeLimitSec = Number.isFinite(data?.timeLimit) ? data.timeLimit * 60 : null;
    await prisma.$executeRawUnsafe(
      `INSERT INTO public.quizzes (id, title, description, time_limit)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, time_limit = EXCLUDED.time_limit` ,
      data.id, data.title || data.id, data.description || null, timeLimitSec
    );

    // Clear old content for idempotency
    await prisma.$executeRawUnsafe('DELETE FROM public.answers WHERE question_id IN (SELECT id FROM public.questions WHERE quiz_id = $1)', data.id);
    await prisma.$executeRawUnsafe('DELETE FROM public.questions WHERE quiz_id = $1', data.id);

    // Insert questions + answers
    for (const q of data.questions || []) {
      const answerType = q.type || 'multiple_choice';
      const qres = await prisma.$queryRawUnsafe(
        'INSERT INTO public.questions (quiz_id, question_text, answer_type) VALUES ($1, $2, $3) RETURNING id',
        data.id, q.question, answerType
      );
      const qid = Array.isArray(qres) && qres[0] ? qres[0].id : null;
      if (!qid) throw new Error('Failed to insert question');
      for (let idx = 0; idx < (q.options || []).length; idx += 1) {
        const opt = q.options[idx];
        const isCorrect = Number(q.correctAnswer) === idx;
        await prisma.$executeRawUnsafe(
          'INSERT INTO public.answers (question_id, answer_text, is_correct) VALUES ($1, $2, $3)',
          qid, String(opt), isCorrect
        );
      }
    }
    console.log('Seeded quiz from JSON:', data.id);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

