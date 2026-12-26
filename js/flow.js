/* Cover flow: the sites as a row of 3D cards, plus the slider under it.
   Exposes site.flow for search.js, and fires "sites:ready" on document once the
   cards are built. */
(function () {
  var el = site.el;
  var stage = document.getElementById("stage");
  var track = document.getElementById("track");
  var status = document.getElementById("status");
  var live = document.getElementById("live");
  var scrubRow = document.getElementById("scrub-row");
  var scrub = document.getElementById("scrub");
  var counter = document.getElementById("counter");
  var hint = document.getElementById("hint");

  var ANGLE = 62;     // side cards' turn, in degrees
  var projects = [];
  var cards = [];
  var pos = 0;        // fractional index currently shown at the front
  var target = 0;     // index the flow is heading to
  var active = -1;    // index of the card treated as the front one
  var cw = 0;         // card width in px
  var anim = 0;       // rAF id of the running glide
  var scrubbing = false;

  function pad(n) {return String(n).padStart(2, "0");}
  function clampIndex(i) {return Math.max(0, Math.min(projects.length - 1, i));}

  function measure() {
    cw = cards.length ? cards[0].offsetWidth : 0;
  }

  /* ---- Cards ---- */

  function buildCard(p) {
    var parts = p.repo.split("/");
    var cover = "https://opengraph.githubassets.com/1/" + parts[3] + "/" + parts[4];
    return el("div", {className: "card"},
      el("div", {className: "cover"},
        el("img", {src: cover, alt: "", loading: "lazy", decoding: "async", draggable: false})),
      el("div", {className: "card-body"},
        el("time", {className: "card-date", dateTime: p.pushed.slice(0, 10), textContent: site.formatDate(p.pushed)}),
        el("h3", {className: "card-title"}, el("a", {href: p.url, textContent: p.name})),
        p.description ? el("p", {className: "card-desc", textContent: p.description}) : null,
        el("div", {className: "card-foot"},
          p.language ? el("span", {className: "tag", textContent: p.language}) : el("span"),
          el("a", {className: "card-source", href: p.repo}, "Source ↗"))
      )
    );
  }

  /* Only the front card is exposed to assistive tech and the tab order. */
  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach(function (c, j) {
      var on = j === i;
      c.classList.toggle("is-active", on);
      if (on) c.removeAttribute("aria-hidden");
      else c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("a").forEach(function (a) {a.tabIndex = on ? 0 : -1;});
    });
    counter.textContent = pad(i + 1) + " / " + pad(projects.length);
    live.textContent = projects[i].name + ", " + (i + 1) + " of " + projects.length;
  }

  /* Place every card for the current pos: the front one faces out, the rest
     stand turned and stacked to either side. */
  function layout() {
    var gap = cw * .8, spread = cw * .22, depth = cw * .55;
    for (var i = 0; i < cards.length; i++) {
      var d = i - pos, a = Math.abs(d), s = d < 0 ? -1 : 1;
      var x, z, r;
      if (a < 1) {
        x = d * gap; z = -a * depth; r = -d * ANGLE;
      } else {
        x = s * (gap + (a - 1) * spread); z = -depth; r = -s * ANGLE;
      }
      var c = cards[i];
      c.style.transform = "translateY(var(--lift, 0px)) translateX(" + x.toFixed(2) + "px) translateZ(" +
        z.toFixed(2) + "px) rotateY(" + r.toFixed(2) + "deg)";
      c.style.setProperty("--d", Math.min(a, 1).toFixed(3));
      c.style.visibility = a > 7 ? "hidden" : "";
      c.style.zIndex = String(1000 - Math.round(a * 10));
    }
    if (!scrubbing) scrub.value = String(pos);
    setActive(clampIndex(Math.round(pos)));
  }

  /* ---- Movement ---- */

  function stopGlide() {
    cancelAnimationFrame(anim);
    anim = 0;
    track.classList.remove("is-moving");
  }

  /* Glide pos to an index; cards and slider thumb move together, frame by frame. */
  function go(i) {
    target = clampIndex(i);
    stopGlide();
    var from = pos, dist = Math.abs(target - from);
    if (site.reducedMotion.matches || dist < .001) {
      pos = target;
      layout();
      return;
    }
    var duration = Math.min(900, 380 + 120 * dist), start = 0;
    track.classList.add("is-moving");
    function tick(now) {
      if (!start) start = now;
      var k = Math.min(1, (now - start) / duration);
      pos = from + (target - from) * (1 - Math.pow(1 - k, 4)); // ease-out quart
      layout();
      if (k < 1) anim = requestAnimationFrame(tick);
      else stopGlide();
    }
    anim = requestAnimationFrame(tick);
  }

  function open(i, newTab) {
    var url = projects[i].url;
    if (newTab) window.open(url, "_blank", "noopener");
    else window.location.href = url;
  }

  /* ---- Pointer: drag to scrub, flick to coast, tap a card to bring it forward or open it ---- */

  var drag = null;
  var justDragged = false;

  stage.addEventListener("pointerdown", function (e) {
    if (!cards.length || e.button !== 0) return;
    drag = {
      x: e.clientX, startPos: pos, moved: false, id: e.pointerId,
      card: e.target.closest(".card"), link: e.target.closest(".card.is-active a"),
      samples: [{x: e.clientX, t: e.timeStamp}], newTab: e.metaKey || e.ctrlKey
    };
  });

  stage.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
      stopGlide();
      drag.startPos = pos;
      drag.x = e.clientX;
      dx = 0;
    }
    var unit = cw * .45;
    pos = Math.max(-.4, Math.min(projects.length - .6, drag.startPos - dx / unit));
    layout();
    drag.samples.push({x: e.clientX, t: e.timeStamp});
    if (drag.samples.length > 5) drag.samples.shift();
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    stage.classList.remove("is-dragging");
    if (d.moved) {
      justDragged = true;
      setTimeout(function () {justDragged = false;}, 0);
      var first = d.samples[0], last = d.samples[d.samples.length - 1];
      var v = (last.x - first.x) / Math.max(1, last.t - first.t); // px per ms
      go(Math.round(pos - v * 160 / (cw * .45)));
    } else if (d.card && !d.link && e.type === "pointerup") {
      var i = cards.indexOf(d.card);
      if (i === target && Math.abs(pos - i) < .5) open(i, d.newTab);
      else go(i);
    }
  }

  // A drag that ends over a link must not also follow it.
  stage.addEventListener("click", function (e) {
    if (justDragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  /* ---- Wheel / trackpad: each notch of travel steps one card ---- */

  var wheelAcc = 0, wheelTimer = 0;
  stage.addEventListener("wheel", function (e) {
    if (!cards.length) return;
    var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.deltaMode === 1) delta *= 30;
    var atEdge = (delta < 0 && target === 0) || (delta > 0 && target === projects.length - 1);
    if (atEdge && Math.abs(e.deltaY) > Math.abs(e.deltaX)) return; // let the page scroll on
    e.preventDefault();
    wheelAcc += delta;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () {wheelAcc = 0;}, 160);
    if (Math.abs(wheelAcc) >= 60) {
      go(target + (wheelAcc > 0 ? 1 : -1));
      wheelAcc = 0;
    }
  }, {passive: false});

  /* ---- Keyboard ---- */

  document.addEventListener("keydown", function (e) {
    if (!cards.length || e.altKey || e.metaKey || e.ctrlKey) return;
    var t = e.target;
    if (site.isTyping(t) || (t.closest && t.closest(".search-component"))) return;
    if (e.key === "ArrowLeft") go(target - 1);
    else if (e.key === "ArrowRight") go(target + 1);
    else if (e.key === "Home" && t === stage) go(0);
    else if (e.key === "End" && t === stage) go(projects.length - 1);
    else if (e.key === "Enter" && t === stage) open(target);
    else return;
    e.preventDefault();
  });

  /* ---- Slider: the flow follows the thumb continuously, then settles on the nearest card ---- */

  scrub.addEventListener("input", function () {
    stopGlide();
    scrubbing = true;
    track.classList.add("is-moving");
    pos = Number(scrub.value);
    target = clampIndex(Math.round(pos));
    layout();
  });

  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    go(Math.round(Number(scrub.value)));
  }
  scrub.addEventListener("change", endScrub);
  scrub.addEventListener("pointerup", endScrub);

  // Keys step whole cards rather than the range's fractional steps.
  scrub.addEventListener("keydown", function (e) {
    var to = {
      ArrowLeft: target - 1, ArrowDown: target - 1, PageDown: target - 1,
      ArrowRight: target + 1, ArrowUp: target + 1, PageUp: target + 1,
      Home: 0, End: projects.length - 1
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  });

  var resizeFrame = 0;
  window.addEventListener("resize", function () {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(function () {
      measure();
      layout();
    });
  });

  /* ---- Public API (used by search.js) ---- */

  site.flow = {
    ready: false,
    projects: function () {return projects;},
    /* Bring a site to the front and move focus to the carousel. */
    show: function (i) {
      go(i);
      stage.focus({preventScroll: true});
      stage.scrollIntoView({behavior: site.reducedMotion.matches ? "auto" : "smooth", block: "center"});
    }
  };

  /* ---- Boot ---- */

  function render(list) {
    projects = list;
    track.replaceChildren();
    if (!projects.length) {
      status.textContent = "No sites yet.";
      return;
    }
    status.hidden = true;
    cards = projects.map(buildCard);
    track.append.apply(track, cards);
    scrub.max = String(projects.length - 1);
    scrubRow.hidden = projects.length < 2;
    hint.hidden = projects.length < 2;
    measure();
    layout();
    site.flow.ready = true;
    document.dispatchEvent(new CustomEvent("sites:ready"));
  }

  site.loadProjects()
    .then(render)
    .catch(function (err) {
      console.error(err);
      status.replaceChildren(
        "Couldn't load sites right now. ",
        el("a", {href: "https://github.com/" + site.USER + "?tab=repositories", textContent: "See them on GitHub."})
      );
    });
})();
