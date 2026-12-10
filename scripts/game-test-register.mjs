import { register } from "node:module";

register(new URL("./game-test-hook.mjs", import.meta.url).href, import.meta.url);
