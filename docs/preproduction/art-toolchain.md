# STARSTEP art software

Use **Blender 5.3** for new STARSTEP art. The [Pip reference](specimens/pip-craft/README.md) comes from a [Three.js mesh generator](specimens/pip-craft/sculpt.mjs) and a [painted texture generator](specimens/pip-craft/atlas.mjs). Blender imports the GLB for studio renders and export checks. Three.js displays the assets under the game's own lighting. The [Skykeep horizon study](skykeep-opening/README.md#horizon-study) uses EEVEE to render a separate, optional background.

## Tools and versions

Blender and its bundled components were checked on Windows x64 on December 13, 2026, with the authoring changes based on `cf07bcb`. The remaining tools were recorded on December 12 at `43d3315`.

| Software                                             | Version            | Use in STARSTEP                                                                                                                                       |
| ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Blender](https://www.blender.org/releases/5-3/)     | 5.3.1              | Default for modeling, painting, GLB imports and exports, EEVEE panoramas and Cycles CPU rendering. |
| Blender Python and glTF I/O                          | 3.13.13 and 5.3.43 | Bundled with Blender 5.3.1. Run the [portrait script](specimens/pip-craft/portrait.py) and the [spring exporter](../../scripts/skykeep/basin.py). |
| [Blender LTS](https://www.blender.org/releases/4-5/) | 4.5.17             | Fallback for the GTX 1070 CUDA portrait and reproduction of older studies. |
| [glTF Transform CLI](https://gltf-transform.dev/cli) | 4.5.1              | Inspect meshes, materials and textures. Test optimizations on copies.                                                                                 |
| Khronos glTF Validator (`gltf-validator`)            | 2.0.0-dev.3.10     | Check glTF structure and report errors, warnings and informational findings.                                                                          |
| `jpeg-js`                                            | 0.4.4              | Decode embedded JPEG textures for the [offline asset checks](../../scripts/stage7-assets/README.md).                                                  |
| Three.js                                             | 0.187.0            | Build the reference mesh and render the game and material studies.                                                                                    |
| Playwright                                           | 1.64.0             | Drive Chromium for [reference captures](specimens/pip-craft/capture.mjs) and [paired material comparisons](../../scripts/stage7-materials/README.md). |

The local checks used Node.js 24.15.0 and npm 11.13.0. Follow the [Node.js 22 instructions](../../README.md#local-alpha-verification-no-hosted-ci) for formal alpha verification.

## Windows setup

On the verified workstation, `blender`, the **Blender 5.3** Start shortcut and the current user's `.blend` association point to the 5.3.1 Windows x64 installation. The two installations are side by side under `%LOCALAPPDATA%\Programs\Blender Foundation`. The launchers in `%USERPROFILE%\.local\bin` are `blender.cmd` and `blender-4.5.cmd`. The **Blender 4.5 LTS** shortcut still opens 4.5.17. On another workstation, put the directory containing the 5.3 executable on the user PATH and check `blender --version`.

On a fresh checkout, run these commands from the repository root. The first installs the CLI for the active npm environment. The two lockfiles supply the [project dependencies](../../package-lock.json) and [isolated validators](../../scripts/stage7-assets/package-lock.json). The Chromium install is only needed for browser captures.

```powershell
npm install --global --ignore-scripts '@gltf-transform/cli@4.5.1'
npm ci
npm ci --prefix scripts/stage7-assets --ignore-scripts
npx playwright install chromium
```

## Check the installation with Pip

Run from the repository root in PowerShell. The render uses a fresh temporary directory so the accepted model and review sheets stay untouched.

```powershell
blender --version
gltf-transform --version
npm ls --prefix scripts/stage7-assets --depth 0
npm run asset:check

$study = 'docs/preproduction/specimens/pip-craft'
$out = Join-Path $env:TEMP ('starstep-pip-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $out | Out-Null
Copy-Item -LiteralPath "$study/pip-craft.glb" -Destination $out
gltf-transform inspect "$out/pip-craft.glb"
gltf-transform validate "$out/pip-craft.glb"
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python "$study/portrait.py" -- "$out" --draft
Get-Item -LiteralPath "$out/Pip-portrait.png"
```

Expect one material, 10,376 triangles and a 600 × 720 draft portrait. The validator flags the 896 × 896 JPEG dimensions as informational. Omit `--draft` for a 1,200 × 1,440 Cycles CPU render.

## What the installation test showed

Blender 5.3.1 rendered both portrait sizes on the CPU and the panoramic scene in EEVEE. The GTX 1070 with driver 560.94 failed the 5.3.1 Cycles CUDA check. [Cycles requires NVIDIA driver 580 or newer](https://projects.blender.org/blender/blender/commit/8beca90f13e425fe3cdb65203fa7a8d281b402ad). The 4.5.17 CUDA draft passed using the same GLB. To repeat it, use `blender-4.5.cmd` in the portrait command and append `--cycles-device CUDA`. Keep 5.3 project files separate from older studies.

The 5.3.1 and 4.5.17 spring exports each produced the original 192,528-byte packed GLB after the packing step restored the authored role order. The unpacked files contain different exporter metadata.

### Earlier 4.5.17 export study

Cycles rendered Pip on a GeForce GTX 1070 with driver 560.94. The original and the Blender re-export passed the pinned Khronos validator with zero errors and warnings. The embedded JPEG stayed byte-identical.

The original GLB was 333,756 bytes. The Blender export grew to 356,236 bytes, and `gltf-transform weld` reduced it to 355,788 bytes. Both test exports exceeded the [350,000-byte hero limit](stage7/handoff.md). Keep them separate from the accepted reference. A studio render does not establish in-game performance or production approval.
