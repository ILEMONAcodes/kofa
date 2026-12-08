export const themeStorageKey = "kofa-theme";

export type Theme = "light" | "dark";

// Set the document theme before the browser paints, including on direct visits.
export const themeBootstrap = `
  (() => {
    const key = ${JSON.stringify(themeStorageKey)};
    const apply = (value) => {
      document.documentElement.dataset.theme = value === "dark" ? "dark" : "light";
    };
    try {
      apply(window.localStorage.getItem(key));
    } catch {
      apply("light");
    }
    window.addEventListener("storage", (event) => {
      if (event.storageArea === window.localStorage && (event.key === key || event.key === null)) {
        apply(event.newValue);
      }
    });
  })();
`;
