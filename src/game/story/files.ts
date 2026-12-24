import pell from "./models/pell.glb?url";
import desk from "./models/pell-desk.glb?url";
import quince from "./models/quince.glb?url";
import handsel from "./models/handsel-winter.glb?url";
import bag from "./models/handsel-bag.glb?url";
import gran from "./models/gran.glb?url";
import orchard from "./models/gran-orchard.glb?url";
import burr from "./models/burr.glb?url";

// Reached only through `shelf.ts`. A build that imports this ships every file it names.
export const models = {
  "pell": pell, "pell-desk": desk, "quince": quince, "handsel-winter": handsel, "handsel-bag": bag,
  "gran": gran, "gran-orchard": orchard, "burr": burr,
} as const;
export const voices = import.meta.glob<string>("./voices/**/*.mp3", { eager: true, query: "?url", import: "default" });
