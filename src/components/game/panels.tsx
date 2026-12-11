import { useMemo, useRef, useState } from "react";
import { requestUpdatePrefs } from "@/game/bridge";
import { bindingLabel, BINDINGS, type BindingAction, type InputDevice } from "@/game/input";
import { STATUS_LABEL, buildJournal } from "@/game/journal";
import { lessonText } from "@/game/lessons";
import { PREF_RANGES } from "@/game/prefs";
import { createSliderCommit } from "@/game/settings-commit";
import { useHud, type Hud } from "@/game/store";
import { MenuAction } from "@/components/game/menu-action";

const devices: readonly InputDevice[] = ["key", "pad", "touch"];
const actionNames: Record<BindingAction, string> = {
  jump: "Jump", crouch: "Crouch / pound", attack: "Dive / attack",
  interact: "Interact", pause: "Pause", camReset: "Reset camera",
};

export function ControlsPanel() {
  return (
    <div className="mt-3 space-y-3 text-sm">
      <p>Move and look with the controls for your device. In menus, use the controller's south button to select and east button to go back.</p>
      <dl className="space-y-1">
        {devices.map((device, i) => (
          <div key={device}>
            <dt className="inline font-semibold">{["Keyboard", "Controller", "Touch"][i]}: </dt>
            <dd className="inline">{lessonText("move-look", device)}</dd>
          </div>
        ))}
      </dl>
      <table className="w-full table-fixed text-left">
        <thead><tr><th scope="col">Action</th><th scope="col">Keys</th><th scope="col">Pad</th><th scope="col">Touch</th></tr></thead>
        <tbody>
          {(Object.keys(BINDINGS) as BindingAction[]).map((action) => (
            <tr key={action} className="border-t border-keep-ink/25">
              <th scope="row" className="py-2 pr-2 font-medium">{actionNames[action]}</th>
              {devices.map((device) => <td key={device} className="py-2">{bindingLabel(action, device)}</td>)}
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
  return (
    <div className="mt-3 space-y-3">
      <SettingsSlider setting="volume" label="Volume" value={hud.prefs.volume} />
      <SettingsSlider setting="sensitivity" label="Camera sensitivity" value={hud.prefs.sensitivity} />
      <MenuAction action="reduce-motion" className="w-full justify-between" role="switch" aria-checked={hud.prefs.reducedMotion}
        onClick={() => requestUpdatePrefs({ reducedMotion: !hud.prefs.reducedMotion })}>
        Reduced motion <span aria-hidden>{hud.prefs.reducedMotion ? "On" : "Off"}</span>
      </MenuAction>
      {hud.systemReducedMotion && <p className="text-sm">Your device already asks for reduced motion.</p>}
      {hud.prefsWarning && <p role="status" className="rounded-xl border border-keep-ink p-3 text-sm">
        {hud.prefsWarning} Changes apply for this session only.
      </p>}
    </div>
  );
}
