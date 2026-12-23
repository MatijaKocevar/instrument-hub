import { utilityClasses } from "../../../class-variants";
import type { CSSProperties, ReactElement } from "react";

export interface SkeletonProps {
  readonly className?: string | undefined;
  readonly width?: string | number | undefined;
  readonly height?: string | number | undefined;
  readonly radius?: string | number | undefined;
}

function clampedRadius(
  radius: string | number | undefined,
): string | number | undefined {
  if (radius === undefined) return undefined;

  const pixels = typeof radius === "number" ? radius : parseFloat(radius);

  if (!Number.isFinite(pixels)) return undefined;

  return Math.min(pixels, 2);
}

export function Skeleton({
  className,
  width,
  height,
  radius,
}: SkeletonProps): ReactElement {
  const style: CSSProperties = {};
  const corner = clampedRadius(radius);

  if (width !== undefined) style.width = width;
  if (height !== undefined) style.height = height;
  if (corner !== undefined) style.borderRadius = corner;

  return (
    <span
      className={`${utilityClasses(
        className === undefined ? "skeleton" : `skeleton ${className}`,
      )} !rounded-[1px] !bg-[var(--ab-hover)]`}
      style={style}
      aria-hidden="true"
      data-testid="skeleton"
    />
  );
}
