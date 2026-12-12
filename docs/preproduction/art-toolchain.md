# STARSTEP art software

The [Pip reference](specimens/pip-craft/README.md) comes from a [Three.js mesh generator](specimens/pip-craft/sculpt.mjs) and a [painted texture generator](specimens/pip-craft/atlas.mjs). Blender imports the resulting GLB for studio renders and export checks. The game uses Three.js to display assets under its own lighting.

## Tools and versions

These versions were verified on Windows x64 on December 12, 2026, with STARSTEP at `43d3315`.

| Software                                             | Version            | Use in STARSTEP                                                                                                                                       |
| ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Blender](https://www.blender.org/releases/4-5/)     | 4.5.17 LTS         | Model editing, UV mapping, texture painting, rigging and Cycles rendering.                                                                            |
| Blender Python and glTF I/O                          | 3.11.15 and 4.5.51 | Bundled with Blender. Run the [portrait script](specimens/pip-craft/portrait.py) and import or export GLB files.                                      |
| [glTF Transform CLI](https://gltf-transform.dev/cli) | 4.5.1              | Inspect meshes, materials and textures. Test optimizations on copies.                                                                                 |
| Khronos glTF Validator (`gltf-validator`)            | 2.0.0-dev.3.10     | Check glTF structure and report errors, warnings and informational findings.                                                                          |
| `jpeg-js`                                            | 0.4.4              | Decode embedded JPEG textures for the [offline asset checks](../../scripts/stage7-assets/README.md).                                                  |
| Three.js                                             | 0.187.0            | Build the reference mesh and render the game and material studies.                                                                                    |
| Playwright                                           | 1.64.0             | Drive Chromium for [reference captures](specimens/pip-craft/capture.mjs) and [paired material comparisons](../../scripts/stage7-materials/README.md). |

The local checks used Node.js 24.15.0 and npm 11.13.0. Follow the [Node.js 22 instructions](../../README.md#local-alpha-verification-no-hosted-ci) for formal alpha verification.

## Windows setup

The verified workstation uses the Blender Windows x64 ZIP under `%LOCALAPPDATA%\Programs\Blender Foundation\blender-4.5.17-windows-x64`. Open **Blender 4.5 LTS** from Start or use `blender` in PowerShell. The local launcher is `%USERPROFILE%\.local\bin\blender.cmd`. On another workstation, put the folder containing `blender.exe` on the user PATH.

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

Expect one material, 10,376 triangles and a 600 × 720 draft portrait. The validator flags the 896 × 896 JPEG dimensions as informational. For the full 1,200 × 1,440 render on the tested NVIDIA workstation, replace `--draft` with `--cycles-device CUDA`.

## What the installation test showed

Cycles rendered Pip on a GeForce GTX 1070 with driver 560.94. The original and the Blender re-export passed the pinned Khronos validator with zero errors and warnings. The embedded JPEG stayed byte-identical.

The original GLB was 333,756 bytes. The Blender export grew to 356,236 bytes, and `gltf-transform weld` reduced it to 355,788 bytes. Both test exports exceeded the [350,000-byte hero limit](stage7/handoff.md). Keep them separate from the accepted reference. A studio render does not establish in-game performance or production approval.
