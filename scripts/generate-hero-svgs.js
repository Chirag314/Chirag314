// Builds the static animated SVGs used by README.md: header, highlights, stack.
// Edit the text below, then run: node scripts/generate-hero-svgs.js
import fs from "fs";

const FONT = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
const C = { bg: "#0d1117", card: "#121a29", line: "#263248", text: "#f0f6fc", muted: "#9fb0c7",
  cyan: "#22d3ee", violet: "#a78bfa", green: "#34d399", amber: "#fbbf24" };

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (x, y, s, size, fill = C.text, extra = "") =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const svg = (w, h, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
${body}
</svg>
`;

// ---------- header: aurora background, rotating tagline, neural net ----------
function header() {
  const W = 900, H = 300;
  const taglines = [
    "13+ years of regulated clinical data analytics",
    "Kaggle Expert across all categories",
    "LLM fine-tuning · RAG · statistical modeling",
  ];
  const layers = [4, 6, 6, 3].map((n, i) =>
    Array.from({ length: n }, (_, j) => ({ x: 610 + i * 80, y: 150 + (j - (n - 1) / 2) * 38 })));
  let edges = "", nodes = "";
  layers.slice(0, -1).forEach((layer, i) => layer.forEach((a, j) => layers[i + 1].forEach((b, k) => {
    const d = `M${a.x} ${a.y}L${b.x} ${b.y}`;
    edges += `<path d="${d}" stroke="#3b4a6b" stroke-width="0.7" opacity="0.45"/>`;
    if ((i * 7 + j * 3 + k * 5) % 6 === 0)
      edges += `<path class="sig" d="${d}" pathLength="100" stroke="${[C.cyan, C.violet, C.green][i]}" style="animation-delay:${(i * 0.8 + ((j + k) % 4) * 0.2).toFixed(1)}s"/>`;
  })));
  layers.forEach((layer, i) => layer.forEach((p, j) => {
    nodes += `<circle cx="${p.x}" cy="${p.y}" r="7" fill="${C.bg}" stroke="${[C.cyan, C.violet, C.violet, C.green][i]}" stroke-width="2"/>`;
    nodes += `<circle class="pulse" cx="${p.x}" cy="${p.y}" r="3" fill="#fff" style="animation-delay:${(i * 0.8 + j * 0.15).toFixed(2)}s"/>`;
  }));
  const stars = Array.from({ length: 50 }, (_, i) =>
    `<circle class="tw" cx="${(i * 197) % W}" cy="${(i * 83) % H}" r="${0.6 + (i % 3) * 0.4}" fill="#fff" style="animation-delay:${(i % 9) * 0.45}s"/>`).join("");
  const blob = (id, color) =>
    `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="0.55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

  return svg(W, H, `Chirag Desai. ${taglines.join(". ")}.`, `
<defs>
  ${blob("a", "#7c3aed")}${blob("b", "#0891b2")}${blob("c", "#059669")}
  <linearGradient id="name" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0" spreadMethod="reflect">
    <stop offset="0" stop-color="#fff"/><stop offset="0.5" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.violet}"/>
    <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="840 0" dur="9s" repeatCount="indefinite"/>
  </linearGradient>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath>
</defs>
<style>
  .d1{animation:d1 14s ease-in-out infinite alternate}.d2{animation:d2 18s ease-in-out infinite alternate}
  .d3{animation:d1 22s ease-in-out infinite alternate-reverse}
  @keyframes d1{to{transform:translate(180px,40px)}}
  @keyframes d2{to{transform:translate(-220px,-50px)}}
  .tw{animation:tw 4s ease-in-out infinite;opacity:.15}@keyframes tw{50%{opacity:.8}}
  .sig{fill:none;stroke-width:2.4;stroke-linecap:round;stroke-dasharray:14 186;stroke-dashoffset:14;animation:sig 3.2s linear infinite}
  @keyframes sig{to{stroke-dashoffset:-186}}
  .pulse{animation:p 3.2s ease-in-out infinite;opacity:.2}@keyframes p{15%{opacity:1}45%{opacity:.2}}
  .rot{opacity:0;animation:rot 12s ease-in-out infinite}
  @keyframes rot{0%{opacity:0;transform:translateY(10px)}4%,29%{opacity:1;transform:none}33%,100%{opacity:0;transform:translateY(-10px)}}
</style>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <circle class="d1" cx="130" cy="40" r="260" fill="url(#a)"/>
  <circle class="d2" cx="700" cy="300" r="280" fill="url(#b)"/>
  <circle class="d3" cx="360" cy="330" r="230" fill="url(#c)"/>
  ${stars}
  ${edges}${nodes}
  ${text(46, 142, "Chirag Desai", 58, "url(#name)", 'font-weight="800"')}
  ${text(48, 184, "Statistical Programming  ×  Applied Machine Learning", 17, C.text, 'font-weight="600"')}
  <rect x="48" y="206" width="40" height="3" rx="1.5" fill="${C.cyan}"/>
  ${taglines.map((t, i) => `<g class="rot" style="animation-delay:${i * 4}s">${text(48, 242, "› " + t, 16, C.cyan, `style="font-family:${MONO}"`)}</g>`).join("")}
</g>`);
}

