export type ModelFile = keyof typeof import("./files").models;

const files = () => import("./files");

async function read(url: string | undefined, signal?: AbortSignal) {
  if (!url) throw new Error("Unknown story file");
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Story file request returned ${response.status}`);
  return response.arrayBuffer();
}

export const readModel = async (file: ModelFile, signal: AbortSignal) => read((await files()).models[file], signal);
/** `name` is a line's `audio`, such as "pell/start-1.mp3". */
export const readClip = async (name: string) => read((await files()).voices["./voices/" + name], AbortSignal.timeout?.(8000));
