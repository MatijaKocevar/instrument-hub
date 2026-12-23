import type { ReactElement, ReactNode } from "react";

import type { ShellRoute } from "../state/utils/router";
import { InfoPanel } from "./info-panel";
import { cx } from "./styles";

export const DETAIL_DOCK_HEIGHT = 300;

export function DetailDock({
  route,
  children,
  testId,
  className,
  activeTab,
}: {
  readonly route: ShellRoute;
  readonly children: ReactNode;
  readonly testId?: string | undefined;
  readonly className?: string | undefined;
  readonly activeTab?: string | undefined;
}): ReactElement {
  return (
    <div
      className={cx(
        "flex h-[300px] min-h-[300px] max-h-[300px] flex-[0_0_300px] min-w-0 overflow-hidden border-t border-[var(--ab-line)] bg-[var(--ab-row)] max-[900px]:h-auto max-[900px]:min-h-0 max-[900px]:max-h-none max-[900px]:flex-none max-[900px]:flex-col",
        className,
      )}
      data-testid={testId}
      data-detail-dock="true"
      {...(activeTab !== undefined ? { "data-active-tab": activeTab } : {})}
    >
      <div className="max-[900px]:hidden">
        <InfoPanel route={route} layout="dock" />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden max-[900px]:flex max-[900px]:flex-none max-[900px]:flex-col">
        {children}
      </div>
    </div>
  );
}
