/* DCS Admin Theme: small UI helpers for the CTFd Admin Panel */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    var nav = document.querySelector("nav.navbar");
    if (!nav) return;
    nav.classList.add("dcs-admin-nav");

    // Brand: "CTFd" -> pulsing dot + "Admin Panel"
    var brand = nav.querySelector(".navbar-brand");
    if (brand && brand.textContent.trim() === "CTFd") {
      brand.textContent = "";
      var dot = document.createElement("span");
      dot.className = "dcs-dot";
      dot.setAttribute("aria-hidden", "true");
      var label = document.createElement("span");
      label.textContent = "Admin Panel";
      brand.appendChild(dot);
      brand.appendChild(label);
      brand.title = "Back to the site";
    }

    // Mark the current section as active (keeps the underline open)
    var here = window.location.pathname.replace(/\/+$/, "");
    var best = null;
    var bestLen = 0;
    nav.querySelectorAll("a.nav-link[href], a.dropdown-item[href]").forEach(function (a) {
      var raw = a.getAttribute("href") || "";
      if (raw === "" || raw.charAt(0) === "#" || a.target === "_blank") return; // dropdown toggles / external
      var path = new URL(a.href, window.location.origin).pathname.replace(/\/+$/, "");
      if (path.length > 6 && (here === path || here.indexOf(path + "/") === 0) && path.length > bestLen) {
        best = a;
        bestLen = path.length;
      }
    });
    if (best) {
      var link = best.classList.contains("dropdown-item")
        ? best.closest(".dropdown") && best.closest(".dropdown").querySelector(".nav-link")
        : best;
      if (link) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
    }
  });
})();
