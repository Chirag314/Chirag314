// Animated activity chart (weekly trend + weekday totals) from the contribution calendar.
// Env: GITHUB_USERNAME, GITHUB_TOKEN. Writes output/activity.svg.
import fs from "fs";

const { GITHUB_USERNAME: login, GITHUB_TOKEN: token } = process.env;
if (!login || !token) throw new Error("GITHUB_USERNAME and GITHUB_TOKEN are required");

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "User-Agent": "profile-svg" },
  body: JSON.stringify({
    query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
      totalContributions weeks{contributionDays{date contributionCount weekday}}}}}}`,
    variables: { login },
  }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(`GraphQL failed: ${res.status} ${JSON.stringify(json.errors ?? json.message)}`);
const cal = json.data.user.contributionsCollection.contributionCalendar;

const weeks = cal.weeks.map((w) => ({
  date: w.contributionDays[0].date,
  total: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0),
}));
const byDay = Array(7).fill(0);
cal.weeks.flatMap((w) => w.contributionDays).forEach((d) => { byDay[d.weekday] += d.contributionCount; });

const FONT = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const text = (x, y, s, size = 12, fill = "#9fb0c7", extra = "") =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

const W = 900, H = 320;
// weekly area chart
const L = 52, R = 612, T = 76, B = 276;
const peak = Math.max(1, ...weeks.map((w) => w.total));
const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => s * 4 >= peak) ?? Math.ceil(peak / 4);
const top = step * 4;
const px = (i) => L + (i / Math.max(1, weeks.length - 1)) * (R - L);
const py = (v) => B - (v / top) * (B - T);
const line = weeks.map((w, i) => `${i ? "L" : "M"}${px(i).toFixed(1)} ${py(w.total).toFixed(1)}`).join("");

let grid = "";
for (let v = 0; v <= top; v += step) {
  grid += `<path d="M${L} ${py(v)}H${R}" stroke="#263248" stroke-width="1"/>` + text(L - 8, py(v) + 4, v, 11, "#9fb0c7", 'text-anchor="end"');
}
let lastX = -99;
weeks.forEach((w, i) => {
  const m = Number(w.date.slice(5, 7)) - 1;
  if (i && m !== Number(weeks[i - 1].date.slice(5, 7)) - 1 && px(i) - lastX > 40 && px(i) < R - 16) {
    grid += text(px(i), B + 20, MONTHS[m], 11);
    lastX = px(i);
  }
});
const pi = weeks.findIndex((w) => w.total === peak);
const peakLabel = text(Math.min(Math.max(px(pi), L + 40), R - 40), py(weeks[pi].total) - 12,
  `peak ${weeks[pi].total}/wk`, 12, "#f0f6fc", 'text-anchor="middle" class="late"');

// weekday bars
const maxDay = Math.max(1, ...byDay);
let bars = "";
byDay.forEach((v, i) => {
  const y = T + i * 29, w = Math.max(2, (v / maxDay) * 180);
  bars += text(668, y + 13, DAYS[i], 12, "#9fb0c7", 'text-anchor="end"');
  bars += `<rect class="bar" x="678" y="${y}" width="${w.toFixed(1)}" height="18" rx="4" fill="#8b5cf6" style="animation-delay:${i * 0.1}s"/>`;
  bars += text(678 + w + 8, y + 13, v, 12, "#f0f6fc", 'class="late"');
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${cal.totalContributions} contributions in the last year, weekly trend and weekday totals">
<style>
  .line{stroke-dasharray:100;animation:draw 12s ease-in-out infinite}
  @keyframes draw{0%{stroke-dashoffset:100}25%,100%{stroke-dashoffset:0}}
  .late{animation:late 12s ease-in-out infinite}@keyframes late{0%,18%{opacity:0}28%,100%{opacity:1}}
  .bar{transform-box:fill-box;transform-origin:left;animation:grow 12s ease-out infinite both}
  @keyframes grow{0%{transform:scaleX(0)}12%,100%{transform:scaleX(1)}}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#10b981" stop-opacity="0.45"/><stop offset="1" stop-color="#10b981" stop-opacity="0"/>
</linearGradient></defs>
<rect width="${W}" height="${H}" rx="14" fill="#0d1117" stroke="#263248"/>
${text(28, 36, "Weekly contributions", 17, "#f0f6fc", 'font-weight="700"')}
${text(28, 55, `${cal.totalContributions.toLocaleString("en-US")} in the last year`)}
${text(644, 36, "By weekday", 17, "#f0f6fc", 'font-weight="700"')}
${grid}
<path class="late" d="${line}L${R} ${B}L${L} ${B}Z" fill="url(#area)"/>
<path class="line" d="${line}" pathLength="100" fill="none" stroke="#10b981" stroke-width="2" stroke-linejoin="round"/>
${peakLabel}
${bars}
</svg>
`;

fs.mkdirSync("output", { recursive: true });
fs.writeFileSync("output/activity.svg", svg, "utf-8");
console.log("Wrote output/activity.svg");
