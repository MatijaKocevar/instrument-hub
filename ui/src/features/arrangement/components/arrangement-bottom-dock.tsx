import type { ReactElement, ReactNode } from "react";

import { DetailDock } from "../../../ui";

export type ArrangementBottomTab = "instrument" | "editor";

interface ArrangementBottomDockProps {
  readonly tab: ArrangementBottomTab;
  readonly onTabChange: (tab: ArrangementBottomTab) => void;
  readonly editorAvailable: boolean;
  readonly editorLabel: string;
  readonly instrument: ReactNode;
  readonly editor: ReactNode;
}

const TAB_BASE =
  "inline-flex h-[20px] items-center border-0 border-b-2 border-transparent bg-transparent px-[8px] text-[10px] font-semibold leading-none text-[var(--ab-muted)] hover:text-[var(--ab-text-bright)] focus-visible:outline-1 focus-visible:outline-[var(--ab-orange)] disabled:cursor-default disabled:opacity-40";

const TAB_ACTIVE = "border-[var(--ab-orange)] text-[var(--ab-text-bright)]";

export function ArrangementBottomDock({
  tab,
  onTabChange,
  editorAvailable,
  editorLabel,
  instrument,
  editor,
}: ArrangementBottomDockProps): ReactElement {
  const activeTab: ArrangementBottomTab =
    tab === "editor" && editorAvailable ? "editor" : "instrument";

  return (
    <DetailDock
      route="arrangement"
      testId="arrangement-bottom-dock"
      activeTab={activeTab}
      className="stage__instrument arrangement-dock"
    >
      <div className="flex flex-none items-center justify-between gap-[8px] h-[22px] px-[6px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] arrangement-dock__bar">
        <span
          className="overflow-hidden text-[var(--ab-muted)] text-[9px] font-bold uppercase tracking-[0.06em] text-ellipsis whitespace-nowrap arrangement-dock__context"
          title={activeTab === "editor" ? editorLabel : "Instrument & inserts"}
        >
          {activeTab === "editor" ? editorLabel : "Instrument & inserts"}
        </span>
        <div
          className="flex h-[22px] flex-none items-center gap-[1px] arrangement-dock__tabs"
          role="tablist"
          aria-label="Bottom panel views"
        >
          <button
            type="button"
            className={`${TAB_BASE}${activeTab === "instrument" ? ` ${TAB_ACTIVE}` : ""}`}
            role="tab"
            aria-selected={activeTab === "instrument"}
            aria-controls="arrangement-dock-panel"
            data-testid="arrangement-dock-tab-instrument"
            data-help="Show the selected track's instrument, effects and recording controls."
            onClick={() => {
              onTabChange("instrument");
            }}
          >
            Instrument
          </button>
          <button
            type="button"
            className={`${TAB_BASE}${activeTab === "editor" ? ` ${TAB_ACTIVE}` : ""}`}
            role="tab"
            aria-selected={activeTab === "editor"}
            aria-controls="arrangement-dock-panel"
            data-testid="arrangement-dock-tab-editor"
            data-help={
              editorAvailable
                ? "Edit the selected clip's notes or waveform."
                : "Select a single clip to edit it."
            }
            disabled={!editorAvailable}
            title={
              editorAvailable
                ? "Edit the selected clip"
                : "Select a single clip to edit it"
            }
            onClick={() => {
              if (editorAvailable) onTabChange("editor");
            }}
          >
            Clip Editor
          </button>
        </div>
      </div>
      <div
        id="arrangement-dock-panel"
        className="flex flex-auto flex-col min-w-[0] min-h-[0] overflow-hidden arrangement-dock__panel"
        role="tabpanel"
        data-testid="arrangement-dock-panel"
      >
        {activeTab === "editor" && editorAvailable ? editor : instrument}
      </div>
    </DetailDock>
  );
}
