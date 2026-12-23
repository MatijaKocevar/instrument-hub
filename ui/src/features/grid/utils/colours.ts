const MAX_COLOUR_INDEX = 15;

export const EMPTY_COLOUR = "#6b6b6b";

export function clampColourIndex(index: number): number {
  if (!Number.isInteger(index)) return 0;

  return Math.min(MAX_COLOUR_INDEX, Math.max(0, index));
}

export const TRACK_COLOURS = [
  "#5480e4",
  "#ffa529",
  "#87ff67",
  "#5480e4",
  "#ffa529",
  "#87ff67",
  "#9a6be0",
  "#27c7bd",
] as const;

export function trackColourForIndex(index: number): string {
  if (!Number.isInteger(index)) return TRACK_COLOURS[0];

  return (
    TRACK_COLOURS[
      ((index % TRACK_COLOURS.length) + TRACK_COLOURS.length) %
        TRACK_COLOURS.length
    ] ?? TRACK_COLOURS[0]
  );
}

function channelByte(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16);

  return Number.isFinite(value) ? value : 0;
}

function linearChannel(value: number): number {
  const unit = value / 255;

  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
}

export function headerTextColour(background: string): string {
  const hex = background.startsWith("#") ? background : `#${background}`;
  const luminance =
    0.2126 * linearChannel(channelByte(hex, 1)) +
    0.7152 * linearChannel(channelByte(hex, 3)) +
    0.0722 * linearChannel(channelByte(hex, 5));

  return luminance > 0.179 ? "#141414" : "#f3f3f3";
}
