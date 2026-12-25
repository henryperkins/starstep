import { browserStorage, type StorageAccess } from "@/game/save";

// Who has said what, and the letters nobody has read yet. It sits beside the
// save, which rejects any field it does not know. Losing it only means somebody
// says hello again, or an unread letter doesn't come back.
export const STORY_KEY = "starstep-story-v1";
/** Read letters also live here, so an older tab that rewrites the story record cannot hide them. */
export const STORY_READ_KEY = "starstep-story-read-v1";

/** Talks Pip has heard, crests whose letter is still unread, and letters that have been read. */
type Kept = { heard: string[]; unread: string[]; read: string[] };
const names = (list: unknown) => Array.isArray(list) ? list.filter(id => typeof id === "string") : [];

function read(storage: StorageAccess): Kept {
  try {
    const found: unknown = JSON.parse(storage()?.getItem(STORY_KEY) ?? "null");
    const { v, heard, unread, read: seen } = (found ?? {}) as { v?: unknown; heard?: unknown; unread?: unknown; read?: unknown };
    if (v === 1) return { heard: names(heard), unread: names(unread), read: names(seen) };
  } catch {
    // Damaged or blocked.
  }
  return { heard: [], unread: [], read: [] };
}

function write(storage: StorageAccess, { heard, unread, read: seen }: Kept) {
  try {
    storage()?.setItem(STORY_KEY, JSON.stringify({
      v: 1, heard, unread: unread.length ? unread : undefined, read: seen.length ? seen : undefined,
    }));
  } catch {
    // Blocked or full. This visit still remembers.
  }
}

function storedRead(storage: StorageAccess) {
  try {
    const found: unknown = JSON.parse(storage()?.getItem(STORY_READ_KEY) ?? "null");
    return names(found);
  } catch {
    return [];
  }
}

function writeRead(storage: StorageAccess, seen: string[]) {
  try {
    storage()?.setItem(STORY_READ_KEY, JSON.stringify(seen));
  } catch {
    // Blocked or full. This visit still remembers.
  }
}

/** Letters closed during this visit, kept even when storage refuses the write. */
const sessionRead = new Set<string>();

export function openRecord(storage: StorageAccess = browserStorage) {
  const heard = new Set(read(storage).heard);
  return {
    heard: heard as ReadonlySet<string>,
    hear(id: string) {
      heard.add(id);
      // Another tab may have heard somebody, or read a letter, since this one opened.
      const now = read(storage);
      write(storage, { ...now, heard: [...new Set([...now.heard, ...heard])] });
    },
  };
}

/** Keeps a crest's letter for the next visit, in case the page closes before it has been read. */
export function keepLetter(crest: string, unread: boolean, storage: StorageAccess = browserStorage) {
  const now = read(storage), others = now.unread.filter(id => id !== crest);
  const kept = [...new Set([...now.read, ...storedRead(storage)])];
  const seen = unread ? kept.filter(id => id !== crest) : [...new Set([...kept, crest])];
  if (storage === browserStorage) {
    if (unread) sessionRead.delete(crest);
    else sessionRead.add(crest);
  }
  write(storage, { ...now, unread: unread ? [...others, crest] : others, read: seen });
  writeRead(storage, seen);
}

export const unreadLetters = (storage: StorageAccess = browserStorage) => read(storage).unread;
/** Letters that have been closed, so they can be opened again. */
export function readLetters(storage: StorageAccess = browserStorage) {
  const stored = [...new Set([...read(storage).read, ...storedRead(storage)])];
  return storage === browserStorage ? [...new Set([...stored, ...sessionRead])] : stored;
}
