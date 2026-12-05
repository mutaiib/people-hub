/**
 * The handwritten job title and team beside Home's greeting (owner, 5 Dec, check 39). It writes
 * itself in on every visit to Home (CSS `.ph-hand-note`); it stays still under reduced motion or
 * when "Play animations" is off on this device.
 */
export function HandNote({ text }: { text: string }) {
  return <span className="ph-hand-note">{text}</span>;
}
