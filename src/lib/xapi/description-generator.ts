// src/lib/xapi/description-generator.ts

import { XAPI_VERBS } from "@/lib/xapi-constants";

/**
 * Helper untuk memformat tanggal agar lebih mudah dibaca oleh manusia.
 * @param isoString String tanggal dalam format ISO.
 * @returns String tanggal yang sudah diformat (misal: 25 Sep 2025, 01:34).
 */
function formatWaktu(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Fungsi utama untuk menerjemahkan objek statement xAPI menjadi kalimat deskriptif.
 * PENTING: Fungsi ini mengharapkan objek 'statement' yang datanya sudah lengkap
 * hasil dari query Prisma dengan 'include' (user, verb, object).
 * @param statement Objek statement dari database.
 * @returns Kalimat deskripsi aktivitas.
 */
export function generateDetailedDescription(statement: any): string {
  // Pemeriksaan awal untuk memastikan data valid
  if (!statement || !statement.raw) {
    return "Data aktivitas tidak lengkap atau korup.";
  }

  const aktor = statement.user?.name || statement.raw.actor?.name || "Seseorang";
  const waktu = formatWaktu(statement.local_timestamp || statement.timestamp);

  let konteksHalaman = "";
  const parentId = statement.raw.context?.contextActivities?.parent?.[0]?.id;
  if (parentId) {
    const pageName = statement.object?.definition?.name?.["id-ID"] || statement.object?.definition?.name?.["en-US"] || parentId.split("/").filter(Boolean).pop() || "halaman aplikasi";
    konteksHalaman = ` di '${pageName}'`;
  }

  const verbId = statement.verb_id;
  const definitionName = statement.raw.object?.definition?.name || statement.object?.definition?.name || {};
  const objectName = definitionName?.["id-ID"] || definitionName?.["en-US"] || statement.raw.object?.id?.split("/").filter(Boolean).pop() || "sebuah item";

  const objectId = statement.raw.object?.id || "";

  // Pusat logika penerjemahan berdasarkan jenis kata kerja (verb)
  switch (verbId) {
    case XAPI_VERBS.loggedIn:
      return `${aktor} berhasil masuk ke sistem pada ${waktu}.`;

    case XAPI_VERBS.loggedOut:
      return `${aktor} keluar dari sistem pada ${waktu}.`;

    case XAPI_VERBS.launched:
      return `${aktor} membuka halaman '${objectName}' pada ${waktu}.`;

    case XAPI_VERBS.experienced:
      return `${aktor} meninjau '${objectName}'${konteksHalaman} pada ${waktu}.`;

    case XAPI_VERBS.initialized: {
      const activityType = statement.object?.type || "";
      if (activityType.includes("assessment")) {
        return `${aktor} memulai percobaan kuis '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      if (activityType.includes("assignment")) {
        return `${aktor} memulai proses pengumpulan tugas '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      return `${aktor} memuat materi '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.interacted: {
      if (objectName.toLowerCase().includes("mencari dengan")) {
        const keyword = objectName.split(/:\s*/)[1] || "";
        return `${aktor} melakukan pencarian untuk "${keyword}"${konteksHalaman} pada ${waktu}.`;
      }
      if (statement.raw.verb?.display?.["en-US"] === "initiated download of") {
        return `${aktor} mengunduh file '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      if (statement.result?.response) {
        return `${aktor} mengubah nilai isian '${objectName}' menjadi "${statement.result.response}"${konteksHalaman} pada ${waktu}.`;
      }
      return `${aktor} berinteraksi dengan '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.answered: {
      const jawaban = statement.result?.response;
      const answerInfo = jawaban ? ` dengan jawaban "${jawaban}"` : "";
      return `${aktor} menjawab pertanyaan '${objectName}'${answerInfo}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.updated: {
      const itemType = statement.object?.type?.includes("module") ? "proyek" : "profil";
      let details = "";
      if (statement.result?.response) {
        details = ` dengan perubahan: ${statement.result.response.replace(/\s*\|\s*/g, ", ")}`;
      }
      return `${aktor} memperbarui ${itemType} '${objectName}'${details}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.created: {
      const itemType = statement.object?.type?.includes("module") ? "proyek" : "item";
      let details = "";
      if (typeof statement.result?.response === "string") {
        const titleMatch = statement.result.response.match(/Title:\s*([^|]+)/);
        if (titleMatch && titleMatch[1].trim()) {
          details = ` dengan judul '${titleMatch[1].trim()}'`;
        }
      }
      return `${aktor} membuat ${itemType} baru${details}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.deleted: {
      const changeSnippet = typeof statement.result?.response === "string" ? statement.result.response : "";
      if (objectId.includes("#change")) {
        const sanitizedSnippet = changeSnippet.replace(/\s+/g, " ").trim();
        const snippetPreview = sanitizedSnippet ? sanitizedSnippet.slice(0, 120) + (sanitizedSnippet.length > 120 ? "..." : "") : "";
        const snippetInfo = snippetPreview ? ` (cuplikan: "${snippetPreview}")` : "";
        return `${aktor} menghapus potongan kode dari '${objectName}'${konteksHalaman} pada ${waktu}${snippetInfo}.`;
      }
      return `${aktor} menghapus '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.terminated:
      return `${aktor} menghapus proyek '${objectName}'${konteksHalaman} pada ${waktu}.`;

    case XAPI_VERBS.completed: {
      const itemType = statement.object?.type?.includes("assessment") ? "kuis" : "tugas";
      let scoreInfo = "";
      if (statement.result?.score?.raw !== undefined && statement.result?.score?.max !== undefined) {
        scoreInfo = ` dengan skor ${statement.result.score.raw}/${statement.result.score.max}`;
      }
      return `${aktor} menyelesaikan ${itemType} '${objectName}'${scoreInfo}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.passed: {
      const activityType = statement.object?.type || "";
      const itemType = activityType.includes("assessment") ? "kuis" : "tugas";
      const score = statement.result?.score;
      let scoreInfo = "";
      if (score?.raw !== undefined && score?.max !== undefined) {
        scoreInfo = ` dengan skor ${score.raw}/${score.max}`;
      } else if (score?.scaled !== undefined) {
        const scaled = Number(score.scaled);
        if (!Number.isNaN(scaled)) {
          scoreInfo = ` dengan skor ${Math.round(scaled * 100)}%`;
        }
      }
      return `${aktor} lulus ${itemType} '${objectName}'${scoreInfo}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.failed: {
      const activityType = statement.object?.type || "";
      const objectIdLower = objectId.toLowerCase();
      if (activityType.includes("assessment")) {
        return `${aktor} gagal menyelesaikan kuis '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      if (activityType.includes("account-creation")) {
        const email = statement.raw.actor?.mbox?.replace("mailto:", "") || "tidak diketahui";
        return `Seseorang dengan email ${email} gagal mendaftar pada ${waktu}.`;
      }
      if (objectIdLower.includes("login") || objectName.toLowerCase().includes("login")) {
        return `${aktor} gagal masuk ke sistem pada ${waktu}.`;
      }
      return `${aktor} gagal menyelesaikan tugas '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.suspended: {
      const activityType = statement.object?.type || "";
      if (activityType.includes("assessment")) {
        return `${aktor} menjeda pengerjaan kuis '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      return `${aktor} menjeda aktivitas '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.executed: {
      const successStatus = statement.result?.success ? "berhasil" : "gagal";
      return `${aktor} ${successStatus} menjalankan kode di file '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.requested: {
      const prompt = typeof statement.result?.response === "string" ? statement.result.response : "";
      const cleanedPrompt = prompt.replace(/\s+/g, " ").trim();
      const promptPreview = cleanedPrompt ? cleanedPrompt.slice(0, 120) + (cleanedPrompt.length > 120 ? "..." : "") : "";
      const promptInfo = promptPreview ? ` dengan permintaan "${promptPreview}"` : "";
      return `${aktor} mengajukan permintaan bantuan AI untuk '${objectName}'${promptInfo}${konteksHalaman} pada ${waktu}.`;
    }

    case XAPI_VERBS.registered:
      return `${aktor} berhasil mendaftar ke sistem pada ${waktu}.`;

    case XAPI_VERBS.progressed: {
      if (objectId.includes("#slide-")) {
        return `${aktor} berpindah ke '${objectName}'${konteksHalaman} pada ${waktu}.`;
      }
      if (objectId.includes("#question-")) {
        const toIndex = objectId.split("-").pop();
        const nomor = toIndex && !Number.isNaN(Number(toIndex)) ? Number(toIndex) + 1 : undefined;
        const label = nomor ? nomor.toString() : "berikutnya";
        return `${aktor} bernavigasi ke soal nomor ${label}${konteksHalaman} pada ${waktu}.`;
      }
      return `${aktor} membuat progres pada '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }

    default: {
      const verbDisplay = statement.raw.verb?.display?.["en-US"] || "melakukan aksi pada";
      return `${aktor} ${verbDisplay} '${objectName}'${konteksHalaman} pada ${waktu}.`;
    }
  }
}

