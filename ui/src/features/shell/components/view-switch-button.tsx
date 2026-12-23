import { useEffect, useRef, type ReactElement } from "react";

import type { ShellRoute } from "../../../state/utils/router";

export interface ViewSwitchButtonProps {
  readonly route: ShellRoute;
  readonly navigate: (path: string) => void;
  readonly prefetch: (route: ShellRoute) => void;
}

export function ViewSwitchButton({
  route,
  navigate,
  prefetch,
}: ViewSwitchButtonProps): ReactElement {
  const button = useRef<HTMLButtonElement>(null);
  const target: ShellRoute = route === "grid" ? "arrangement" : "grid";

  useEffect(() => {
    if (document.activeElement === button.current) button.current?.blur();
  }, [route]);

  return (
    <button
      ref={button}
      type="button"
      className="flex h-[22px] flex-none items-center gap-[4px] border border-[var(--ab-line-soft)] bg-[var(--ab-row)] px-[6px] text-[11px] leading-none text-[var(--ab-text)] cursor-pointer hover:border-[var(--ab-orange)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] view-switch-button"
      title="Switch between Grid and Arrangement (Tab)"
      data-help={
        target === "grid"
          ? "Open the Session Grid, where instruments and effect chains are loaded per track."
          : "Open the Arrangement timeline to record and edit clips. Shortcut: Tab."
      }
      aria-label={
        target === "grid" ? "Switch to Grid" : "Switch to Arrangement"
      }
      data-testid="view-switch-button"
      onClick={(event) => {
        event.currentTarget.blur();
        prefetch(target);
        navigate(`/${target}`);
      }}
    >
      <span aria-hidden="true">{target === "grid" ? "⊞" : "≡"}</span>
      <span>{target === "grid" ? "Grid" : "Arrangement"}</span>
    </button>
  );
}
