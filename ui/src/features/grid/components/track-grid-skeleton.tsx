import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

const TRACK_COLUMNS = 8;

function TrackColumnSkeleton({ index }: { index: number }): ReactElement {
  return (
    <section
      className="[&.master-track]:flex-[0_0_168px] [&.master-track]:w-[168px] [&.master-track]:min-h-[0] max-[1100px]:[&.master-track]:basis-[150px] max-[1100px]:[&.master-track]:w-[150px] max-[900px]:[&.master-track]:basis-[132px] max-[900px]:[&.master-track]:w-[132px] grid grid-rows-[minmax(72px,_auto)_minmax(48px,_auto)_minmax(48px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] [transition:border-color_100ms_linear] max-[900px]:[scroll-snap-align:start] pointer-coarse:grid-rows-[minmax(104px,_auto)_minmax(52px,_auto)_minmax(52px,_auto)_minmax(44px,_auto)_minmax(0,_1fr)] motion-reduce:[transition:none] motion-reduce:animate-none [.stage\_\_mixer_&]:grid-rows-[minmax(52px,_auto)_minmax(38px,_auto)_minmax(38px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] track-grid__column pointer-events-none track-grid__column--skeleton"
      data-track-index={index}
      aria-hidden="true"
    >
      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--track">
        <div className="flex w-[100%] flex-col gap-[var(--ih-space-1)] p-[8px_6px] track-grid__skeleton-track">
          <Skeleton width="30%" height="0.55rem" />
          <Skeleton width="82%" height="0.9rem" />
          <Skeleton width="46%" height="0.55rem" />
        </div>
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--fx flex items-center p-[6px] track-grid__skeleton-cell">
        <Skeleton width="58%" height="0.8rem" />
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--fx flex items-center p-[6px] track-grid__skeleton-cell">
        <Skeleton width="58%" height="0.8rem" />
      </div>

      <div className="flex flex-col gap-[2px] p-[4px_6px] [border-top:1px_solid_var(--ih-border)] [background:var(--ih-panel-deep)] track-grid__channel">
        <Skeleton width="100%" height="0.55rem" />
        <Skeleton width="100%" height="0.4rem" />
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--volume flex items-center justify-center p-[8px_6px] track-grid__skeleton-volume">
        <Skeleton width="68%" height="2.6rem" radius="999px" />
      </div>
    </section>
  );
}

