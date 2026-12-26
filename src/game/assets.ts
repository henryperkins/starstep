/** Runtime-only view of the shared asset register. No authoring paths or license files. */
type Asset = Readonly<{
  id: string;
  binding: string;
  dependencies: readonly string[];
  path: string;
  url: string | null;
  bytes: number;
  sha256: string;
}>;

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function assetURL(path: string): string | null {
  if (/^public\/(?:[\w-]+\/)*[\w.-]+\.(?:glb|webp|png|svg|woff2|ogg|mp3|wav|m4a)$/.test(path))
    return path.slice("public".length);
  // Bundled assets are resolved by an explicit adapter, never a dynamic source import.
  if (/^src\/(?:[\w-]+\/)*[\w.-]+\.(?:tsx?|css|glb|webp|png|svg|woff2|ogg|mp3|wav|m4a)$/.test(path))
    return null;
  throw Error("Unsupported asset path " + path);
}

export function assetIndex(
  raw: unknown, geometry: string, required: readonly string[], external: readonly string[] = [],
): (id: string) => Asset {
  if (!record(raw) || raw.version !== 1 || raw.geometry !== geometry ||
    !/^[a-f0-9]{40}$/.test(geometry) || !Array.isArray(raw.assets)) throw Error("Invalid asset manifest");
  const entries = new Map<string, Asset>();
  const paths = new Map<string, string>();
  const sizes = new Map<string, number>();
  for (const row of raw.assets) {
    if (!record(row)) throw Error("Invalid asset");
    const { id, binding, path, dependencies, bytes, sha256 } = row;
    if (typeof id !== "string" || !required.includes(id) || entries.has(id) ||
      typeof binding !== "string" || !binding.trim() || binding === "fallback" ||
      !Array.isArray(dependencies) || !dependencies.every(d => typeof d === "string") ||
      new Set(dependencies).size !== dependencies.length || typeof path !== "string" ||
      typeof bytes !== "number" || !Number.isSafeInteger(bytes) || bytes <= 0 ||
      typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256) ||
      (paths.has(path) && paths.get(path) !== sha256) ||
      (sizes.has(sha256) && sizes.get(sha256) !== bytes)) throw Error("Invalid asset binding " + String(id));
    paths.set(path, sha256);
    sizes.set(sha256, bytes);
    entries.set(id, Object.freeze({ id, binding, path, dependencies: Object.freeze([...dependencies]),
      bytes, sha256, url: assetURL(path) }));
  }
  const lookup = (id: string) => {
    const item = entries.get(id);
    if (!item) throw Error("Missing asset " + id);
    return item;
  };
  const pending = new Set<string>(), visited = new Set<string>();
  function visit(id: string) {
    if (visited.has(id)) return;
    if (pending.has(id)) throw Error("Circular asset reference " + id);
    pending.add(id);
    for (const dependency of lookup(id).dependencies) {
      if (!external.includes(dependency)) visit(dependency);
    }
    pending.delete(id);
    visited.add(id);
  }
  required.forEach(visit);
  return lookup;
}

/** The loader reports the digest of the bytes it consumed. A fault cannot look like success. */
export async function loadAsset<T>(
  lookup: (id: string) => Asset,
  id: string,
  load: (entry: Asset) => Promise<{ value: T; sha256: string }>,
  fallback?: () => T,
) {
  const entry = lookup(id);
  try {
    const observed = await load(entry);
    if (observed.sha256 !== entry.sha256) throw Error("Asset digest mismatch " + id);
    return { status: "ready" as const, value: observed.value };
  } catch (error) {
    if (!fallback) throw error;
    return { status: "fallback" as const, error, value: fallback() };
  }
}
