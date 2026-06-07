import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";

import { createRouteClient } from "@/lib/supabaseRouteClient";

// --- REVISED AUTHENTICATION FUNCTION ---
async function getAuthenticatedSession() {
  const supabase = await createRouteClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    console.error("Auth error in workspaceProjects/[id]:", error);
    throw Object.assign(new Error(error?.message || "Tidak Terautentikasi"), { status: 401 });
  }

  const record = await prisma.users.findUnique({ 
    where: { id: user.id }, 
    select: { 
      role: true,
      mahasiswa: {
        select: { className: true }
      }
    } 
  });
  
  return { 
    user, 
    role: record?.role || null,
    className: record?.mahasiswa?.className || null
  };
}

// Helper functions
function isStaff(role) {
  return role === Role.DOSEN || role === Role.ADMIN;
}

function serializeProject(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// NEW: Helper function to check if project has submissions
async function checkProjectHasSubmissions(projectId) {
  try {
    const submissionCount = await prisma.codingTaskSubmission.count({
      where: {
        project_id: projectId,
        status: { not: "DRAFT" }
      },
    });
    return submissionCount > 0;
  } catch (error) {
    console.error("Error checking submissions:", error);
    return false;
  }
}

// --- API Handlers ---

export async function GET(req, { params }) {
  try {
    const session = await getAuthenticatedSession();
    const { user, role } = session;
    const { id } = await params;

    const project = await prisma.workspaceProject.findUnique({ 
      where: { id },
      include: {
        workspaces: {
          select: {
            id: true,
            title: true,
            code_content: true,
            type: true,
            last_output: true,
            updated_at: true,
          }
        },
        codingTaskSubmissions: {
          where: { user_id: user.id },
          take: 1
        }
      }
    });

    if (!project) {
      return NextResponse.json({ error: "Project tidak ditemukan" }, { status: 404 });
    }
    if (project.owner_id !== user.id && !isStaff(role)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const submission = project.codingTaskSubmissions?.[0] || null;
    const isSubmitted = submission && submission.status !== "DRAFT";

    return NextResponse.json({ 
      project: {
        ...serializeProject(project),
        workspaces: project.workspaces,
        isReadOnly: isSubmitted,
        submissionStatus: submission?.status || null,
      }
    }, { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    return NextResponse.json({ error: err.message }, { status });
  }
}

export async function PATCH(req, { params }) {
  try {
    const session = await getAuthenticatedSession();
    const { user, role } = session;
    const { id } = await params;
    const body = await req.json();

    const project = await prisma.workspaceProject.findUnique({ where: { id } });

    if (!project) {
      return NextResponse.json({ error: "Project tidak ditemukan" }, { status: 404 });
    }
    if (project.owner_id !== user.id && !isStaff(role)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    // NEW: Check if project has submissions - block edit if true
    const hasSubmissions = await checkProjectHasSubmissions(id);
    if (hasSubmissions && !isStaff(role)) {
      return NextResponse.json(
        { 
          error: "Project tidak dapat dimodifikasi karena sudah disubmit. Hubungi dosen jika ada perubahan mendesak.",
          code: "PROJECT_SUBMITTED",
          hasSubmissions: true
        },
        { status: 403 }
      );
    }

    const dataToUpdate = {};
    if (body.title && typeof body.title === "string" && body.title.trim()) {
      dataToUpdate.title = body.title.trim();
    }
    if (body.description !== undefined && typeof body.description === "string") {
      dataToUpdate.description = body.description.trim();
    }

    const updated = await prisma.workspaceProject.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json(serializeProject(updated), { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    return NextResponse.json({ error: err.message }, { status });
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await getAuthenticatedSession();
    const { user, role } = session;
    const { id } = await params;

    const project = await prisma.workspaceProject.findUnique({ where: { id } });

    if (!project) {
      return NextResponse.json({ error: "Project tidak ditemukan" }, { status: 404 });
    }
    if (project.owner_id !== user.id && !isStaff(role)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    // NEW: Check if project has submissions - allow delete but with warning
    // Note: You might want to prevent deletion entirely, or cascade delete submissions
    const hasSubmissions = await checkProjectHasSubmissions(id);
    if (hasSubmissions && !isStaff(role)) {
      return NextResponse.json(
        { 
          error: "Project tidak dapat dihapus karena sudah disubmit. Hubungi dosen jika perlu menghapus project ini.",
          code: "PROJECT_SUBMITTED",
          hasSubmissions: true
        },
        { status: 403 }
      );
    }

    await prisma.workspaceProject.delete({ where: { id } });

    return NextResponse.json({ message: "Project berhasil dihapus" }, { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    return NextResponse.json({ error: err.message }, { status });
  }
}