export function MasterTrackSkeleton(): ReactElement {
  return (
    <section
      className="[&.master-track]:flex-[0_0_168px] [&.master-track]:w-[168px] [&.master-track]:min-h-[0] max-[1100px]:[&.master-track]:basis-[150px] max-[1100px]:[&.master-track]:w-[150px] max-[900px]:[&.master-track]:basis-[132px] max-[900px]:[&.master-track]:w-[132px] grid grid-rows-[minmax(72px,_auto)_minmax(48px,_auto)_minmax(48px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] min-w-[0] min-h-[0] h-[100%] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] [transition:border-color_100ms_linear] max-[900px]:[scroll-snap-align:start] pointer-coarse:grid-rows-[minmax(104px,_auto)_minmax(52px,_auto)_minmax(52px,_auto)_minmax(44px,_auto)_minmax(0,_1fr)] motion-reduce:[transition:none] motion-reduce:animate-none [.stage\_\_mixer_&]:grid-rows-[minmax(52px,_auto)_minmax(38px,_auto)_minmax(38px,_auto)_minmax(40px,_auto)_minmax(0,_1fr)] track-grid__column master-track master-track--skeleton"
      aria-hidden="true"
    >
      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--track">
        <div className="flex w-[100%] flex-col gap-[var(--ih-space-1)] p-[8px_6px] track-grid__skeleton-track">
          <Skeleton width="38%" height="0.55rem" />
          <Skeleton width="72%" height="0.9rem" />
          <Skeleton width="52%" height="0.55rem" />
        </div>
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--fx flex items-center p-[6px] track-grid__skeleton-cell">
        <Skeleton width="58%" height="0.8rem" />
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--fx flex items-center p-[6px] track-grid__skeleton-cell">
        <Skeleton width="58%" height="0.8rem" />
      </div>

      <div className="flex flex-col gap-[2px] p-[4px_6px] [border-top:1px_solid_var(--ih-border)] [background:var(--ih-panel-deep)] track-grid__channel">
        <Skeleton width="100%" height="0.55rem" />
        <Skeleton width="100%" height="0.4rem" />
      </div>

      <div className="relative flex flex-col min-w-[44px] min-h-[68px] overflow-hidden [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-panel)] text-[inherit] text-left [touch-action:manipulation] [-webkit-tap-highlight-color:transparent] select-none [transition:border-color_80ms_linear,_background-color_80ms_linear] [&:hover]:[border-color:var(--ih-border-strong)] [&:active]:[background:var(--ih-panel-raised)] [&:focus-within]:[outline:2px_solid_var(--ih-accent)] [&:focus-within]:-outline-offset-[2px] pointer-coarse:min-h-[76px] motion-reduce:[transition:none] [.track-grid\_\_column_&]:min-h-[0] [.track-grid\_\_column_&]:[border:0] [.track-grid\_\_column_&]:rounded-[0] [.track-grid\_\_column_&]:[background:transparent] [.track-grid\_\_column_&:hover]:[border-color:transparent] [.track-grid\_\_column_&:active]:[background:transparent] [.track-grid\_\_column_.grid\_\_cell_+&:not(.track-grid\_\_cell--volume)]:[border-top:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--track]:min-h-[72px] [&.track-grid\_\_cell--track]:overflow-hidden [&.track-grid\_\_cell--track]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx]:[background:var(--ih-panel-deep)] [&.track-grid\_\_cell--fx]:[border-bottom:1px_solid_var(--ih-border)] [&.track-grid\_\_cell--fx:not(.track-grid\_\_cell--assigned)]:[background:var(--ih-fx-idle)] [&.track-grid\_\_cell--assigned]:[background:var(--ih-fx-assigned)] [&.track-grid\_\_cell--enabled]:[background:var(--ih-fx-enabled)] [&.track-grid\_\_fx-toggle--bypassed]:[background:var(--ih-warning-soft)] pointer-coarse:[&.track-grid\_\_cell--track]:min-h-[104px] [.stage\_\_mixer_&.track-grid\_\_cell--track]:min-h-[52px] grid__cell track-grid__cell--volume flex items-center justify-center p-[8px_6px] track-grid__skeleton-volume">
        <Skeleton width="68%" height="2.6rem" radius="999px" />
      </div>
    </section>
  );
}

export function TrackGridSkeleton(): ReactElement {
  return (
    <div
      className="overflow-x-auto pb-[1px] [overscroll-behavior-x:contain] [scrollbar-width:thin] [-webkit-overflow-scrolling:touch] [.grid\_\_stage_>&]:flex-auto [.grid\_\_stage_>&]:min-w-[0] [.grid\_\_stage_>&]:h-[100%] [.app[data-route=grid]_&]:min-h-[0] [.app[data-route=grid]_&]:flex-auto [.app[data-route=grid]_&]:overflow-auto max-[900px]:[.app[data-route=grid]_&]:[scroll-snap-type:x_proximity] [.stage\_\_mixer_&]:flex-auto [.stage\_\_mixer_&]:min-w-[0] [.stage\_\_mixer_&]:overflow-auto grid__scroll"
      data-testid="grid-skeleton"
      aria-busy="true"
    >
      <div
        className="grid grid-cols-[repeat(8,_minmax(0,_1fr))] gap-[var(--ih-space-1)] min-w-[50rem] h-[100%] max-[900px]:grid-cols-[repeat(8,_minmax(8rem,_8rem))] max-[900px]:min-w-[max-content] track-grid__table track-grid__table--skeleton"
        aria-hidden="true"
      >
        {Array.from({ length: TRACK_COLUMNS }, (_, index) => (
          <TrackColumnSkeleton key={index} index={index} />
        ))}
      </div>
      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
      >
        Loading tracks…
      </p>
    </div>
  );
}
