// src/lib/xapi/statements.ts

import { XAPI_VERBS, SESSION_ID_EXTENSION, LOCAL_TIMESTAMP_EXTENSION, DEFAULT_LANG } from "@/lib/xapi-constants";
import type { XapiActor, XapiStatement, XapiActivity, XapiVerb, XapiResult, XapiContext } from "@/lib/xapi-helpers"; // Kita gunakan ulang tipe data yang sudah ada

// Helper untuk waktu
function utcIso(now: Date = new Date()): string {
  return now.toISOString();
}

function localIsoWithOffset(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const tzo = -now.getTimezoneOffset();
  const sign = tzo >= 0 ? "+" : "-";
  const hh = pad(Math.floor(Math.abs(tzo) / 60));
  const mm = pad(Math.abs(tzo) % 60);
  return (
    now.getFullYear() +
    "-" +
    pad(now.getMonth() + 1) +
    "-" +
    pad(now.getDate()) +
    "T" +
    pad(now.getHours()) +
    ":" +
    pad(now.getMinutes()) +
    ":" +
    pad(now.getSeconds()) +
    "." +
    String(now.getMilliseconds()).padStart(3, "0") +
    `${sign}${hh}:${mm}`
  );
}

// Helper untuk membuat 'object' activity
function createActivity(id: string, name?: string, type?: string): XapiActivity {
  return {
    id,
    objectType: "Activity",
    definition: {
      ...(name && { name: { [DEFAULT_LANG]: name } }),
      ...(type && { type }),
    },
  };
}

/**
 * Membuat statement dasar. Semua builder lain akan memanggil fungsi ini.
 */
function baseStatement(actor: XapiActor, verb: XapiVerb, object: XapiActivity, context?: XapiContext, result?: XapiResult): Omit<XapiStatement, "id" | "timestamp"> {
  return {
    actor,
    verb,
    object,
    result,
    context: {
      ...context,
      extensions: {
        ...context?.extensions,
        [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
      },
    },
  };
}

// --- Kumpulan Builder Statement ---

export function pageViewedStatement(actor: XapiActor, pageUrl: string, pageTitle: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.launched, display: { "en-US": "viewed" } }, createActivity(pageUrl, pageTitle, "http://adlnet.gov/expapi/activities/page"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
    },
  });
}

export function quizAttemptedStatement(actor: XapiActor, quizId: string, quizName: string, attemptId: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.initialized, display: { "en-US": "attempted" } }, createActivity(quizId, quizName, "http://adlnet.gov/expapi/activities/assessment"), {
    extensions: {
      "https://app.example.com/xapi/ext/attempt_id": attemptId,
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
    },
  });
}

/**
 * Statement untuk interaksi umum dengan elemen UI.
 */
export function interactedStatement(actor: XapiActor, elementId: string, elementName: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.interacted, display: { "en-US": "interacted with" } }, createActivity(elementId, elementName, "http://adlnet.gov/expapi/activities/interaction"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
    },
  });
}

/**
 * Statement saat pengguna menyorot (hover) sebuah elemen.
 */
export function focusedStatement(actor: XapiActor, elementId: string, elementName: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: "http://id.tincanapi.com/verb/focused", display: { "en-US": "focused" } }, createActivity(elementId, elementName, "http://adlnet.gov/expapi/activities/interaction"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
    },
  });
}

export function selectedStatement(actor: XapiActor, elementId: string, elementName: string, value: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: "http://adlnet.gov/expapi/verbs/selected", display: { "en-US": "selected" } },
    createActivity(elementId, elementName, "http://adlnet.gov/expapi/activities/interaction"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      },
    },
    { response: value } // 'response' digunakan untuk menyimpan nilai yang dipilih
  );
}

/**
 * Statement generik untuk verb 'initialized'.
 * Digunakan saat sesuatu dimulai atau siap digunakan.
 */
export function initializedStatement(actor: XapiActor, objId: string, objName: string, objType: string, extensions: Record<string, any> = {}, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.initialized, display: { "en-US": "initialized" } }, createActivity(objId, objName, objType), { extensions: { ...extensions, ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } });
}

/**
 * Statement generik untuk verb 'progressed'.
 * Digunakan saat ada kemajuan dalam sebuah aktivitas.
 */
