/* Search: in the header on desktop, in the menu on mobile (papercut search-toggle.js).
   Filters the sites by name, description and language; picking a result brings
   that card to the front of the flow. */
(function () {
  var el = site.el;
  var menu = document.getElementById("mobile-nav");
  var instances = [];
  var MAX_RESULTS = 6;

  function highlight(text, q) {
    var frag = document.createDocumentFragment();
    var lower = text.toLowerCase(), i = 0, at;
    while (q && (at = lower.indexOf(q, i)) >= 0) {
      frag.append(text.slice(i, at), el("mark", {className: "search-hit", textContent: text.slice(at, at + q.length)}));
      i = at + q.length;
    }
    frag.append(text.slice(i));
    return frag;
  }

  /* Name prefix first, then name contains, then description or language. */
  function matches(q) {
    return site.flow.projects()
      .map(function (p, i) {
        var name = p.name.toLowerCase();
        var rest = ((p.description || "") + " " + (p.language || "")).toLowerCase();
        var rank = name.indexOf(q) === 0 ? 0 : name.indexOf(q) > 0 ? 1 : rest.indexOf(q) >= 0 ? 2 : -1;
        return {p: p, i: i, rank: rank};
      })
      .filter(function (m) {return m.rank >= 0;})
      .sort(function (a, b) {return a.rank - b.rank || a.i - b.i;});
  }

  function setup(component) {
    function part(name) {return component.querySelector("[data-search-" + name + "]");}
    var form = part("form"), button = part("button"), input = part("input"), panel = part("popover");
    var results = part("results"), statusNode = part("status"), empty = part("empty"), footer = part("footer");

    function show(state) {
      statusNode.hidden = !state.status;
      results.hidden = !state.results;
      footer.hidden = !state.results;
      empty.hidden = !state.empty;
      panel.classList.toggle("is-empty", !!state.empty);
    }

    function render() {
      var raw = input.value.trim(), q = raw.toLowerCase();
      panel.hidden = !q;
      if (button) button.setAttribute("aria-expanded", q ? "true" : "false");
      if (!q) return;
      if (!site.flow.ready) {
        statusNode.textContent = "Loading sites…";
        show({status: true});
        return;
      }
      var found = matches(q);
      if (!found.length) {
        show({empty: true});
        return;
      }
      show({status: true, results: true});
      statusNode.textContent = found.length + " result" + (found.length === 1 ? "" : "s") + " for \"" + raw + "\"";
      results.replaceChildren.apply(results, found.slice(0, MAX_RESULTS).map(function (m) {
        var b = el("button", {type: "button", className: "search-result"},
          el("span", {className: "search-result__title"}, highlight(m.p.name, q)),
          el("span", {className: "search-result__meta"},
            site.formatDate(m.p.pushed) + (m.p.language ? " · " + m.p.language.toLowerCase() : "")),
          m.p.description ? el("span", {className: "search-result__excerpt"}, highlight(m.p.description, q)) : null
        );
        b.dataset.index = m.i;
        return b;
      }));
    }

    function open() {
      component.classList.add("is-open");
      if (button) button.setAttribute("aria-label", "Search");
      render();
    }

    function close(clear) {
      if (clear) input.value = "";
      panel.hidden = true;
      if (!input.value.trim()) {
        component.classList.remove("is-open");
        if (button) button.setAttribute("aria-label", "Open search");
      }
      if (button) button.setAttribute("aria-expanded", "false");
    }

    function pick(i) {
      close(true);
      input.blur();
      menu.open = false;
      site.flow.show(i);
    }

    /* One highlighted result at a time, shared by mouse and keyboard (as in papercut). */
    function items() {return panel.hidden ? [] : Array.prototype.slice.call(results.children);}
    function setHighlight(node) {
      items().forEach(function (n) {n.classList.toggle("is-active", n === node);});
    }

    if (button) button.addEventListener("click", function () {
      open();
      input.focus({preventScroll: true});
    });
    input.addEventListener("focus", open);
    input.addEventListener("input", render);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var chosen = results.querySelector(".is-active") || items()[0];
      if (chosen) pick(Number(chosen.dataset.index));
    });
    results.addEventListener("click", function (e) {
      var b = e.target.closest(".search-result");
      if (b) pick(Number(b.dataset.index));
    });
    results.addEventListener("mousemove", function (e) {
      var b = e.target.closest(".search-result");
      if (b) setHighlight(b);
    });

    component.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        close(true);
        input.blur();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      var list = items();
      if (!list.length) return;
      e.preventDefault();
      var at = list.indexOf(results.querySelector(".is-active"));
      var next = e.key === "ArrowDown" ? Math.min(list.length - 1, at + 1) : at - 1;
      if (next < 0) {
        setHighlight(null);
        input.focus({preventScroll: true});
        return;
      }
      setHighlight(list[next]);
      list[next].focus({preventScroll: true});
      list[next].scrollIntoView({block: "nearest"});
    });

    document.addEventListener("click", function (e) {
      if (!component.contains(e.target)) close(false);
    });

    return {
      component: component,
      input: input,
      open: open,
      close: close,
      refresh: function () {if (!panel.hidden) render();}
    };
  }

  document.querySelectorAll("[data-search-component]").forEach(function (c) {instances.push(setup(c));});

  function inMenu(s) {return menu.contains(s.component);}

  // Closing the menu clears its search.
  menu.addEventListener("toggle", function () {
    if (!menu.open) instances.filter(inMenu).forEach(function (s) {s.close(true);});
  });

  // A search typed before the sites arrived updates once they do.
  document.addEventListener("sites:ready", function () {
    instances.forEach(function (s) {s.refresh();});
  });

  // "/" or Cmd/Ctrl-K: the header search on desktop; on mobile, open the menu and focus its search.
  document.addEventListener("keydown", function (e) {
    var slash = e.key === "/" && !site.isTyping(e.target) && !e.metaKey && !e.ctrlKey;
    var cmdK = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);
    if (!slash && !cmdK) return;
    e.preventDefault();
    var target = instances.filter(function (s) {return !inMenu(s) && s.component.offsetParent !== null;})[0];
    if (!target) {
      menu.open = true;
      target = instances.filter(inMenu)[0];
    }
    if (!target) return;
    target.open();
    target.input.focus({preventScroll: true});
  });
})();
