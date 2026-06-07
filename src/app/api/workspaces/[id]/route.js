// src/app/api/workspaces/[id]/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { Role, WorkspaceVisibility } from "@prisma/client";

// Helper for authentication
async function getAuthenticatedSession() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
      async set(name, value, options) {
        await cookieStore.set({ name, value, ...options });
      },
      async remove(name, options) {
        await cookieStore.set({ name, value: "", ...options });
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not Authenticated");
  const profile = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });
  return { user, role: profile?.role };
}

// **PERBAIKAN: Helper untuk cek akses dengan public visibility**
function hasAccess(workspace, session) {
  if (!workspace) return false;

  // 1. Jika workspace PUBLIC, semua user yang terautentikasi bisa akses
  if (workspace.visibility === WorkspaceVisibility.PUBLIC) {
    return true;
  }

  // 2. Jika owner, boleh akses
  const isOwner = workspace.owner_id === session.user.id;
  if (isOwner) return true;

  // 3. Jika staff (DOSEN/ADMIN), boleh akses
  const isStaff = session.role === Role.DOSEN || session.role === Role.ADMIN;
  if (isStaff) return true;

  // 4. Selain itu, ditolak
  return false;
}

// ======== GET HANDLER ========
export async function GET(request, context) {
  try {
    const session = await getAuthenticatedSession();

    const params = await Promise.resolve(context.params);
    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: "Workspace ID is required" }, { status: 400 });
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            visibility: true,
          },
        },
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: `Workspace dengan ID '${id}' tidak ditemukan` }, { status: 404 });
    }

    if (!hasAccess(workspace, session)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    return NextResponse.json({ workspace });
  } catch (error) {
    const status = error.message === "Not Authenticated" ? 401 : 500;
    console.error(`Error in GET /api/workspaces/[id]:`, error.message);
    return NextResponse.json({ error: error.message }, { status });
  }
}

// ======== PATCH HANDLER ========
export async function PATCH(request, context) {
  try {
    const session = await getAuthenticatedSession();

    const params = await Promise.resolve(context.params);
    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: "Workspace ID is required" }, { status: 400 });
    }

    const body = await request.json();

    const workspace = await prisma.workspace.findUnique({ where: { id } });
    if (!workspace) {
      return NextResponse.json({ error: "Workspace tidak ditemukan" }, { status: 404 });
    }

    // **CATATAN: PATCH tetap hanya untuk owner/staff**
    // Karena ini operasi write, bukan read
    const isOwner = workspace.owner_id === session.user.id;
    const isStaff = session.role === Role.DOSEN || session.role === Role.ADMIN;

    if (!isOwner && !isStaff) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const updates = {};
    if (body.title !== undefined) updates.title = body.title;
    if (body.codeContent !== undefined) updates.code_content = body.codeContent;
    if (body.lastOutput !== undefined) updates.last_output = body.lastOutput;

    const updatedWorkspace = await prisma.workspace.update({
      where: { id },
      data: updates,
    });

    return NextResponse.json({ workspace: updatedWorkspace });
  } catch (error) {
    const status = error.message === "Not Authenticated" ? 401 : 500;
    console.error(`Error in PATCH /api/workspaces/[id]:`, error.message);
    return NextResponse.json({ error: error.message }, { status });
  }
}
