#!/usr/bin/env node
/**
 * Zero-dependency Neon Cyberpunk GitHub Stats & Activity Updater
 * Queries GitHub REST + GraphQL APIs, generates assets/stats-cyberpunk.svg
 * (with glowing contribution heatmap + donut chart), and syncs README markers.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HUD, esc, renderHudFrame, wrapSvg } from "./hud-theme.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const USERNAME = process.env.GITHUB_USERNAME || "SVSS13";
const TOKEN = process.env.GITHUB_TOKEN || "";

const HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": `${USERNAME}-profile-updater`,
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const LANG_COLORS = {
  Python: "#38BDF8",
  HTML: "#F43F5E",
  TypeScript: "#3B82F6",
  JavaScript: "#FACC15",
  Kotlin: "#A855F7",
  R: "#14B8A6",
  CSS: "#C084FC",
  Shell: "#22C55E",
  Java: "#FB923C",
  Others: "#00F5C4",
};

const EXCLUDED_LANGUAGES = new Set(["Jupyter Notebook", "Batchfile", "Makefile"]);

function escapeMd(str = "") {
  return String(str).replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

async function ghFetch(endpoint) {
  const res = await fetch(`https://api.github.com${endpoint}`, { headers: HEADERS });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub API ${res.status} on ${endpoint}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchContributionsGraphQL() {
  if (!TOKEN) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                date
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;
  return cal;
}

/**
 * Fallback contribution matrix derived from public events & repo push timestamps
 * when running locally without a GITHUB_TOKEN.
 */
async function buildFallbackHeatmap(repos) {
  const events = await ghFetch(`/users/${USERNAME}/events/public?per_page=100`).catch(() => []);
  const dayCounts = new Map();
  for (const ev of events) {
    if (!ev.created_at) continue;
    const key = ev.created_at.slice(0, 10);
    dayCounts.set(key, (dayCounts.get(key) || 0) + 1);
  }
  for (const r of repos) {
    if (!r.pushed_at) continue;
    const key = r.pushed_at.slice(0, 10);
    dayCounts.set(key, (dayCounts.get(key) || 0) + 2);
  }

  const weeks = [];
  const today = new Date();
  const totalDays = 21 * 7;
  for (let w = 0; w < 21; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const offset = totalDays - 1 - (w * 7 + d);
      const dt = new Date(today.getTime() - offset * 86400000);
      const key = dt.toISOString().slice(0, 10);
      const real = dayCounts.get(key) || 0;
      days.push({ date: key, contributionCount: real });
    }
    weeks.push({ contributionDays: days });
  }

  return {
    totalContributions: null,
    weeks,
  };
}

function heatColor(count) {
  if (count <= 0) return "#0D1F33";
  if (count === 1) return "#0A4D3E";
  if (count <= 3) return "#009E73";
  if (count <= 6) return "#00E5A0";
  return "#5CFFD6";
}

