export type Disposable = { dispose(): void };

// A geometry/material may be referenced by several meshes. Exclude resources
// owned by a longer-lived cache and dispose each owned resource at most once.
export function disposeOwned(resources: Iterable<Disposable>, retained: ReadonlySet<Disposable> = new Set()) {
  const seen = new Set<Disposable>();
  for (const resource of resources) {
    if (retained.has(resource) || seen.has(resource)) continue;
    seen.add(resource);
    resource.dispose();
  }
}
