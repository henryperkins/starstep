import type { ComponentProps } from "react";
import { useId } from "react";
import { UNCONFIRMED_SAVE, type pendingCrests } from "@/game/hud-model";
import { requestRetrySave } from "@/game/bridge";

type Props = ComponentProps<"button"> & { action: string; tone?: "primary" | "secondary" | "light" };

export function MenuAction({ action, tone = "secondary", className = "", ...props }: Props) {
  const tones = {
    primary: "bg-keep-coral-deep text-keep-paper",
    secondary: "bg-keep-ink/10 text-keep-ink",
    light: "bg-keep-paper text-keep-ink",
  };
  return (
    <button
      type="button"
      data-pause-action={action}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl px-3 py-2 font-semibold disabled:opacity-60 ${tones[tone]} ${className}`}
      {...props}
    />
  );
}

export function SaveNotice({ message, id, pending }: {
  message: string; id?: string; pending?: ReturnType<typeof pendingCrests>;
}) {
  const summary = useId();
  const uncertain = pending?.label === UNCONFIRMED_SAVE;
  if (pending) return (
    <div data-pending-crests className="mt-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-current px-3 py-2 text-left text-sm leading-tight">
      <p id={summary} className="min-w-0">
        <strong className="block">{pending.short} · {pending.label}</strong>
        {uncertain ? message : pending.saved === 1 ? pending.safe + " is saved." :
          pending.saved ? pending.saved + " crests saved." : "No crests confirmed as saved."}
        <span className="sr-only"> {!uncertain && message} Pending crests include {pending.names}.</span>
      </p>
      <MenuAction action="retry-save" aria-describedby={summary} tone="light" className="shrink-0 border border-keep-ink" onClick={requestRetrySave}>
        Retry save
      </MenuAction>
    </div>
  );
  return (
    <div className="mt-3 rounded-xl border border-current p-3 text-sm">
      <p id={id}>{message}</p>
      <MenuAction action="retry-save" tone="light" className="mt-2 border border-keep-ink" onClick={requestRetrySave}>
        Retry save
      </MenuAction>
    </div>
  );
}
