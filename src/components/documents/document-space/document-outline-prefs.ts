export const OUTLINE_PREF_KEY = "tb-document-outline-open";

export function readOutlinePreference(): boolean {
  try {
    return localStorage.getItem(OUTLINE_PREF_KEY) === "true";
  } catch {
    return false;
  }
}
