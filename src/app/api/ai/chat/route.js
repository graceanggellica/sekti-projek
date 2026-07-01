import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: { get: (name) => cookieStore.get(name)?.value },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not Authenticated");
  return user;
}

// GET: Mengambil daftar sesi chat untuk suatu project
export async function GET(req) {
  try {
    const user = await getAuthenticatedUser();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }

    const sessions = await prisma.aiChatSession.findMany({
      where: {
        user_id: user.id,
        project_id: projectId,
      },
      orderBy: {
        updated_at: "desc",
      },
    });

    return NextResponse.json({ sessions }, { status: 200 });
  } catch (error) {
    console.error("Gagal mengambil daftar sesi chat:", error);
    const status = error.message === "Not Authenticated" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

// POST: Menyimpan pesan baru atau membuat sesi baru
export async function POST(req) {
  try {
    const user = await getAuthenticatedUser();
    const { sessionId, projectId, userPrompt, aiResponse, chatTitle } = await req.json();

    if (!projectId || !userPrompt || !aiResponse) {
      return NextResponse.json({ error: "projectId, userPrompt, and aiResponse are required" }, { status: 400 });
    }

    const isDefaultTitle = chatTitle === "Sesi Bantuan AI Baru";
    let session;

    if (sessionId) {
      // Update existing session
      session = await prisma.aiChatSession.findUnique({ where: { id: sessionId } });
      if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

      // If existing title is default, update it with the new prompt
      const shouldUpdateTitle = session.title === "Sesi Bantuan AI Baru";
      
      session = await prisma.aiChatSession.update({
        where: { id: sessionId },
        data: { 
          updated_at: new Date(),
          ...(shouldUpdateTitle ? { title: userPrompt.substring(0, 40) } : {})
        },
      });
    } else {
      // Create new session
      session = await prisma.aiChatSession.create({
        data: {
          user_id: user.id,
          project_id: projectId,
          title: isDefaultTitle ? userPrompt.substring(0, 40) : chatTitle,
        },
      });
    }

    // Save messages
    await prisma.aiChatMessage.createMany({
      data: [
        {
          session_id: session.id,
          role: "USER",
          content: userPrompt,
        },
        {
          session_id: session.id,
          role: "ASSISTANT",
          content: aiResponse,
        },
      ],
    });

    return NextResponse.json({ session }, { status: 200 });
  } catch (error) {
    console.error("Gagal menyimpan pesan chat:", error);
    const status = error.message === "Not Authenticated" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

