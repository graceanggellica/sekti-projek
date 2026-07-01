"use client";

/**
 * Store the active rating guard handler globally so any component
 * can check whether there is pending AI feedback rating.
 */
const GUARD_KEY = "__workspaceRatingGuard";

export function setRatingGuard(handler) {
  if (typeof window === "undefined") return;
  window[GUARD_KEY] = typeof handler === "function" ? handler : null;
}

export function clearRatingGuard(handler) {
  if (typeof window === "undefined") return;
  if (!handler || window[GUARD_KEY] === handler) {
    delete window[GUARD_KEY];
  }
}

/**
 * Checks whether there is an active guard. If yes, the guard will be invoked
 * with the provided action label and navigation should be cancelled.
 * Returns true when navigation is blocked.
 */
export function enforceRatingGuard(actionLabel = "") {
  if (typeof window === "undefined") return false;
  const guard = window[GUARD_KEY];
  if (typeof guard === "function") {
    guard(actionLabel);
    return true;
  }
  return false;
}

