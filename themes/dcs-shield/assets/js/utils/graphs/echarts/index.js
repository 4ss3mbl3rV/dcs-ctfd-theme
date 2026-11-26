import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent,
} from "echarts/components";
// Features like Universal Transition and Label Layout
import { LabelLayout, UniversalTransition } from "echarts/features";
// Import the Canvas renderer
// Note that introducing the CanvasRenderer or SVGRenderer is a required step
import { CanvasRenderer } from "echarts/renderers";

// Register the required components
echarts.use([
  LineChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
]);

// DCS chart palette
export const DCS_PALETTE = [
  "#2a8cff",
  "#22d3ee",
  "#22e39b",
  "#a78bfa",
  "#ff4d8d",
  "#f5a524",
  "#5eead4",
  "#60a5fa",
  "#f472b6",
  "#facc15",
];

function isDark() {
  return document.documentElement.getAttribute("data-bs-theme") === "dark";
}

function styleAxis(axis, text, line) {
  if (!axis) return axis;
  const list = Array.isArray(axis) ? axis : [axis];
  list.forEach(a => {
    a.axisLabel = Object.assign({ color: text }, a.axisLabel);
    a.axisLine = Object.assign({ lineStyle: { color: line } }, a.axisLine);
    a.splitLine = Object.assign({ lineStyle: { color: line } }, a.splitLine);
  });
  return axis;
}

function brand(option) {
  const dark = isDark();
  const text = dark ? "#d7e2f2" : "#142033";
  const muted = dark ? "#8a9bb0" : "#5b6b85";
  const line = dark ? "rgba(61,155,255,0.13)" : "rgba(19,103,210,0.10)";
  const font = "'IBM Plex Sans', 'Noto Sans Lao Looped', sans-serif";

  const o = Object.assign({}, option);
  o.color = o.color || DCS_PALETTE;
  o.backgroundColor = "transparent";
  o.textStyle = Object.assign({ color: text, fontFamily: font }, o.textStyle);
  if (o.title) {
    o.title = Object.assign({}, o.title, {
      textStyle: Object.assign({ color: text, fontFamily: font, fontWeight: 600, fontSize: 15 }, (o.title || {}).textStyle),
    });
  }
  if (o.legend) {
    o.legend = Object.assign({}, o.legend, {
      textStyle: Object.assign({ color: muted }, (o.legend || {}).textStyle),
      pageTextStyle: { color: muted },
    });
  }
  if (o.tooltip) {
    o.tooltip = Object.assign(
      {
        backgroundColor: dark ? "rgba(13,22,38,0.96)" : "#ffffff",
        borderColor: dark ? "rgba(34,211,238,0.45)" : "#d6dde8",
        textStyle: { color: text },
      },
      o.tooltip,
    );
  }
  if (Array.isArray(o.dataZoom)) {
    o.dataZoom = o.dataZoom.map(z =>
      Object.assign({}, z, {
        backgroundColor: "transparent",
        borderColor: line,
        fillerColor: "rgba(19,103,210,0.12)",
        dataBackground: { lineStyle: { color: line }, areaStyle: { color: line } },
        selectedDataBackground: {
          lineStyle: { color: "#1367d2" },
          areaStyle: { color: "rgba(19,103,210,0.12)" },
        },
        handleStyle: { color: "#1367d2", borderColor: "#1367d2" },
        moveHandleStyle: { color: "rgba(19,103,210,0.3)" },
        textStyle: { color: muted },
      }),
    );
  }
  styleAxis(o.xAxis, muted, line);
  styleAxis(o.yAxis, muted, line);
  // Neon lines: each line glows softly in its own colour (stronger in dark mode)
  if (Array.isArray(o.series)) {
    o.series = o.series.map((s, i) => {
      if (s.type !== "line") return s;
      const c =
        (s.itemStyle && s.itemStyle.normal && s.itemStyle.normal.color) ||
        (s.itemStyle && s.itemStyle.color) ||
        o.color[i % o.color.length];
      return Object.assign({}, s, {
        smooth: 0.25,
        symbolSize: 6,
        lineStyle: Object.assign(
          { width: 2.5, color: c, shadowColor: c, shadowBlur: dark ? 12 : 4 },
          s.lineStyle,
        ),
      });
    });
  }
  return o;
}

export function embed(target, option) {
  let chart = echarts.init(target);

  // https://echarts.apache.org/en/api.html#echartsInstance.setOption
  // https://github.com/apache/echarts/issues/6202#issuecomment-315054637
  // https://stackoverflow.com/a/72211534
  chart.setOption(brand(option), true);

  window.addEventListener("resize", () => {
    if (chart) {
      chart.resize();
    }
  });

  // Re-colour charts when the user toggles dark / light mode
  new MutationObserver(() => {
    if (chart) chart.setOption(brand(option), true);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-bs-theme"] });
}
