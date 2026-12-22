import type { ReactElement } from "react";

export function SettingsHeader(): ReactElement {
  return (
    <header className="max-w-[52rem] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] page__header">
      <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase page__eyebrow">
        Settings &amp; Account
      </p>
      <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold tracking-[0] page__title">
        Settings &amp; Account
      </h2>
      <p className="m-[var(--ih-space-1)_0_0] text-[var(--ih-muted)] text-[13px] page__lede">
        Pair a tablet on your local network, manage this browser's access, and
        check which engine build is running.
      </p>
    </header>
  );
}
