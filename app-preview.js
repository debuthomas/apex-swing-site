"use strict";

const demo = document.querySelector("#app-demo");
const demoFind = (selector) => demo.querySelector(selector);
const setDemoText = (id, value) => { demoFind(`#demo-${id}`).textContent = value; };
const paceShape = [6, 10, 7, 12, 8, 15, 10, 9, 11, 13, 8, 10, 12, 15, 9, 14, 11, 8, 25, 16, 12, 8, 15, 10, 9, 12, 7, 10, 14, 9, 12, 10, 9, 8, 15, 10, 7, 12, 9, 13, 8, 12];
const sessions = [
  ["Today, 5:18 PM", "Today", 0, 38, 468, 74, 22, 342],
  ["Yesterday, 5:58 PM", "Sat", 1, 31, 360, 65, 16, 270],
  ["Thu, Dec 17", "Thu", 3, 42, 510, 76, 21, 369],
  ["Tue, Dec 15", "Tue", 5, 33, 388, 67, 17, 280],
  ["Sun, Dec 13", "Sun", 7, 35, 425, 71, 19, 317],
  ["Fri, Dec 11", "Fri", 9, 26, 275, 59, 13, 208],
  ["Wed, Dec 9", "Wed", 11, 30, 352, 66, 16, 242],
  ["Mon, Dec 7", "Mon", 13, 36, 445, 72, 18, 302],
  ["Sat, Dec 5", "Sat", 15, 29, 345, 63, 15, 230],
  ["Thu, Dec 3", "Thu", 17, 28, 305, 60, 14, 219],
].map(([date, day, daysAgo, minutes, shots, average, sequence, calories], index) => {
  const weights = Array.from({ length: minutes }, (_, point) => paceShape[(point + index * 3) % paceShape.length]);
  const scale = shots / weights.reduce((sum, weight) => sum + weight, 0);
  let running = 0;
  const pace = weights.map((weight) => {
    const previous = Math.round(running);
    running += weight * scale;
    return Math.round(running) - previous;
  });
  return {
    date, day, daysAgo, minutes, shots, average, sequence, calories, pace,
    intensity: pace.map((value, point) => Math.min(100, average + Math.round((value - shots / minutes) * 2) + (point % 3) - 1)),
    heart: pace.map((value, point) => 116 + Math.min(point, 5) * 4 + Math.round(value * 1.2)),
  };
});
const units = { pace: "shots", intensity: "intensity", heart: "bpm" };
const navButtons = demo.querySelectorAll("[data-screen]");
const panels = demo.querySelectorAll(".demo-body > section");
const metricButtons = demo.querySelectorAll("[data-metric]");
const position = demoFind("#demo-position");
const chart = demoFind("#demo-chart");
const series = demoFind("#demo-series");
const backButton = demoFind("#demo-back");
const demoBody = demoFind(".demo-body");
let activeTab = "home";
let activeMatch = sessions[0];
let metric = "pace";
let returnButton;
let matchOriginScroll = 0;

function showDemoScreen(screen, focusTarget, scrollTop) {
  for (const panel of panels) {
    panel.hidden = panel.id !== `demo-${screen}`;
  }
  for (const button of navButtons) {
    button.setAttribute("aria-current", String(button.dataset.screen === activeTab));
  }
  demoFind(".demo-nav").hidden = screen === "detail";
  demoBody.scrollTop = scrollTop ?? 0;
  focusTarget.focus({ preventScroll: scrollTop !== undefined });
}

function updateDemoReading() {
  const minute = Number(position.value);
  const reading = activeMatch[metric][minute - 1];
  setDemoText("value", reading);
  setDemoText("value-unit", units[metric]);
  position.setAttribute("aria-valuetext", `Minute ${minute}: ${reading} ${units[metric]}`);
  if (metric === "pace") {
    for (const [index, bar] of Array.from(chart.children).entries()) {
      bar.classList.toggle("is-selected", index === minute - 1);
    }
  } else {
    const [x, y] = matchPlotPoint(reading, minute - 1);
    const guide = demoFind("#demo-series-guide");
    guide.setAttribute("x1", x);
    guide.setAttribute("x2", x);
    series.style.setProperty("--marker-x", `${x / 3}%`);
    series.style.setProperty("--marker-y", `${y / 1.2}%`);
  }
}

