(() => {
  const preference = window.matchMedia("(prefers-color-scheme: dark)");
  const key = "niege-theme";
  let selected;
  try { selected = localStorage.getItem(key); } catch {}
  const apply = () => {
    const theme = selected || (preference.matches ? "dark" : "light");
    document.documentElement.dataset.theme = theme;
    const button = document.getElementById("theme");
    if (!button) return;
    button.textContent = theme === "dark" ? "☼" : "☾";
    const label = theme === "dark" ? button.dataset.light : button.dataset.dark;
    button.setAttribute("aria-label", label);
    button.title = label;
  };
  apply();
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("theme").addEventListener("click", () => {
      selected = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, selected); } catch {}
      apply();
    });
  });
  preference.addEventListener("change", apply);
})();