function renderCyberpunkStatsSvg(metrics) {
  const w = 660;
  const h = 320;
  const frame = renderHudFrame({
    id: "stats",
    w,
    h,
    title: "github_stats",
    subtitle: `auto-synced ${metrics.syncedDate}`,
    cut: 18,
  });

  // Top 3 metric cards (matching reference layout)
  const cards = [
    {
      value: metrics.contributionsLabel,
      label1: metrics.hasContributions ? "Contributions" : "Original Repos",
      label2: metrics.hasContributions ? "(Last 12 Months)" : "(Non-Fork)",
      accent: HUD.neonCyan,
    },
    {
      value: String(metrics.publicRepos),
      label1: "Public",
      label2: "Repositories",
      accent: HUD.neonBlue,
    },
    {
      value: String(metrics.totalStars),
      label1: "Stars",
      label2: "Earned",
      accent: HUD.neonGold,
    },
  ];

  const cardBoxes = cards
    .map((c, idx) => {
      const x = 24 + idx * 208;
      const cw = 196;
      return `
    <rect x="${x}" y="68" width="${cw}" height="74" rx="10" fill="${HUD.bgInner}" stroke="${c.accent}" stroke-width="1.15" stroke-opacity="0.55"/>
    <circle cx="${x + 28}" cy="105" r="14" fill="${c.accent}" fill-opacity="0.13" stroke="${c.accent}" stroke-width="1.2" stroke-opacity="0.65"/>
    <circle cx="${x + 28}" cy="105" r="4.5" fill="${c.accent}"/>
    <text x="${x + 54}" y="97" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="23" font-weight="800">${esc(c.value)}</text>
    <text x="${x + 54}" y="114" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="11.5" font-weight="600">${esc(c.label1)}</text>
    <text x="${x + 54}" y="128" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="10">${esc(c.label2)}</text>`;
    })
    .join("");

  // Bottom-left: Neon emerald contribution dot-matrix (21 cols x 7 rows)
  const weeks = metrics.heatmapWeeks.slice(-21);
  const cellSize = 11;
  const gap = 3.5;
  const gridX = 28;
  const gridY = 180;

  let gridRects = "";
  weeks.forEach((week, col) => {
    const days = week.contributionDays || [];
    days.slice(0, 7).forEach((day, row) => {
      const x = gridX + col * (cellSize + gap);
      const y = gridY + row * (cellSize + gap);
      const fill = heatColor(day.contributionCount || 0);
      gridRects += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${fill}"/>`;
    });
  });

  // Bottom-right: Neon Donut Chart using exact parametric annular wedge paths
  // (renders identically across every browser, GitHub camo, and SVG rasterizer)
  const cx = 422;
  const cy = 232;
  const rOuter = 48;
  const rInner = 34;

  function annularSlicePath(startDeg, endDeg) {
    const clampedEnd = endDeg - startDeg >= 359.9 ? startDeg + 359.5 : endDeg;
    const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
    const a1 = toRad(startDeg);
    const a2 = toRad(clampedEnd);
    const largeArc = clampedEnd - startDeg > 180 ? 1 : 0;

    const ox1 = cx + rOuter * Math.cos(a1);
    const oy1 = cy + rOuter * Math.sin(a1);
    const ox2 = cx + rOuter * Math.cos(a2);
    const oy2 = cy + rOuter * Math.sin(a2);

    const ix2 = cx + rInner * Math.cos(a2);
    const iy2 = cy + rInner * Math.sin(a2);
    const ix1 = cx + rInner * Math.cos(a1);
    const iy1 = cy + rInner * Math.sin(a1);

    return `M ${ox1.toFixed(2)} ${oy1.toFixed(2)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${ox2.toFixed(2)} ${oy2.toFixed(2)} L ${ix2.toFixed(2)} ${iy2.toFixed(2)} A ${rInner} ${rInner} 0 ${largeArc} 0 ${ix1.toFixed(2)} ${iy1.toFixed(2)} Z`;
  }

  let currentDeg = 0;
  const donutSlices = metrics.donutLangs
    .map((lang) => {
      const sweep = Math.max(4, (lang.pct / 100) * 360);
      const gapDeg = metrics.donutLangs.length > 1 ? 2.2 : 0;
      const start = currentDeg;
      const end = currentDeg + Math.max(2, sweep - gapDeg);
      currentDeg += sweep;
      return `<path d="${annularSlicePath(start, end)}" fill="${lang.color}"/>`;
    })
    .join("");

  const legendMarkup = metrics.donutLangs
    .map((lang, idx) => {
      const y = 192 + idx * 21;
      return `
    <circle cx="496" cy="${y - 4}" r="4.5" fill="${lang.color}"/>
    <text x="508" y="${y}" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="12" font-weight="600">${esc(lang.name)}</text>
    <text x="634" y="${y}" text-anchor="end" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11.5">${lang.pct.toFixed(1)}%</text>`;
    })
    .join("");

  const body = `
    ${frame.background}
    ${cardBoxes}

    <!-- Heatmap Label & Grid -->
    <text x="28" y="168" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11">ACTIVITY MATRIX · LAST 21 WEEKS</text>
    ${gridRects}
    <text x="28" y="298" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="10">Less</text>
    <rect x="60" y="289" width="9" height="9" rx="2" fill="#0D1F33"/>
    <rect x="73" y="289" width="9" height="9" rx="2" fill="#0A4D3E"/>
    <rect x="86" y="289" width="9" height="9" rx="2" fill="#009E73"/>
    <rect x="99" y="289" width="9" height="9" rx="2" fill="#00E5A0"/>
    <rect x="112" y="289" width="9" height="9" rx="2" fill="#5CFFD6"/>
    <text x="128" y="298" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="10">More</text>

    <!-- Vertical Divider -->
    <line x1="354" y1="158" x2="354" y2="296" stroke="${HUD.borderDim}" stroke-width="1"/>

    <!-- Donut Chart & Legend -->
    <text x="376" y="168" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11">LANGUAGE SHARE</text>
    ${donutSlices}
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="${HUD.textPrimary}" font-family="${HUD.fontMono}" font-size="15" font-weight="800">${metrics.languageCount}</text>
    <text x="${cx}" y="${cy + 13}" text-anchor="middle" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="9">LANGS</text>
    ${legendMarkup}
  `;

  return wrapSvg({
    w,
    h,
    label: `Neon Cyberpunk GitHub Stats for ${USERNAME}`,
    defs: frame.defs,
    body,
  });
}

