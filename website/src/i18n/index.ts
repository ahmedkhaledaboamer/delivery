import type { Locale } from "./config";
import { ar } from "./dictionaries/ar";
import { en, type Dictionary } from "./dictionaries/en";

const dictionaries: Record<Locale, Dictionary> = { en, ar };

/** Server-side: pass the slices you need to Client Components as props. */
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale];

export type { Dictionary };
