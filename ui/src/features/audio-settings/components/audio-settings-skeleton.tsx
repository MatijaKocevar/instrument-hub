import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function DeviceCardSkeleton(): ReactElement {
  return (
    <div className="grid gap-[1px] min-h-[48px] shrink-0 [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[5px_8px] [background:var(--ih-panel)] text-[var(--ih-text)] [font:inherit] text-left cursor-pointer [touch-action:manipulation] [&:not(:disabled):hover]:[border-color:var(--ih-border-strong)] [&:not(:disabled):hover]:[background:var(--ih-panel-raised)] [&[aria-checked=true]]:[border-color:var(--ih-accent)] [&[aria-checked=true]]:[border-left-width:3px] [&[aria-checked=true]]:[background:var(--ih-accent-soft)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.7] [.audio-settings\_\_panel--devices_&]:flex [.audio-settings\_\_panel--devices_&]:shrink-0 [.audio-settings\_\_panel--devices_&]:items-center [.audio-settings\_\_panel--devices_&]:justify-between [.audio-settings\_\_panel--devices_&]:gap-[var(--ih-space-2)] [.audio-settings\_\_panel--devices_&]:p-[8px_10px] audio-settings__device-card pointer-events-none audio-settings__device-card--skeleton">
      <Skeleton width="64%" height="0.95rem" />
      <Skeleton width="42%" height="0.75rem" />
      <Skeleton width="3.75rem" height="1rem" radius="999px" />
    </div>
  );
}

function ChannelMapSkeleton({ title }: { title: string }): ReactElement {
  return (
    <fieldset className="m-[0] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[6px_8px_8px] [background:var(--ih-panel)] [&_legend]:p-[0_4px] [&_legend]:text-[var(--ih-text)] [&_legend]:text-[12px] [&_legend]:font-semibold audio-settings__channels">
      <legend>{title}</legend>
      <div className="grid gap-[1px] mt-[var(--ih-space-1)] audio-settings__channel-list">
        {[0, 1, 2].map((index) => (
          <div
            className="flex items-center gap-[var(--ih-space-2)] min-h-[36px] p-[0_2px] audio-settings__skeleton-channel"
            key={index}
          >
            <Skeleton width="1.1rem" height="1.1rem" radius="0.25rem" />
            <Skeleton width="40%" height="0.8rem" />
            <Skeleton width="1.5rem" height="0.7rem" />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function AudioSettingsSkeleton(): ReactElement {
  return (
    <section
      className="flex flex-col gap-[var(--ih-space-3)] p-[0] [border:0] rounded-[0] [background:transparent] text-[var(--ih-text)] audio-settings"
      aria-label="Audio settings"
      aria-busy="true"
      data-testid="audio-settings"
    >
      <header className="flex flex-wrap items-start justify-between gap-[var(--ih-space-2)] pb-[var(--ih-space-3)] [border-bottom:1px_solid_var(--ih-border)] audio-settings__header">
        <div>
          <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase audio-settings__eyebrow">
            Engine
          </p>
          <h2 className="m-[0] text-[var(--ih-text-bright)] text-[18px] font-semibold audio-settings__title">
            Audio settings
          </h2>
        </div>
        <Skeleton width="8.5rem" height="2rem" radius="999px" />
      </header>

      <section
        className="flex flex-col gap-[var(--ih-space-2)] audio-settings__picker"
        aria-label="Output device"
        aria-hidden="true"
      >
        <header className="flex flex-wrap items-center justify-end gap-[var(--ih-space-2)] audio-settings__picker-head">
          <div>
            <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase audio-settings__eyebrow">
              Output
            </p>
            <h3 className="m-[0] text-[var(--ih-text-bright)] text-[12px] font-bold tracking-[0.1em] uppercase audio-settings__picker-title">
              Device
            </h3>
          </div>
          <Skeleton width="5.5rem" height="2.5rem" radius="10px" />
        </header>

        <div className="grid grid-cols-[repeat(auto-fit,_minmax(12rem,_1fr))] gap-[var(--ih-space-1)] [.audio-settings\_\_panel--devices_&]:flex [.audio-settings\_\_panel--devices_&]:max-h-[min(52vh,_30rem)] [.audio-settings\_\_panel--devices_&]:flex-col [.audio-settings\_\_panel--devices_&]:gap-[var(--ih-space-1)] [.audio-settings\_\_panel--devices_&]:overflow-y-auto [.audio-settings\_\_panel--devices_&]:pr-[2px] audio-settings__device-grid">
          {[0, 1, 2].map((index) => (
            <DeviceCardSkeleton key={index} />
          ))}
        </div>
      </section>

      <div
        className="grid grid-cols-[repeat(auto-fit,_minmax(10.5rem,_1fr))] gap-[var(--ih-space-2)] [.audio-settings\_\_panel_&]:grid-cols-[repeat(auto-fit,_minmax(9rem,_1fr))] audio-settings__controls"
        aria-hidden="true"
      >
        {[0, 1, 2].map((index) => (
          <div
            className="flex flex-col gap-[var(--ih-space-1)] audio-settings__skeleton-control"
            key={index}
          >
            <Skeleton width="45%" height="0.7rem" />
            <Skeleton width="100%" height="2.75rem" radius="10px" />
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-[repeat(auto-fit,_minmax(13rem,_1fr))] gap-[var(--ih-space-2)] audio-settings__maps"
        aria-hidden="true"
      >
        <ChannelMapSkeleton title="Input map" />
        <ChannelMapSkeleton title="Output map" />
      </div>

      <div
        className="flex grid-cols-[minmax(14rem,_1.4fr)_minmax(7rem,_0.6fr)_minmax(_12rem,_1fr_)] gap-[var(--ih-space-2)] items-stretch max-[720px]:grid-cols-[1fr] flex-col audio-settings__readout"
        aria-hidden="true"
      >
        <div className="flex flex-col justify-center gap-[var(--ih-space-1)] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-settings__skeleton-readout">
          <Skeleton width="5rem" height="0.7rem" />
          <Skeleton width="4rem" height="1.1rem" />
        </div>
        <div className="flex flex-col justify-center gap-[var(--ih-space-1)] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-settings__skeleton-readout">
          <Skeleton width="3rem" height="0.7rem" />
          <Skeleton width="2.5rem" height="1.7rem" />
        </div>
        <div className="flex flex-col justify-center gap-[var(--ih-space-1)] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] audio-settings__skeleton-readout">
          <Skeleton width="6rem" height="0.75rem" />
          <Skeleton width="100%" height="2.75rem" radius="10px" />
        </div>
      </div>

      <p
        className="absolute w-[1px] h-[1px] p-[0] -m-[1px] overflow-hidden [clip:rect(0,_0,_0,_0)] whitespace-nowrap [border:0] loading-sr-only"
        role="status"
        data-testid="audio-settings-loading"
      >
        Waiting for the audio device…
      </p>
    </section>
  );
}
