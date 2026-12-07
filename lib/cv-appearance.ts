import type { ResumeTemplate } from "./cv-types";

// Appearance choices for the CV document itself (not the app UI): an accent
// colour for the name, headings, header rule and skill chips, and a font
// size step for all of the document's text. Both apply identically to the
// on-screen preview and the exported PDF, which share these values.

export interface AccentPreset {
  key: string;
  label: string;
  accent: string;
  soft: string;
}

export const ACCENTS: AccentPreset[] = [
  { key: "maroon", label: "Maroon", accent: "#9A4F4A", soft: "#F9E9E1" },
  { key: "navy", label: "Navy", accent: "#17324D", soft: "#E8EEF2" },
  { key: "green", label: "Green", accent: "#1E5B43", soft: "#E3EFE8" },
  { key: "brown", label: "Brown", accent: "#7A4E21", soft: "#F5EBDD" },
  { key: "teal", label: "Teal", accent: "#0F5E68", soft: "#E1EFF0" },
  { key: "plum", label: "Plum", accent: "#5B3A6E", soft: "#EEE7F2" },
];

export const FONT_SCALES: { key: string; label: string; value: number }[] = [
  { key: "s", label: "صغير", value: 0.9 },
  { key: "m", label: "متوسط", value: 1 },
  { key: "l", label: "كبير", value: 1.15 },
];

export function isAccentKey(value: unknown): boolean {
  return typeof value === "string" && ACCENTS.some((preset) => preset.key === value);
}

export function sanitizeFontScale(value: unknown): number {
  return FONT_SCALES.some((step) => step.value === value) ? (value as number) : 1;
}

/** The active accent: the user's swatch if one is chosen, else the
 *  template's own colour (warm → maroon, classic → navy). */
export function resolveAccent(resume: { template: ResumeTemplate; accentKey: string | null }): AccentPreset {
  const chosen = ACCENTS.find((preset) => preset.key === resume.accentKey);
  if (chosen) return chosen;
  return resume.template === "classic" ? ACCENTS[1] : ACCENTS[0];
}
