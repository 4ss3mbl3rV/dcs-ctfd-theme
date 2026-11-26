/* DCS Shield — small UI helpers (no build step needed) */
(function () {
  "use strict";

  // ---------- Highlight the current page in the navbar ----------
  function markActiveNav() {
    var here = window.location.pathname.replace(/\/+$/, "") || "/";
    document.querySelectorAll(".dcs-navbar .nav-link[href]").forEach(function (a) {
      var raw = a.getAttribute("href") || "";
      if (raw === "" || raw.charAt(0) === "#") return;
      var path = new URL(a.href, window.location.origin).pathname.replace(/\/+$/, "") || "/";
      if (path !== "/" && (here === path || here.indexOf(path + "/") === 0)) {
        a.classList.add("active");
        a.setAttribute("aria-current", "page");
      }
    });
  }

  // ---------- Console boot intro after login ----------
  // login.html / register.html set sessionStorage "dcs-boot" when the form is
  // submitted. The first page loaded afterwards plays the intro, but only if
  // the user is now logged in (a failed login just clears the flag).
  var BOOT_KEY = "dcs-boot";

  function armBootOnSubmit() {
    document.querySelectorAll("form[data-dcs-boot]").forEach(function (f) {
      f.addEventListener("submit", function () {
        try {
          sessionStorage.setItem(BOOT_KEY, "1");
        } catch (e) {
          /* storage blocked: no intro */
        }
      });
    });
  }

  function bootEnabled() {
    try {
      var ts = (window.init && window.init.themeSettings) || {};
      return ts.boot_intro !== "off";
    } catch (e) {
      return true;
    }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function finishBoot(overlay) {
    document.documentElement.classList.remove("dcs-booting");
    if (!overlay) return;
    overlay.classList.add("is-done");
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 450);
  }

  function playBoot() {
    var pending = false;
    try {
      pending = sessionStorage.getItem(BOOT_KEY) === "1";
      sessionStorage.removeItem(BOOT_KEY);
    } catch (e) {
      /* ignore */
    }

    var authed = window.init && window.init.userId;
    if (!pending || !authed || !bootEnabled()) {
      document.documentElement.classList.remove("dcs-booting");
      return;
    }

    var user = (window.init && window.init.userName) || "operator";
    var ctf = document.body.getAttribute("data-ctf-name") || "DCS CTF";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var overlay = el("div", "dcs-boot");
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");

    var panel = el("div", "dcs-boot-panel");
    var head = el("div", "dcs-boot-head");
    head.appendChild(el("span", "dcs-boot-dot"));
    head.appendChild(el("span", null, "DATA CYBER SHIELD // SECURE CONSOLE"));
    panel.appendChild(head);

    var log = el("div", "dcs-boot-log");
    panel.appendChild(log);

    var bar = el("div", "dcs-boot-bar");
    var fill = el("div", "dcs-boot-fill");
    bar.appendChild(fill);
    panel.appendChild(bar);

    var foot = el("div", "dcs-boot-foot");
    var pct = el("span", "dcs-boot-pct", "0%");
    foot.appendChild(pct);
    foot.appendChild(el("span", "dcs-boot-skip", "Click or press any key to skip"));
    panel.appendChild(foot);

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    var steps = [
      { tag: "INIT", text: "Booting " + ctf + " console" },
      { tag: " OK ", text: "Secure session established for " + user },
      { tag: " OK ", text: "Loading challenge index" },
      { tag: " OK ", text: "Syncing scoreboard telemetry" },
      { tag: " OK ", text: "Flag submission service online" },
      { tag: " OK ", text: "Threat feed: nominal" },
    ];

    var done = false;
    var timers = [];

    function end() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      document.removeEventListener("keydown", end, true);
      overlay.removeEventListener("click", end);
      finishBoot(overlay);
    }

    document.addEventListener("keydown", end, true);
    overlay.addEventListener("click", end);

    var stepMs = reduced ? 90 : 330;
    steps.forEach(function (s, i) {
      timers.push(
        setTimeout(function () {
          var line = el("div", "dcs-boot-line");
          line.appendChild(el("span", "dcs-boot-tag" + (s.tag === "INIT" ? " is-init" : ""), "[" + s.tag + "]"));
          line.appendChild(el("span", "dcs-boot-text", s.text));
          log.appendChild(line);
          var p = Math.round(((i + 1) / steps.length) * 100);
          fill.style.width = p + "%";
          pct.textContent = p + "%";
        }, 150 + i * stepMs)
      );
    });

    var grantedAt = 150 + steps.length * stepMs + 120;
    timers.push(
      setTimeout(function () {
        var g = el("div", "dcs-boot-granted", "ACCESS GRANTED");
        g.appendChild(el("span", "dcs-boot-welcome", "Welcome, " + user));
        log.appendChild(g);
      }, grantedAt)
    );
    timers.push(setTimeout(end, grantedAt + (reduced ? 400 : 900)));
  }

  // ---------- Countdown on the "not started" standby panel ----------
  function startCountdown() {
    var box = document.querySelector("[data-dcs-countdown]");
    if (!box) return;
    var start = parseInt(box.getAttribute("data-dcs-countdown"), 10) * 1000;
    if (!start || start <= Date.now()) return; // no future start: keep the plain message

    // future start: reveal countdown, switch the state label
    box.querySelectorAll("[data-dcs-when]").forEach(function (n) {
      n.hidden = false;
    });
    box.querySelectorAll("[data-dcs-idle]").forEach(function (n) {
      n.hidden = true;
    });
    var state = box.querySelector("[data-dcs-state]");
    if (state) state.textContent = "Standby";
    box.classList.add("is-counting");

    var label = box.querySelector("[data-dcs-start-label]");
    if (label) {
      var d = new Date(start);
      label.setAttribute("datetime", d.toISOString());
      try {
        label.textContent = d.toLocaleString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZoneName: "short",
        });
      } catch (e) {
        label.textContent = d.toString();
      }
    }

    var parts = {};
    ["d", "h", "m", "s"].forEach(function (k) {
      parts[k] = box.querySelector('[data-part="' + k + '"]');
    });

    function pad(n) {
      return (n < 10 ? "0" : "") + n;
    }

    var timer;
    // only auto-reload if we actually watched the clock reach zero on this page
    // (prevents a reload loop when the server clock is slightly behind)
    var armed = start - Date.now() > 1000;
    function tick() {
      var left = Math.max(0, Math.floor((start - Date.now()) / 1000));
      if (parts.d) parts.d.textContent = pad(Math.floor(left / 86400));
      if (parts.h) parts.h.textContent = pad(Math.floor((left % 86400) / 3600));
      if (parts.m) parts.m.textContent = pad(Math.floor((left % 3600) / 60));
      if (parts.s) parts.s.textContent = pad(left % 60);
      if (left === 0) {
        clearInterval(timer);
        if (!armed) return;
        // event is opening: reload so the board appears (small delay for server clock skew)
        setTimeout(function () {
          window.location.reload();
        }, 3000);
      }
    }
    tick();
    timer = setInterval(tick, 1000);
  }

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  ready(function () {
    markActiveNav();
    armBootOnSubmit();
    playBoot();
    startCountdown();
  });
})();
