/** Up to two capital letters from a name: "Priya Nair" gives "PN". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** A soft colour that stays the same for the same name. Dark text on it is well above 4.5:1. */
export function tintOf(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `oklch(0.9 0.06 ${hash % 360})`;
}