// ---------- highlights: bento grid ----------
function highlights() {
  const W = 900, H = 392;
  const stats = [
    ["13+", "years in FDA/EMA-regulated", "clinical trials", C.cyan],
    ["3", "drug approvals", "contributed to", C.green],
    ["Expert", "Kaggle, in all", "categories", C.violet],
    ["1 + 2", "Kaggle medals:", "1 Silver, 2 Bronze", C.amber],
  ];
  const panels = [
    ["How I work", C.cyan, [
      ["Validation design: K-fold CV,", "leakage-safe backtesting"],
      ["Experiment tracking with W&B"],
      ["Fine-tuning (DeBERTa)"],
      ["RAG: Qwen-14B/32B multi-agent pipeline"]]],
    ["Current focus", C.green, [
      ["Kaggle: NLP, bioinformatics, LLM safety"],
      ["LLM fine-tuning & RAG pipelines"],
      ["Model evaluation & experiment tracking"],
      ["Clinical statistical modeling (SAS/SQL)"]]],
  ];
  let body = `<style>
  .in{animation:in .8s ease-out both}@keyframes in{from{opacity:0;transform:translateY(14px)}}
  .run{stroke-dasharray:18 82;animation:run 6s linear infinite}@keyframes run{to{stroke-dashoffset:-100}}
  .dot{animation:dot 2.4s ease-in-out infinite}@keyframes dot{50%{opacity:.25}}
</style>`;
  const box = (x, y, w, h, color, delay) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${C.card}" stroke="${C.line}"/>
<rect class="run" x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${color}" stroke-width="1.6" pathLength="100" style="animation-delay:-${delay}s"/>`;

  stats.forEach(([big, l1, l2, color], i) => {
    const x = 2 + i * 226;
    body += `<g class="in" style="animation-delay:${i * 0.15}s">${box(x, 2, 218, 132, color, i * 1.5)}
${text(x + 109, 62, big, 40, color, 'font-weight="800" text-anchor="middle"')}
${text(x + 109, 94, l1, 14, C.muted, 'text-anchor="middle"')}
${text(x + 109, 113, l2, 14, C.muted, 'text-anchor="middle"')}</g>`;
  });
  panels.forEach(([title, color, items], i) => {
    const x = 2 + i * 452;
    body += `<g class="in" style="animation-delay:${0.6 + i * 0.15}s">${box(x, 146, 444, 244, color, i * 3)}
${text(x + 26, 186, title, 19, C.text, 'font-weight="700"')}`;
    let y = 222;
    items.forEach((lines, j) => {
      body += `<circle class="dot" cx="${x + 30}" cy="${y - 5}" r="4" fill="${color}" style="animation-delay:${j * 0.6}s"/>`;
      lines.forEach((l) => { body += text(x + 46, y, l, 15, C.text); y += 21; });
      y += 17;
    });
    body += `</g>`;
  });
  return svg(W, H, "Highlights: 13+ years in regulated clinical trials, 3 drug approvals, Kaggle Expert, current focus on LLMs and model evaluation.", body);
}

