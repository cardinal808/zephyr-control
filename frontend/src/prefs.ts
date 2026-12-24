// *Weergave* in the settings: the language and the theme, both per browser (localStorage), like the
// theme in ZEPHYR. *auto* follows Home Assistant. Without storage (private mode) a choice lasts
// until the page reloads.
import { language, type Lang } from "./i18n";
import type { Hass } from "./types";

export type LangChoice = "auto" | Lang;
export type ThemeChoice = "auto" | "light" | "dark";

const LANG_KEY = "zephyr_control_language";
const THEME_KEY = "zephyr_control_theme";
/** Sent on window when a choice changes, so the panel draws again. */
export const PREFS_EVENT = "zephyr-control-prefs";

const memory: { lang?: LangChoice; theme?: ThemeChoice } = {};

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    if (value === "auto") window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // No storage: kept in memory below.
  }
  window.dispatchEvent(new Event(PREFS_EVENT));
}

export function langChoice(): LangChoice {
  const v = memory.lang ?? read(LANG_KEY);
  return v === "nl" || v === "en" ? v : "auto";
}

export function setLangChoice(choice: LangChoice): void {
  memory.lang = choice;
  write(LANG_KEY, choice);
}

export function themeChoice(): ThemeChoice {
  const v = memory.theme ?? read(THEME_KEY);
  return v === "light" || v === "dark" ? v : "auto";
}

export function setThemeChoice(choice: ThemeChoice): void {
  memory.theme = choice;
  write(THEME_KEY, choice);
}

/** The panel's language: the choice, else that of Home Assistant. */
export function panelLanguage(hass: Hass | undefined, choice: LangChoice = langChoice()): Lang {
  return choice === "auto" ? language(hass?.locale?.language ?? hass?.language) : choice;
}

/** Dark or not: the choice, else Home Assistant's theme. */
export function panelDark(hass: Hass | undefined, choice: ThemeChoice = themeChoice()): boolean {
  return choice === "auto" ? Boolean(hass?.themes?.darkMode) : choice === "dark";
}

/** The locale for dates, times and numbers: Home Assistant's when it is in the panel's language,
 * else that language (Dutch: 24 hours). */
export function localeOf(hass: Hass | undefined, lang: Lang): string {
  const own = hass?.locale?.language ?? hass?.language;
  return own && language(own) === lang ? own : lang;
}
