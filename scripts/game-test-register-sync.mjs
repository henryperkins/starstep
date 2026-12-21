import { registerHooks } from "node:module";
import { cacheTypes, load } from "./game-test-cache.mjs";
import { resolve } from "./game-test-hook.mjs";

// Avoid starting a separate loader thread for every game test file.
registerHooks(cacheTypes ? { resolve, load } : { resolve });