function matchPlotPoint(value, index) {
  const [floor, span] = metric === "heart" ? [95, 98] : [25, 75];
  const fraction = Math.min(0.98, Math.max(0.05, (value - floor) / span));
  return [300 * (index + 0.5) / activeMatch.minutes, 120 * (1 - fraction)];
}

function drawDemoChart() {
  const readings = activeMatch[metric];
  const max = Math.max(...readings);
  const showBars = metric === "pace";
  demoFind("#demo-flow").dataset.flowMetric = metric;
  chart.parentElement.dataset.metricDisplay = metric;
  chart.hidden = !showBars;
  series.hidden = showBars;
  demoFind("#demo-hr-mix").hidden = metric !== "heart";
  if (showBars) {
    chart.replaceChildren(...readings.map((value) => {
      const bar = document.createElement("span");
      bar.style.setProperty("--fill", value / max);
      return bar;
    }));
    setDemoText("flow-note", `Avg ${shotPace(activeMatch).toFixed(1)} /min`);
  } else {
    const points = readings.map(matchPlotPoint);
    const line = points.map((point) => point.join(",")).join(" ");
    demoFind("#demo-series-line").setAttribute("points", line);
    demoFind("#demo-series-area").setAttribute("d", `M${line.replaceAll(" ", " L")} L${points.at(-1)[0]},120 L${points[0][0]},120 Z`);
    setDemoText("flow-note", metric === "heart" ? `Avg ${Math.round(mean(readings))} · Peak ${max} bpm` : `Max intensity ${max}`);
    if (metric === "heart") {
      const counts = [0, 0, 0];
      for (const bpm of readings) counts[bpm < 136 ? 0 : bpm <= 162 ? 1 : 2] += 1;
      let cumulative = 0;
      const percentages = counts.map((count) => {
        const previous = Math.round(cumulative * 100 / readings.length);
        cumulative += count;
        return Math.round(cumulative * 100 / readings.length) - previous;
      });
      setDemoText("hr-ranges", percentages.map((value, index) => `${["Easy", "Moderate", "Hard"][index]} ${value}%`).join(" · "));
      demoFind(".demo-hr-segments").replaceChildren(...counts.map((count, index) => {
        const segment = document.createElement("span");
        segment.dataset.range = index;
        segment.style.flexGrow = count;
        return segment;
      }));
    }
  }
  for (const button of metricButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.metric === metric));
  }
  updateDemoReading();
}

function fillDemoSession(prefix, session) {
  demoFind(`#demo-${prefix}-date`).textContent = session.date;
  demoFind(`#demo-${prefix}-shots`).textContent = session.shots;
  demoFind(`#demo-${prefix}-duration`).textContent = session.minutes;
  demoFind(`#demo-${prefix}-intensity`).textContent = session.average;
  demoFind(`#demo-${prefix}-sequence`).textContent = session.sequence;
  demoFind(`#demo-${prefix}-calories`).textContent = `${session.calories} kcal`;
}

const totalMinutes = sessions.reduce((sum, session) => sum + session.minutes, 0);
const totalShots = sessions.reduce((sum, session) => sum + session.shots, 0);
const latest = sessions[0];
const recent = sessions.slice(0, 7);
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const shotPace = (session) => session.shots / session.minutes;
const recentLink = demoFind("#demo-open-recent");
const longCutoff = 35;
fillDemoSession("latest", sessions[0]);
setDemoText("latest-caption", "Fast-paced session");
setDemoText("recent-date", latest.date);
setDemoText("activity", `${(recent.reduce((sum, session) => sum + session.minutes, 0) / 60).toFixed(1)} hrs · ${recent.length} sessions`);
setDemoText("see-all", `See all (${sessions.length})`);
setDemoText("court-time", `${(totalMinutes / 60).toFixed(1)} hrs`);
setDemoText("total-shots", totalShots.toLocaleString("en-US"));
setDemoText("best-rally", Math.max(...sessions.map((session) => session.sequence)));
setDemoText("match-summary", `${sessions.length} sessions · ${totalShots.toLocaleString("en-US")} shots`);
setDemoText("trend-summary", `You averaged ${mean(recent.map(shotPace)).toFixed(1)} shots/min over your last seven matches.`);