export function progressedStatement(actor: XapiActor, objId: string, objName: string, extensions: Record<string, any> = {}, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.progressed, display: { "en-US": "progressed" } }, createActivity(objId, objName, "http://adlnet.gov/expapi/activities/slide"), {
    extensions: { ...extensions, ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
  });
}

/**
 * Statement generik untuk verb 'completed'.
 * Digunakan saat sebuah aktivitas selesai.
 */
export function completedStatement(actor: XapiActor, objId: string, objName: string, objType: string, extensions: Record<string, any> = {}, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.completed, display: { "en-US": "completed" } }, createActivity(objId, objName, objType), { extensions: { ...extensions, ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } });
}

/**
 * Statement generik untuk verb 'experienced'.
 * Digunakan untuk interaksi navigasi.
 */
export function experiencedStatement(actor: XapiActor, objId: string, objName: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.experienced, display: { "en-US": "experienced" } }, createActivity(objId, objName, "http://adlnet.gov/expapi/activities/navigation"), {
    extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
  });
}

/**
 * Statement saat materi (deck) selesai dimuat dan siap digunakan.
 */
export function materialInitializedStatement(actor: XapiActor, materialId: string, materialName: string, slideCount: number, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.initialized, display: { "en-US": "initialized" } }, createActivity(materialId, materialName, "http://adlnet.gov/expapi/activities/media"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      "https://w3id.org/xapi/cmi5/context/extensions/launchdata": { slideCount },
    },
  });
}

/**
 * Statement saat pengguna berpindah slide.
 */
export function slideChangedStatement(actor: XapiActor, materialId: string, fromIndex: number, toIndex: number, slideCount: number, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  const direction = toIndex > fromIndex ? "next" : "prev";
  return baseStatement(actor, { id: XAPI_VERBS.progressed, display: { "en-US": "progressed" } }, createActivity(`${materialId}#slide-${toIndex}`, `Slide ${toIndex}`, "http://adlnet.gov/expapi/activities/slide"), {
    contextActivities: { parent: [{ id: materialId }] },
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      "https://w3id.org/xapi/video/extensions/time-from": fromIndex,
      "https://w3id.org/xapi/video/extensions/time-to": toIndex,
      "https://sekti.app/xapi/extensions/navigation-direction": direction,
      "https://sekti.app/xapi/extensions/slide-count": slideCount,
    },
  });
}

/**
 * Statement saat pengguna mengunduh file PDF.
 */
export function pdfDownloadInitiatedStatement(actor: XapiActor, pdfUrl: string, materialName: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.interacted, display: { "en-US": "initiated download of" } }, createActivity(pdfUrl, `PDF: ${materialName}`, "http://adlnet.gov/expapi/activities/document"), {
    extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
  });
}

/**
 * Statement saat pengguna menyelesaikan sebuah materi.
 */
export function materialCompletedStatement(actor: XapiActor, materialId: string, materialName: string, slideCount: number, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.completed, display: { "en-US": "completed" } },
    createActivity(materialId, materialName, "http://adlnet.gov/expapi/activities/lesson"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/slide-count": slideCount,
      },
    },
    { completion: true, success: true } // result object
  );
}

/**
 * Statement saat pengguna menjawab sebuah soal.
 */
export function questionAnsweredStatement(actor: XapiActor, quizId: string, questionId: string, questionText: string, response: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.answered, display: { "en-US": "answered" } },
    createActivity(questionId, questionText, "http://adlnet.gov/expapi/activities/cmi.interaction"),
    {
      contextActivities: { parent: [{ id: quizId }] },
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { response } // result object
  );
}

/**
 * Statement saat pengguna menyelesaikan (submit) sebuah kuis.
 */
export function quizCompletedStatement(actor: XapiActor, quizId: string, quizName: string, score: number, maxScore: number, success: boolean, duration: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  const scaled = maxScore > 0 ? score / maxScore : 0;
  return baseStatement(
    actor,
    { id: XAPI_VERBS.completed, display: { "en-US": "completed" } },
    createActivity(quizId, quizName, "http://adlnet.gov/expapi/activities/assessment"),
    {
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    {
      completion: true,
      success,
      score: { raw: score, min: 0, max: maxScore, scaled },
      duration,
    } // result object
  );
}

/**
 * Statement untuk navigasi di dalam kuis (next, prev, jump).
 */
export function quizNavigatedStatement(actor: XapiActor, quizId: string, fromIndex: number, toIndex: number, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.progressed, display: { "en-US": "navigated" } }, createActivity(`${quizId}#question-${toIndex}`, `Mapsd to question ${toIndex + 1}`, "http://adlnet.gov/expapi/activities/navigation"), {
    contextActivities: { parent: [{ id: quizId }] },
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      "https://sekti.app/xapi/extensions/from-index": fromIndex,
      "https://sekti.app/xapi/extensions/to-index": toIndex,
    },
  });
}

