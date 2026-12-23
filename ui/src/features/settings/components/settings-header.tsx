import type { ReactElement } from "react";

import { AB_LABEL, cx } from "../../../ui";

export function SettingsHeader(): ReactElement {
  return (
    <header className="max-w-[52rem] border-b border-[var(--ab-line)] pb-[6px] page__header">
      <p className={cx("m-0 mb-[2px]", AB_LABEL, "page__eyebrow")}>
        Settings &amp; Account
      </p>
      <h2 className="m-0 text-[13px] font-bold leading-[1.2] tracking-[0] text-[var(--ab-text-bright)] page__title">
        Settings &amp; Account
      </h2>
      <p className="m-0 mt-[3px] text-[10px] leading-[1.4] text-[var(--ab-muted)] page__lede">
        Pair a tablet on your local network, manage this browser's access, and
        check which engine build is running.
      </p>
    </header>
  );
}