const maxMinutes = Math.max(...recent.map((session) => session.minutes));
const consistency = demoFind("#demo-consistency");
for (const session of [...recent].reverse()) {
  const chartDay = document.createElement("button");
  const track = document.createElement("span");
  const bar = document.createElement("span");
  chartDay.type = "button";
  chartDay.className = "demo-day";
  chartDay.setAttribute("aria-label", `${session.date}, ${session.minutes} min`);
  chartDay.setAttribute("aria-pressed", String(session === latest));
  track.className = "demo-day-track";
  bar.style.setProperty("--fill", session.minutes / maxMinutes);
  track.append(bar);
  chartDay.append(track, session.day);
  demoFind("#demo-week").append(chartDay);
  chartDay.addEventListener("click", () => {
    for (const day of demoFind("#demo-week").children) {
      day.setAttribute("aria-pressed", String(day === chartDay));
    }
    recentLink.dataset.match = sessions.indexOf(session);
    setDemoText("recent-date", session.date);
  });
}
const shotsByDay = Array(56).fill(0);
for (const session of sessions) {
  shotsByDay[shotsByDay.length - 1 - session.daysAgo] += session.shots;
}
const activeDays = shotsByDay.length - shotsByDay.findIndex((shots) => shots > 0);
setDemoText("consistency-rate", `${Math.round(sessions.length * 7 / Math.max(7, activeDays))}\u00D7/wk`);
for (const shots of shotsByDay) {
  const cell = document.createElement("span");
  cell.dataset.level = shots >= 420 ? 3 : shots >= 320 ? 2 : shots > 0 ? 1 : 0;
  consistency.append(cell);
}

function makeMatchRow(session, index) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const text = document.createElement("div");
  const date = document.createElement("strong");
  const summary = document.createElement("span");
  const count = document.createElement("div");
  const shots = document.createElement("strong");
  const unit = document.createElement("span");
  const chevron = document.createElement("span");
  button.type = "button";
  button.className = "demo-match";
  button.dataset.match = index;
  date.textContent = session.date;
  summary.textContent = `${session.minutes} min · ${session.average} intensity · ${session.sequence} longest rally`;
  count.className = "demo-match-count";
  shots.textContent = session.shots;
  unit.textContent = "shots";
  chevron.textContent = "\u203A";
  chevron.setAttribute("aria-hidden", "true");
  text.append(date, summary);
  count.append(shots, unit);
  button.append(text, count, chevron);
  item.append(button);
  return item;
}

for (const [index, session] of sessions.entries()) {
  demoFind("#demo-match-list").append(makeMatchRow(session, index));
  if (index === 1 || index === 2) {
    demoFind("#demo-previous-list").append(makeMatchRow(session, index));
  }
}

