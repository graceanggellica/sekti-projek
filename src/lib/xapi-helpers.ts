// xapi-helpers.ts
// Reusable xAPI helpers for Next.js/React projects.
// Design goals: (1) consistent Actor–Verb–Object, (2) precise timestamps (UTC & local),
// (3) idempotent statements with UUID v4, (4) small, composable helpers you can call anywhere.

import { LOCAL_TIMESTAMP_EXTENSION, SESSION_ID_EXTENSION } from "./xapi-constants";

// ---------- Types ----------
export type LangMap = { [lang: string]: string };

export type XapiActor = { account: { homePage: string; name: string }; mbox?: string; name?: string } | { mbox: string; name?: string };

export type XapiVerb = { id: string; display?: LangMap };

export type XapiActivity = {
  id: string;
  objectType?: "Activity";
  definition?: {
    name?: LangMap;
    description?: LangMap;
    type?: string;
    moreInfo?: string;
    extensions?: Record<string, any>;
  };
};

export type XapiResult = {
  completion?: boolean;
  success?: boolean;
  duration?: string; // ISO-8601 duration, e.g., "PT5M32.980S"
  score?: { raw?: number; min?: number; max?: number; scaled?: number };
  response?: string;
  extensions?: Record<string, any>;
};

export type XapiContext = {
  contextActivities?: {
    parent?: Array<{ id: string }>;
    grouping?: Array<{ id: string }>;
    category?: Array<{ id: string }>;
    other?: Array<{ id: string }>;
  };
  registration?: string;
  instructor?: XapiActor;
  platform?: string;
  language?: string;
  extensions?: Record<string, any>;
};

export type XapiStatement = {
  id?: string; // UUID v4 for idempotency
  actor: XapiActor;
  verb: XapiVerb;
  object: XapiActivity;
  result?: XapiResult;
  context?: XapiContext;
  timestamp: string; // ISO-8601 UTC string
};

// ---------- Config ----------
export const XAPI_VERBS = {
  loggedIn: "http://id.tincanapi.com/verb/logged-in",
  loggedOut: "http://id.tincanapi.com/verb/logged-out",
  experienced: "http://adlnet.gov/expapi/verbs/experienced",
  launched: "http://adlnet.gov/expapi/verbs/launched",
  initialized: "http://adlnet.gov/expapi/verbs/initialized",
  progressed: "http://adlnet.gov/expapi/verbs/progressed",
  interacted: "http://adlnet.gov/expapi/verbs/interacted",
  answered: "http://adlnet.gov/expapi/verbs/answered",
  completed: "http://adlnet.gov/expapi/verbs/completed",
  passed: "http://adlnet.gov/expapi/verbs/passed",
  failed: "http://adlnet.gov/expapi/verbs/failed",
  suspended: "https://w3id.org/xapi/video/verbs/suspended",
} as const;

export const DEFAULT_LANG = "id-ID";

// ---------- Time helpers ----------
export function utcIso(now: Date = new Date()): string {
  return now.toISOString(); // e.g., "2025-09-19T20:15:27.123Z"
}

export function localIsoWithOffset(now: Date = new Date()): string {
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

export function isoDurationFromMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const millis = ms % 1000;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = (s % 60) + millis / 1000;
  // Keep 3 decimals for milliseconds
  const secStr = sec.toFixed(3).replace(/\.?0+$/, millis ? undefined : "");
  return `PT${h ? h + "H" : ""}${m ? m + "M" : ""}${sec ? secStr + "S" : ""}` || "PT0S";
}

// ---------- Identity builders ----------
export function buildActorFromUser(user: { id: string; email?: string; name?: string }, homePage = "https://app.example.com"): XapiActor {
  return {
    account: { homePage, name: user.id },
    ...(user.email ? { mbox: `mailto:${user.email}` } : {}),
    ...(user.name ? { name: user.name } : {}),
  };
}

export function activity(id: string, name?: string, type?: string): XapiActivity {
  return {
    id,
    objectType: "Activity",
    definition: {
      ...(name ? { name: { [DEFAULT_LANG]: name } } : {}),
      ...(type ? { type } : {}),
    },
  };
}

// ---------- Statement builders ----------
export function baseStatement(args: { actor: XapiActor; verbId: string; object: XapiActivity; result?: XapiResult; context?: XapiContext; id?: string; now?: Date }): XapiStatement {
  const now = args.now ?? new Date();
  return {
    id: args.id, // let caller pass UUID v4 for idempotency
    actor: args.actor,
    verb: { id: args.verbId },
    object: args.object,
    result: args.result,
    context: args.context,
    timestamp: utcIso(now),
  };
}

// Convenience wrappers
export function loginStatement(actor: XapiActor, sessionId: string): XapiStatement {
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.loggedIn,
    object: activity("https://app.example.com/system", "Sistem", "http://adlnet.gov/expapi/activities/system"),
    context: { extensions: { [SESSION_ID_EXTENSION]: sessionId, [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset() } },
  });
}

export function logoutStatement(actor: XapiActor, sessionId: string): XapiStatement {
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.loggedOut,
    object: activity("https://app.example.com/system", "Sistem", "http://adlnet.gov/expapi/activities/system"),
    context: { extensions: { [SESSION_ID_EXTENSION]: sessionId, [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset() } },
  });
}

