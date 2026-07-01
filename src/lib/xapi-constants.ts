// src/lib/xapi-constants.ts

export const SESSION_ID_EXTENSION = "https://app.example.com/xapi/ext/session_id";
export const LOCAL_TIMESTAMP_EXTENSION = "https://app.example.com/xapi/ext/localTimestamp";

// TAMBAHKAN BARIS DI BAWAH INI
export const DEFAULT_LANG = "id-ID";

// Anda bisa meletakkan semua verb di sini juga agar terpusat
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
  created: "http://adlnet.gov/expapi/verbs/created",
  updated: "http://adlnet.gov/expapi/verbs/updated",
  deleted: "http://adlnet.gov/expapi/verbs/deleted",
  terminated: "http://adlnet.gov/expapi/verbs/terminated",
  executed: "http://adlnet.gov/expapi/verbs/executed",
  requested: "http://id.tincanapi.com/verb/requested",
  registered: "http://adlnet.gov/expapi/verbs/registered",
} as const;

