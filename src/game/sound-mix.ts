import { PREFS_KEY } from "@/game/prefs";
import { browserStorage, type StorageAccess } from "@/game/save";

// Replays capture the exact v1 preferences shape. Channel levels only affect the output device.
export const MIX_KEY = `${PREFS_KEY}-mix`;
export type SoundMix = { music: number; effects: number };
export const DEFAULT_MIX: Readonly<SoundMix> = { music: 0.65, effects: 1 };
const warning = "Music and sound effects levels apply for this session only.";

export function silenceReason(muted: boolean, volume: number, mix: SoundMix) {
  if (muted) return "muted";
  if (!volume) return "master";
  if (!mix.music && !mix.effects) return "channels";
  return null;
}

function normalize({ music, effects }: SoundMix): SoundMix | null {
  const level = (n: number) => Math.min(1, Math.max(0, n));
  return Number.isFinite(music) && Number.isFinite(effects)
    ? { music: level(music), effects: level(effects) } : null;
}

export function loadMix(storage: StorageAccess = browserStorage): { mix: SoundMix; warning: string | null } {
  const fallback = { mix: DEFAULT_MIX, warning };
  try {
    const raw = storage()?.getItem(MIX_KEY);
    if (raw === null) return { mix: DEFAULT_MIX, warning: null };
    if (!raw) return fallback;
    const data = JSON.parse(raw);
    const mix = data?.v === 1 && normalize(data);
    return mix ? { mix, warning: null } : fallback;
  } catch {
    return fallback;
  }
}

export function saveMix(next: SoundMix, storage: StorageAccess = browserStorage): string | null {
  const mix = normalize(next);
  if (!mix) return warning;
  try {
    const port = storage();
    if (!port || loadMix(() => port).warning) return warning;
    const raw = JSON.stringify({ v: 1, ...mix });
    port.setItem(MIX_KEY, raw);
    return port.getItem(MIX_KEY) === raw ? null : warning;
  } catch {
    return warning;
  }
}