/**
 * Statement saat pengguna memulai proses pengumpulan tugas (submit).
 */
export function taskSubmissionInitiatedStatement(actor: XapiActor, taskId: string, taskName: string, projectId: string, submissionUrl: string | null, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(actor, { id: XAPI_VERBS.initialized, display: { "en-US": "initiated" } }, createActivity(taskId, taskName, "http://adlnet.gov/expapi/activities/assignment"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      "https://sekti.app/xapi/extensions/projectId": projectId,
      "https://sekti.app/xapi/extensions/submissionUrl": submissionUrl,
    },
  });
}

/**
 * Statement saat pengguna berhasil mengumpulkan tugas.
 */
export function taskSubmittedStatement(actor: XapiActor, taskId: string, taskName: string, submission: any, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.completed, display: { "en-US": "submitted" } },
    createActivity(taskId, taskName, "http://adlnet.gov/expapi/activities/assignment"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/projectId": submission?.projectId,
        "https://sekti.app/xapi/extensions/submissionUrl": submission?.submissionUrl,
        "https://sekti.app/xapi/extensions/submissionId": submission?.id,
      },
    },
    { completion: true, success: true, score: { raw: submission?.grade } }
  );
}

/**
 * Statement saat pengguna gagal mengumpulkan tugas.
 */
export function taskSubmissionFailedStatement(actor: XapiActor, taskId: string, taskName: string, error: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.failed, display: { "en-US": "failed" } },
    createActivity(taskId, taskName, "http://adlnet.gov/expapi/activities/assignment"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/errorMessage": error.substring(0, 255),
      },
    },
    { completion: true, success: false }
  );
}

/**
 * Statement saat pengguna memilih atau menghapus sebuah file.
 */
export function fileSelectedStatement(actor: XapiActor, feedbackId: string, fileInfo: { name: string; size: number; type: string } | null, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  const activityName = fileInfo ? `Pilih File: ${fileInfo.name}` : "Hapus Pilihan File";
  return baseStatement(actor, { id: XAPI_VERBS.interacted, display: { "en-US": "selected" } }, createActivity(`${feedbackId}#screenshot-input`, activityName, "http://adlnet.gov/expapi/activities/interaction"), {
    extensions: {
      ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
      ...(fileInfo && { "https://sekti.app/xapi/extensions/file-details": fileInfo }),
    },
  });
}

/**
 * Statement saat pengguna berhasil mengirimkan feedback.
 */
export function feedbackSubmittedStatement(actor: XapiActor, feedbackId: string, weekKey: string, fileInfo: { name: string; size: number; type: string }, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.completed, display: { "en-US": "submitted" } },
    createActivity(feedbackId, `Feedback Submitted for Week ${weekKey}`, "http://adlnet.gov/expapi/activities/assessment"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/week-key": weekKey,
        "https://sekti.app/xapi/extensions/file-details": fileInfo,
      },
    },
    { completion: true, success: true } // result
  );
}

/**
 * Statement saat pengguna gagal mengirimkan feedback.
 */
export function feedbackFailedStatement(actor: XapiActor, feedbackId: string, weekKey: string, error: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.failed, display: { "en-US": "failed" } },
    createActivity(feedbackId, `Feedback Submission Failed for Week ${weekKey}`, "http://adlnet.gov/expapi/activities/assessment"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/week-key": weekKey,
        "https://sekti.app/xapi/extensions/error-message": error,
      },
    },
    { completion: true, success: false } // result
  );
}

/**
 * Statement untuk saat sebuah project workspace DIBUAT.
 */
