export function cx(
  ...parts: ReadonlyArray<string | false | null | undefined>
): string {
  return parts.filter((part): part is string => Boolean(part)).join(" ");
}

export const AB_LABEL =
  "text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ab-muted)]";

export const AB_PANEL_HEADER =
  "flex h-[22px] flex-none items-center justify-between gap-[6px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px]";

export const AB_BUTTON =
  "inline-flex h-[22px] items-center justify-center gap-[4px] border border-[var(--ab-line)] bg-[var(--ab-row)] px-[6px] text-[11px] leading-none text-[var(--ab-text)] hover:border-[var(--ab-line-soft)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:border-[var(--ab-line)] disabled:bg-[var(--ab-stage)] disabled:text-[var(--ab-dim)] disabled:opacity-70";

export const AB_BUTTON_ACTIVE =
  "border-[#c57d1c] bg-[var(--ab-orange)] text-[#1a1a1a] hover:border-[#e08e1f] hover:bg-[var(--ab-orange-bright)] hover:text-[#1a1a1a]";

export const AB_BUTTON_GHOST =
  "border-transparent bg-transparent hover:border-transparent hover:bg-[var(--ab-hover)]";

export const AB_BUTTON_DANGER =
  "border-[#5a2525] bg-[#3a1f1f] text-[var(--ab-red)] hover:border-[#7a3333] hover:bg-[#4a2525] hover:text-[#ffb3b3]";

export const AB_ICON_BUTTON =
  "inline-flex h-[22px] w-[22px] flex-none items-center justify-center border border-transparent bg-transparent text-[12px] leading-none text-[var(--ab-muted)] hover:border-[var(--ab-line)] hover:bg-[var(--ab-hover)] hover:text-[var(--ab-text-bright)] disabled:text-[var(--ab-dim)] disabled:opacity-50";

export const AB_INPUT =
  "h-[22px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[5px] text-[11px] text-[var(--ab-text-bright)] outline-none placeholder:text-[var(--ab-dim)] focus:border-[var(--ab-orange)]";

export const AB_SELECT =
  "h-[22px] min-w-[0] border border-[var(--ab-line)] bg-[var(--ab-row)] px-[5px] pr-[16px] text-[11px] text-[var(--ab-text)] outline-none hover:bg-[var(--ab-hover)] focus:border-[var(--ab-orange)] disabled:opacity-45";

export const AB_PANEL = "border border-[var(--ab-line)] bg-[var(--ab-row)]";

export const AB_SECTION =
  "flex flex-col border-b border-[var(--ab-line)] bg-[var(--ab-row)]";
