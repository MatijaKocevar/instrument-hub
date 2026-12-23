import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function DeviceCardSkeleton(): ReactElement {
  return (
    <div className="flex min-h-[34px] shrink-0 items-center justify-between gap-[8px] border border-[var(--ab-line)] border-l-[3px] border-l-transparent bg-[var(--ab-deep)] px-[8px] py-[4px] text-[var(--ab-text)] pointer-events-none audio-settings__device-card audio-settings__device-card--skeleton">
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <Skeleton width="64%" height="0.65rem" radius="0" />
        <Skeleton width="42%" height="0.5rem" radius="0" />
      </div>
      <Skeleton width="3rem" height="0.55rem" radius="0" />
    </div>
  );
}

function ChannelMapSkeleton({ title }: { title: string }): ReactElement {
  return (
    <fieldset className="m-0 min-w-0 border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[6px_8px_8px] [&_legend]:p-[0_4px] [&_legend]:text-[9px] [&_legend]:font-bold [&_legend]:uppercase [&_legend]:tracking-[0.08em] [&_legend]:text-[var(--ab-muted)] audio-settings__channels">
      <legend>{title}</legend>
      <div className="mt-[4px] grid gap-[1px] audio-settings__channel-list">
        {[0, 1, 2].map((index) => (
          <div
            className="flex min-h-[24px] items-center gap-[6px] px-[2px] audio-settings__skeleton-channel"
            key={index}
          >
            <Skeleton width="0.9rem" height="0.9rem" radius="0" />
            <Skeleton width="40%" height="0.55rem" radius="0" />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function AudioSettingsSkeleton(): ReactElement {
  return (
    <section
      className="flex min-w-0 flex-col gap-[8px] bg-[var(--ab-row)] p-0 text-[var(--ab-text)] audio-settings"
      aria-label="Audio settings"
      aria-busy="true"
      data-testid="audio-settings"
    >
      <header className="flex flex-wrap items-center justify-between gap-[6px_8px] border-b border-[var(--ab-line)] pb-[6px] audio-settings__header">
        <div>
          <p className="m-0 mb-[1px] text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--ab-muted)] audio-settings__eyebrow">
            Engine
          </p>
          <h2 className="m-0 text-[13px] font-bold leading-[1.2] text-[var(--ab-text-bright)] audio-settings__title">
            Audio settings
          </h2>
        </div>
        <Skeleton width="6rem" height="20px" radius="0" />
      </header>

      <section
        className="flex min-w-0 flex-col gap-[6px] border border-[var(--ab-line)] bg-[var(--ab-row)] p-[8px] audio-settings__picker audio-settings__panel audio-settings__panel--devices"
        aria-label="Output device"
        aria-hidden="true"
      >
        <header className="flex flex-wrap items-center justify-between gap-[6px] audio-settings__picker-head">
          <h3 className="m-0 text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ab-muted)] audio-settings__picker-title">
            Device
          </h3>
          <Skeleton width="4.5rem" height="22px" radius="0" />
        </header>

        <div className="grid grid-cols-[repeat(auto-fit,_minmax(12rem,_1fr))] gap-[2px] [.audio-settings__panel--devices_&]:flex [.audio-settings__panel--devices_&]:flex-col [.audio-settings__panel--devices_&]:gap-[2px] audio-settings__device-grid">
          {[0, 1, 2].map((index) => (
            <DeviceCardSkeleton key={index} />
          ))}
        </div>
      </section>

      <div
        className="grid grid-cols-[repeat(auto-fit,_minmax(10.5rem,_1fr))] gap-[8px] audio-settings__controls"
        aria-hidden="true"
      >
        {[0, 1, 2].map((index) => (
          <div
            className="flex min-w-0 flex-col gap-[3px] audio-settings__skeleton-control"
            key={index}
          >
            <Skeleton width="45%" height="0.5rem" radius="0" />
            <Skeleton width="100%" height="22px" radius="0" />
          </div>
        ))}
      </div>

      <div
        className="grid grid-cols-[repeat(auto-fit,_minmax(13rem,_1fr))] gap-[8px] audio-settings__maps"
        aria-hidden="true"
      >
        <ChannelMapSkeleton title="Input map" />
        <ChannelMapSkeleton title="Output map" />
      </div>

      <div
        className="grid grid-cols-[minmax(10rem,_1fr)_minmax(6rem,_auto)_minmax(10rem,_1fr)] items-stretch gap-[6px] max-[720px]:grid-cols-[1fr] audio-settings__readout"
        aria-hidden="true"
      >
        <div className="flex flex-col justify-center gap-[3px] border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[6px] audio-settings__skeleton-readout">
          <Skeleton width="3rem" height="0.5rem" radius="0" />
          <Skeleton width="2.5rem" height="0.75rem" radius="0" />
        </div>
        <div className="flex flex-col justify-center gap-[3px] border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[6px] audio-settings__skeleton-readout">
          <Skeleton width="2rem" height="0.5rem" radius="0" />
          <Skeleton width="1.8rem" height="0.9rem" radius="0" />
        </div>
        <div className="flex flex-col justify-center gap-[3px] border border-[var(--ab-line)] bg-[var(--ab-deep)] p-[6px] audio-settings__skeleton-readout">
          <Skeleton width="4rem" height="0.5rem" radius="0" />
          <Skeleton width="100%" height="22px" radius="0" />
        </div>
      </div>

      <p
        className="absolute m-[-1px] h-[1px] w-[1px] overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,_0,_0,_0)] loading-sr-only"
        role="status"
        data-testid="audio-settings-loading"
      >
        Waiting for the audio device…
      </p>
    </section>
  );
}
