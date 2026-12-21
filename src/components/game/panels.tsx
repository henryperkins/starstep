import { Check, Volume2, VolumeX } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useChange } from "@/game/comparison";
import { setChannel, testSound, useSound } from "@/game/audio";
import { requestCameraMode, requestMute, requestUpdatePrefs } from "@/game/bridge";
import { bindingLabel, BINDINGS, type BindingAction, type InputDevice } from "@/game/input";
import { STATUS_LABEL, buildJournal } from "@/game/journal";
import { lessonText } from "@/game/lessons";
import { effectiveReducedMotion, PREF_RANGES } from "@/game/prefs";
import { createSliderCommit } from "@/game/settings-commit";
import { silenceReason, type SoundMix } from "@/game/sound-mix";
import { useHud, type Hud } from "@/game/store";
import { MenuAction } from "@/components/game/menu-action";
import { TouchIcon } from "@/components/game/touch-icon";

const devices: readonly InputDevice[] = ["key", "pad", "touch"];
const actionNames: Record<BindingAction, string> = {
  jump: "Jump", crouch: "Crouch / pound", attack: "Dive / attack",
  interact: "Interact", pause: "Pause", camReset: "Reset camera",
};

export function ControlsPanel() {
  const clarifyDive = useChange("dive");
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
      <p>On touch, tap Jump to hop or hold it for height. {clarifyDive && "Run, then tap Dive. Hold Dive to crouch or pound in the air. "}Slide from Dive to Jump to long jump while running or backflip while standing still.</p>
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
                  {device === "touch" && action !== "camReset" && <TouchIcon name={action === "crouch" ? "attack" : action} />}
                  {device === "touch" && action === "attack" ? (clarifyDive ? "Run, then tap Dive" : "Tap Dive") : bindingLabel(action, device)}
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
              {course.locked ? `Locked · needs ${course.requirement}` : course.active ? "Current course" : "Open"}
            </p>
          </div>
          <ul className="divide-y divide-keep-ink/25">
            {course.rows.map((row) => (
              <li key={row.id} data-crest-id={row.id} className="py-2 first:pt-0 last:pb-0">
                <div className="flex gap-2">
                  <span aria-hidden className="text-keep-bronze">{row.status === "saved" ? "★" : row.status === "pending" ? "◐" : "☆"}</span>
                  <div className="min-w-0">
                    <p className="font-semibold">{row.name}
                      {row.suggested && <span className="ml-2 text-xs font-bold text-keep-teal">Try next</span>}
                    </p>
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
  setting: keyof typeof PREF_RANGES | keyof SoundMix; label: string; value: number;
}) {
  const dragging = useRef(false);
  const [draft, setDraft] = useState<number | null>(null);
  const writer = useMemo(() => createSliderCommit((next) => {
    if (setting === "music" || setting === "effects") {
      if (useSound.getState().mix[setting] !== next) setChannel(setting, next);
    } else if (useHud.getState().prefs[setting] !== next) requestUpdatePrefs({ [setting]: next });
  }), [setting]);
  const finish = () => {
    dragging.current = false;
    writer.finish();
    setDraft(null);
  };
  const shown = draft ?? value;
  const description = setting === "sensitivity" ? `${shown.toFixed(1)}×` : `${Math.round(shown * 100)}%`;
  return (
    <div className="setting-range">
      <label className="flex items-center justify-between font-semibold" htmlFor={`prefs-${setting}`}>
        <span>{label}</span><span className="text-keep-teal tabular-nums" aria-hidden>{description}</span>
      </label>
      <input
        id={`prefs-${setting}`}
        data-pause-action={setting}
        type="range"
        {...PREF_RANGES[setting === "sensitivity" ? "sensitivity" : "volume"]}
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

function SoundControls({ hud }: { hud: Hud }) {
  const { mix, warning, status, musicFailed } = useSound();
  const [tested, setTested] = useState(false);
  const reason = silenceReason(hud.muted, hud.prefs.volume, mix);
  const hint = reason === "muted" ? "Unmute to hear the test."
    : reason === "master" ? "Raise master volume to hear sound."
    : reason === "channels" ? "Raise music or sound effects to hear sound."
    : status === "unavailable" ? "Audio is unavailable in this browser."
    : status === "blocked" ? "Tap or press a key for sound."
    : tested ? "Listen for two notes. If silent, check your tab and audio output."
    : musicFailed ? "Music couldn’t load. Resume to try again." : null;
  return (
    <fieldset className="min-w-0">
      <legend className="font-display text-xl leading-6">Sound</legend>
      <SettingsSlider setting="volume" label="Master volume" value={hud.prefs.volume} />
      <SettingsSlider setting="music" label="Music" value={mix.music} />
      <SettingsSlider setting="effects" label="Sound effects" value={mix.effects} />
      <div className="grid grid-cols-2 gap-2" data-menu-row>
        <MenuAction action="test-sound" tone="primary" onClick={() => { testSound(); setTested(!reason); }}
          aria-describedby={hint ? "sound-help" : undefined}>
          <Volume2 className="size-4 shrink-0" aria-hidden /> Test sound
        </MenuAction>
        <MenuAction action="mute" onClick={() => { setTested(false); requestMute(); }}>
          <VolumeX className="size-4 shrink-0" aria-hidden /> {hud.muted ? "Unmute" : "Mute"}
        </MenuAction>
      </div>
      <div id="sound-help" role="status" className="text-sm leading-tight">
        {hint && <p className="mt-1.5">{hint}</p>}
        {warning && <p className="mt-1.5">{warning}</p>}
      </div>
    </fieldset>
  );
}

export function SettingsPanel({ hud, compare }: { hud: Hud; compare?: () => void }) {
  const reduced = effectiveReducedMotion(hud.prefs, hud.systemReducedMotion);
  const smart = hud.cameraMode === "smart";
  return (
    <div className="game-settings -mx-1 -mb-1 mt-3 grid min-h-0 items-start gap-4 overflow-y-auto overscroll-contain px-1 pb-1 @lg:grid-cols-2 @lg:gap-x-6">
      <fieldset className="min-w-0" aria-describedby="camera-help">
        <legend className="font-display text-xl leading-6">Camera <span className="ml-1 font-sans text-sm font-normal">This session only</span></legend>
        <div className="mt-1 grid grid-cols-2 gap-2" data-menu-row>
          <MenuAction action="camera-smart" aria-pressed={smart} disabled={reduced}
            tone={smart ? "primary" : "secondary"} onClick={() => requestCameraMode("smart")}>
            {smart && <Check aria-hidden className="size-4 shrink-0" />} Smart Follow
          </MenuAction>
          <MenuAction action="camera-free" aria-pressed={!smart}
            tone={!smart ? "primary" : "secondary"} onClick={() => requestCameraMode("free")}>
            {!smart && <Check aria-hidden className="size-4 shrink-0" />} Free Camera
          </MenuAction>
        </div>
        <p id="camera-help" className="mb-3 mt-1.5 text-sm" aria-live="polite">
          {hud.systemReducedMotion ? <><span>Your device already asks for reduced motion.</span> Free Camera stays on.</>
            : reduced ? "Reduced motion keeps Free Camera on." : smart
            ? "The view turns behind Pip on a steady run. Look around at any time."
            : "You control the view. Reset to look over Pip’s shoulder."}
        </p>
        <SettingsSlider setting="sensitivity" label="Camera sensitivity" value={hud.prefs.sensitivity} />
        <MenuAction action="reduce-motion" className="w-full justify-between" role="switch" aria-checked={hud.prefs.reducedMotion}
          onClick={() => requestUpdatePrefs({ reducedMotion: !hud.prefs.reducedMotion })}>
          Reduced motion <span aria-hidden>{hud.prefs.reducedMotion ? "On" : "Off"}</span>
        </MenuAction>
      </fieldset>
      <SoundControls hud={hud} />
      {compare && <MenuAction className="col-span-full" action="compare" onClick={compare}>Compare changes</MenuAction>}
      {hud.prefsWarning && <p role="status" className="col-span-full rounded-xl border border-keep-ink p-3 text-sm">
        {hud.prefsWarning} Changes apply for this session only.
      </p>}
    </div>
  );
}
