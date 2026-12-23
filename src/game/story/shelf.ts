export type ModelFile = keyof typeof import("./files").models;

// The models and recordings belong to the local 16-crest game alone. The
// bundler drops this import from every other build only while the condition
// is written out here, next to it.
const files = () => import.meta.env.VITE_STARSTEP_ENTRY === "integrated"
  ? import("./files")
  : Promise.reject(new Error("The story isn't in this build"));

async function read(url: string | undefined, signal?: AbortSignal) {
  if (!url) throw new Error("Unknown story file");
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Story file request returned ${response.status}`);
  return response.arrayBuffer();
}

export const readModel = async (file: ModelFile, signal: AbortSignal) => read((await files()).models[file], signal);
/** `name` is a line's `audio`, such as "pell/start-1.mp3". */
export const readClip = async (name: string) => read((await files()).voices["./voices/" + name], AbortSignal.timeout?.(8000));
