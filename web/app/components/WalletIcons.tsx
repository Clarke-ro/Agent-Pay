// Functional affordances only (back, forward, send, close, attach). No decorative icons.
const base = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="2.2" {...base}>
      <path d="M15 18 9 12l6-6" />
    </svg>
  );
}
export function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="2.2" {...base}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
export function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2.4" {...base}>
      <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
    </svg>
  );
}
export function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" strokeWidth="2.4" {...base}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
export function CameraIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2" {...base}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2Z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}
