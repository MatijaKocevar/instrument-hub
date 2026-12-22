import type { ReactElement } from "react";

import type { RouterState } from "../../../state/utils/router";
import { ArrangementRoute } from "./arrangement-route";
import { AudioRoute } from "./audio-route";
import { GridRoute } from "./grid-route";
import { PluginsRoute } from "./plugins-route";
import { SettingsRoute } from "./settings-route";
import type { ShellData } from "../hooks/use-shell-data";

export function RouteOutlet({
  router,
  shell,
}: {
  readonly router: RouterState;
  readonly shell: ShellData;
}): ReactElement {
  if (router.route === "grid")
    return <GridRoute router={router} shell={shell} />;

  if (router.route === "arrangement") return <ArrangementRoute shell={shell} />;

  if (router.route === "plugins") return <PluginsRoute shell={shell} />;

  if (router.route === "settings") return <SettingsRoute shell={shell} />;

  return <AudioRoute shell={shell} />;
}
