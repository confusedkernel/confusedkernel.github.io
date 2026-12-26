/* Shared helpers for the page's scripts, on one global (papercut keeps its own on
   window.__papercut). Scripts load with `defer`, in the order index.html lists them. */
window.site = {
  USER: "confusedkernel",

  reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)"),

  /* el("p", {className: "x"}, child, "text", null, ...): falsy children are skipped. */
  el: function (tag, props) {
    var node = Object.assign(document.createElement(tag), props || {});
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) node.append(arguments[i]);
    return node;
  },

  formatDate: (function () {
    var fmt = new Intl.DateTimeFormat("en-US", {year: "numeric", month: "short", day: "2-digit"});
    return function (iso) {return fmt.format(new Date(iso));};
  })(),

  isTyping: function (target) {
    return !!(target.closest && target.closest("input, textarea, select, [contenteditable]"));
  }
};
