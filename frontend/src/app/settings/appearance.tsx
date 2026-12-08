"use client";

import { useSyncExternalStore } from "react";
import { themeStorageKey, type Theme } from "@/lib/theme";
import { Icon } from "@/components/common/icon";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function selectTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The current page can still apply the preference if storage is unavailable.
  }
}

export function Appearance() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light");
  return (
    <section className="surface-sheet settings-sheet" data-entrance="center" data-entrance-delay="1" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">Appearance</h2>
      <fieldset aria-labelledby="appearance-heading" aria-describedby="appearance-description">
        <p id="appearance-description" className="text-muted">
          Choose how Kof’a looks on this device.
        </p>
        <div className="appearance-options">
          {(["light", "dark"] as const).map((mode) => (
            <label key={mode} className="appearance-option">
              <Icon name={mode === "light" ? "sun" : "moon"} />
              <span>{mode === "light" ? "Light" : "Dark"}</span>
              <input
                type="radio"
                name="appearance"
                value={mode}
                checked={theme === mode}
                onChange={() => selectTheme(mode)}
              />
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
