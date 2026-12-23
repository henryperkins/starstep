import pell from "./models/pell.glb?url";
import desk from "./models/pell-desk.glb?url";

// Reached only through `shelf.ts`. A build that imports this ships every file it names.
export const models = { "pell": pell, "pell-desk": desk } as const;
export const voices = import.meta.glob<string>("./voices/**/*.mp3", { eager: true, query: "?url", import: "default" });
