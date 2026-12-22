// Generated Tailwind utility lookup for dynamically composed class names.

const classUtilities: Readonly<Record<string, string>> = {
  "app-shell--narrow": "flex flex-col",
  "arrangement-clip":
    "cursor-pointer [touch-action:none] [&:active]:cursor-grabbing [.arrangement-lane--silent_&]:opacity-[0.62] absolute top-[6px] bottom-[6px] flex flex-col min-w-[4px] overflow-hidden [border:1px_solid_var(--clip-border)] rounded-[5px] [background:linear-gradient(_180deg,_var(--clip-bg-strong)_0%,_var(--clip-bg)_100%_)] text-[var(--ih-text-bright)] shadow-[0_1px_2px_rgb(0_0_0_/_35%)] text-left [transition:filter_80ms_linear,_box-shadow_80ms_linear] [&:hover]:[filter:brightness(1.13)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] max-[900px]:top-[5px] max-[900px]:bottom-[5px] motion-reduce:[transition:none]",
  "arrangement-clip--dragging": "opacity-[0.36]",
  "arrangement-clip--ghost":
    "z-[8] pointer-events-none opacity-[0.85] border-solid shadow-[0_0_0_2px_var(--ih-accent-bright),_0_8px_20px_rgb(0_0_0_/_45%)]",
  "arrangement-clip--ghost-incompatible":
    "[border-color:#e05d5d] shadow-[0_0_0_2px_#e05d5d,_0_8px_20px_rgb(0_0_0_/_45%)]",
  "arrangement-clip--live":
    "z-[4] border-solid [border-color:#e05d5d] shadow-[0_0_0_1px_rgb(224_93_93_/_25%),_0_0_12px_rgb(224_93_93_/_26%)] pointer-events-none",
  "arrangement-clip--locked": "cursor-default [&:active]:cursor-default",
  "arrangement-clip--muted": "border-dashed opacity-[0.55]",
  "arrangement-clip--selected":
    "z-[3] [outline:2px_solid_var(--ih-accent-bright)] outline-offset-[1px] shadow-[0_0_0_1px_#111,_0_0_12px_rgb(224_160_60_/_35%)]",
  "arrangement-clip--trimming":
    "z-[6] [outline:2px_dashed_var(--ih-accent-bright)] outline-offset-[1px]",
  "arrangement-edit-notice--error":
    "[border-color:rgb(217_97_97_/_55%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)]",
  "arrangement-edit-notice--info":
    "[border-color:rgb(224_160_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-engine--error":
    "[border-color:rgb(217_97_97_/_55%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)]",
  "arrangement-engine--ready":
    "[border-color:rgb(121_188_121_/_45%)] [background:var(--ih-success-soft)] text-[var(--ih-success-text)]",
  "arrangement-engine--warming":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-lane":
    "relative h-[var(--arrangement-lane-height)] overflow-hidden [border-bottom:1px_solid_#2f2f2f] bg-[#1b1b1b] [background-image:linear-gradient(to_right,_rgb(255_255_255_/_8%)_1px,_transparent_1px),_linear-gradient(to_right,_rgb(255_255_255_/_3.5%)_1px,_transparent_1px)] [background-size:var(--bar-px)_100%,_var(--beat-px)_100%] [background-position:0_0] [&:nth-child(even)]:bg-[#1e1e1e]",
  "arrangement-lane--armed": "shadow-[inset_0_2px_0_rgb(217_97_97_/_24%)]",
  "arrangement-lane--drop-compatible":
    "bg-[#18261a] shadow-[inset_0_0_0_2px_rgb(121_188_121_/_65%)]",
  "arrangement-lane--drop-disabled":
    "opacity-[0.45] cursor-not-allowed shadow-[inset_0_0_0_1px_rgb(255_255_255_/_5%)]",
  "arrangement-lane--drop-incompatible":
    "bg-[#281515] shadow-[inset_0_0_0_2px_rgb(217_97_97_/_75%),_inset_0_0_26px_rgb(217_97_97_/_18%)] cursor-not-allowed",
  "arrangement-lane--drop-origin":
    "shadow-[inset_0_0_0_1px_rgb(224_160_60_/_38%)]",
  "arrangement-lane--empty": "bg-[#191919]",
  "arrangement-lane--muted": "bg-[#191919]",
  "arrangement-lane--recording":
    "bg-[#221a1a] shadow-[inset_0_2px_0_rgb(217_97_97_/_55%),_inset_0_-2px_0_rgb(217_97_97_/_35%)]",
  "arrangement-lane--soloed": "shadow-[inset_0_0_0_1px_rgb(224_160_60_/_38%)]",
  "arrangement-position__state--count-in": "text-[var(--ih-warning-text)]",
  "arrangement-position__state--error": "text-[var(--ih-danger-text)]",
  "arrangement-position__state--finalizing": "text-[var(--ih-warning-text)]",
  "arrangement-position__state--playing": "text-[var(--ih-success-text)]",
  "arrangement-position__state--recording": "text-[var(--ih-danger-text)]",
  "arrangement-project--dirty":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-project--error":
    "[border-color:rgb(217_97_97_/_55%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)]",
  "arrangement-project--saved":
    "[border-color:rgb(121_188_121_/_40%)] [background:var(--ih-success-soft)] text-[var(--ih-success-text)]",
  "arrangement-project--saving":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-project--unsaved":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-recording-overlay--count-in":
    "[border-color:rgb(214_166_60_/_70%)] [background:rgb(30_26_16_/_94%)] text-[#f0d79f]",
  "arrangement-recording-overlay--finalizing":
    "[border-color:rgb(214_166_60_/_55%)] [background:rgb(30_26_16_/_94%)] text-[#f0d79f]",
  "arrangement-recording-readout--armed":
    "[border-color:rgb(217_97_97_/_35%)] text-[#e6b3b3]",
  "arrangement-recording-readout--count-in":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-recording-readout--error":
    "[border-color:rgb(217_97_97_/_55%)] [background:var(--ih-danger-soft)] text-[var(--ih-danger-text)]",
  "arrangement-recording-readout--finalizing":
    "[border-color:rgb(214_166_60_/_45%)] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)]",
  "arrangement-recording-readout--recording":
    "[border-color:rgb(217_97_97_/_65%)] [background:var(--ih-danger-soft)] text-[#ffd6d6]",
  "arrangement-rename__input":
    "w-[100%] min-w-[0] h-[21px] p-[1px_5px] [border:1px_solid_var(--ih-border-strong)] rounded-[4px] [background:var(--ih-inset)] text-[var(--ih-text-bright)] [font:inherit] text-[13px] [&:focus]:[border-color:var(--ih-accent)] [&:focus]:outline-none",
  "arrangement-track-header":
    "relative flex flex-col gap-[3px] h-[var(--arrangement-lane-height)] flex-[0_0_var(--arrangement-lane-height)] p-[6px_8px_5px_11px] [border-bottom:1px_solid_var(--ih-border)] [background:var(--ih-panel-gradient)] overflow-hidden [&:hover]:[background:linear-gradient(180deg,_#303030_0%,_#292929_100%)] max-[900px]:pl-[9px] max-[900px]:pr-[5px] max-[640px]:flex-[0_0_196px] max-[640px]:w-[196px] max-[640px]:[border-right:1px_solid_var(--ih-border)] max-[640px]:[border-bottom:0] max-[640px]:[&:last-child]:[border-right:0]",
  "arrangement-track-header--armed":
    "[background:linear-gradient(180deg,_rgb(217_97_97_/_14%)_0%,_#252525_100%)]",
  "arrangement-track-header--recording":
    "[background:linear-gradient(180deg,_rgb(217_97_97_/_24%)_0%,_#262121_100%)]",
  "arrangement-track-header--selected":
    "[background:linear-gradient(180deg,_#303030_0%,_#272727_100%)] shadow-[inset_0_0_0_1px_rgb(224_160_60_/_32%)]",
  "arrangement-track-header--soloed":
    "shadow-[inset_0_0_0_1px_rgb(224_160_60_/_55%)]",
  "arrangement-track-live--count-in": "text-[var(--ih-warning-text)]",
  "arrangement-track-live--finalizing": "text-[var(--ih-warning-text)]",
  "audio-settings__status--closed":
    "[border-color:var(--ih-warning)] [background:var(--ih-warning-soft)] text-[var(--ih-warning)]",
  "audio-settings__status--open":
    "[border-color:var(--ih-success)] [background:var(--ih-success-soft)] text-[var(--ih-success)]",
  "audio-waveform-editor__placeholder--error":
    "[border-color:rgb(217_97_97_/_60%)] [background:rgb(42_21_21_/_90%)]",
  "audio-waveform-editor__ruler-tick--bar":
    "[border-left:1px_solid_var(--ih-border-strong)]",
  "audio-waveform-editor__ruler-tick--beat": "[border-left:1px_solid_#373737]",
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
    "right-[32%] z-[1] [border-bottom:1px_solid_#050505] rounded-[0_2px_2px_0] [background:linear-gradient(180deg,_#303030_0%,_#111_100%)] text-[#a7a7a7] [&.midi-piano-roll\\_\\_key--c]:[border-top-color:rgb(255_255_255_/_20%)]",
  "midi-piano-roll__key--c":
    "[border-top:1px_solid_rgb(0_0_0_/_35%)] font-bold",
  "midi-piano-roll__key--white":
    "right-[0] [border-bottom:1px_solid_#8c8f96] [background:linear-gradient(180deg,_#d9dbe0_0%,_#b9bcc4_100%)] text-[#34363b]",
  "midi-piano-roll__note":
    "absolute z-[4] flex items-center min-w-[4px] border-box overflow-hidden p-[0_3px] [border:1px_solid_var(--note-border)] rounded-[2px] [background:var(--note-bg)] text-[var(--ih-text-bright)] shadow-[inset_0_1px_0_rgb(255_255_255_/_18%),_0_1px_2px_rgb(0_0_0_/_35%)] cursor-grab [touch-action:none] select-none [transition:filter_70ms_linear,_box-shadow_70ms_linear] [&:hover]:[filter:brightness(1.16)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent-bright)] [&:focus-visible]:outline-offset-[1px] motion-reduce:[transition:none]",
  "midi-piano-roll__note--draft":
    "z-[6] [outline:2px_dashed_var(--ih-accent-bright)] outline-offset-[1px] opacity-[0.88] pointer-events-none",
  "midi-piano-roll__note--locked": "cursor-not-allowed",
  "midi-piano-roll__note--selected":
    "z-[5] [outline:2px_solid_var(--ih-accent-bright)] outline-offset-[1px] shadow-[0_0_0_1px_#111,_0_0_8px_rgb(255_194_102_/_50%)]",
  "midi-piano-roll__ruler-tick--bar":
    "[border-left:1px_solid_var(--ih-border-strong)]",
  "midi-piano-roll__ruler-tick--beat": "[border-left:1px_solid_#373737]",
  "midi-piano-roll__sustain-marker":
    "absolute bottom-[0] block w-[3px] rounded-[1px_1px_0_0] [background:var(--ih-info)] shadow-[0_0_4px_rgb(120_168_200_/_45%)] pointer-events-none",
  "midi-piano-roll__sustain-marker--outside": "opacity-[0.3]",
  "midi-piano-roll__velocity-bar":
    "absolute top-[0] bottom-[0] flex items-end justify-center min-w-[8px] p-[0_1px] rounded-[2px] cursor-ns-resize [touch-action:none] select-none [&:hover]:[background:rgb(255_255_255_/_6%)] [&:focus-visible]:[outline:1px_solid_var(--ih-accent-bright)] [&:focus-visible]:-outline-offset-[1px]",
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
    "flex items-center gap-[var(--ih-space-2)] min-h-[44px] p-[5px_8px] [border:1px_solid_transparent] [border-left:2px_solid_transparent] rounded-[var(--ih-radius)] text-[var(--ih-text)] text-[14px] font-medium no-underline [touch-action:manipulation] [&:hover]:[background:var(--ih-panel-raised)] [&:hover]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[0]",
  "shell__link--active":
    "[border-color:var(--ih-border)] [border-left-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-text-bright)] [&:hover]:[border-color:var(--ih-border)] [&:hover]:[border-left-color:var(--ih-accent)] [&:hover]:[background:var(--ih-accent-soft)] [&:hover]:text-[var(--ih-text-bright)]",
  "shell__link--footer":
    "min-h-[32px] p-[2px_6px] gap-[var(--ih-space-1)] text-[13px]",
  shell__tab:
    "[&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[0] flex flex-[1] flex-col items-center gap-[1px] min-w-[0] min-h-[48px] p-[4px_2px] [border:1px_solid_transparent] [border-top:2px_solid_transparent] rounded-[var(--ih-radius)] text-[var(--ih-muted)] text-[12px] font-semibold tracking-[0.04em] no-underline [touch-action:manipulation]",
  "shell__tab--active":
    "[border-color:var(--ih-border)] [border-top-color:var(--ih-accent)] [background:var(--ih-accent-soft)] text-[var(--ih-accent-bright)] [&:hover]:[border-color:var(--ih-border)] [&:hover]:[border-top-color:var(--ih-accent)] [&:hover]:[background:var(--ih-accent-soft)] [&:hover]:text-[var(--ih-accent-bright)]",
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
