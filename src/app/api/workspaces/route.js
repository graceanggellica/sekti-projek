// src/app/api/workspaces/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { WorkspaceType, WorkspaceVisibility, Role } from "@prisma/client";

function serializeProject(row) {
  if (!row) return null;

  const submission = (row.codingTaskSubmissions && row.codingTaskSubmissions.length > 0)
    ? row.codingTaskSubmissions[0]
    : null;

  const taskInfo = submission?.question ? {
    id: submission.question.id,
    title: submission.question.title,
    questionTitle: submission.question.title,
    taskTitle: submission.question.taskDefinition.title,
    instructions: submission.question.instructions,
    test_cases: submission.question.test_cases,
    expected_output: submission.question.expected_output,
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
    hasSubmissions: !!submission && submission.status !== "DRAFT",
    submission: submission ? {
      id: submission.id,
      status: submission.status,
      grade: submission.grade,
      scoreCorrectness: submission.score_correctness,
      scoreLogic: submission.score_logic,
      scoreStructure: submission.score_structure,
      submittedAt: submission.submitted_at,
      gradedAt: submission.graded_at,
      feedback: submission.feedback
    } : null,
    taskInfo,
  };
}

async function getAuthenticatedSession() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
        set(name, value, options) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name, options) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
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

function normalizeType(input) {
  if (!input) return WorkspaceType.TUGAS;
  const candidate = String(input).toLowerCase();
  if (candidate === "materi") return WorkspaceType.MATERI;
  return WorkspaceType.TUGAS;
}

function normalizeVisibility(input) {
  if (!input) return WorkspaceVisibility.PRIVATE;
  const candidate = String(input).toLowerCase();
  return candidate === "public" ? WorkspaceVisibility.PUBLIC : WorkspaceVisibility.PRIVATE;
}

function serializeWorkspace(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    projectId: row.project_id || null,
    title: row.title,
    codeContent: row.code_content,
    lastOutput: row.last_output,
    type: row.type,
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


export async function GET(request) {
  try {
    const { user, role, className: userClassName } = await getAuthenticatedSession();
    const { searchParams } = new URL(request.url);
    const scope = (searchParams.get("scope") || "own").toLowerCase();
    const includeProject = searchParams.get("includeProject") === "1" || searchParams.get("includeProject") === "true";

    const projectIdFilter = searchParams.get("project_id");

    const filters = [];
    if (scope === "public") {
      filters.push({ visibility: WorkspaceVisibility.PUBLIC });
    } else if (scope === "all") {
      filters.push({ owner_id: user.id });
      filters.push({ visibility: WorkspaceVisibility.PUBLIC });
    } else if (scope === "manage" && role && [Role.DOSEN, Role.ADMIN].includes(role)) {
      filters.push({});
    } else {
      filters.push({ owner_id: user.id });
    }

    let whereClause;
    if (filters.length === 1) {
      whereClause = filters[0];
    } else {
      whereClause = { OR: filters };
    }

    if (projectIdFilter) {
      whereClause = { AND: [whereClause, { project_id: projectIdFilter }] };
    }

    const rows = await prisma.workspace.findMany({
      where: whereClause,
      orderBy: { updated_at: "desc" },
    });

    let projectMeta = null;
    if (includeProject && projectIdFilter) {

      const projectRow = await prisma.workspaceProject.findUnique({
        where: { id: projectIdFilter },
        include: {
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
        }
      });

      if (projectRow) {
        const canViewProject = projectRow.owner_id === user.id || [Role.DOSEN, Role.ADMIN].includes(role || undefined);
        if (canViewProject) {
          projectMeta = serializeProject(projectRow);
        }
      }
    }

    return Response.json({ workspaces: rows.map(serializeWorkspace), project: projectMeta }, { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    if (status === 401) {
      return Response.json({ error: "Unauthorized" }, { status });
    }
    console.error("GET /api/workspaces error:", err);
    return Response.json({ error: err?.message || "Failed to fetch workspaces" }, { status });
  }
}

export async function POST(request) {
  try {
    const { user, role } = await getAuthenticatedSession();
    const body = await request.json();
    const rawTitle = String(body?.title || "").trim();
    if (!rawTitle) {
      return Response.json({ error: "title wajib" }, { status: 400 });
    }

    const projectId = body?.project_id ? String(body.project_id).trim() : body?.projectId ? String(body.projectId).trim() : null;
    if (!projectId) {
      return Response.json({ error: "project_id wajib" }, { status: 400 });
    }

    const project = await prisma.workspaceProject.findUnique({ where: { id: projectId }, select: { owner_id: true } });
    if (!project) {
      return Response.json({ error: "Workspace project tidak ditemukan" }, { status: 404 });
    }
    if (project.owner_id !== user.id && ![Role.DOSEN, Role.ADMIN].includes(role || undefined)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const type = normalizeType(body?.type);
    const visibility = normalizeVisibility(body?.visibility);
    const codeContent = body?.codeContent != null ? String(body.codeContent) : null;

    const created = await prisma.workspace.create({
      data: {
        owner_id: user.id,
        project_id: projectId,
        title: rawTitle,
        code_content: codeContent,
        type,
        visibility,
      },
    });

    return Response.json({ workspace: serializeWorkspace(created) }, { status: 201 });
  } catch (err) {
    const status = err?.status || 500;
    if (status === 401) {
      return Response.json({ error: "Unauthorized" }, { status });
    }
    console.error("POST /api/workspaces error:", err);
    return Response.json({ error: err?.message || "Gagal menyimpan workspace" }, { status });
  }
}

