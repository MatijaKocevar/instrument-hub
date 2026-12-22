import type { ReactElement } from "react";

import { NavLink } from "./nav-link";
import {
  AUDIO_ITEM,
  SETTINGS_ITEM,
  WORKSPACE_ITEMS,
  type ShellNavProps,
} from "../utils/navigation";

export function BottomTabs({
  route,
  navigate,
  prefetch,
}: ShellNavProps): ReactElement {
  return (
    <nav
      className="fixed right-[0] bottom-[0] left-[0] z-[5] flex gap-[2px] p-[var(--ih-space-1)_var(--ih-space-1)_calc(var(--ih-space-1)_+_env(safe-area-inset-bottom,_0px))] [border-top:1px_solid_var(--ih-border)] [background:var(--ih-shell)] shell__tabs"
      aria-label="Workspace"
      data-testid="app-bottom-tabs"
      data-collapsed="true"
    >
      {[...WORKSPACE_ITEMS, AUDIO_ITEM, SETTINGS_ITEM].map((item) => (
        <NavLink
          key={item.route}
          item={item}
          route={route}
          navigate={navigate}
          prefetch={prefetch}
          variant="tab"
        />
      ))}
    </nav>
  );
}
