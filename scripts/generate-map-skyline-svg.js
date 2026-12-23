// Preview: night-city contribution skyline. Each block is one day; height = contributions.
// Env: GITHUB_USERNAME, GITHUB_TOKEN. Writes output/map-skyline.svg.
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
if (!res.ok || json.errors) throw new Error(`GraphQL failed: ${res.status}`);
const cal = json.data.user.contributionsCollection.contributionCalendar;

const W = 900, H = 440;
const WX = 15, WY = 4.2;   // step per week (right, down)
const DX = -9, DY = 7;     // step per weekday (left, down)
const X0 = 84, Y0 = 118, MAXH = 92, FILL = 0.84;
const max = Math.max(1, ...cal.weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
const pt = (x, y, up = 0) => `${(X0 + x * WX + y * DX).toFixed(1)},${(Y0 + x * WY + y * DY - up).toFixed(1)}`;
const poly = (points, fill, extra = "") => `<polygon points="${points.join(" ")}" fill="${fill}" ${extra}/>`;
const FONT = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const text = (x, y, s, size, fill = "#9fb0c7", extra = "") =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

// roof, front (weekday side), side (week side)
const SHADES = [
  ["#22d3ee", "#0e7490", "#155e75"],
  ["#34d399", "#047857", "#065f46"],
  ["#a78bfa", "#6d28d9", "#4c1d95"],
  ["#fde68a", "#d97706", "#92400e"],
];
const level = (c) => (c <= 2 ? 0 : c <= 5 ? 1 : c <= 9 ? 2 : 3);

// one shared cycle (seconds): weeks rise left to right, the city holds, then fades
const CYCLE = 40, STEP = 0.32, GROW = 1.6, FADE_AT = 37;
const pct = (s) => ((s / CYCLE) * 100).toFixed(2) + "%";

let ground = "", city = "", rises = "", months = "", lastMonthX = -9;
cal.weeks.forEach((week, x) => {
  const month = week.contributionDays[0].date.slice(5, 7);
  if (x && month !== cal.weeks[x - 1].contributionDays[0].date.slice(5, 7) && x - lastMonthX >= 4) {
    const [mx, my] = pt(x, 7).split(",").map(Number);
    months += text(mx - 4, my + 18, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[month - 1], 11);
    lastMonthX = x;
  }
  let towers = "";
  week.contributionDays.forEach(({ contributionCount: c, weekday: y }) => {
    const a = x + FILL, b = y + FILL;
    ground += poly([pt(x, y), pt(a, y), pt(a, b), pt(x, b)], "#141c2e");
    if (!c) return;
    const h = 6 + Math.sqrt(c / max) * MAXH;
    const [roof, front, side] = SHADES[level(c)];
    let t = poly([pt(x, b), pt(a, b), pt(a, b, h), pt(x, b, h)], front)
      + poly([pt(a, y), pt(a, b), pt(a, b, h), pt(a, y, h)], side)
      + poly([pt(x, y, h), pt(a, y, h), pt(a, b, h), pt(x, b, h)], roof);
    // lit windows on taller towers
    for (let up = 8, n = 0; up < h - 6 && h > 24; up += 11, n++) {
      t += poly([pt(x + 0.22, b, up), pt(x + 0.56, b, up), pt(x + 0.56, b, up + 5), pt(x + 0.22, b, up + 5)],
        "#fff7cc", `class="win" style="animation-delay:-${((x * 7 + y * 3 + n * 5) % 40) / 10}s"`);
    }
    t += poly([pt(x, y, h), pt(a, y, h), pt(a, b, h), pt(x, b, h)], "#fff", `class="scan" style="animation-delay:${(x * 0.09).toFixed(2)}s"`);
    towers += `<g>${t}</g>`;
  });
  const start = 0.5 + x * STEP;
  rises += `.r${x}{animation:r${x} ${CYCLE}s ease-out infinite}@keyframes r${x}{0%,${pct(start)}{transform:scaleY(0);opacity:0}${pct(start + GROW)},${pct(FADE_AT)}{transform:none;opacity:1}${pct(FADE_AT + 2)},100%{transform:none;opacity:0}}\n`;
  city += `<g class="rise r${x}">${towers}</g>`;
});

const stars = Array.from({ length: 90 }, (_, i) =>
  `<circle class="tw" cx="${(i * 211 + 13) % W}" cy="${(i * 67 + 9) % 210}" r="${0.5 + (i % 3) * 0.35}" fill="#dbeafe" style="animation-delay:-${(i % 11) * 0.37}s"/>`).join("");
// traffic along the street in front of the city
const street = `M${pt(-0.5, 7.7)}L${pt(cal.weeks.length + 0.5, 7.7)}`;
const cars = [["#fb7185", 0], ["#fde68a", 3], ["#67e8f9", 6]].map(([color, delay]) =>
  `<circle r="2.6" fill="${color}"><animateMotion dur="9s" begin="-${delay}s" repeatCount="indefinite" path="${street}"/></circle>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Contribution skyline: ${cal.totalContributions} contributions in the last year">
<style>
  .rise{transform-box:fill-box;transform-origin:bottom}
  ${rises}  .win{animation:win 4s steps(1) infinite}@keyframes win{40%{opacity:.15}70%{opacity:.85}}
  .scan{opacity:0;animation:scan 9s ease-in-out infinite}@keyframes scan{6%{opacity:.75}14%,100%{opacity:0}}
  .tw{animation:tw 4s ease-in-out infinite;opacity:.2}@keyframes tw{50%{opacity:.9}}
  .beam{transform-box:fill-box;transform-origin:50% 100%;animation:beam 8s ease-in-out infinite alternate}
  @keyframes beam{from{transform:rotate(-28deg)}to{transform:rotate(28deg)}}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset="0.55" stop-color="#0f172a"/><stop offset="1" stop-color="#080b14"/></linearGradient>
  <linearGradient id="light" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#a5f3fc" stop-opacity="0.22"/><stop offset="1" stop-color="#a5f3fc" stop-opacity="0"/></linearGradient>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
</defs>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars}
  <circle cx="812" cy="62" r="26" fill="#fde68a" opacity="0.14"/><circle cx="812" cy="62" r="17" fill="#fde68a"/>
  <path class="beam" d="M300 250L262 0H338Z" fill="url(#light)"/>
  <path class="beam" d="M640 320L598 30H682Z" fill="url(#light)" style="animation-delay:-5s"/>
  ${ground}
  ${city}
  <path d="${street}" stroke="#334155" stroke-width="1" stroke-dasharray="6 6" fill="none"/>
  ${cars}
  ${months}
  ${text(28, 40, "Contribution City", 22, "#f0f6fc", 'font-weight="800"')}
  ${text(28, 62, `${cal.totalContributions.toLocaleString("en-US")} contributions in the last year · one block per day`, 13)}
</g>
</svg>
`;

fs.mkdirSync("output", { recursive: true });
fs.writeFileSync("output/map-skyline.svg", svg, "utf-8");
console.log("Wrote output/map-skyline.svg");
