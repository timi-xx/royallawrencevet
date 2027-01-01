export const ROYAL_INTRO_STORAGE_KEY = "rl_vet_royal_intro_completed";
export const ROYAL_INTRO_VERSION = "v1";
export const ROYAL_INTRO_PENDING_ATTR = "data-rl-intro";
export const ROYAL_INTRO_PENDING_VALUE = "pending";
const ROYAL_INTRO_FAILSAFE_MS = 4500;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Determines whether the homepage intro should play:
 * - Development: always plays on every homepage load.
 * - Production: plays once per browser until ROYAL_INTRO_VERSION is bumped.
 * Never depends on authentication or account state.
 */
export function shouldPlayRoyalIntro(
  isDev: boolean,
  storage: StorageLike | null
): boolean {
  if (isDev) {
    return true;
  }

  if (!storage) {
    return true;
  }

  try {
    return storage.getItem(ROYAL_INTRO_STORAGE_KEY) !== ROYAL_INTRO_VERSION;
  } catch {
    return true;
  }
}

/**
 * Stores the versioned completion flag after the intro finishes or is skipped.
 * Silently ignores storage errors (e.g. restricted private browsing).
 */
export function markRoyalIntroCompleted(storage: StorageLike | null): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(ROYAL_INTRO_STORAGE_KEY, ROYAL_INTRO_VERSION);
  } catch {
    // Ignore storage quota or access errors.
  }
}

/**
 * Removes the pre-paint homepage intro cover attribute so the underlying
 * homepage is revealed smoothly (or immediately on unmount / skip).
 */
export function clearRoyalIntroPendingAttr(): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.removeAttribute(ROYAL_INTRO_PENDING_ATTR);
}

/**
 * Builds the tiny synchronous inline script rendered ONLY in app/page.tsx.
 * Runs before the browser paints the homepage so:
 * - Development: sets data-rl-intro="pending" on every homepage load.
 * - Production first visit (no matching version flag): sets data-rl-intro="pending".
 * - Production returning visitor (matching version flag): leaves DOM untouched
 *   so the homepage paints immediately with zero blank flash.
 * A failsafe timer clears the attribute only if the client intro never mounts.
 */
export function buildRoyalIntroBootScript(isDev: boolean): string {
  const devFlag = isDev ? "true" : "false";
  const key = JSON.stringify(ROYAL_INTRO_STORAGE_KEY);
  const version = JSON.stringify(ROYAL_INTRO_VERSION);
  const attr = JSON.stringify(ROYAL_INTRO_PENDING_ATTR);
  const value = JSON.stringify(ROYAL_INTRO_PENDING_VALUE);

  return `(function(){try{var d=document.documentElement;var s=${devFlag};if(!s){try{s=window.localStorage.getItem(${key})!==${version};}catch(e){s=true;}}if(s){d.setAttribute(${attr},${value});window.__rlIntroFailsafeTimer=window.setTimeout(function(){if(!window.__rlIntroMounted){d.removeAttribute(${attr});}},${ROYAL_INTRO_FAILSAFE_MS});}else{d.removeAttribute(${attr});}}catch(e){}})();`;
}
