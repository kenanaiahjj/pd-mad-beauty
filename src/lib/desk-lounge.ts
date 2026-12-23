const KEY = "mad-beauty-calendar-lounge";

/** The lounge this device's calendar is set to, or "" for all of them. Forms start on it, and ask when there is none. */
export function deskLounge(ids: string[]) {
  try {
    const id = localStorage.getItem(KEY) ?? "";
    return ids.includes(id) ? id : "";
  } catch {
    return "";
  }
}

export function setDeskLounge(id: string) {
  try { localStorage.setItem(KEY, id); } catch { /* Private windows can refuse storage */ }
}
