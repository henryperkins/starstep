import { Check } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { requestCameraMode, requestUpdatePrefs } from "@/game/bridge";
import { bindingLabel, BINDINGS, type BindingAction, type InputDevice } from "@/game/input";
import { STATUS_LABEL, buildJournal } from "@/game/journal";
import { lessonText } from "@/game/lessons";
import { effectiveReducedMotion, PREF_RANGES } from "@/game/prefs";
import { createSliderCommit } from "@/game/settings-commit";
import { useHud, type Hud } from "@/game/store";
import { MenuAction } from "@/components/game/menu-action";
import { TouchIcon } from "@/components/game/touch-icon";

const devices: readonly InputDevice[] = ["key", "pad", "touch"];
const actionNames: Record<BindingAction, string> = {
  jump: "Jump", crouch: "Crouch / pound", attack: "Dive / attack",
  interact: "Interact", pause: "Pause", camReset: "Reset camera",
};

export function ControlsPanel() {
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>In menus, use the D-pad to move or scroll, the south button to select and the east button to go back.</p>
      <dl className="space-y-1">
        {devices.map((device, i) => (
          <div key={device}>
            <dt className="inline font-semibold">{["Keyboard", "Controller", "Touch"][i]}: </dt>
            <dd className="inline">{lessonText("move-look", device)}</dd>
          </div>
        ))}
      </dl>
      <p>Hold a direction to keep running straight while you look around. Change direction to steer from the new view.</p>
      <table className="w-full table-fixed text-left">
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col" className="w-1/5">Keys</th>
            <th scope="col" className="w-1/5">Pad</th>
            <th scope="col">Touch</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(BINDINGS) as BindingAction[]).map((action) => (
            <tr key={action} className="border-t border-keep-ink/25">
              <th scope="row" className="py-2 pr-2 font-medium">{actionNames[action]}</th>
              {devices.map((device) => (
                <td key={device} className="py-2">
                  {device === "touch" && <TouchIcon name={action} />}
                  {bindingLabel(action, device)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function JournalPanel({ hud }: { hud: Hud }) {
  return (
    <div className="mt-3 space-y-4">
      {buildJournal(hud).map((course) => (
        <section key={course.courseId} className="grid gap-2 rounded-2xl border border-keep-ink/30 p-3 md:grid-cols-[9rem_minmax(0,1fr)]">
          <div>
            <h3 className="font-display text-xl leading-tight">{course.name}</h3>
            <p className="text-sm font-semibold text-keep-teal">
              {course.locked ? `Locked · needs ${course.need} ${course.need === 1 ? "crest" : "crests"}` : course.active ? "Current course" : "Open"}
            </p>
          </div>
          <ul className="divide-y divide-keep-ink/25">
            {course.rows.map((row) => (
              <li key={row.id} data-crest-id={row.id} className="py-2 first:pt-0 last:pb-0">
                <div className="flex gap-2">
                  <span aria-hidden className="text-keep-bronze">{row.status === "saved" ? "★" : row.status === "pending" ? "◐" : "☆"}</span>
                  <div className="min-w-0">
                    <p className="font-semibold">{row.name}</p>
                    <p className="text-xs text-keep-muted">{row.category} · {STATUS_LABEL[row.status]}</p>
                    {row.hint && <p className="mt-1 text-sm">{row.hint}</p>}
                    {row.runReds && <p className="mt-1 text-sm font-semibold text-keep-coral-deep">{row.runReds}</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SettingsSlider({ setting, label, value }: {
  setting: keyof typeof PREF_RANGES; label: string; value: number;
}) {
  const dragging = useRef(false);
  const [draft, setDraft] = useState<number | null>(null);
  const writer = useMemo(() => createSliderCommit((next) => {
    if (useHud.getState().prefs[setting] !== next) requestUpdatePrefs({ [setting]: next });
  }), [setting]);
  const finish = () => {
    dragging.current = false;
    writer.finish();
    setDraft(null);
  };
  const shown = draft ?? value;
  const description = setting === "volume" ? `${Math.round(shown * 100)}%` : `${shown.toFixed(1)}×`;
  return (
    <div className="rounded-xl border border-keep-ink/30 px-3 pt-2">
      <label className="flex items-center justify-between font-semibold" htmlFor={`prefs-${setting}`}>
        <span>{label}</span><span aria-hidden>{description}</span>
      </label>
      <input
        id={`prefs-${setting}`}
        data-pause-action={setting}
        type="range"
        {...PREF_RANGES[setting]}
        className="block h-11 w-full cursor-pointer touch-none accent-keep-teal"
        value={shown}
        aria-valuetext={description}
        onPointerDown={() => { dragging.current = true; }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onBlur={finish}
        onInput={(event) => {
          const next = event.currentTarget.valueAsNumber;
          if (dragging.current) setDraft(next);
          writer.input(next, dragging.current);
        }}
      />
    </div>
  );
}

export function SettingsPanel({ hud }: { hud: Hud }) {
  const reduced = effectiveReducedMotion(hud.prefs, hud.systemReducedMotion);
  const smart = hud.cameraMode === "smart";
  return (
    <div className="-mx-1 -mb-1 mt-3 grid min-h-0 gap-3 overflow-y-auto overscroll-contain px-1 pb-1 @lg:mt-2 @lg:grid-cols-2 @lg:gap-x-5 @lg:gap-y-2">
      <fieldset className="min-w-0 @lg:row-span-2" aria-describedby="camera-help">
        <legend className="font-semibold">Camera <span className="ml-1 text-sm font-normal">This session only</span></legend>
        <div className="mt-1 grid grid-cols-2 gap-2 @lg:grid-cols-1" data-menu-row>
          <MenuAction action="camera-smart" aria-pressed={smart} disabled={reduced}
            tone={smart ? "primary" : "secondary"} onClick={() => requestCameraMode("smart")}>
            {smart && <Check aria-hidden className="size-4 shrink-0" />} Smart Follow
          </MenuAction>
          <MenuAction action="camera-free" aria-pressed={!smart}
            tone={!smart ? "primary" : "secondary"} onClick={() => requestCameraMode("free")}>
            {!smart && <Check aria-hidden className="size-4 shrink-0" />} Free Camera
          </MenuAction>
        </div>
        <p id="camera-help" className="mt-1.5 text-sm" aria-live="polite">
          {hud.systemReducedMotion ? <><span>Your device already asks for reduced motion.</span> Free Camera stays on.</>
            : reduced ? "Reduced motion keeps Free Camera on." : smart
            ? "The view turns behind Pip on a steady run. Look around at any time."
            : "You control the view. Reset to look over Pip’s shoulder."}
        </p>
      </fieldset>
      <SettingsSlider setting="volume" label="Volume" value={hud.prefs.volume} />
      <SettingsSlider setting="sensitivity" label="Camera sensitivity" value={hud.prefs.sensitivity} />
      <MenuAction action="reduce-motion" className="col-span-full w-full justify-between" role="switch" aria-checked={hud.prefs.reducedMotion}
        onClick={() => requestUpdatePrefs({ reducedMotion: !hud.prefs.reducedMotion })}>
        Reduced motion <span aria-hidden>{hud.prefs.reducedMotion ? "On" : "Off"}</span>
      </MenuAction>
      {hud.prefsWarning && <p role="status" className="col-span-full rounded-xl border border-keep-ink p-3 text-sm">
        {hud.prefsWarning} Changes apply for this session only.
      </p>}
    </div>
  );
}