export function workspaceCreatedStatement(
  actor: XapiActor,
  projectId: string,
  projectTitle: string,
  // --- PERUBAHAN DI SINI: Tambahkan parameter 'createdData' ---
  createdData: { title: string; description: string },
  sessionId?: string
): Omit<XapiStatement, "id" | "timestamp"> {
  // Gabungkan data menjadi satu string untuk 'response'
  const responseText = `Title: ${createdData.title} | Description: ${createdData.description}`;

  return baseStatement(
    actor,
    { id: XAPI_VERBS.created, display: { "en-US": "created" } },
    createActivity(projectId, projectTitle, "http://adlnet.gov/expapi/activities/module"),
    { extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } },
    // --- PERUBAHAN DI SINI: Tambahkan 'response' ke result object ---
    {
      success: true,
      completion: true,
      response: responseText.substring(0, 500), // Batasi panjang string
    } // result
  );
}

/**
 * Statement untuk saat sebuah project workspace DIPERBARUI.
 */
export function workspaceUpdatedStatement(
  actor: XapiActor,
  projectId: string,
  projectTitle: string,
  // --- PERUBAHAN DI SINI: Tambahkan parameter 'updatedData' ---
  updatedData: { title: string; description: string },
  sessionId?: string
): Omit<XapiStatement, "id" | "timestamp"> {
  // Gabungkan data menjadi satu string untuk 'response'
  const responseText = `Title: ${updatedData.title} | Description: ${updatedData.description}`;

  return baseStatement(
    actor,
    { id: XAPI_VERBS.updated, display: { "en-US": "updated" } },
    createActivity(projectId, projectTitle, "http://adlnet.gov/expapi/activities/module"),
    { extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } },
    // --- PERUBAHAN DI SINI: Tambahkan 'response' ke result object ---
    {
      success: true,
      response: responseText.substring(0, 500), // Batasi panjang string
    } // result
  );
}

/**
 * Statement untuk saat sebuah project workspace DIHAPUS.
 */
export function workspaceDeletedStatement(
  actor: XapiActor,
  projectId: string,
  projectTitle: string,
  // --- PERUBAHAN DI SINI: Tambahkan parameter 'deletedData' ---
  deletedData: { title: string; description: string },
  sessionId?: string
): Omit<XapiStatement, "id" | "timestamp"> {
  // Gabungkan data yang dihapus menjadi satu string
  const responseText = `Title: ${deletedData.title} | Description: ${deletedData.description}`;

  return baseStatement(
    actor,
    { id: XAPI_VERBS.terminated, display: { "en-US": "deleted" } },
    createActivity(projectId, projectTitle, "http://adlnet.gov/expapi/activities/module"),
    { extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } },
    // --- PERUBAHAN DI SINI: Tambahkan 'response' ke result object ---
    {
      success: true,
      completion: true,
      response: responseText.substring(0, 500), // Batasi panjang string
    } // result
  );
}

/**
 * Statement untuk melacak perubahan pada field input.
 */
export function inputChangedStatement(actor: XapiActor, inputId: string, inputLabel: string, newValue: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.interacted, display: { "en-US": "changed" } },
    createActivity(inputId, inputLabel, "http://adlnet.gov/expapi/activities/interaction"),
    { extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } },
    { response: newValue.substring(0, 250) } // result: menyimpan nilai baru (dibatasi 250 karakter)
  );
}

/**
 * Statement for when a user runs code.
 */
export function codeExecutedStatement(actor: XapiActor, workspaceId: string, activeFile: string, success: boolean, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.executed, display: { "en-US": "executed" } },
    createActivity(`${workspaceId}/run`, `Run Code in ${activeFile}`, "http://adlnet.gov/expapi/activities/assessment"),
    {
      contextActivities: { parent: [{ id: workspaceId }] },
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { success, completion: true } // result
  );
}

/**
 * Statement for tracking detailed code changes (add/delete).
 */
export function codeChangedStatement(actor: XapiActor, workspaceId: string, fileName: string, changeType: "addition" | "deletion", changedText: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: changeType === "addition" ? XAPI_VERBS.created : XAPI_VERBS.deleted, display: { "en-US": changeType === "addition" ? "added" : "deleted" } },
    createActivity(`${workspaceId}/${fileName}#change`, `Code Change in ${fileName}`, "http://adlnet.gov/expapi/activities/interaction"),
    {
      contextActivities: { parent: [{ id: workspaceId }] },
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { response: changedText.substring(0, 500) } // result: capture the changed text
  );
}

/**
 * Statement when a user requests help from the AI.
 */
