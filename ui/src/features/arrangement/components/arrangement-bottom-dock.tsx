import type { ReactElement, ReactNode } from "react";

export type ArrangementBottomTab = "instrument" | "editor";

interface ArrangementBottomDockProps {
  readonly tab: ArrangementBottomTab;
  readonly onTabChange: (tab: ArrangementBottomTab) => void;
  readonly editorAvailable: boolean;
  readonly editorLabel: string;
  readonly instrument: ReactNode;
  readonly editor: ReactNode;
}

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
    <div
      className="flex flex-[0_0_360px] h-[360px] min-h-[360px] max-h-[360px] flex-col min-w-[0] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-shadow)] max-[900px]:flex-none max-[900px]:overflow-visible stage__instrument arrangement-dock"
      data-testid="arrangement-bottom-dock"
      data-active-tab={activeTab}
    >
      <div className="flex flex-none items-center justify-between gap-[8px] h-[30px] px-[8px] [border-bottom:1px_solid_var(--ih-border)] [background:var(--ih-panel-gradient)] arrangement-dock__bar">
        <span className="overflow-hidden text-[var(--ih-muted)] text-[11px] text-ellipsis whitespace-nowrap arrangement-dock__context">
          {activeTab === "editor" ? editorLabel : "Instrument & inserts"}
        </span>
        <div
          className="flex flex-none items-center gap-[2px] p-[2px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-inset)] arrangement-dock__tabs"
          role="tablist"
          aria-label="Bottom panel views"
        >
          <button
            type="button"
            className={`min-h-[24px] px-[8px] [border:1px_solid_transparent] rounded-[3px] [font:inherit] text-[11px] font-semibold cursor-pointer [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] ${activeTab === "instrument" ? "[border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)]" : "[background:transparent] text-[var(--ih-muted)] [&:hover]:text-[var(--ih-text-bright)]"}`}
            role="tab"
            aria-selected={activeTab === "instrument"}
            aria-controls="arrangement-dock-panel"
            data-testid="arrangement-dock-tab-instrument"
            onClick={() => {
              onTabChange("instrument");
            }}
          >
            Instrument
          </button>
          <button
            type="button"
            className={`min-h-[24px] px-[8px] [border:1px_solid_transparent] rounded-[3px] [font:inherit] text-[11px] font-semibold cursor-pointer [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:cursor-default [&:disabled]:opacity-[0.4] ${activeTab === "editor" ? "[border-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)]" : "[background:transparent] text-[var(--ih-muted)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)]"}`}
            role="tab"
            aria-selected={activeTab === "editor"}
            aria-controls="arrangement-dock-panel"
            data-testid="arrangement-dock-tab-editor"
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
    </div>
  );
}