const matchFilters = demo.querySelectorAll("[data-filter]");
function filterMatches(filter) {
  const entries = demoFind("#demo-match-list").children;
  for (const [index, entry] of Array.from(entries).entries()) {
    entry.hidden = filter === "long" && sessions[index].minutes < longCutoff;
  }
  for (const button of matchFilters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
}
for (const button of matchFilters) {
  const isLong = button.dataset.filter === "long";
  const count = isLong ? sessions.filter((session) => session.minutes >= longCutoff).length : sessions.length;
  button.textContent += ` (${count})`;
  button.addEventListener("click", () => filterMatches(button.dataset.filter));
}

function svgPart(name, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

const trendMetrics = {
  pace: { value: shotPace, format: (value) => `${value.toFixed(1)} /min` },
  intensity: { value: (session) => session.average, format: (value) => `${Math.round(value)} avg intensity` },
  rally: { value: (session) => session.sequence, format: (value) => `${Math.round(value)} longest rally` },
};
const trendPosition = demoFind("#demo-trend-position");
const trendLine = demoFind("#demo-trend-line");
let trendMetric = "pace";
trendPosition.max = sessions.length - 1;
trendPosition.value = trendPosition.max;

function renderProgression() {
  const spec = trendMetrics[trendMetric];
  const selected = Number(trendPosition.value);
  const sessionIndex = sessions.length - 1 - selected;
  const values = [...sessions].reverse().map(spec.value);
  const minimum = Math.min(...values);
  const range = Math.max(...values) - minimum || 1;
  const points = values.map((value, index) => [8 + index * 284 / (values.length - 1), 75 - (value - minimum) / range * 60]);
  const pointString = points.map((point) => point.join(",")).join(" ");
  trendLine.parentElement.dataset.metricDisplay = trendMetric;
  trendLine.replaceChildren(
    svgPart("polygon", { points: `8,88 ${pointString} 292,88`, fill: "currentColor", opacity: ".12" }),
    svgPart("polyline", { points: pointString, fill: "none", stroke: "currentColor", "stroke-width": "2" }),
    ...points.map(([cx, cy], index) => svgPart("circle", { cx, cy, r: index === selected ? 4 : 2.5, fill: index === selected ? "currentColor" : "#071817", stroke: "currentColor" })),
  );
  const formatted = spec.format(values[selected]);
  setDemoText("trend-avg", `Avg ${spec.format(mean(values))}`);
  setDemoText("trend-value", formatted);
  const match = demoFind("#demo-trend-match");
  match.dataset.match = sessionIndex;
  match.textContent = `${sessions[sessionIndex].date} ›`;
  trendPosition.setAttribute("aria-valuetext", `${sessions[sessionIndex].date}: ${formatted}`);
  for (const button of demo.querySelectorAll("[data-trend]")) {
    button.setAttribute("aria-pressed", String(button.dataset.trend === trendMetric));
  }
}
for (const button of demo.querySelectorAll("[data-trend]")) {
  button.addEventListener("click", () => {
    trendMetric = button.dataset.trend;
    renderProgression();
  });
}
trendPosition.addEventListener("input", renderProgression);
renderProgression();

const axes = ["Power", "Stability", "Rally", "Efficiency", "Duration", "Tempo"];
const baselines = { average: [67, 68, 61, 71, 63, 65], best: [93, 89, 90, 91, 88, 91] };
const scoresFor = (session) => [
  Math.min(94, session.average + 13), 69, Math.min(93, 48 + session.sequence * 1.65),
  78, Math.min(89, 42 + session.minutes), Math.min(92, 26 + shotPace(session) * 4.5),
].map(Math.round);

function drawRadar(svg, scores, comparison) {
  const [cx, cy, radius] = [125, 99, 59];
  const pointAt = (index, factor) => {
    const angle = index * Math.PI / 3 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * factor, cy + Math.sin(angle) * radius * factor];
  };
  const shape = (values) => values.map((value, index) => pointAt(index, value / 100).join(",")).join(" ");
  const grid = [25, 50, 75, 100].map((value) => svgPart("polygon", { points: shape(axes.map(() => value)), fill: "none", stroke: "#284142" }));
  for (const [index, label] of axes.entries()) {
    const [x2, y2] = pointAt(index, 1);
    grid.push(svgPart("line", { x1: cx, y1: cy, x2, y2, stroke: "#284142" }));
    const [x, y] = pointAt(index, 1.43);
    grid.push(svgPart("text", { x, y, fill: "#9fb0c3", "font-size": "11", "text-anchor": "middle", "dominant-baseline": "middle" }, label));
  }
  svg.replaceChildren(...grid);
  if (comparison) svg.append(svgPart("polygon", { points: shape(comparison), fill: "none", stroke: "#fb923c", "stroke-dasharray": "3 3" }));
  svg.append(svgPart("polygon", { points: shape(scores), fill: "#2dd4bf", "fill-opacity": ".16", stroke: "#2dd4bf", "stroke-width": "2" }));
  for (const [index, score] of scores.entries()) {
    const [x, y] = pointAt(index, score / 100);
    svg.append(svgPart("circle", { cx: x, cy: y, r: 2.6, fill: "#2dd4bf" }));
  }
}

function createProfile(target, title) {
  const card = document.querySelector("#demo-profile-template").content.firstElementChild.cloneNode(true);
  const scoresList = card.querySelector(".demo-profile-scores");
  const toggle = card.querySelector("[data-score-toggle]");
  const comparison = card.querySelectorAll("[data-baseline]");
  let scores;
  let baseline = "best";
  card.querySelector("h4").textContent = title;
  target.append(card);
  function render() {
    drawRadar(card.querySelector("svg"), scores, baselines[baseline]);
    for (const button of comparison) button.setAttribute("aria-pressed", String(button.dataset.baseline === baseline));
  }
  for (const button of comparison) {
    button.addEventListener("click", () => {
      baseline = button.dataset.baseline;
      render();
    });
  }
  toggle.addEventListener("click", () => {
    scoresList.hidden = !scoresList.hidden;
    toggle.setAttribute("aria-expanded", String(!scoresList.hidden));
    toggle.textContent = scoresList.hidden ? "Show scores" : "Hide scores";
  });
  return (session) => {
    scores = scoresFor(session);
    scoresList.replaceChildren(...axes.map((axis, index) => {
      const item = document.createElement("div");
      const title = document.createElement("dt");
      const score = document.createElement("dd");
      title.textContent = axis;
      score.textContent = `${scores[index]} / 100`;
      item.append(title, score);
      return item;
    }));
    render();
  };
}

const updateStyle = createProfile(demoFind("#demo-playing-style"), "Playing style");
createProfile(demoFind("#demo-court-profile"), "Court profile")(latest);

const highIntensityPercent = (session) => Math.round(100 * session.pace.reduce(
  (sum, shots, index) => sum + (session.intensity[index] >= 78 ? shots : 0), 0,
) / session.shots);
function openDemoTab(tab) {
  activeTab = tab;
  showDemoScreen(tab, demoFind(`#demo-${tab}-title`));
}

for (const button of navButtons) {
  button.addEventListener("click", () => openDemoTab(button.dataset.screen));
}
demoFind("#demo-watch-link").addEventListener("click", () => openDemoTab("watch"));
for (const button of demo.querySelectorAll("[data-open-all], #demo-synced-sport")) {
  button.addEventListener("click", () => {
    filterMatches("all");
    openDemoTab("matches");
  });
}
demoFind("#demo-sync").addEventListener("click", () => {
  setDemoText("sync-status", `Sample sync complete · ${sessions.length} matches available`);
});
for (const button of demo.querySelectorAll("[data-match]")) {
  button.addEventListener("click", () => {
    returnButton = button;
    matchOriginScroll = demoBody.scrollTop;
    activeMatch = sessions[Number(button.dataset.match)];
    demoFind("#demo-labs").open = false;
    position.max = activeMatch.minutes;
    position.value = Math.ceil(activeMatch.minutes / 2);
    metric = "pace";
    fillDemoSession("detail", activeMatch);
    setDemoText("detail-caption", activeMatch.average >= 70 ? "Fast-paced session" : "Steady rhythm on court");
    setDemoText("axis-mid", `${Math.floor(activeMatch.minutes / 2)}m`);
    setDemoText("axis-end", `${activeMatch.minutes}m`);
    const hard = highIntensityPercent(activeMatch);
    setDemoText("hard-label", `${hard}% High intensity`);
    setDemoText("other-label", `${100 - hard}% Other`);
    demoFind("#demo-hard-bar").style.width = `${hard}%`;
    setDemoText("rallies", Math.round(activeMatch.shots / 7));
    const midpoint = Math.floor(activeMatch.minutes / 2);
    setDemoText("early", `${mean(activeMatch.pace.slice(0, midpoint)).toFixed(1)}/min`);
    setDemoText("late", `${mean(activeMatch.pace.slice(midpoint)).toFixed(1)}/min`);
    updateStyle(activeMatch);
    backButton.setAttribute("aria-label", `Back to ${activeTab[0].toUpperCase()}${activeTab.slice(1)}`);
    drawDemoChart();
    showDemoScreen("detail", demoFind("#demo-detail-title"));
  });
}
for (const button of metricButtons) {
  button.addEventListener("click", () => {
    metric = button.dataset.metric;
    drawDemoChart();
  });
}
backButton.addEventListener("click", () => showDemoScreen(activeTab, returnButton, matchOriginScroll));
position.addEventListener("input", updateDemoReading);
demo.hidden = false;