export function aiAssistRequestedStatement(actor: XapiActor, workspaceId: string, fileName: string, prompt: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.requested, display: { "en-US": "requested" } },
    createActivity(`${workspaceId}/ai-assist`, `AI Assistance for ${fileName}`, "http://adlnet.gov/expapi/activities/interaction"),
    {
      contextActivities: { parent: [{ id: workspaceId }] },
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { response: prompt.substring(0, 500) } // result: capture the user's prompt
  );
}

/**
 * Statement when the AI provides a response.
 */
export function aiAssistRespondedStatement(actor: XapiActor, workspaceId: string, success: boolean, responseLength: number, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: "http://activitystrea.ms/schema/1.0/receive", display: { "en-US": "received" } },
    createActivity(`${workspaceId}/ai-assist-response`, "AI Assistance Response", "http://adlnet.gov/expapi/activities/interaction"),
    {
      contextActivities: { parent: [{ id: workspaceId }] },
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/response-length": responseLength,
      },
    },
    { success } // result
  );
}

/**
 * Statement for when AI autocomplete is used.
 */
export function aiAutocompleteUsedStatement(actor: XapiActor, workspaceId: string, fileName: string, suggestion: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: "http://activitystrea.ms/schema/1.0/accept", display: { "en-US": "accepted" } },
    createActivity(`${workspaceId}/${fileName}#autocomplete`, `AI Autocomplete in ${fileName}`, "http://adlnet.gov/expapi/activities/interaction"),
    {
      contextActivities: { parent: [{ id: workspaceId }] },
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { response: suggestion.substring(0, 250) } // result: capture the accepted suggestion
  );
}

/**
 * Statement untuk saat profil pengguna berhasil diperbarui.
 */
export function profileUpdatedStatement(actor: XapiActor, profileId: string, updatedFields: string[], sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.updated, display: { "en-US": "updated" } },
    createActivity(`https://app.sekti.com/profile/${profileId}`, "User Profile", "http://adlnet.gov/expapi/activities/profile"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://app.sekti.com/xapi/extensions/updated-fields": updatedFields,
      },
    },
    { success: true, completion: true } // result
  );
}

export function userRegisteredStatement(actor: XapiActor, registrationId: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.registered, display: { "en-US": "registered" } },
    createActivity(registrationId, "User Registration", "http://adlnet.gov/expapi/activities/account-creation"),
    { extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) } },
    { success: true, completion: true }
  );
}

/**
 * Statement saat pengguna berhasil login.
 */
export function loggedInStatement(actor: XapiActor, loginPageUrl: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  return baseStatement(
    actor,
    { id: XAPI_VERBS.loggedIn, display: { "en-US": "logged in" } },
    createActivity(loginPageUrl, "Login Page", "http://adlnet.gov/expapi/activities/page"),
    {
      extensions: { ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }) },
    },
    { success: true, completion: true }
  );
}

/**
 * Statement saat pengguna gagal login.
 */
export function loginFailedStatement(attemptedEmail: string, loginPageUrl: string, error: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  // Untuk login gagal, kita buat 'actor' sementara menggunakan mbox (email)
  const actor: XapiActor = {
    mbox: `mailto:${attemptedEmail}`,
  };

  return baseStatement(
    actor,
    { id: XAPI_VERBS.failed, display: { "en-US": "failed" } },
    createActivity(loginPageUrl, "Login Attempt", "http://adlnet.gov/expapi/activities/assessment"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/error-message": error.substring(0, 255),
      },
    },
    { success: false, completion: false }
  );
}

// **
//  * Statement saat pengguna GAGAL mendaftar.
//  */
export function registrationFailedStatement(attemptedEmail: string, registrationPageUrl: string, error: string, sessionId?: string): Omit<XapiStatement, "id" | "timestamp"> {
  // Buat 'actor' sementara menggunakan mbox (email) yang dicoba
  const actor: XapiActor = {
    mbox: `mailto:${attemptedEmail}`,
  };

  return baseStatement(
    actor,
    { id: XAPI_VERBS.failed, display: { "en-US": "failed" } },
    createActivity(registrationPageUrl, "Registration Attempt", "http://adlnet.gov/expapi/activities/account-creation"),
    {
      extensions: {
        ...(sessionId && { [SESSION_ID_EXTENSION]: sessionId }),
        "https://sekti.app/xapi/extensions/error-message": error.substring(0, 255),
      },
    },
    { success: false, completion: false }
  );
}

// Tambahkan builder lain di sini sesuai kebutuhan (misal: quizAnswered, videoPlayed, dll.)

