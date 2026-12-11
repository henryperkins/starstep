import type { ComponentProps } from "react";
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

export function SaveNotice({ message, id }: { message: string; id?: string }) {
  return (
    <div className="mt-3 rounded-xl border border-current p-3 text-sm">
      <p id={id}>{message}</p>
      <MenuAction action="retry-save" tone="light" className="mt-2 border border-keep-ink" onClick={requestRetrySave}>
        Retry save
      </MenuAction>
    </div>
  );
}
