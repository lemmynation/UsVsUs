/**
 * On a slow phone the form shows up before its JavaScript runs, and people start
 * typing straight away. React doesn't see those keystrokes, so the field shows a
 * nickname while the form's state is still empty (and "Create" stays disabled).
 * Call this once after mount to pick up whatever was already typed.
 */
export function takeTypedValue(id: string, set: (value: string) => void): boolean {
  const el = document.getElementById(id);
  if (el instanceof HTMLInputElement && el.value) {
    set(el.value);
    return true;
  }
  return false;
}

/** The nickname this phone used last, kept only in this browser (never sent anywhere else). */
const NICKNAME_KEY = "uvu:nickname";

/** Prefills the nickname field: what was typed before the code loaded wins, then the last one used. */
export function prefillNickname(set: (value: string) => void): void {
  if (takeTypedValue("nickname", set)) return;
  try {
    const last = window.localStorage.getItem(NICKNAME_KEY);
    if (last) set(last);
  } catch {
    // Storage blocked (private mode): just start empty.
  }
}

export function rememberNickname(nickname: string): void {
  try {
    window.localStorage.setItem(NICKNAME_KEY, nickname.trim());
  } catch {
    // Storage blocked: nothing to remember.
  }
}
