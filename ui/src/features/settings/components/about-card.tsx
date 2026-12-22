import type { ReactElement } from "react";

import { Skeleton } from "../../loading";

function formatUptime(milliseconds: number | null): string {
  if (milliseconds === null) return "—";

  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);

    return `${String(hours)} h ${String(minutes % 60)} min`;
  }

  return minutes > 0
    ? `${String(minutes)} min ${String(seconds)} s`
    : `${String(seconds)} s`;
}

interface AboutCardProps {
  readonly application: {
    readonly name: string;
    readonly version: string;
  } | null;
  readonly schemaVersion: number | null;
  readonly uptimeMs: number | null;
  readonly loading?: boolean;
}

export function AboutCard({
  application,
  schemaVersion,
  uptimeMs,
  loading = false,
}: AboutCardProps): ReactElement {
  const version = application?.version ?? "0.1.0";

  return (
    <section
      className="flex flex-col gap-[var(--ih-space-2)] p-[var(--ih-space-3)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] settings__card"
      aria-labelledby="settings-about-title"
      data-testid="settings-about"
    >
      <header className="settings__head">
        <p className="m-[0_0_2px] text-[var(--ih-muted)] text-[12px] font-bold tracking-[0.12em] uppercase settings__eyebrow">
          About
        </p>
        <h3
          className="m-[0] text-[var(--ih-text-bright)] text-[14px] font-semibold settings__title"
          id="settings-about-title"
        >
          Instrument Hub
        </h3>
      </header>

      <dl className="grid gap-[0] m-[0] [&_div]:flex [&_div]:justify-between [&_div]:gap-[var(--ih-space-2)] [&_div]:p-[4px_0] [&_div]:[border-bottom:1px_solid_var(--ih-border)] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[13px] [&_dd]:m-[0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[13px] [&_dd]:text-right [&_dd]:[overflow-wrap:anywhere] [&_code]:text-[var(--ih-text)] [&_code]:[font-family:var(--ih-mono)] [&_code]:text-[13px] settings__meta">
        <div>
          <dt>Application</dt>
          <dd data-testid="settings-app-name">
            {loading ? (
              <Skeleton width="6rem" height="0.85rem" />
            ) : (
              (application?.name ?? "Instrument Hub")
            )}
          </dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd data-testid="settings-version">
            {loading ? (
              <Skeleton width="3rem" height="0.85rem" />
            ) : (
              `v${version}`
            )}
          </dd>
        </div>
        <div>
          <dt>State schema</dt>
          <dd data-testid="settings-schema">
            {loading ? (
              <Skeleton width="2rem" height="0.85rem" />
            ) : schemaVersion === null ? (
              "—"
            ) : (
              schemaVersion
            )}
          </dd>
        </div>
        <div>
          <dt>Uptime</dt>
          <dd data-testid="settings-uptime">
            {loading ? (
              <Skeleton width="5rem" height="0.85rem" />
            ) : (
              formatUptime(uptimeMs)
            )}
          </dd>
        </div>
      </dl>

      <p className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.45] settings__hint">
        Audio workspace for instruments, controller and set. The engine owns the
        audio path; this window only controls it.
      </p>
    </section>
  );
}
