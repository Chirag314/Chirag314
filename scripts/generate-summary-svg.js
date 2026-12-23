// Animated profile summary card: headline numbers + contributions per year.
// Env: GITHUB_USERNAME, GITHUB_TOKEN. Writes output/summary.svg.
import fs from "fs";

const { GITHUB_USERNAME: login, GITHUB_TOKEN: token } = process.env;
if (!login || !token) throw new Error("GITHUB_USERNAME and GITHUB_TOKEN are required");

async function gql(query) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "User-Agent": "profile-svg" },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL failed: ${res.status} ${JSON.stringify(json.errors ?? json.message)}`);
  return json.data.user;
}

// forks are left out of the repo count
const user = await gql(`query($login:String!){user(login:$login){
  createdAt followers{totalCount}
  repositories(privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER){totalCount}}}`);

const now = new Date();
const first = new Date(user.createdAt).getUTCFullYear();
const years = Array.from({ length: now.getUTCFullYear() - first + 1 }, (_, i) => first + i);
const byYear = await gql(`query($login:String!){user(login:$login){${years.map((y) =>
  `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{totalContributions}}`).join(" ")}}}`);
const totals = years.map((y) => byYear[`y${y}`].contributionCalendar.totalContributions);
const allTime = totals.reduce((a, b) => a + b, 0);

const FONT = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const num = (n) => n.toLocaleString("en-US");
const text = (x, y, s, size, fill = "#9fb0c7", extra = "") =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

const W = 900, H = 280;
const tiles = [
  [num(user.repositories.totalCount), "public repos", "#22d3ee"],
  [num(allTime), "contributions", "#34d399"],
  [num(user.followers.totalCount), "followers", "#a78bfa"],
  [String(Math.floor((now - new Date(user.createdAt)) / 31557600000)), "years on GitHub", "#fbbf24"],
].map(([value, label, color], i) => {
  const x = 20 + (i % 2) * 172, y = 20 + Math.floor(i / 2) * 124;
  return `<g><rect class="tile" style="animation-delay:${i * 0.5}s" x="${x}" y="${y}" width="160" height="116" rx="12" fill="#121a29" stroke="${color}"/>
${text(x + 80, y + 62, value, 34, color, 'font-weight="800" text-anchor="middle"')}
${text(x + 80, y + 90, label, 14, "#9fb0c7", 'text-anchor="middle"')}</g>`;
}).join("\n");

const L = 392, R = 876, T = 82, B = 242;
const peak = Math.max(1, ...totals);
const slot = (R - L) / years.length, bw = Math.min(40, slot - 12);
const bars = totals.map((v, i) => {
  const h = v ? Math.max(3, (v / peak) * (B - T)) : 0;
  const x = L + i * slot + (slot - bw) / 2, cx = x + bw / 2, r = Math.min(4, h);
  return (h ? `<path class="bar" style="animation-delay:${i * 0.12}s" d="M${x} ${B}v${r - h}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${B}Z" fill="#10b981"/>` : "")
    + text(cx, B - h - 8, num(v), 12, "#f0f6fc", 'text-anchor="middle"')
    + text(cx, B + 20, years[i], 12, "#9fb0c7", 'text-anchor="middle"');
}).join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${user.repositories.totalCount} public repos, ${allTime} contributions, ${user.followers.totalCount} followers">
<style>
  .tile{animation:tile 4s ease-in-out infinite}@keyframes tile{50%{stroke-opacity:.25}}
  .bar{transform-box:fill-box;transform-origin:bottom;animation:grow 10s ease-out infinite both}
  @keyframes grow{0%{transform:scaleY(0)}14%,100%{transform:scaleY(1)}}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
<rect width="${W}" height="${H}" rx="14" fill="#0d1117" stroke="#263248"/>
${tiles}
${text(L, 40, "Contributions per year", 17, "#f0f6fc", 'font-weight="700"')}
<path d="M${L} ${B}H${R}" stroke="#263248"/>
${bars}
</svg>
`;

fs.mkdirSync("output", { recursive: true });
fs.writeFileSync("output/summary.svg", svg, "utf-8");
console.log("Wrote output/summary.svg");
