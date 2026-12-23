import type { ConnectionPhase } from "../../../state/store";
import type { ShellRoute } from "../../../state/utils/router";

export interface NavItem {
  readonly route: ShellRoute;
  readonly label: string;
  readonly shortLabel: string;
  readonly help: string;
}

export const WORKSPACE_ITEMS: readonly NavItem[] = [
  {
    route: "grid",
    label: "Grid",
    shortLabel: "Grid",
    help: "Session workspace. Load instruments and effects per track and mix them in channel strips.",
  },
  {
    route: "arrangement",
    label: "Arrangement",
    shortLabel: "Arrangement",
    help: "Record and edit clips on the timeline. Shortcut: Tab from Grid.",
  },
];

export const AUDIO_ITEM: NavItem = {
  route: "audio",
  label: "Audio & MIDI",
  shortLabel: "Audio",
  help: "Choose the audio device, sample rate, buffer size and MIDI inputs.",
};

export const SETTINGS_ITEM: NavItem = {
  route: "settings",
  label: "Settings",
  shortLabel: "Settings",
  help: "Manage tablet pairing, local network access and application information.",
};

export const PLUGINS_ITEM: NavItem = {
  route: "plugins",
  label: "Plugins",
  shortLabel: "Plugins",
  help: "Review installed VST3 instruments and effects and which patches use them.",
};

export const SETTINGS_ITEMS: readonly NavItem[] = [
  SETTINGS_ITEM,
  AUDIO_ITEM,
  PLUGINS_ITEM,
];

export interface ShellNavProps {
  readonly route: ShellRoute;
  readonly navigate: (path: string) => void;
  readonly prefetch: (route: ShellRoute) => void;
  readonly phase: ConnectionPhase;
  readonly lanEnabled: boolean;
  readonly paired: boolean;
  readonly version: string;
}
