// Flat line-art icons replacing emoji button glyphs (Dana, 2026-10-13: emoji
// "is just a lazy solution... it cannot be a part of the design"). Each is a
// self-contained inline SVG, stroke/fill set to currentColor so it inherits
// whatever color the surrounding button already uses, no new color tokens.
// See ui-design skill's "plain glyph, no box chrome" convention.

interface IconProps {
  className?: string;
}

const ICON_SIZE = 16;

// The gumball is plain DOM, not React, so its icon is the same line art as a string.
// A filled standing figure (head, shoulders and arms, legs), colored by currentColor.
export const PERSON_ICON_SVG =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
  '<circle cx="8" cy="3" r="2"/>' +
  '<path d="M4.6 7.4c0-.9.7-1.6 1.6-1.6h3.6c.9 0 1.6.7 1.6 1.6v3.1h-1.4V14.6H8.6v-3.2H7.4v3.2H6V10.5H4.6z"/></svg>';

// An eye, from the PCC project's EyeIcon (F26_Dana_TBD ui/icons.tsx): crossed when pressing it hides the side panels,
// open when pressing it brings them back.
export function eyeIconSvg(isCrossed: boolean): string {
  return (
    '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1.5 10s3-6 8.5-6 8.5 6 8.5 6-3 6-8.5 6-8.5-6-8.5-6z"/><circle cx="10" cy="10" r="2.5"/>' +
    (isCrossed ? '<path d="M3 3l14 14"/>' : '') +
    '</svg>'
  );
}

// Selection mode (voxel/areaSelect.ts): a dashed square with solid corners, the usual marquee.
export function SelectAreaIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden="true">
      <rect x={2.5} y={2.5} width={11} height={11} strokeDasharray="2 2" />
      <path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3" strokeDasharray="none" />
    </svg>
  );
}

// A bookmark with a plus: save the drawn area as a chunk.
export function SaveChunkIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round" aria-hidden="true">
      <path d="M4 2.5h8v11l-4-2.8-4 2.8z" />
      <path d="M8 4.8v4M6 6.8h4" strokeLinecap="round" />
    </svg>
  );
}

export function DiceIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <rect x={2} y={2} width={12} height={12} rx={2} />
      <circle cx={5.3} cy={5.3} r={0.9} fill="currentColor" stroke="none" />
      <circle cx={10.7} cy={5.3} r={0.9} fill="currentColor" stroke="none" />
      <circle cx={8} cy={8} r={0.9} fill="currentColor" stroke="none" />
      <circle cx={5.3} cy={10.7} r={0.9} fill="currentColor" stroke="none" />
      <circle cx={10.7} cy={10.7} r={0.9} fill="currentColor" stroke="none" />
    </svg>
  );
}

// Vary: two dice, one behind the other, for a cousin of the current species.
export function VaryIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden="true">
      <rect x={5.5} y={1.5} width={9} height={9} rx={1.5} />
      <rect x={1.5} y={5.5} width={9} height={9} rx={1.5} fill="var(--color-panel-bg)" />
      <circle cx={4.3} cy={8.3} r={0.8} fill="currentColor" stroke="none" />
      <circle cx={7.7} cy={11.7} r={0.8} fill="currentColor" stroke="none" />
    </svg>
  );
}

// New individual: a sprout, two leaves off a stem, for a new seedling of the same species.
export function SproutIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 14.5V7.5" />
      <path d="M8 9C8 6 5.5 4 2.5 4.5C2.5 7.5 5 9.5 8 9Z" />
      <path d="M8 7.5C8 4.5 10.5 2 13.5 2.5C13.5 5.5 11 7.5 8 7.5Z" />
    </svg>
  );
}

export function PaletteIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <path d="M8 2.3c-3.3 0-6 2.4-6 5.6 0 2.3 1.6 3.3 2.8 3.3.6 0 .9-.3.9-.8 0-.4-.3-.6-.3-1.1 0-.5.4-.9 1-.9h1.8c1.9 0 3.8-1.3 3.8-3.7 0-1.6-1.3-2.4-4-2.4Z" />
      <circle cx={5.4} cy={6.4} r={0.7} fill="currentColor" stroke="none" />
      <circle cx={8} cy={5} r={0.7} fill="currentColor" stroke="none" />
      <circle cx={10.3} cy={6.6} r={0.7} fill="currentColor" stroke="none" />
    </svg>
  );
}

export function EyeIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx={8} cy={8} r={2} />
    </svg>
  );
}

// Transport icons (erosion/ErosionTimeline.tsx) — standard media-player
// glyphs, Play/Pause distinct from Run/Reset: Play/Pause animate the
// playhead through an already-computed run, Run/Reset drive the actual
// simulation (Dana, 2026-10-14 — these are not the same action).
export function PlayIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4 2.5v11l10-5.5-10-5.5Z" />
    </svg>
  );
}

export function StopIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x={3.5} y={3.5} width={9} height={9} rx={0.5} />
    </svg>
  );
}

// After Effects' time zoom ends: a small mountain zooms out, a large one zooms in.
export function TimeZoomOutIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3 12h10L9.5 7.5 8 9.5 6.5 8.5Z" />
    </svg>
  );
}

export function TimeZoomInIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1 13.5h14L10 4 7.5 8.5 5.5 7Z" />
    </svg>
  );
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x={3.5} y={2.5} width={3} height={11} rx={0.5} />
      <rect x={9.5} y={2.5} width={3} height={11} rx={0.5} />
    </svg>
  );
}

// A terrain profile, not a triangle — the circled-triangle version read as
// just another Play variant (Dana, 2026-10-14: "the icon isnt clear"). Run
// recomputes the simulation; this reads as "the terrain itself," distinct
// from Play/Pause's playback glyphs by shape, not just by a circle around it.
export function RunIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.5 12 5 6l2.3 2.7L10 4l4.5 8Z" />
    </svg>
  );
}

export function ResetIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <path d="M12.5 8A4.5 4.5 0 1 1 10.8 4.4" />
      <path d="M12.8 2.2v3.3h-3.3" />
    </svg>
  );
}

// Deletes the selected stop in the gradient ramp editor (ui/panels/
// ColorRampEditor.tsx) — a plain X, same flat line-art convention as every
// other icon here.
export function CloseIcon({ className }: IconProps) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden="true">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  );
}

// A padlock, shut or open (LockButton in UIElements.tsx): what Randomize keeps and what it may change.
export function LockIcon({ className, open = false }: IconProps & { open?: boolean }) {
  return (
    <svg className={className} width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden="true">
      <rect x={3.5} y={7} width={9} height={7} rx={1.5} />
      <path d={open ? 'M5.5 7V4.8a2.5 2.5 0 0 1 4.9-.7' : 'M5.5 7V4.8a2.5 2.5 0 0 1 5 0V7'} />
    </svg>
  );
}

// Undo/Redo in the Edit section (ui/Panel.tsx): a curved arrow, RedoIcon its
// mirror image.
export function UndoIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <path d="M5.5 3 2.5 6l3 3" />
      <path d="M2.5 6H9a4 4 0 0 1 0 8H6" />
    </svg>
  );
}

export function RedoIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <path d="M10.5 3 13.5 6l-3 3" />
      <path d="M13.5 6H7a4 4 0 0 0 0 8h3" />
    </svg>
  );
}

// A layer's mask (ui/NoisePanel.tsx's layer rows): a framed square with a
// circle cut into it, the common layer-mask glyph.
export function MaskIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      aria-hidden="true"
    >
      <rect x={2} y={2} width={12} height={12} rx={1.5} />
      <circle cx={8} cy={8} r={3} />
    </svg>
  );
}
