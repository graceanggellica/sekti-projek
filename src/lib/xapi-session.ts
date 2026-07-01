const SESSION_STORAGE_KEY = "__xapi_session_v1__";
const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const safeParse = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const generateUuid = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback RFC4122 v4-ish
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const storeSession = (sessionId, userId) => {
  try {
    const payload = JSON.stringify({ sessionId, userId: userId ?? null, createdAt: Date.now() });
    window.localStorage.setItem(SESSION_STORAGE_KEY, payload);
  } catch {}
};

const readSession = () => {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  const parsed = safeParse(raw);
  if (!parsed || typeof parsed.sessionId !== "string") return null;
  if (!uuidRegex.test(parsed.sessionId)) return null;
  return parsed;
};

export function ensureXapiSessionId(userId) {
  if (typeof window === "undefined") return undefined;
  const current = readSession();
  if (current && (!userId || current.userId === userId)) {
    return current.sessionId;
  }
  const sessionId = generateUuid();
  storeSession(sessionId, userId ?? null);
  return sessionId;
}

export function getCurrentXapiSessionId() {
  const current = readSession();
  return current?.sessionId;
}

export function clearXapiSessionId() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

