import type { ReactElement } from "react";

import { AB_LABEL, AB_PANEL_HEADER, cx } from "../../../ui";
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

const ROW_LIST =
  "m-0 grid [&>div]:flex [&>div]:justify-between [&>div]:gap-[8px] [&>div]:border-b [&>div]:border-[var(--ab-line)] [&>div]:py-[3px] [&>div:last-child]:border-b-0 [&_dt]:text-[10px] [&_dt]:text-[var(--ab-muted)] [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-mono [&_dd]:text-[10px] [&_dd]:tabular-nums [&_dd]:text-[var(--ab-text)] [&_dd]:[overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[10px] [&_code]:text-[var(--ab-text)]";

export function AboutCard({
  application,
  schemaVersion,
  uptimeMs,
  loading = false,
}: AboutCardProps): ReactElement {
  const version = application?.version ?? "0.1.0";

  return (
    <section
      className="flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)] settings__card"
      aria-labelledby="settings-about-title"
      data-testid="settings-about"
    >
      <header className={cx(AB_PANEL_HEADER, "settings__head")}>
        <div className="flex min-w-0 items-center gap-[6px]">
          <h3
            className="m-0 truncate text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ab-text)] settings__title"
            id="settings-about-title"
          >
            Instrument Hub
          </h3>
          <span className={cx(AB_LABEL, "settings__eyebrow")}>About</span>
        </div>
      </header>

      <div className="flex flex-col gap-[6px] p-[8px]">
        <dl className={cx(ROW_LIST, "settings__meta")}>
          <div>
            <dt>Application</dt>
            <dd data-testid="settings-app-name">
              {loading ? (
                <Skeleton width="6rem" height="0.7rem" />
              ) : (
                (application?.name ?? "Instrument Hub")
              )}
            </dd>
          </div>
          <div>
            <dt>Version</dt>
            <dd data-testid="settings-version">
              {loading ? (
                <Skeleton width="3rem" height="0.7rem" />
              ) : (
                `v${version}`
              )}
            </dd>
          </div>
          <div>
            <dt>State schema</dt>
            <dd data-testid="settings-schema">
              {loading ? (
                <Skeleton width="2rem" height="0.7rem" />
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
                <Skeleton width="5rem" height="0.7rem" />
              ) : (
                formatUptime(uptimeMs)
              )}
            </dd>
          </div>
        </dl>

        <p className="m-0 text-[10px] leading-[1.4] text-[var(--ab-muted)] settings__hint">
          Audio workspace for instruments, controller and set. The engine owns
          the audio path; this window only controls it.
        </p>
      </div>
    </section>
  );
}
