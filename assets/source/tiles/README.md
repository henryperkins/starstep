# Opening brush exports

The live surface recipes are the original STARSTEP [Meadow materials](../../../docs/preproduction/specimens/meadow-pass/materials.mjs), [orchard atlas](../../../docs/preproduction/specimens/moss-study/atlas.mjs) and [bank and turf](../../../docs/preproduction/specimens/moss-study/landscape.mjs). Keep editing those sources under their original revision rules. Keep this export and the game fallback on the same recipes. No reference board is sampled.

The six 512 by 512 WebP files are lossless CPU renders. They replace the initial paint work only if they finish in time. Each World uses one canvas per material role. A slow request, missing file or unsupported decoder leaves the original procedural path active. A later arrival cannot replace a visible texture. M3 Before can be cold loaded with `?p5=before` for the original startup path. The in-session comparison keeps the existing textures and camera in memory.

Use agent-browser 0.45.0 and Chrome 159.0.8154.113 on Windows. Set `AGENT_BROWSER` and `CHROME_PATH` to the executable paths. From the project root, `node assets/source/tiles/export.mjs --check` draws onto an isolated blank page, compares all decoded bytes with the in-memory canvas and verifies the six WebP hashes against the working files. Use `--create` only in a fresh export tree with the six files absent. The script refuses to replace an existing export. A different browser or rasterizer may change how an individual edge is antialiased. Treat any such files as a new revision.

Credit STARSTEP for the artwork. The exporter adds no third-party artwork or sampled imagery.
