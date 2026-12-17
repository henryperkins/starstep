import type { StorageAccess } from "./save";

export const GRAPHICS_KEY = "starstep-graphics-v1";
export const presets = ["performance", "balanced", "high"] as const;
export type Preset = typeof presets[number];
export const presetNames = { performance: "Performance", balanced: "Balanced", high: "High" };
export type GraphicsIssue = "unavailable" | "invalid" | "newer" | null;
export type Preference = { preset: Preset; issue: GraphicsIssue };

/** Shared by the legacy graphics record and Save V2 when there is no stored choice. */
export function defaultGraphicsPreset(): Preset {
  // Match the device token, not "CPU iPhone OS" in an iPod user agent.
  if (typeof navigator !== "undefined" &&
      (navigator.platform === "iPhone" || /\(iPhone\b/i.test(navigator.userAgent))) {
    return "high";
  }
  try {
    return import.meta.env.VITE_STARSTEP_GRAPHICS_DEFAULT === "high" ? "high" : "balanced";
  } catch {
    return "balanced";
  }
}

export function readGraphics(storage: StorageAccess, initial: Preset = "balanced"): Preference {
  let raw: string | null | undefined;
  try {
    raw = storage()?.getItem(GRAPHICS_KEY);
  } catch { /* A blocked storage getter can throw before getItem. */ }
  if (raw === undefined) return { preset: initial, issue: "unavailable" };
  if (raw === null) return { preset: initial, issue: null };
  try {
    const value = JSON.parse(raw);
    if (typeof value?.v === "number" && value.v > 1) return { preset: "balanced", issue: "newer" };
    const preset = presets.find((key) => key === value?.preset);
    if (value?.v === 1 && preset) return { preset, issue: null };
  } catch { /* Leave the original alone until the player makes a choice. */ }
  return { preset: initial, issue: "invalid" };
}

export function saveGraphics(storage: StorageAccess, preset: Preset, initial?: Preset): Preference {
  const previous = readGraphics(storage, initial);
  if (previous.issue === "newer" || previous.issue === "unavailable") return previous;
  try {
    const port = storage();
    const raw = JSON.stringify({ v: 1, preset });
    port?.setItem(GRAPHICS_KEY, raw);
    if (port?.getItem(GRAPHICS_KEY) === raw) return { preset, issue: null };
  } catch { /* Keep showing the last stored choice. */ }
  return { preset: previous.preset, issue: "unavailable" };
}

export type GraphicsDevice = {
  mobile: boolean;
  dpr: number;
  maxAnisotropy: number;
  maxTextureSize: number;
  maxWidth: number;
  maxHeight: number;
};

export function smoothing(preset: Preset, mobile: boolean) {
  return !mobile && preset !== "performance";
}

export function resolveGraphics(preset: Preset, device: GraphicsDevice, width: number, height: number) {
  const { mobile, maxTextureSize, maxAnisotropy } = device;
  const dpr = Number.isFinite(device.dpr) && device.dpr > 0 ? device.dpr : 1;
  const balanced = Math.min(dpr, mobile ? 1.35 : 1.7);
  // Keep the extra desktop pixels within a 4K frame where possible.
  // A large or high-density screen should retain at least Balanced detail.
  const budgetRatio = Math.sqrt((3840 * 2160) / Math.max(1, width * height));
  const high = mobile ? Math.min(dpr, 1.6) : Math.max(balanced, Math.min(2, budgetRatio));
  const limit = Math.min(device.maxWidth / Math.max(1, width), device.maxHeight / Math.max(1, height));
  const fallback = preset === "high" && limit < Math.min(high, Math.max(1.25, balanced));
  const effective = fallback ? "balanced" : preset;
  const quality = effective === "high";
  const fast = effective === "performance";
  const ratio = fast ? Math.min(dpr, 1) : quality ? high : balanced;
  const shadowSize = (mobile ? 1024 : 2048) / (fast ? 2 : 1);
  const filtering = fast ? 2 : quality ? 8 : 4;
  return {
    effective,
    limited: fallback || limit < ratio || maxTextureSize < shadowSize || maxAnisotropy < filtering,
    ratio: Math.min(limit, ratio),
    smoothing: smoothing(effective, mobile),
    shadowSize: Math.min(maxTextureSize, shadowSize),
    filtering: Math.max(1, Math.min(maxAnisotropy, filtering)),
    stabilize: quality,
    contacts: quality,
  };
}

export type GraphicsPlan = ReturnType<typeof resolveGraphics>;

export function graphicsDisplay(state: {
  preference: Preference;
  requested: Preset;
  active: Preset;
  limited: boolean;
  safeBoot: boolean;
}) {
  const pending = !state.preference.issue && state.preference.preset !== state.requested && state.preference.preset !== state.active;
  const fallback = state.preference.preset === state.requested && state.active !== state.requested;
  const locked = state.preference.issue === "unavailable" || state.preference.issue === "newer";
  const note = state.preference.issue === "unavailable" ? "Graphics settings can’t be changed because this browser blocks storage."
    : state.preference.issue === "newer" ? "This device has a newer graphics setting. It was left untouched."
    : state.preference.issue === "invalid" ? `Using ${presetNames[state.active]} until you choose a new setting.`
    : state.safeBoot ? `Started in ${presetNames[state.active]} for this session.`
    : null;
  return {
    pending,
    fallback,
    locked,
    limited: state.limited && !fallback,
    next: pending ? state.preference.preset : null,
    note,
    warning: fallback
      ? `${presetNames[state.requested]} is limited on this device · using ${presetNames[state.active]}.`
      : state.limited ? "This device limits some graphics options." : null,
  };
}

/** Keep the chosen materials and context for the run; resizing only changes pixels and limits. */
export function resizeGraphics(plan: GraphicsPlan, device: GraphicsDevice, width: number, height: number): GraphicsPlan {
  const next = resolveGraphics(plan.effective, device, width, height);
  return { ...plan, ratio: next.ratio, limited: next.limited || next.effective !== plan.effective };
}

export function contextViewport(gl: { readonly VIEWPORT: number; getParameter(pname: number): unknown }): number[] {
  try {
    const value = gl.getParameter(gl.VIEWPORT);
    return value && typeof (value as ArrayLike<number>).length === "number" ? Array.from(value as ArrayLike<number>) : [];
  } catch {
    return [];
  }
}

export const sunOffset = { x: 16, y: 26, z: 10 };
export const shadowSpan = 36;
const { x, y, z } = sunOffset;
const horizontal = Math.hypot(x, z);
const length = Math.hypot(horizontal, y);
const right = { x: z / horizontal, z: -x / horizontal };
const up = { x: right.z * y / length, y: horizontal / length, z: -right.x * y / length };

/** Project onto the shadow camera's right/up axes. Rounding world X/Z
 * would still let the rotated, pitched projection crawl across the ground. */
export function placeShadow(target: { x: number; y: number; z: number }, focus: { x: number; z: number }, size: number) {
  const step = shadowSpan / size;
  const u = focus.x * right.x + focus.z * right.z;
  const v = focus.x * up.x + focus.z * up.z;
  const du = Math.round(u / step) * step - u;
  const dv = Math.round(v / step) * step - v;
  target.x = focus.x + du * right.x + dv * up.x;
  target.y = dv * up.y;
  target.z = focus.z + du * right.z + dv * up.z;
}
