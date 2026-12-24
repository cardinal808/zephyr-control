import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  PREFS_EVENT,
  langChoice,
  localeOf,
  panelDark,
  panelLanguage,
  setLangChoice,
  setThemeChoice,
  themeChoice,
} from "../src/prefs";
import type { Hass } from "../src/types";

const hass = (language: string, darkMode: boolean) => ({ language, locale: { language }, themes: { darkMode } }) as unknown as Hass;

// A browser window with storage, as the panel has it.
const store = new Map<string, string>();
vi.stubGlobal(
  "window",
  Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  }),
);

describe("weergave: taal en thema per browser", () => {
  beforeEach(() => {
    setLangChoice("auto");
    setThemeChoice("auto");
  });

  it("follows Home Assistant on automatic", () => {
    expect(panelLanguage(hass("nl", false))).toBe("nl");
    expect(panelLanguage(hass("de", false))).toBe("en");
    expect(panelDark(hass("nl", true))).toBe(true);
  });

  it("keeps a choice, which wins over Home Assistant", () => {
    const seen = vi.fn();
    window.addEventListener(PREFS_EVENT, seen);
    setLangChoice("nl");
    setThemeChoice("light");
    expect(langChoice()).toBe("nl");
    expect(themeChoice()).toBe("light");
    expect(panelLanguage(hass("en-GB", true))).toBe("nl");
    expect(panelDark(hass("en-GB", true))).toBe(false);
    expect(seen).toHaveBeenCalledTimes(2);
    expect(store.get("zephyr_control_language")).toBe("nl");
    window.removeEventListener(PREFS_EVENT, seen);
  });

  it("formats in the panel's language: Home Assistant's locale when it matches", () => {
    expect(localeOf(hass("en-GB", false), "en")).toBe("en-GB");
    expect(localeOf(hass("en-GB", false), "nl")).toBe("nl");
    expect(localeOf(hass("nl-BE", false), "nl")).toBe("nl-BE");
  });
});
