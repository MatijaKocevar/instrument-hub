import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
} from "react";

export interface InsertPickerOption {
  readonly value: string;
  readonly label: string;
}

export interface InsertPickerGroup {
  readonly label: string;
  readonly options: readonly InsertPickerOption[];
}

interface InsertPickerProps {
  readonly id: string;
  readonly value: string;
  readonly groups: readonly InsertPickerGroup[];
  readonly testId?: string;
  readonly labelledBy?: string;
  readonly onChange: (value: string) => void;
}

const menuMargin = 8;
const menuGap = 4;
const minimumMenuHeight = 140;

function menuPosition(trigger: HTMLButtonElement | null): CSSProperties {
  if (trigger === null) return {};

  const rect = trigger.getBoundingClientRect();
  const width = Math.max(rect.width, 220);
  const left = Math.min(
    Math.max(menuMargin, rect.left),
    Math.max(menuMargin, window.innerWidth - width - menuMargin),
  );
  const spaceBelow = window.innerHeight - rect.bottom - menuGap - menuMargin;
  const spaceAbove = rect.top - menuGap - menuMargin;
  const openAbove = spaceBelow < minimumMenuHeight && spaceAbove > spaceBelow;
  const available = openAbove ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(80, Math.min(360, available));

  return openAbove
    ? {
        left,
        width,
        bottom: window.innerHeight - rect.top + menuGap,
        maxHeight,
      }
    : { left, width, top: rect.bottom + menuGap, maxHeight };
}

export function InsertPicker({
  id,
  value,
  groups,
  testId,
  labelledBy,
  onChange,
}: InsertPickerProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({});
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = `${id}-menu`;
  const valueId = `${id}-value`;
  const options = groups.flatMap((group) => group.options);
  const selected = options.find((option) => option.value === value);

  const openMenu = (): void => {
    setPosition(menuPosition(trigger.current));
    setOpen(true);
  };

  const closeMenu = (returnFocus: boolean): void => {
    setOpen(false);

    if (returnFocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;

    const dismiss = (event: PointerEvent): void => {
      const target = event.target as Node | null;

      if (target === null) return;
      if (trigger.current?.contains(target) === true) return;
      if (menu.current?.contains(target) === true) return;

      setOpen(false);
    };

    const relocate = (): void => {
      setPosition(menuPosition(trigger.current));
    };

    const escape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") closeMenu(true);
    };

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", relocate);
    window.addEventListener("scroll", relocate, true);

    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", relocate);
      window.removeEventListener("scroll", relocate, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const current =
      menu.current?.querySelector<HTMLButtonElement>(
        '[role="option"][aria-selected="true"]',
      ) ?? menu.current?.querySelector<HTMLButtonElement>('[role="option"]');

    current?.focus();
  }, [open]);

  const moveFocus = (delta: number): void => {
    const elements = Array.from(
      menu.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ??
        [],
    );

    if (elements.length === 0) return;

    const current = elements.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const next =
      elements[(current + delta + elements.length) % elements.length];

    next?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(-1);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      menu.current
        ?.querySelector<HTMLButtonElement>('[role="option"]')
        ?.focus();
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      const elements =
        menu.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
      elements?.[elements.length - 1]?.focus();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    }
  };

  return (
    <div className="min-w-[0] instrument__insert-picker">
      <button
        ref={trigger}
        id={id}
        className="w-[100%] min-h-[44px] p-[4px_6px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] text-[var(--ih-text)] [font:inherit] text-[13px] [&:focus-visible]:[border-color:var(--ih-accent)] [.instrument\_\_add_&]:min-h-[40px] instrument__select flex items-center justify-between gap-[var(--ih-space-2)] text-left cursor-pointer instrument__picker-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-labelledby={
          labelledBy === undefined ? undefined : `${labelledBy} ${valueId}`
        }
        data-testid={testId}
        onClick={() => {
          if (open) {
            closeMenu(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openMenu();
          }
        }}
      >
        <span
          id={valueId}
          className="overflow-hidden text-ellipsis whitespace-nowrap instrument__picker-trigger-label"
        >
          {selected?.label ?? "Choose…"}
        </span>
        <span
          className="flex-none text-[var(--ih-muted)] text-[10px] leading-[1] instrument__picker-chevron"
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {open ? (
        <div
          ref={menu}
          id={menuId}
          className="fixed z-[1000] flex flex-col gap-[1px] p-[5px] overflow-y-auto [overscroll-behavior:contain] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-panel)] shadow-[var(--ih-popover-shadow)] instrument__picker-menu"
          role="listbox"
          aria-label="Insert options"
          style={position}
          onKeyDown={onMenuKeyDown}
          onBlur={(event) => {
            const next = event.relatedTarget as Node | null;

            if (next === null || menu.current?.contains(next) !== true)
              setOpen(false);
          }}
        >
          {groups.map((group) => (
            <div
              key={group.label}
              className="flex flex-col gap-[1px] [.instrument\_\_picker-group_+&]:mt-[3px] [.instrument\_\_picker-group_+&]:pt-[4px] [.instrument\_\_picker-group_+&]:[border-top:1px_solid_var(--ih-border)] instrument__picker-group"
              role="group"
              aria-label={group.label}
            >
              <div className="p-[3px_7px] text-[var(--ih-muted)] text-[11px] font-bold tracking-[0.08em] uppercase instrument__picker-group-label">
                {group.label}
              </div>
              {group.options.map((option) => {
                const isSelected = option.value === value;

                return (
                  <button
                    key={option.value}
                    className="block w-[100%] p-[6px_8px] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-text)] [font:inherit] text-[13px] text-left cursor-pointer [&:hover]:[background:var(--ih-panel-raised)] [&:hover]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:-outline-offset-[2px] [&[aria-selected=true]]:[background:var(--ih-accent-soft)] [&[aria-selected=true]]:text-[var(--ih-accent-bright)] instrument__picker-option"
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-testid="fx-add-option"
                    data-value={option.value}
                    data-selected={isSelected ? "true" : "false"}
                    onClick={() => {
                      onChange(option.value);
                      closeMenu(true);
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
