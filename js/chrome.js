/* Page chrome: brand scramble, sticky header behaviour, mobile menu, footer year. */

/* ---- Brand: "Tyler" scrambles into "@confusedkernel" through Index's ASCII glyphs ---- */
(function () {
  var GLYPHS = ".:xo*";
  var REST = "Tyler";
  var HOVER = "@" + site.USER;
  var DURATION = 420;
  var link = document.querySelector(".site-brand");
  var text = document.getElementById("brand-text");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var frame = 0;
  var shown = REST;

  function scrambleTo(target) {
    cancelAnimationFrame(frame);
    text.classList.toggle("is-handle", target === HOVER);
    if (site.reducedMotion.matches) {
      text.textContent = shown = target;
      return;
    }
    var from = shown;
    var start = 0;
    // Each slot settles at its own moment, roughly left to right.
    var settle = [];
    for (var i = 0; i < target.length; i++) settle.push(.25 + .6 * (i / target.length) + Math.random() * .15);

    function tick(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / DURATION);
      var len = Math.round(from.length + (target.length - from.length) * Math.min(1, t * 2));
      var out = "";
      for (var i = 0; i < len; i++) {
        if (i < target.length && t >= settle[i]) out += target[i];
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      text.textContent = shown = t < 1 ? out : target;
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  link.addEventListener("pointerenter", function () {if (finePointer.matches) scrambleTo(HOVER);});
  link.addEventListener("pointerleave", function () {if (finePointer.matches) scrambleTo(REST);});
  link.addEventListener("focus", function () {if (link.matches(":focus-visible")) scrambleTo(HOVER);});
  link.addEventListener("blur", function () {scrambleTo(REST);});
})();

/* ---- Header: rule once scrolled, breakpoint fold, mobile menu ---- */
(function () {
  var header = document.getElementById("site-header");
  var menu = document.getElementById("mobile-nav");

  // The menu lists the same links as the desktop nav; copy them rather than
  // keeping two lists in the markup.
  var desktopList = header.querySelector(".header-nav-desktop .nav-list");
  menu.querySelector(".mobile-nav__panel").append(desktopList.cloneNode(true));

  // Rule + drop shadow once scrolled (papercut header-divider.js).
  function sync() {
    header.classList.toggle("is-scrolled", window.scrollY > 0);
    header.classList.toggle("is-mobile-menu-open", menu.open);
  }
  window.addEventListener("scroll", sync, {passive: true});
  menu.addEventListener("toggle", sync);
  sync();

  document.addEventListener("click", function (e) {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });

  // Fold the nav into the burger (and back out) when crossing 861px
  // (papercut header-collapse.js + utils.animateOnBreakpoint).
  var foldTimer = 0;
  window.matchMedia("(min-width: 861px)").addEventListener("change", function (e) {
    if (e.matches && menu.open) menu.open = false;
    clearTimeout(foldTimer);
    header.classList.remove("is-nav-expanding", "is-nav-collapsing");
    if (site.reducedMotion.matches) return;
    void header.offsetWidth; // restart on a quick back-and-forth resize
    header.classList.add(e.matches ? "is-nav-expanding" : "is-nav-collapsing");
    foldTimer = setTimeout(function () {
      header.classList.remove("is-nav-expanding", "is-nav-collapsing");
    }, 520);
  });
})();

/* ---- Footer ---- */
document.getElementById("year").textContent = new Date().getFullYear();
