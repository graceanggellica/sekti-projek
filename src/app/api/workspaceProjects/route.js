import { prisma, withPrismaRetry } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { WorkspaceType, WorkspaceVisibility, Role } from "@prisma/client";

import { createRouteClient } from "@/lib/supabaseRouteClient";

// ======== FUNGSI OTENTIKASI YANG DIPERBAIKI ========
async function getAuthenticatedSession() {
  const supabase = await createRouteClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Tidak Terautentikasi"), { status: 401 });
  }
  
  // Ambil role dan className mahasiswa dalam satu query
  const record = await withPrismaRetry((p) =>
    p.users.findUnique({
      where: { id: user.id },
      select: {
        role: true,
        mahasiswa: {
          select: { className: true },
        },
      },
    })
  );
  
  return { 
    user, 
    role: record?.role || null,
    className: (() => {
      const raw = record?.mahasiswa?.className || null;
      if (!raw) return null;
      const upper = raw.toUpperCase();
      if (upper.includes('IT')) return 'IT';
      if (upper.includes('DS')) return 'DS';
      return raw;
    })()
  };
}

// ... sisa kode di file ini (serializeProject, normalizeVisibility, isStaff, parseSortBy, GET, POST) tidak perlu diubah ...
// Fungsi untuk men-serialisasi project
function serializeProject(row, { includeWorkspaces = false } = {}) {
  if (!row) return null;
  const primaryWorkspace = Array.isArray(row.workspaces) && row.workspaces.length > 0 ? row.workspaces[0] : null;

  // Ambil data submission pertama (jika ada) untuk label task
  const submission = (row.codingTaskSubmissions && row.codingTaskSubmissions.length > 0)
    ? row.codingTaskSubmissions[0]
    : null;

  const taskInfo = submission?.question ? {
    questionTitle: submission.question.title,
    taskTitle: submission.question.taskDefinition.title,
    // Ambil deadline kuis minggu tersebut sebagai fallback
    deadline: submission.question.taskDefinition.week?.quiz?.schedules?.[0]?.deadline || null
  } : null;

  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    primaryWorkspaceId: primaryWorkspace?.id || null,
    workspaceCount: Array.isArray(row.workspaces) ? row.workspaces.length : 0,
    workspaces: includeWorkspaces && Array.isArray(row.workspaces) ? row.workspaces.map((w) => ({ id: w.id, title: w.title, updatedAt: w.updated_at })) : undefined,
    hasSubmissions: !!submission && submission.status !== "DRAFT",
    taskInfo,
  };
}

// Fungsi untuk menormalisasi visibility
function normalizeVisibility(input) {
  if (!input) return WorkspaceVisibility.PRIVATE;
  const candidate = String(input).toLowerCase();
  return candidate === "public" ? WorkspaceVisibility.PUBLIC : WorkspaceVisibility.PRIVATE;
}

// Fungsi untuk mengecek apakah user memiliki peran staff
function isStaff(role) {
  return role === Role.DOSEN || role === Role.ADMIN;
}

// Fungsi helper baru untuk parsing parameter sortBy
function parseSortBy(sortByParam) {
  if (!sortByParam) return { updated_at: "desc" }; // Default sort

  const [field, direction] = sortByParam.split("_");
  const dir = direction?.toLowerCase() === "asc" ? "asc" : "desc";

  switch (field) {
    case "title":
      return { title: dir };
    case "createdAt":
      return { created_at: dir };
    case "updatedAt":
    default:
      return { updated_at: dir };
  }
}

