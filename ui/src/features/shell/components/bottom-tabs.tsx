import type { ReactElement } from "react";

import { NavLink } from "./nav-link";
import {
  SETTINGS_ITEMS,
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
      className="fixed right-0 bottom-0 left-0 z-[80] flex h-[48px] gap-0 border-t border-[var(--ab-line)] bg-[var(--ab-stage)] pb-[env(safe-area-inset-bottom)] shell__tabs"
      aria-label="Workspace"
      data-testid="app-bottom-tabs"
      data-collapsed="true"
    >
      {[...WORKSPACE_ITEMS, ...SETTINGS_ITEMS].map((item) => (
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
