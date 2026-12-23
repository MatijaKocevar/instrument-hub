import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactElement,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

import {
  AB_BUTTON,
  AB_BUTTON_ACTIVE,
  AB_BUTTON_DANGER,
  AB_BUTTON_GHOST,
  AB_ICON_BUTTON,
  AB_INPUT,
  AB_PANEL_HEADER,
  AB_SELECT,
  cx,
} from "./styles";

type ButtonVariant = "default" | "active" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  default: AB_BUTTON,
  active: `${AB_BUTTON} ${AB_BUTTON_ACTIVE}`,
  ghost: `${AB_BUTTON} ${AB_BUTTON_GHOST}`,
  danger: `${AB_BUTTON} ${AB_BUTTON_DANGER}`,
};

export interface AbButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly help?: string | undefined;
  readonly compact?: boolean;
}

export function AbButton({
  variant = "default",
  help,
  compact = false,
  className,
  type = "button",
  ...props
}: AbButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={cx(
        BUTTON_VARIANTS[variant],
        compact && "h-[18px] px-[4px]",
        className,
      )}
      {...(help !== undefined ? { "data-help": help, title: help } : {})}
      {...props}
    />
  );
}

export interface AbIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly label: string;
  readonly help?: string | undefined;
  readonly active?: boolean;
}

export function AbIconButton({
  label,
  help,
  active = false,
  className,
  children,
  type = "button",
  ...props
}: AbIconButtonProps): ReactElement {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        AB_ICON_BUTTON,
        active && `${AB_BUTTON_ACTIVE} !border-[#c57d1c]`,
        className,
      )}
      {...(help !== undefined ? { "data-help": help, title: help } : {})}
      {...props}
    >
      {children}
    </button>
  );
}

export function AbInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>): ReactElement {
  return <input className={cx(AB_INPUT, className)} {...props} />;
}

export function AbSelect({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>): ReactElement {
  return (
    <select className={cx(AB_SELECT, className)} {...props}>
      {children}
    </select>
  );
}

export function AbPanelHeader({
  title,
  meta,
  actions,
  className,
}: {
  readonly title: ReactNode;
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
  readonly className?: string | undefined;
}): ReactElement {
  return (
    <div className={cx(AB_PANEL_HEADER, className)}>
      <div className="flex min-w-0 items-center gap-[6px]">
        <span className="truncate text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--ab-text)]">
          {title}
        </span>
        {meta !== undefined ? (
          <span className="truncate text-[9px] text-[var(--ab-dim)]">
            {meta}
          </span>
        ) : null}
      </div>
      {actions !== undefined ? (
        <div className="flex flex-none items-center gap-[3px]">{actions}</div>
      ) : null}
    </div>
  );
}

export function AbSection({
  title,
  meta,
  actions,
  children,
  className,
}: {
  readonly title: ReactNode;
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}): ReactElement {
  return (
    <section
      className={cx(
        "flex min-w-0 flex-col border border-[var(--ab-line)] bg-[var(--ab-row)]",
        className,
      )}
    >
      <AbPanelHeader title={title} meta={meta} actions={actions} />
      {children}
    </section>
  );
}

export function AbBadge({
  tone = "neutral",
  children,
  className,
}: {
  readonly tone?: "neutral" | "orange" | "green" | "red" | "blue";
  readonly children: ReactNode;
  readonly className?: string | undefined;
}): ReactElement {
  const tones = {
    neutral:
      "border-[var(--ab-line-soft)] bg-[var(--ab-stage)] text-[var(--ab-muted)]",
    orange: "border-[#8a5a18] bg-[#3a2a15] text-[var(--ab-orange-bright)]",
    green: "border-[#3d6a3d] bg-[#1e3022] text-[var(--ih-success)]",
    red: "border-[#6a3333] bg-[#3a1f1f] text-[var(--ab-red)]",
    blue: "border-[#34508c] bg-[#1f2b45] text-[#9ab8ff]",
  } as const;

  return (
    <span
      className={cx(
        "inline-flex h-[16px] flex-none items-center border px-[4px] text-[9px] font-bold uppercase leading-none tracking-[0.04em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
