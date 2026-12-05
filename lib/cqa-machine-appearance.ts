import { z } from "zod";

export const machineColour = z.string().regex(/^#[\da-f]{6}$/i);
export const appearanceSchema = z.object({
  version: z.literal(1),
  typography: z.enum(["modern", "editorial", "technical"]),
  glass: z.enum(["clear", "smoked", "frosted"]),
  compartments: z.enum(["grid", "shelf"]),
  buttons: z.enum(["rounded", "square"]),
  finish: z.enum(["graphite", "chrome"]),
}).strict();

export type MachineAppearance = z.infer<typeof appearanceSchema>;
export const defaultAppearance: MachineAppearance = {
  version: 1,
  typography: "modern",
  glass: "clear",
  compartments: "grid",
  buttons: "rounded",
  finish: "graphite",
};

export function readAppearance(value: unknown): MachineAppearance {
  const result = appearanceSchema.safeParse(value);
  return result.success ? result.data : defaultAppearance;
}

export function brandColour(value: unknown) {
  const result = machineColour.safeParse(value);
  return result.success ? result.data : undefined;
}

/** Uploaded brand media or an existing local asset; reject script and data schemes. */
export function machineImage(value: unknown): string | undefined {
  if (typeof value !== "string" || /[\\\u0000-\u001f\u007f]/.test(value)) return;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* A missing image leaves the text header and offer usable. */ }
}
