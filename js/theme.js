/* Theme cycle: system → light → dark (papercut theme-switcher.js).
   The inline script in <head> applies a saved choice before first paint. */
(function () {
  var KEY = "papercut-theme";
  var THEMES = ["system", "light", "dark"];
  var button = document.getElementById("theme-cycle");

  function saved() {
    try {
      var t = localStorage.getItem(KEY);
      return THEMES.indexOf(t) >= 0 ? t : "system";
    } catch (e) {
      return "system";
    }
  }

  // Keep mobile browser chrome in step with the page background. Read the
  // resolved colour: --bg itself is an unresolved light-dark() value.
  function syncThemeColor() {
    var bg = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {m.setAttribute("content", bg);});
  }

  function apply(theme) {
    if (theme === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", theme);
    button.setAttribute("data-theme-current", theme);
    button.setAttribute("aria-label", "Theme: " + theme + ". Click to switch.");
    syncThemeColor();
  }

  button.addEventListener("click", function () {
    var next = THEMES[(THEMES.indexOf(button.getAttribute("data-theme-current")) + 1) % THEMES.length];
    try {localStorage.setItem(KEY, next);} catch (e) { }
    apply(next);
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if (saved() === "system") syncThemeColor();
  });

  apply(saved());
})();
