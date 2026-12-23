import { utilityClasses } from "../../../class-variants";
import type { ReactElement } from "react";

export interface SpinnerProps {
  readonly label?: string;
  readonly className?: string | undefined;
}

export function Spinner({
  label = "Working",
  className,
}: SpinnerProps): ReactElement {
  return (
    <span
      className={utilityClasses(
        className === undefined
          ? "loading-spinner"
          : `loading-spinner ${className}`,
      )}
      role="status"
      aria-label={label}
      data-testid="spinner"
    >
      <span
        className="block h-[12px] w-[12px] flex-none [border:2px_solid_currentColor] [border-top-color:transparent] animate-[loading-spinner-spin_0.7s_linear_infinite] motion-reduce:animate-none loading-spinner__ring"
        aria-hidden="true"
      />
    </span>
  );
}
