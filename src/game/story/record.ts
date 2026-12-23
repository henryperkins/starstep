import { browserStorage, type StorageAccess } from "@/game/save";

// Who has said what. It sits beside the save, which rejects any field it does
// not know. Losing it only means somebody says hello again.
export const STORY_KEY = "starstep-story-v1";

function read(storage: StorageAccess): string[] {
  try {
    const found: unknown = JSON.parse(storage()?.getItem(STORY_KEY) ?? "null");
    const { v, heard } = (found ?? {}) as { v?: unknown; heard?: unknown };
    return v === 1 && Array.isArray(heard) ? heard.filter(id => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function openRecord(storage: StorageAccess = browserStorage) {
  const heard = new Set(read(storage));
  return {
    heard: heard as ReadonlySet<string>,
    hear(id: string) {
      heard.add(id);
      try {
        // Another tab may have heard somebody since this one opened.
        const all = new Set([...read(storage), ...heard]);
        storage()?.setItem(STORY_KEY, JSON.stringify({ v: 1, heard: [...all] }));
      } catch {
        // Blocked or full. This visit still remembers.
      }
    },
  };
}
