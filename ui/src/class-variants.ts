// Generated Tailwind utility lookup for dynamically composed class names.

const classUtilities: Readonly<Record<string, string>> = {
  "app-shell--narrow": "flex flex-col",
  "arrangement-clip":
    "cursor-pointer [touch-action:none] [&:active]:cursor-grabbing [.arrangement-lane--silent_&]:opacity-[0.55] absolute top-[5px] bottom-[5px] flex flex-col min-w-[4px] overflow-hidden [border:1px_solid_var(--clip-border)] rounded-[2px] [background:var(--clip-bg)] text-[var(--clip-text,#191919)] text-left [transition:filter_80ms_linear] [&:hover]:[filter:brightness(1.06)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[1px] max-[900px]:top-[4px] max-[900px]:bottom-[4px] motion-reduce:[transition:none]",
  "arrangement-clip--dragging": "opacity-[0.4]",
  "arrangement-clip--ghost":
    "z-[8] pointer-events-none opacity-[0.85] border-solid [outline:2px_solid_var(--ab-orange)] outline-offset-[0px]",
  "arrangement-clip--ghost-incompatible":
    "[border-color:var(--ab-red)] [outline:2px_solid_var(--ab-red)]",
  "arrangement-clip--live":
    "z-[4] border-solid [border-color:var(--ab-red)] pointer-events-none",
  "arrangement-clip--locked": "cursor-default [&:active]:cursor-default",
  "arrangement-clip--muted": "border-dashed opacity-[0.5]",
  "arrangement-clip--selected":
    "z-[3] [outline:2px_solid_var(--ab-orange)] outline-offset-[1px]",
  "arrangement-clip--trimming":
    "z-[6] [outline:1px_dashed_var(--ab-orange-bright)] outline-offset-[1px]",
  "arrangement-edit-notice--error":
    "[border-color:var(--ab-red)] [background:#3a1f1f] text-[var(--ab-red)]",
  "arrangement-edit-notice--info":
    "[border-color:var(--ab-orange)] [background:#3a2a15] text-[var(--ab-orange-bright)]",
  "arrangement-engine--error":
    "[border-color:var(--ab-red)] [background:#3a1f1f] text-[var(--ab-red)]",
  "arrangement-engine--ready":
    "[border-color:#3d6a3d] [background:#1e3022] text-[var(--ab-green)]",
  "arrangement-engine--warming":
    "[border-color:var(--ab-yellow)] [background:#3a3118] text-[var(--ab-yellow)]",
  "arrangement-lane":
    "relative h-[var(--arrangement-lane-height)] overflow-hidden [border-bottom:1px_solid_var(--ab-line)] bg-[#323232] [background-image:linear-gradient(to_right,_rgb(20_20_20_/_65%)_1px,_transparent_1px),_linear-gradient(to_right,_rgb(20_20_20_/_28%)_1px,_transparent_1px)] [background-size:var(--bar-px)_100%,_var(--beat-px)_100%] [background-position:0_0]",
  "arrangement-lane--armed": "shadow-[inset_0_0_0_1px_var(--ab-red)]",
  "arrangement-lane--drop-compatible":
    "bg-[#243a24] shadow-[inset_0_0_0_1px_var(--ab-green)]",
  "arrangement-lane--drop-disabled":
    "opacity-[0.45] cursor-not-allowed shadow-[inset_0_0_0_1px_rgb(255_255_255_/_8%)]",
  "arrangement-lane--drop-incompatible":
    "bg-[#3a2020] shadow-[inset_0_0_0_1px_var(--ab-red)] cursor-not-allowed",
  "arrangement-lane--drop-origin": "shadow-[inset_0_0_0_1px_var(--ab-orange)]",
  "arrangement-lane--empty": "bg-[#2e2e2e]",
  "arrangement-lane--muted": "bg-[#2c2c2c]",
  "arrangement-lane--recording":
    "bg-[#372323] shadow-[inset_0_0_0_1px_var(--ab-red)]",
  "arrangement-lane--soloed": "shadow-[inset_0_0_0_1px_rgb(255_165_41_/_45%)]",
  "arrangement-position__state--count-in": "text-[var(--ab-yellow)]",
  "arrangement-position__state--error": "text-[var(--ab-red)]",
  "arrangement-position__state--finalizing": "text-[var(--ab-yellow)]",
  "arrangement-position__state--playing": "text-[var(--ab-green)]",
  "arrangement-position__state--recording": "text-[var(--ab-red)]",
  "arrangement-project--dirty":
    "[border-color:var(--ab-yellow)] [background:#3a3118] text-[var(--ab-yellow)]",
  "arrangement-project--error":
    "[border-color:var(--ab-red)] [background:#3a1f1f] text-[var(--ab-red)]",
  "arrangement-project--saved":
    "[border-color:#3d6a3d] [background:#1e3022] text-[var(--ab-green)]",
  "arrangement-project--saving":
    "[border-color:var(--ab-yellow)] [background:#3a3118] text-[var(--ab-yellow)]",
  "arrangement-project--unsaved":
    "[border-color:var(--ab-yellow)] [background:#3a3118] text-[var(--ab-yellow)]",
  "arrangement-recording-overlay--count-in":
    "[border-color:var(--ab-yellow)] [background:var(--ab-deep)] text-[var(--ab-yellow)]",
  "arrangement-recording-overlay--finalizing":
    "[border-color:var(--ab-yellow)] [background:var(--ab-deep)] text-[var(--ab-yellow)]",
  "arrangement-recording-readout--armed":
    "[border-color:var(--ab-red)] text-[var(--ab-text)]",
  "arrangement-recording-readout--count-in":
    "[border-color:var(--ab-yellow)] [background:var(--ab-deep)] text-[var(--ab-yellow)]",
  "arrangement-recording-readout--error":
    "[border-color:var(--ab-red)] [background:#3a1f1f] text-[var(--ab-red)]",
  "arrangement-recording-readout--finalizing":
    "[border-color:var(--ab-yellow)] [background:var(--ab-deep)] text-[var(--ab-yellow)]",
  "arrangement-recording-readout--recording":
    "[border-color:var(--ab-red)] [background:#3a1f1f] text-[var(--ab-red)]",
  "arrangement-rename__input":
    "w-[100%] min-w-[0] h-[18px] p-[1px_4px] [border:1px_solid_var(--ab-line-soft)] rounded-[1px] [background:var(--ab-deep)] text-[var(--ab-text-bright)] [font:inherit] text-[11px] [&:focus]:[border-color:var(--ab-orange)] [&:focus]:outline-none",
  "arrangement-track-header":
    "relative flex flex-col gap-0 h-[var(--arrangement-lane-height)] flex-[0_0_var(--arrangement-lane-height)] px-[6px] py-0 pl-[10px] [border-bottom:1px_solid_var(--ab-line)] [background:var(--ab-row)] overflow-hidden [&:hover]:[background:#383838] max-[900px]:pl-[8px] max-[900px]:pr-[4px] max-[640px]:flex-[0_0_196px] max-[640px]:w-[196px] max-[640px]:[border-right:1px_solid_var(--ab-line)] max-[640px]:[border-bottom:0] max-[640px]:[&:last-child]:[border-right:0]",
  "arrangement-track-header--armed": "[background:#3a2c2c]",
  "arrangement-track-header--recording": "[background:#4a2828]",
  "arrangement-track-header--selected":
    "[background:#3b3b3b] shadow-[inset_2px_0_0_var(--ab-orange)]",
  "arrangement-track-header--soloed": "shadow-[inset_2px_0_0_var(--ab-orange)]",
  "arrangement-track-live--count-in": "text-[var(--ab-yellow)]",
  "arrangement-track-live--finalizing": "text-[var(--ab-yellow)]",
  "audio-settings__status--closed":
    "[border-color:var(--ih-warning)] [background:var(--ih-warning-soft)] text-[var(--ih-warning)]",
  "audio-settings__status--open":
    "[border-color:var(--ih-success)] [background:var(--ih-success-soft)] text-[var(--ih-success)]",
  "audio-waveform-editor__placeholder--error":
    "[border-color:var(--ab-red)] [background:var(--ab-deep)] text-[var(--ab-red)]",
  "audio-waveform-editor__ruler-tick--bar":
    "[border-left:1px_solid_var(--ab-line-soft)]",
  "audio-waveform-editor__ruler-tick--beat": "[border-left:1px_solid_#2c2c2c]",
  "instrument__title-input":
    "w-[100%] min-w-[0] p-[1px_4px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font-family:inherit] text-[20px] font-semibold leading-[1.2] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none",
  "loading-spinner": "inline-flex items-center justify-center",
  "midi-bridge__link--closed": "text-[var(--bridge-danger)]",
  "midi-bridge__link--connecting": "text-[var(--bridge-warn)]",
  "midi-bridge__link--error": "text-[var(--bridge-danger)]",
  "midi-bridge__link--idle": "text-[var(--bridge-muted)]",
  "midi-bridge__link--linked":
    "text-[var(--bridge-accent)] [border-color:rgba(198,_242,_78,_0.4)]",
  "midi-bridge__link--reconnecting": "text-[var(--bridge-warn)]",
  "midi-piano-roll__key":
    "absolute left-[0] right-[0] overflow-hidden border-box pl-[4px] [font-family:var(--ih-mono)] text-[7px] leading-[12px] whitespace-nowrap select-none",
  "midi-piano-roll__key--black":
    "right-[32%] z-[1] [border-bottom:1px_solid_#050505] rounded-[0] [background:#222222] text-[#a7a7a7] [&.midi-piano-roll\\_\\_key--c]:[border-top-color:rgb(255_255_255_/_20%)]",
  "midi-piano-roll__key--c":
    "[border-top:1px_solid_rgb(0_0_0_/_35%)] font-bold",
  "midi-piano-roll__key--white":
    "right-[0] [border-bottom:1px_solid_#8c8f96] [background:#b9bcc4] text-[#34363b]",
  "midi-piano-roll__note":
    "absolute z-[4] flex items-center min-w-[4px] border-box overflow-hidden p-[0_3px] [border:1px_solid_var(--note-border)] rounded-[1px] [background:var(--note-bg)] text-[var(--ab-text-bright)] cursor-grab [touch-action:none] select-none [transition:filter_70ms_linear] [&:hover]:[filter:brightness(1.12)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[1px] motion-reduce:[transition:none]",
  "midi-piano-roll__note--draft":
    "z-[6] [outline:1px_dashed_var(--ab-orange-bright)] outline-offset-[1px] opacity-[0.88] pointer-events-none",
  "midi-piano-roll__note--locked": "cursor-not-allowed",
  "midi-piano-roll__note--selected":
    "z-[5] [outline:1px_solid_var(--ab-orange)] outline-offset-[1px]",
  "midi-piano-roll__ruler-tick--bar":
    "[border-left:1px_solid_var(--ab-line-soft)]",
  "midi-piano-roll__ruler-tick--beat": "[border-left:1px_solid_#2c2c2c]",
  "midi-piano-roll__sustain-marker":
    "absolute bottom-[0] block w-[3px] rounded-[0] [background:var(--ab-blue)] pointer-events-none",
  "midi-piano-roll__sustain-marker--outside": "opacity-[0.3]",
  "midi-piano-roll__velocity-bar":
    "absolute top-[0] bottom-[0] flex items-end justify-center min-w-[8px] p-[0_1px] rounded-[0] cursor-ns-resize [touch-action:none] select-none [&:hover]:[background:rgb(255_255_255_/_6%)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:-outline-offset-[1px]",
  "midi-piano-roll__velocity-bar--locked": "cursor-not-allowed opacity-[0.72]",
  "midi__state--on":
    "[border-color:var(--ih-success)] [background:var(--ih-success-soft)] text-[var(--ih-success)]",
  pairing__qr:
    "block w-[min(228px,_52vw)] h-[auto] rounded-[var(--ih-radius-sm)] [background:#ffffff]",
  "pairing__qr-placeholder":
    "grid [place-items:center] p-[var(--ih-space-3)] [border:1px_solid_var(--pairing-line)] rounded-[var(--ih-radius-sm)] text-[var(--pairing-muted)] text-center",
  "project-menu__status--dirty": "text-[#e8cf97]",
  "project-menu__status--error": "text-[#efb0b0]",
  "project-menu__status--saved": "text-[#9bc99b]",
  "project-menu__status--saving": "text-[#e8cf97]",
  "remote__status--connecting":
    "[border-color:var(--ih-warning)] [background:var(--ih-warning-soft)] text-[var(--ih-warning)] [&::before]:[background:var(--ih-warning)] [.remote[data-contrast=high]_&]:[border-color:#ffd84d] [.remote[data-contrast=high]_&]:[background:#2b2400] [.remote[data-contrast=high]_&]:text-[#ffd84d]",
  "remote__status--offline":
    "[border-color:var(--ih-danger)] [background:var(--ih-danger-soft)] text-[var(--ih-danger)] [&::before]:[background:var(--ih-danger)] [.remote[data-contrast=high]_&]:[border-color:#ff6b81] [.remote[data-contrast=high]_&]:[background:#33000c] [.remote[data-contrast=high]_&]:text-[#ff9cab]",
  "remote__status--ready":
    "[border-color:var(--ih-success)] [background:var(--ih-success-soft)] text-[var(--ih-success)] [&::before]:[background:var(--ih-success)] [.remote[data-contrast=high]_&]:[border-color:#79bc79] [.remote[data-contrast=high]_&]:[background:#001a00] [.remote[data-contrast=high]_&]:text-[#79bc79]",
  "shell__dot--connecting": "[background:var(--ih-warning)]",
  "shell__dot--offline": "[background:var(--ih-danger)]",
  "shell__dot--ready": "[background:var(--ih-success)]",
  shell__link:
    "flex items-center gap-[6px] min-h-[20px] px-[8px] py-[2px] [border:0] [background:transparent] text-[var(--ab-text)] text-[11px] leading-[16px] no-underline [touch-action:manipulation] [&:hover]:[background:var(--ab-selected)] [&:hover]:text-[var(--ab-text-bright)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[-1px]",
  "shell__link--active":
    "[background:var(--ab-orange)] text-[#191919] [&:hover]:[background:var(--ab-orange)] [&:hover]:text-[#191919]",
  "shell__link--footer": "min-h-[18px] px-[6px] py-[1px] gap-[4px] text-[10px]",
  shell__tab:
    "[&:focus-visible]:[outline:1px_solid_var(--ab-orange)] flex flex-[1] flex-col items-center gap-[2px] min-w-[0] min-h-[46px] px-[2px] py-[5px] [border:0] [border-top:2px_solid_transparent] [background:transparent] text-[var(--ab-muted)] text-[10px] font-medium no-underline [touch-action:manipulation]",
  "shell__tab--active":
    "[border-top-color:var(--ab-orange)] [background:var(--ab-stage)] text-[var(--ab-text-bright)] [&:hover]:text-[var(--ab-text-bright)]",
  skeleton:
    "[.audio-settings\\_\\_skeleton-channel_&:last-child]:ml-[auto] block w-[100%] h-[0.8rem] flex-none rounded-[var(--ih-radius-sm)] [background:var(--ih-panel-raised)] animate-[skeleton-pulse_1.4s_linear_infinite] motion-reduce:animate-none motion-reduce:[background:var(--ih-panel-raised)]",
  "toast--error":
    "[--toast-tone:var(--ih-danger)] [--toast-soft:var(--ih-danger-soft)]",
  "toast--info":
    "[--toast-tone:var(--ih-info)] [--toast-soft:var(--ih-info-soft)]",
  "toast--success":
    "[--toast-tone:var(--ih-success)] [--toast-soft:var(--ih-success-soft)]",
  "toast--warning":
    "[--toast-tone:var(--ih-warning)] [--toast-soft:var(--ih-warning-soft)]",
  "track-grid__rename-input":
    "w-[100%] min-h-[30px] p-[2px_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[var(--ih-radius-sm)] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[13px] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none",
};

export function utilityClasses(value: string): string {
  return value
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => {
      const utility = classUtilities[token];
      return utility === undefined ? token : `${utility} ${token}`;
    })
    .join(" ");
}

export function variantClass(prefix: string, value: string): string {
  return classUtilities[`${prefix}${value}`] ?? "";
}