// Fungsi untuk menangani request GET
export async function GET(req) {
  try {
    const session = await getAuthenticatedSession();
    const { user, role, className: userClassName } = session;
    const { searchParams } = new URL(req.url);

    const scope = (searchParams.get("scope") || "own").toLowerCase();
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "updatedAt_desc";
    const includeParam = searchParams.get("include") || "";
    const includeWorkspaces = includeParam
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .includes("workspaces");

    const filters = [];
    if (scope === "manage" && isStaff(role)) {
      // No additional filter, can see all
    } else if (scope === "public") {
      filters.push({ visibility: WorkspaceVisibility.PUBLIC });
    } else if (scope === "shared") {
      // Example logic for a 'shared' scope
      filters.push({ visibility: WorkspaceVisibility.PUBLIC });
      filters.push({ owner_id: user.id });
    } else {
      // Default to 'own'
      filters.push({ owner_id: user.id });
    }

    if (search.trim()) {
      filters.push({
        title: {
          contains: search.trim(),
          mode: "insensitive",
        },
      });
    }

    const where = filters.length > 1 ? { AND: filters } : filters[0] || {};
    const orderBy = parseSortBy(sortBy);

    const rows = await prisma.workspaceProject.findMany({
      where,
      include: {
        workspaces: includeWorkspaces
          ? { select: { id: true, title: true, updated_at: true }, orderBy: { updated_at: "desc" } }
          : { select: { id: true, title: true, updated_at: true }, orderBy: { updated_at: "desc" }, take: 1 },
        codingTaskSubmissions: {
          where: { user_id: user.id },
          include: {
            question: {
              include: {
                taskDefinition: {
                  include: {
                    week: {
                      include: {
                        quiz: {
                          include: {
                            schedules: {
                              where: { className: userClassName || undefined }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          take: 1
        }
      },
      orderBy,
    });

    return NextResponse.json({ projects: rows.map((row) => serializeProject(row, { includeWorkspaces })) }, { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Tidak Terautentikasi" }, { status });
    }
    console.error("GET /api/workspaceProjects error:", err);
    return NextResponse.json({ error: err?.message || "Gagal memuat project workspace" }, { status });
  }
}

// Fungsi untuk menangani request POST
export async function POST(req) {
  try {
    const session = await getAuthenticatedSession();
    const { user } = session;
    const body = await req.json();
    const rawTitle = String(body?.title || "").trim();
    if (!rawTitle) {
      return NextResponse.json({ error: "Judul wajib diisi" }, { status: 400 });
    }

    const description = body?.description != null ? String(body.description) : null;
    const visibility = normalizeVisibility(body?.visibility);
    const questionId = body?.questionId || null;
    const defaultType = body?.type && String(body.type).toLowerCase() === "materi" ? WorkspaceType.MATERI : WorkspaceType.TUGAS;
    const defaultCodeContent = JSON.stringify({ files: {}, activeFile: null, order: [] });

    const created = await prisma.workspaceProject.create({
      data: {
        owner_id: user.id,
        title: rawTitle,
        description,
        visibility,
        workspaces: {
          create: {
            owner_id: user.id,
            title: rawTitle,
            type: defaultType,
            visibility,
            code_content: defaultCodeContent,
          },
        },
        // Jika ada questionId, otomatis buatkan submission draft untuk menghubungkannya ke soal
        ...(questionId ? {
          codingTaskSubmissions: {
            create: {
              user_id: user.id,
              question_id: questionId,
              status: "DRAFT"
            }
          }
        } : {})
      },
      include: {
        workspaces: { select: { id: true, title: true, updated_at: true }, orderBy: { updated_at: "desc" } },
        codingTaskSubmissions: {
          where: { user_id: user.id },
          include: {
            question: {
              include: {
                taskDefinition: {
                  include: {
                    week: {
                      include: {
                        quiz: {
                          include: {
                            schedules: true
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          take: 1
        }
      },
    });

    return NextResponse.json(serializeProject(created, { includeWorkspaces: true }), { status: 201 });
  } catch (err) {
    const status = err?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Tidak Terautentikasi" }, { status });
    }
    console.error("POST /api/workspaceProjects error:", err);
    return NextResponse.json({ error: err?.message || "Gagal membuat project workspace" }, { status });
  }
}