// ---------- stack: scrolling ticker with logos ----------
// Logos live in assets/icons (Devicon, Simple Icons). Tools without one get initials.
const TINT = { huggingface: "#e6a800", weightsandbiases: "#111827", linux: "#111827" };
function icon(file) {
  let s = fs.readFileSync(`assets/icons/${file}.svg`, "utf-8");
  if (TINT[file]) s = s.replace("<svg", `<svg fill="${TINT[file]}"`);
  return `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
}
function stack() {
  const W = 900, rows = [
    [["Python", "#3b82f6", "python"], ["PyTorch", "#ee4c2c", "pytorch"], ["TensorFlow", "#ff8f00", "tensorflow"], ["Scikit-learn", "#f7931e", "scikitlearn"], ["HuggingFace", "#ffd21e", "huggingface"], ["TorchVision", "#ee4c2c", "pytorch"], ["Jupyter", "#f37626", "jupyter"], ["W&B", "#ffbe00", "weightsandbiases"]],
    [["SAS", "#0b6bcb", null, "SAS"], ["SAS/SQL", "#0b6bcb", null, "SQL"], ["SAS/GRAPH", "#0b6bcb", null, "GR"], ["NumPy", "#4dabcf", "numpy"], ["Pandas", "#8b7cf6", "pandas"], ["Matplotlib", "#4c9bd6", "matplotlib"], ["Seaborn", "#4c72b0", null, "Sb"], ["Bokeh", "#de5833", null, "Bk"]],
    [["Docker", "#2496ed", "docker"], ["AWS", "#d97706", null, "AWS"], ["Linux", "#fcc624", "linux"], ["Git", "#f05032", "git"], ["GitHub", "#c9d1d9", "github"], ["VS Code", "#22a7f2", "vscode"], ["Kaggle", "#20beff", "kaggle"]],
  ];
  const H = rows.length * 64 + 10;
  const files = [...new Set(rows.flat().map((t) => t[2]).filter(Boolean))];
  const defs = files.map((f) => `<image id="i-${f}" width="26" height="26" href="${icon(f)}"/>`).join("");
  let css = "", body = "";
  rows.forEach((row, r) => {
    let x = 0;
    const chips = row.map(([name, color, file, initials]) => {
      const tw = Math.round([...name].reduce((a, c) => a + (/[A-Z&]/.test(c) ? 10.6 : /[il /.-]/.test(c) ? 4.8 : 8.6), 0)), w = tw + 70;
      const logo = file
        ? `<circle cx="25" cy="25" r="19" fill="#fff"/><use href="#i-${file}" x="12" y="12"/>`
        : `<circle cx="25" cy="25" r="19" fill="${color}"/>${text(25, 29.5, initials, initials.length > 2 ? 12 : 14, "#fff", 'font-weight="800" text-anchor="middle"')}`;
      const s = `<g transform="translate(${x} ${8 + r * 64})"><rect width="${w}" height="50" rx="25" fill="${C.card}" stroke="${color}" stroke-opacity="0.55"/>
${logo}${text(53, 31, name, 15, C.text, `font-weight="600" textLength="${tw}" lengthAdjust="spacingAndGlyphs"`)}</g>`;
      x += w + 14;
      return s;
    }).join("");
    const copies = Math.ceil(W / x) + 1;
    const [from, to] = r % 2 ? [-x, 0] : [0, -x];
    css += `.r${r}{animation:m${r} ${Math.round(x / 32)}s linear infinite}@keyframes m${r}{from{transform:translateX(${from}px)}to{transform:translateX(${to}px)}}`;
    body += `<g class="r${r}">${Array.from({ length: copies }, (_, i) => `<g transform="translate(${i * x} 0)">${chips}</g>`).join("")}</g>`;
  });
  return svg(W, H, "Tech stack: " + rows.flat().map((t) => t[0]).join(", "), `<style>${css}</style>
<defs>
  ${defs}
  <linearGradient id="fade" x1="0" x2="1">
    <stop offset="0" stop-color="#000"/><stop offset="0.09" stop-color="#fff"/><stop offset="0.91" stop-color="#fff"/><stop offset="1" stop-color="#000"/>
  </linearGradient>
  <mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
</defs>
<rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>
<g mask="url(#m)">${body}</g>`);
}

// ---------- footer: moving waves, rising sparks ----------
function footer() {
  const W = 900, H = 190;
  // a wave with period 450, drawn 3 periods wide so a one-period slide loops seamlessly
  const wave = (y, a) => `M0 ${y}` + `q112.5 ${-a} 225 0t225 0`.repeat(3) + `V${H}H0Z`;
  const waves = [[104, 34, "#7c3aed", 14, 0.45], [122, 28, "#0891b2", 10, 0.5], [142, 22, "#059669", 7, 0.6]]
    .map(([y, a, color, dur, op]) => `<path d="${wave(y, a)}" fill="${color}" opacity="${op}" style="animation:slide ${dur}s linear infinite"/>`).join("");
  const sparks = Array.from({ length: 36 }, (_, i) =>
    `<circle class="up" cx="${(i * 131 + 17) % W}" cy="${110 + (i * 29) % 60}" r="${1 + (i % 3) * 0.7}" fill="${[C.cyan, C.violet, C.green, "#fff"][i % 4]}" style="animation-delay:-${(i * 0.53).toFixed(2)}s;animation-duration:${5 + (i % 5)}s"/>`).join("");
  return svg(W, H, "Thanks for visiting. Let's connect.", `
<style>
  @keyframes slide{to{transform:translateX(-450px)}}
  .up{animation:up 6s ease-out infinite;opacity:0}
  @keyframes up{15%{opacity:.9}to{opacity:0;transform:translateY(-110px)}}
  .glow{animation:glow 4s ease-in-out infinite}@keyframes glow{50%{opacity:.65}}
</style>
<defs><clipPath id="frame"><rect width="${W}" height="${H}" rx="16"/></clipPath></defs>
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  ${sparks}
  ${waves}
  <g class="glow">${text(W / 2, 54, "Thanks for stopping by", 30, C.text, 'font-weight="800" text-anchor="middle"')}</g>
  ${text(W / 2, 82, "Let's connect on LinkedIn and Kaggle", 16, C.muted, 'text-anchor="middle"')}
</g>`);
}

fs.mkdirSync("assets", { recursive: true });
for (const [name, make] of Object.entries({ header, highlights, stack, footer })) {
  fs.writeFileSync(`assets/${name}.svg`, make(), "utf-8");
  console.log(`Wrote assets/${name}.svg`);
}
