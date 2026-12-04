/*
 * DCS Admin Theme: readable charts for Admin → Statistics.
 *
 * CTFd's built-in statistics charts keep their chart objects private, so they
 * can't be restyled from outside. On the Statistics page only, this script
 * loads its own copy of ECharts (vendor/echarts.min.js, Apache 2.0), draws
 * the six charts from the same CTFd statistics APIs, and hides CTFd's versions.
 * If anything fails, CTFd's original charts stay visible.
 *
 *  - per-challenge charts are horizontal bars (names readable, sorted, scrollable)
 *  - donuts get a legend table below them instead of overlapping labels
 *  - categories keep the same colour in the Category and Point charts
 */
(function () {
  "use strict";

  if (!/\/admin\/statistics\/?$/.test(window.location.pathname)) return;

  var ROOT = (window.init && window.init.urlRoot) || "";
  var SCRIPT = (document.currentScript && document.currentScript.src) || "";
  var BASE = SCRIPT.replace(/dcs-stats\.js.*$/, "");
  var VERSION = (SCRIPT.match(/\?v=([^&]+)/) || [])[1] || "";

  var FONT = "'IBM Plex Sans', 'Noto Sans Lao Looped', sans-serif";
  var TEXT = "#142033";
  var MUTED = "#5b6b85";
  var LINE = "#e7ebf1";
  var BLUE = "#1367d2";

  // brand-friendly categorical palette (distinct hues, similar weight)
  var PALETTE = [
    "#1367d2", "#16a3b8", "#16a06a", "#7c5cff", "#f59f00", "#e8590c",
    "#d6336c", "#5c940d", "#ae3ec9", "#0b7285", "#868e96", "#c2255c",
    "#364fc7", "#2b8a3e", "#e67700", "#5f3dc4",
  ];

  var ORIGINALS = [
    "#solves-graph",
    "#score-distribution-graph",
    "#solve-percentages-graph",
    "#keys-pie-graph",
    "#categories-pie-graph",
    "#points-pie-graph",
  ];

  var charts = [];

  function api(path) {
    return fetch(ROOT + path, { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error(path + " → " + r.status);
        return r.json();
      })
      .then(function (j) {
        return j.data;
      });
  }

  function loadECharts() {
    if (window.echarts) return Promise.resolve(window.echarts);
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = BASE + "vendor/echarts.min.js" + (VERSION ? "?v=" + VERSION : "");
      s.onload = function () {
        resolve(window.echarts);
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // Build a card next to CTFd's original chart container
  function card(originalSel, title, subtitle) {
    var orig = document.querySelector(originalSel);
    if (!orig) return null;
    var wrap = el("section", "dcs-chart-card");
    var head = el("div", "dcs-chart-head");
    head.appendChild(el("h3", "dcs-chart-title", title));
    if (subtitle) head.appendChild(el("p", "dcs-chart-sub", subtitle));
    var save = el("button", "dcs-chart-save");
    save.type = "button";
    save.title = "Save as image";
    save.innerHTML = '<i class="fas fa-download" aria-hidden="true"></i><span class="sr-only">Save as image</span>';
    head.appendChild(save);
    wrap.appendChild(head);
    var box = el("div", "dcs-chart");
    wrap.appendChild(box);
    orig.parentNode.insertBefore(wrap, orig.nextSibling);
    return { wrap: wrap, box: box, save: save, title: title };
  }

  function mount(c, height) {
    c.box.style.height = height + "px";
    var chart = window.echarts.init(c.box, null, { renderer: "canvas" });
    charts.push(chart);
    c.save.addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = chart.getDataURL({ pixelRatio: 2, backgroundColor: "#fff" });
      a.download = c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png";
      a.click();
    });
    return chart;
  }

  function truncate(s, n) {
    s = String(s);
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  // ---------- Horizontal bar chart (one bar per challenge) ----------
  function hbar(c, rows, opts) {
    // rows: [{name, value}] already sorted
    var visible = Math.min(rows.length, 18);
    var height = Math.max(220, visible * 30 + 70);
    var chart = c.chart || (c.chart = mount(c, height));
    c.box.style.height = height + "px";
    chart.resize();
    var names = rows.map(function (r) { return r.name; });
    var values = rows.map(function (r) { return r.value; });
    var needsScroll = rows.length > visible;
    chart.setOption(
      {
        textStyle: { fontFamily: FONT, color: TEXT },
        grid: { left: 8, right: needsScroll ? 46 : 28, top: 10, bottom: 28, containLabel: true },
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(19,103,210,0.06)" } },
          formatter: function (p) {
            return "<b>" + p[0].name + "</b><br>" + opts.tip(p[0].value);
          },
        },
        xAxis: {
          type: "value",
          max: opts.max,
          minInterval: 1,
          name: opts.xName,
          nameLocation: "middle",
          nameGap: 26,
          nameTextStyle: { color: MUTED, fontSize: 12 },
          axisLabel: { color: MUTED, formatter: opts.axisFmt, hideOverlap: true },
          splitLine: { lineStyle: { color: LINE } },
        },
        yAxis: {
          type: "category",
          inverse: true,
          data: names,
          axisTick: { show: false },
          axisLine: { lineStyle: { color: LINE } },
          axisLabel: {
            color: TEXT,
            fontSize: 12,
            formatter: function (v) { return truncate(v, 30); },
          },
        },
        dataZoom: needsScroll
          ? [
              { type: "slider", yAxisIndex: 0, right: 8, width: 14, startValue: 0, endValue: visible - 1,
                showDetail: false, brushSelect: false, zoomLock: true,
                borderColor: "transparent", backgroundColor: "#f1f4f8",
                fillerColor: "rgba(19,103,210,0.25)", handleSize: 0, moveHandleSize: 0,
                dataBackground: { lineStyle: { opacity: 0 }, areaStyle: { opacity: 0 } },
                selectedDataBackground: { lineStyle: { opacity: 0 }, areaStyle: { opacity: 0 } } },
              { type: "inside", yAxisIndex: 0, zoomOnMouseWheel: false, moveOnMouseWheel: true, moveOnMouseMove: false },
            ]
          : [],
        series: [
          {
            type: "bar",
            data: values,
            barMaxWidth: 18,
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
              color: new window.echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: "#1367d2" },
                { offset: 1, color: "#2a8cff" },
              ]),
            },
            label: {
              show: true,
              position: "right",
              color: MUTED,
              fontSize: 11,
              formatter: function (p) { return opts.label(p.value); },
            },
          },
        ],
      },
      true
    );
    if (needsScroll && !c.note) {
      c.note = el("p", "dcs-chart-note", "Scroll over the chart or drag the bar on the right to see all " + rows.length + " challenges.");
      c.wrap.appendChild(c.note);
    }
  }

  // ---------- Vertical bar chart (score distribution) ----------
  function vbar(c, labels, values) {
    var chart = c.chart || (c.chart = mount(c, 300));
    chart.setOption(
      {
        textStyle: { fontFamily: FONT, color: TEXT },
        grid: { left: 8, right: 16, top: 16, bottom: 36, containLabel: true },
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(19,103,210,0.06)" } },
          formatter: function (p) {
            return "<b>Score " + p[0].name + "</b><br>" + p[0].value + (p[0].value === 1 ? " player" : " players");
          },
        },
        xAxis: {
          type: "category",
          data: labels,
          name: "Score bracket",
          nameLocation: "middle",
          nameGap: 28,
          nameTextStyle: { color: MUTED, fontSize: 12 },
          axisTick: { show: false },
          axisLine: { lineStyle: { color: LINE } },
          axisLabel: { color: MUTED, hideOverlap: true },
        },
        yAxis: {
          type: "value",
          minInterval: 1,
          axisLabel: { color: MUTED },
          splitLine: { lineStyle: { color: LINE } },
        },
        series: [
          {
            type: "bar",
            data: values,
            barMaxWidth: 42,
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
              color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "#2a8cff" },
                { offset: 1, color: "#1367d2" },
              ]),
            },
          },
        ],
      },
      true
    );
  }

  // ---------- Donut + legend table ----------
  function donut(c, items, opts) {
    // items: [{name, value, color}]
    var total = items.reduce(function (t, i) { return t + i.value; }, 0);
    var chart = c.chart || (c.chart = mount(c, 240));
    chart.setOption(
      {
        textStyle: { fontFamily: FONT, color: TEXT },
        tooltip: {
          trigger: "item",
          formatter: function (p) {
            return "<b>" + p.name + "</b><br>" + opts.fmt(p.value) + " (" + p.percent + "%)";
          },
        },
        title: {
          text: opts.centerValue(total, items),
          subtext: opts.centerLabel,
          left: "center",
          top: "center",
          itemGap: 2,
          textStyle: { fontSize: 22, fontWeight: 600, color: TEXT, fontFamily: FONT },
          subtextStyle: { fontSize: 12, color: MUTED, fontFamily: FONT },
        },
        series: [
          {
            type: "pie",
            radius: ["58%", "86%"],
            center: ["50%", "50%"],
            avoidLabelOverlap: true,
            label: { show: false },
            labelLine: { show: false },
            itemStyle: { borderColor: "#fff", borderWidth: 2 },
            emphasis: { scale: true, scaleSize: 5 },
            data: items.map(function (i) {
              return { name: i.name, value: i.value, itemStyle: { color: i.color } };
            }),
          },
        ],
      },
      true
    );

    // legend table under the donut
    if (c.legend) c.legend.remove();
    var list = el("ul", "dcs-legend");
    items.forEach(function (i) {
      var li = el("li");
      var sw = el("span", "dcs-legend-swatch");
      sw.style.background = i.color;
      li.appendChild(sw);
      var nm = el("span", "dcs-legend-name", i.name);
      nm.title = i.name;
      li.appendChild(nm);
      li.appendChild(el("span", "dcs-legend-val", opts.fmt(i.value)));
      li.appendChild(el("span", "dcs-legend-pct", total ? ((i.value / total) * 100).toFixed(1) + "%" : "0%"));
      li.addEventListener("mouseenter", function () {
        chart.dispatchAction({ type: "highlight", seriesIndex: 0, name: i.name });
        chart.dispatchAction({ type: "showTip", seriesIndex: 0, name: i.name });
      });
      li.addEventListener("mouseleave", function () {
        chart.dispatchAction({ type: "downplay", seriesIndex: 0, name: i.name });
        chart.dispatchAction({ type: "hideTip" });
      });
      list.appendChild(li);
    });
    c.wrap.appendChild(list);
    c.legend = list;
  }

  // ---------- Data → charts ----------
  var cards = {};
  var categoryColour = {};

  // fixed palette first; beyond it, spread extra hues with the golden angle
  function colourFor(name) {
    if (!categoryColour[name]) {
      var n = Object.keys(categoryColour).length;
      categoryColour[name] =
        n < PALETTE.length ? PALETTE[n] : "hsl(" + Math.round((n * 137.508) % 360) + ", 62%, 46%)";
    }
    return categoryColour[name];
  }

  function renderAll() {
    return Promise.all([
      api("/api/v1/statistics/challenges/solves"),
      api("/api/v1/statistics/scores/distribution"),
      api("/api/v1/statistics/challenges/solves/percentages"),
      api("/api/v1/statistics/submissions/type"),
      api("/api/v1/statistics/challenges/category"),
      api("/api/v1/statistics/challenges/category?function=sum&target=value"),
    ]).then(function (d) {
      // 1. solve counts
      var solves = d[0]
        .map(function (r) { return { name: r.name, value: r.solves }; })
        .sort(function (a, b) { return b.value - a.value || a.name.localeCompare(b.name); });
      hbar(cards.solves, solves, {
        xName: "Solves",
        tip: function (v) { return v + (v === 1 ? " solve" : " solves"); },
        label: function (v) { return v; },
      });

      // 2. score distribution
      var keys = Object.keys(d[1].brackets || {}).map(Number).sort(function (a, b) { return a - b; });
      var labels = [];
      var start = 0;
      keys.forEach(function (k) {
        labels.push(start + "–" + k);
        start = k + 1;
      });
      vbar(cards.dist, labels, keys.map(function (k) { return d[1].brackets[k]; }));

      // 3. solve percentage per challenge
      var pct = d[2]
        .map(function (r) { return { name: r.name, value: Math.round(r.percentage * 1000) / 10 }; })
        .sort(function (a, b) { return b.value - a.value || a.name.localeCompare(b.name); });
      hbar(cards.pct, pct, {
        xName: "Players who solved it (%)",
        max: 100,
        axisFmt: "{value}%",
        tip: function (v) { return v + "% of players solved it"; },
        label: function (v) { return v + "%"; },
      });

      // 4. submissions right / wrong
      var right = d[3].correct || 0;
      var wrong = d[3].incorrect || 0;
      donut(
        cards.keys,
        [
          { name: "Correct", value: right, color: "#16a06a" },
          { name: "Wrong", value: wrong, color: "#e03e4f" },
        ],
        {
          fmt: function (v) { return v + (v === 1 ? " submission" : " submissions"); },
          centerValue: function (t) { return t ? Math.round((right / t) * 100) + "%" : "–"; },
          centerLabel: "correct",
        }
      );

      // 5 + 6. categories (same colour per category in both charts)
      var cats = Object.keys(d[4]).sort();
      cats.forEach(colourFor);
      donut(
        cards.cats,
        cats.map(function (k) { return { name: k, value: d[4][k], color: colourFor(k) }; })
          .sort(function (a, b) { return b.value - a.value; }),
        {
          fmt: function (v) { return v + (v === 1 ? " challenge" : " challenges"); },
          centerValue: function (t) { return String(t); },
          centerLabel: "challenges",
        }
      );
      donut(
        cards.points,
        Object.keys(d[5]).map(function (k) { return { name: k, value: d[5][k], color: colourFor(k) }; })
          .sort(function (a, b) { return b.value - a.value; }),
        {
          fmt: function (v) { return v + " pts"; },
          centerValue: function (t) { return String(t); },
          centerLabel: "points",
        }
      );
    });
  }

  function start() {
    loadECharts()
      .then(function () {
        cards.solves = card("#solves-graph", "Solve counts", "Number of solves per challenge, most solved first");
        cards.dist = card("#score-distribution-graph", "Score distribution", "How many players fall in each score bracket");
        cards.pct = card("#solve-percentages-graph", "Solve percentage per challenge", "Share of players who solved each challenge");
        cards.keys = card("#keys-pie-graph", "Submissions", "Correct vs. wrong flag submissions");
        cards.cats = card("#categories-pie-graph", "Category breakdown", "Challenges per category");
        cards.points = card("#points-pie-graph", "Point breakdown", "Points available per category");
        return renderAll();
      })
      .then(function () {
        document.body.classList.add("dcs-stats-ready"); // hides CTFd's original charts
        charts.forEach(function (c) { c.resize(); });
        var t;
        window.addEventListener("resize", function () {
          clearTimeout(t);
          t = setTimeout(function () {
            charts.forEach(function (c) { c.resize(); });
          }, 120);
        });
        setInterval(function () {
          renderAll().catch(function () {});
        }, 300000); // same 5-minute refresh as CTFd
      })
      .catch(function (e) {
        // keep CTFd's charts if anything goes wrong
        document.querySelectorAll(".dcs-chart-card").forEach(function (n) { n.remove(); });
        if (window.console) console.warn("DCS statistics charts unavailable, using CTFd's:", e);
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
