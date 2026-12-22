import type { ReactElement } from "react";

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
  const target: ShellRoute = route === "grid" ? "arrangement" : "grid";

  return (
    <button
      type="button"
      className="flex h-[24px] items-center gap-[5px] rounded-[4px] px-[8px] text-[12px] font-medium text-[var(--ih-text)] cursor-pointer [border:1px_solid_var(--ih-border)] [background:var(--ih-panel-raised)] [&:hover]:[border-color:var(--ih-accent)] [&:hover]:text-[var(--ih-text-bright)] view-switch-button"
      title="Switch between Grid and Arrangement (Tab)"
      aria-label={target === "grid" ? "Switch to Grid" : "Switch to Arrangement"}
      data-testid="view-switch-button"
      onClick={() => {
        prefetch(target);
        navigate(`/${target}`);
      }}
    >
      <span aria-hidden="true">{target === "grid" ? "⊞" : "≡"}</span>
      <span>{target === "grid" ? "Grid" : "Arrangement"}</span>
    </button>
  );
}