export function pageLaunchedStatement(actor: XapiActor, pageUrl: string, title?: string, parentCourseUrl?: string, sessionId?: string): XapiStatement {
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.launched,
    object: activity(pageUrl, title ?? "Halaman", "http://adlnet.gov/expapi/activities/lesson"),
    context: {
      ...(parentCourseUrl ? { contextActivities: { parent: [{ id: parentCourseUrl }] } } : {}),
      extensions: {
        ...(sessionId ? { [SESSION_ID_EXTENSION]: sessionId } : {}),
        [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
      },
    },
  });
}

export function videoProgressStatement(actor: XapiActor, videoUrl: string, seconds: number, totalSeconds?: number, sessionId?: string, windowMs: number = 10000): XapiStatement {
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.progressed,
    object: activity(videoUrl, "Video", "http://adlnet.gov/expapi/activities/video"),
    result: {
      duration: isoDurationFromMs(windowMs),
      extensions: {
        "https://w3id.org/xapi/video/extensions/time": seconds,
        ...(typeof totalSeconds === "number" ? { "https://w3id.org/xapi/video/extensions/length": totalSeconds } : {}),
      },
    },
    context: {
      extensions: {
        ...(sessionId ? { [SESSION_ID_EXTENSION]: sessionId } : {}),
        [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
      },
    },
  });
}

export function quizAnsweredStatement(actor: XapiActor, quizUrl: string, questionUrl: string, response: string, correctId: string, attemptId?: string, msSpent?: number): XapiStatement {
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.answered,
    object: {
      id: questionUrl,
      objectType: "Activity",
      definition: {
        name: { [DEFAULT_LANG]: "Jawaban Soal" },
        type: "http://adlnet.gov/expapi/activities/cmi.interaction",
        interactionType: "choice",
        correctResponsesPattern: [correctId],
      } as any,
    },
    result: {
      response,
      success: response === correctId,
      ...(msSpent ? { duration: isoDurationFromMs(msSpent) } : {}),
    },
    context: {
      contextActivities: { parent: [{ id: quizUrl }] },
      extensions: {
        ...(attemptId ? { "https://app.example.com/xapi/ext/attempt_id": attemptId } : {}),
        [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
      },
    },
  });
}

export function quizCompletedStatement(actor: XapiActor, quizUrl: string, scoreRaw: number, maxScore: number, attemptId?: string, successThresholdScaled: number = 0.7, msSpent?: number): XapiStatement {
  const scaled = maxScore > 0 ? scoreRaw / maxScore : 0;
  return baseStatement({
    actor,
    verbId: XAPI_VERBS.completed,
    object: activity(quizUrl, "Kuis", "http://adlnet.gov/expapi/activities/assessment"),
    result: {
      completion: true,
      success: scaled >= successThresholdScaled,
      score: { raw: scoreRaw, min: 0, max: maxScore, scaled },
      ...(msSpent ? { duration: isoDurationFromMs(msSpent) } : {}),
    },
    context: {
      extensions: {
        ...(attemptId ? { "https://app.example.com/xapi/ext/attempt_id": attemptId } : {}),
        [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
      },
    },
  });
}

// ---------- Transport (to your own Next.js API or Supabase Edge function) ----------
export type Transport = (statements: XapiStatement[]) => Promise<void>;

/**
 * Basic fetch transport to internal API route
 */
export function fetchTransport(apiPath = "/api/xapi"): Transport {
  return async (statements: XapiStatement[]) => {
    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statements }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`xAPI transport error: ${res.status} ${text}`);
    }
  };
}

// ---------- Client-side queue with retry (store-and-forward) ----------
type Queued = { id: string; payload: XapiStatement[]; attempts: number; nextAt: number };

const QUEUE_KEY = "__xapi_queue_v1__";

function loadQueue(): Queued[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveQueue(q: Queued[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export async function sendWithQueue(stmts: XapiStatement[], transport: Transport) {
  const batchId = crypto.randomUUID();
  const queued: Queued = { id: batchId, payload: stmts, attempts: 0, nextAt: Date.now() };
  const q = loadQueue();
  q.push(queued);
  saveQueue(q);
  await flushQueue(transport);
}

export async function flushQueue(transport: Transport) {
  let q = loadQueue();
  const now = Date.now();
  const ready = q.filter((x) => x.nextAt <= now);
  for (const item of ready) {
    try {
      // ensure every statement has an id
      const withIds = item.payload.map((s) => ({ ...s, id: s.id ?? crypto.randomUUID() }));
      await transport(withIds);
      // remove item
      q = q.filter((x) => x.id != item.id);
      saveQueue(q);
    } catch (e) {
      // exponential backoff up to ~10 minutes
      item.attempts += 1;
      const delay = Math.min(600000, Math.pow(2, item.attempts) * 1000);
      item.nextAt = Date.now() + delay;
      saveQueue(q);
      // stop processing further to avoid thundering herd
      break;
    }
  }
}

// Example usage in React component:
// const actor = buildActorFromUser({ id: userId, email, name });
// await sendWithQueue([loginStatement(actor, sessionId)], fetchTransport("/api/xapi"));

