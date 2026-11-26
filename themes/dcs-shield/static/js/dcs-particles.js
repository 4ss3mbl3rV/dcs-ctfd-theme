/*
 * DCS particle headers: a connected-node network behind every page header
 * (.jumbotron) and the home-page hero (.dcs-hero). Shared by the dcs-shield
 * front-end theme and the dcs_admin_theme plugin. Needs particles.min.js
 * (particles.js 2.0.0, MIT) loaded first.
 *
 * - Colours follow the brand and the current light/dark mode, and re-colour
 *   when the visitor toggles the mode.
 * - Hovering anywhere over a header draws lines to the cursor ("grab").
 * - Reduced-motion users get a still network (no movement).
 * - Admins can turn it off: Theme Settings → Header particles → Off.
 */
(function () {
  "use strict";

  var SELECTOR = ".jumbotron, .dcs-hero";
  var mounted = []; // { host, layer, pjs }

  function enabled() {
    try {
      var ts = (window.init && window.init.themeSettings) || {};
      return ts.header_particles !== "off";
    } catch (e) {
      return true;
    }
  }

  function isDark() {
    return document.documentElement.getAttribute("data-bs-theme") === "dark";
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // onBlue: drawn over the blue gradient header (light mode) → white network
  function config(dark, onBlue, count) {
    var nodes, line, lineOpacity;
    if (onBlue) {
      nodes = ["#ffffff", "#cfe9ff"];
      line = "#e3f2ff";
      lineOpacity = 0.32;
    } else if (dark) {
      nodes = ["#22d3ee", "#3d9bff", "#7fb6ff"];
      line = "#3d9bff";
      lineOpacity = 0.28;
    } else {
      nodes = ["#1367d2", "#2a8cff"];
      line = "#1367d2";
      lineOpacity = 0.16;
    }
    return {
      particles: {
        number: { value: count, density: { enable: false } },
        color: { value: nodes },
        shape: { type: "circle" },
        opacity: {
          value: 0.75,
          random: true,
          anim: { enable: true, speed: 0.5, opacity_min: 0.25, sync: false },
        },
        size: { value: 3, random: true, anim: { enable: false } },
        line_linked: { enable: true, distance: 135, color: line, opacity: lineOpacity, width: 1 },
        move: {
          enable: !reducedMotion(),
          speed: 0.9,
          direction: "none",
          random: true,
          straight: false,
          out_mode: "out",
          bounce: false,
        },
      },
      interactivity: {
        detect_on: "canvas",
        events: {
          onhover: { enable: true, mode: "grab" },
          onclick: { enable: false },
          resize: true,
        },
        modes: { grab: { distance: 170, line_linked: { opacity: dark || onBlue ? 0.75 : 0.45 } } },
      },
      retina_detect: true,
    };
  }

  // particles.js only listens on its own canvas, which sits behind the header
  // text, so forward pointer movement from the whole header to it.
  function forwardPointer(entry) {
    entry.host.addEventListener("mousemove", function (e) {
      var p = entry.pjs;
      if (!p) return;
      var r = p.canvas.el.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      if (p.tmp.retina) {
        x *= p.canvas.pxratio;
        y *= p.canvas.pxratio;
      }
      p.interactivity.mouse.pos_x = x;
      p.interactivity.mouse.pos_y = y;
      p.interactivity.status = "mousemove";
    });
    entry.host.addEventListener("mouseleave", function () {
      var p = entry.pjs;
      if (!p) return;
      p.interactivity.mouse.pos_x = null;
      p.interactivity.mouse.pos_y = null;
      p.interactivity.status = "mouseleave";
    });
  }

  // Stop and remove one instance without particles.js's destroypJS()
  // (which also wipes the global registry and breaks later instances).
  function teardown(entry) {
    if (!entry.pjs) return;
    try {
      cancelAnimationFrame(entry.pjs.fn.drawAnimFrame);
      entry.pjs.fn.drawAnimFrame = null;
      entry.pjs.particles.move.enable = false;
    } catch (e) {
      /* ignore */
    }
    var list = window.pJSDom || [];
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].pJS === entry.pjs) list.splice(i, 1);
    }
    var canvas = entry.layer.querySelector("canvas");
    if (canvas) canvas.remove();
    entry.pjs = null;
  }

  function start(entry) {
    var dark = isDark();
    var onBlue = entry.host.classList.contains("jumbotron") && !dark;
    // ~1 node per 4,500 px², kept between 28 and 110 so short headers aren't sparse
    var area = entry.layer.offsetWidth * entry.layer.offsetHeight;
    var count = Math.max(28, Math.min(110, Math.round(area / 4500)));
    window.particlesJS(entry.layer.id, config(dark, onBlue, count));
    var list = window.pJSDom || [];
    entry.pjs = list.length ? list[list.length - 1].pJS : null;
    var canvas = entry.layer.querySelector("canvas");
    if (canvas) {
      canvas.style.display = "block";
      canvas.style.position = "absolute";
      canvas.style.top = "0";
      canvas.style.left = "0";
    }
  }

  function mountAll() {
    if (typeof window.particlesJS !== "function" || !enabled()) return;
    document.querySelectorAll(SELECTOR).forEach(function (host, i) {
      if (host.querySelector(":scope > .dcs-particles")) return;
      var layer = document.createElement("div");
      layer.className = "dcs-particles";
      layer.id = "dcs-particles-" + i;
      layer.setAttribute("aria-hidden", "true");
      // Pin the layer with inline styles so it never depends on the stylesheet.
      // (If the canvas ends up in normal flow, particles.js re-sizes it from its
      // own height on every resize and, on HiDPI screens, the header keeps growing.)
      var isHero = host.classList.contains("dcs-hero");
      layer.style.position = "absolute";
      layer.style.top = "0";
      layer.style.bottom = "0";
      if (!isHero) {
        // the home hero's layer is full-bleed (width set in CSS)
        layer.style.left = "0";
        layer.style.right = "0";
      }
      layer.style.overflow = "hidden";
      layer.style.zIndex = "0";
      layer.style.pointerEvents = "none";
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      if (!isHero) host.style.overflow = "hidden";
      // keep the header's own content above the network
      Array.prototype.forEach.call(host.children, function (child) {
        if (getComputedStyle(child).position === "static") {
          child.style.position = "relative";
          child.style.zIndex = "1";
        }
      });
      host.insertBefore(layer, host.firstChild);
      host.classList.add("dcs-has-particles");
      var entry = { host: host, layer: layer, pjs: null };
      mounted.push(entry);
      forwardPointer(entry);
      start(entry);
    });
  }

  function recolour() {
    mounted.forEach(function (entry) {
      teardown(entry);
      start(entry);
    });
  }

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    mountAll();
    new MutationObserver(recolour).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-bs-theme"],
    });
  });
})();