function formatMonthYear(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function buildRecentReposMarkdown(repos) {
  const rows = repos.slice(0, 4).map((repo) => {
    const name = `[**${escapeMd(repo.name)}**](${repo.html_url})`;
    const lang = repo.language ? `\`${escapeMd(repo.language)}\`` : "—";
    const desc = repo.description
      ? escapeMd(repo.description.length > 88 ? `${repo.description.slice(0, 85)}...` : repo.description)
      : "Active engineering repository";
    const updated = formatMonthYear(repo.pushed_at);
    return `| ${name} | ${lang} | ${desc} | ${updated} |`;
  });

  return [
    "| Repository | Stack | Summary | Updated |",
    "| :--- | :--- | :--- | :--- |",
    ...rows,
  ].join("\n");
}

function updateReadmeMarkers(readmePath, markerName, content) {
  if (!fs.existsSync(readmePath)) return;
  const startTag = `<!-- ${markerName}:START -->`;
  const endTag = `<!-- ${markerName}:END -->`;
  const readme = fs.readFileSync(readmePath, "utf8");
  const startIdx = readme.indexOf(startTag);
  const endIdx = readme.indexOf(endTag);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return;

  const updated =
    readme.slice(0, startIdx + startTag.length) +
    "\n" +
    content +
    "\n" +
    readme.slice(endIdx);

  fs.writeFileSync(readmePath, updated, "utf8");
}

async function main() {
  console.log(`Fetching GitHub profile data for @${USERNAME}...`);
  const [user, repos, gqlCalendar] = await Promise.all([
    ghFetch(`/users/${USERNAME}`),
    ghFetch(`/users/${USERNAME}/repos?per_page=100&type=owner&sort=pushed`),
    fetchContributionsGraphQL().catch(() => null),
  ]);

  const originalRepos = repos.filter(
    (r) => !r.fork && !r.archived && r.name.toLowerCase() !== USERNAME.toLowerCase()
  );

  const totalStars = originalRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  // Per-repo language bytes
  const langTotals = new Map();
  const langResponses = await Promise.all(
    originalRepos.map((r) =>
      ghFetch(`/repos/${USERNAME}/${encodeURIComponent(r.name)}/languages`).catch(() => ({}))
    )
  );

  for (const langObj of langResponses) {
    for (const [lang, bytes] of Object.entries(langObj)) {
      if (EXCLUDED_LANGUAGES.has(lang)) continue;
      langTotals.set(lang, (langTotals.get(lang) || 0) + bytes);
    }
  }

  const sortedLangs = [...langTotals.entries()].sort((a, b) => b[1] - a[1]);
  const totalBytes = sortedLangs.reduce((sum, [, b]) => sum + b, 0) || 1;

  // Top 4 languages + "Others" bucket (matches reference donut legend cleanly)
  const top4 = sortedLangs.slice(0, 4);
  const othersBytes = sortedLangs.slice(4).reduce((sum, [, b]) => sum + b, 0);

  const donutLangs = top4.map(([name, bytes]) => ({
    name,
    pct: (bytes / totalBytes) * 100,
    color: LANG_COLORS[name] || "#94A3B8",
  }));

  if (othersBytes > 0) {
    donutLangs.push({
      name: "Others",
      pct: (othersBytes / totalBytes) * 100,
      color: LANG_COLORS.Others,
    });
  }

  const calendar = gqlCalendar || (await buildFallbackHeatmap(originalRepos));
  const hasContributions = typeof calendar.totalContributions === "number";
  const syncedDate = new Date().toISOString().slice(0, 10);

  const metrics = {
    hasContributions,
    contributionsLabel: hasContributions ? `${calendar.totalContributions}` : `${originalRepos.length}`,
    publicRepos: user.public_repos || originalRepos.length,
    totalStars,
    languageCount: sortedLangs.length,
    syncedDate,
    heatmapWeeks: calendar.weeks || [],
    donutLangs,
  };

  fs.mkdirSync(path.join(ROOT, "assets"), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, "assets", "stats-cyberpunk.svg"),
    renderCyberpunkStatsSvg(metrics),
    "utf8"
  );

  updateReadmeMarkers(path.join(ROOT, "README.md"), "RECENT_REPOS", buildRecentReposMarkdown(originalRepos));

  console.log("Cyberpunk stats synced:", {
    publicRepos: metrics.publicRepos,
    originalRepos: originalRepos.length,
    totalStars: metrics.totalStars,
    contributions: calendar.totalContributions ?? "fallback-events",
    donutLangs: donutLangs.map((l) => `${l.name} (${l.pct.toFixed(1)}%)`),
  });
}

main().catch((err) => {
  console.error("Failed to update profile:", err);
  process.exit(1);
});
