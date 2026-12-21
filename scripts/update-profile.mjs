#!/usr/bin/env node
/**
 * Zero-dependency GitHub Profile Stats & Activity Updater
 * Fetches live profile/repository metrics via GitHub REST API,
 * generates adaptive dark/light SVG cards, and updates README markers.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  TypeScript: "#3178C6",
  JavaScript: "#F7DF1E",
  Python: "#3572A5",
  HTML: "#E34C26",
  CSS: "#563D7C",
  SCSS: "#C6538C",
  Shell: "#89E051",
  Dockerfile: "#384D54",
  Java: "#B07219",
  Kotlin: "#A97BFF",
  R: "#198CE7",
  "C++": "#F34B7D",
  C: "#555555",
  Go: "#00ADD8",
  Rust: "#DEA584",
  SQL: "#E38C00",
  PLpgSQL: "#336790",
};

// Exclude noisy generated/notebook formats that skew byte-based language charts
const EXCLUDED_LANGUAGES = new Set(["Jupyter Notebook", "Batchfile", "Makefile"]);

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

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

function formatMonthYear(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function renderStatsSvg(metrics, theme) {
  const isDark = theme === "dark";
  const c = isDark
    ? {
        bgStart: "#090D16",
        bgEnd: "#0E1625",
        cardBg: "#0C1424",
        border: "#1E293B",
        divider: "#1E293B",
        title: "#F8FAFC",
        subtitle: "#94A3B8",
        muted: "#64748B",
        accent: "#00E5A0",
        accentSoft: "#0F2928",
        metricBg: "#0B1322",
        barTrack: "#1E293B",
      }
    : {
        bgStart: "#FFFFFF",
        bgEnd: "#F8FAFC",
        cardBg: "#FFFFFF",
        border: "#CBD5E1",
        divider: "#E2E8F0",
        title: "#0F172A",
        subtitle: "#475569",
        muted: "#64748B",
        accent: "#059669",
        accentSoft: "#ECFDF5",
        metricBg: "#F8FAFC",
        barTrack: "#E2E8F0",
      };

  const statItems = [
    { label: "ORIGINAL REPOS", value: String(metrics.originalRepos) },
    { label: "TOTAL STARS", value: String(metrics.totalStars) },
    { label: "FOLLOWERS", value: String(metrics.followers) },
    { label: "LANGUAGES", value: String(metrics.languageCount) },
  ];

  const statBoxes = statItems
    .map((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 36 + col * 246;
      const y = 70 + row * 68;
      return `
    <rect x="${x}" y="${y}" width="232" height="56" rx="10" fill="${c.metricBg}" stroke="${c.border}" stroke-width="1"/>
    <text x="${x + 16}" y="${y + 23}" fill="${c.muted}" font-family="'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace" font-size="10.5" font-weight="600" letter-spacing="0.8">${escapeXml(item.label)}</text>
    <text x="${x + 16}" y="${y + 45}" fill="${c.title}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="21" font-weight="800">${escapeXml(item.value)}</text>`;
    })
    .join("");

  // Segmented language bar (width 560px)
  const barX = 592;
  const barY = 78;
  const barWidth = 568;
  const barHeight = 14;

  let currentX = barX;
  const barSegments = metrics.topLanguages
    .map((lang, idx) => {
      const isLast = idx === metrics.topLanguages.length - 1;
      const segW = isLast
        ? Math.max(0, barX + barWidth - currentX)
        : Math.max(4, Math.round((lang.pct / 100) * barWidth));
      const rect = `<rect x="${currentX}" y="${barY}" width="${segW}" height="${barHeight}" fill="${lang.color}"/>`;
      currentX += segW;
      return rect;
    })
    .join("");

  const legendItems = metrics.topLanguages
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 592 + col * 290;
      const y = 120 + row * 30;
      return `
    <circle cx="${x + 6}" cy="${y - 4}" r="5" fill="${lang.color}"/>
    <text x="${x + 20}" y="${y}" fill="${c.title}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13.5" font-weight="600">${escapeXml(lang.name)}</text>
    <text x="${x + 258}" y="${y}" text-anchor="end" fill="${c.subtitle}" font-family="'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace" font-size="12.5" font-weight="500">${lang.pct.toFixed(1)}%</text>`;
    })
    .join("");

  return `<svg width="1200" height="236" viewBox="0 0 1200 236" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="GitHub Overview and Language Distribution for ${escapeXml(USERNAME)}">
  <defs>
    <linearGradient id="statsBg-${theme}" x1="0" y1="0" x2="1200" y2="236" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${c.bgStart}"/>
      <stop offset="100%" stop-color="${c.bgEnd}"/>
    </linearGradient>
    <clipPath id="barClip-${theme}">
      <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="7"/>
    </clipPath>
  </defs>

  <rect x="0.75" y="0.75" width="1198.5" height="234.5" rx="14" fill="url(#statsBg-${theme})" stroke="${c.border}" stroke-width="1.5"/>

  <!-- Left Panel Header -->
  <circle cx="42" cy="40" r="4.5" fill="${c.accent}"/>
  <text x="56" y="45" fill="${c.title}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700">GitHub Snapshot</text>
  <text x="514" y="44" text-anchor="end" fill="${c.muted}" font-family="'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace" font-size="11.5">@${escapeXml(USERNAME)} · since ${escapeXml(metrics.memberSince)}</text>
  ${statBoxes}

  <!-- Vertical Divider -->
  <line x1="554" y1="28" x2="554" y2="208" stroke="${c.divider}" stroke-width="1"/>

  <!-- Right Panel Header -->
  <circle cx="598" cy="40" r="4.5" fill="#38BDF8"/>
  <text x="612" y="45" fill="${c.title}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="16" font-weight="700">Language Distribution</text>
  <text x="1160" y="44" text-anchor="end" fill="${c.muted}" font-family="'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace" font-size="11.5">original repos · auto-synced ${escapeXml(metrics.syncedDate)}</text>

  <!-- Segmented Progress Bar -->
  <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="7" fill="${c.barTrack}"/>
  <g clip-path="url(#barClip-${theme})">
    ${barSegments}
  </g>

  <!-- Legend -->
  ${legendItems}
</svg>
`;
}

function buildRecentReposMarkdown(repos) {
  const rows = repos.slice(0, 4).map((repo) => {
    const name = `[**${escapeMd(repo.name)}**](${repo.html_url})`;
    const lang = repo.language ? `\`${escapeMd(repo.language)}\`` : "—";
    const desc = repo.description
      ? escapeMd(repo.description.length > 92 ? `${repo.description.slice(0, 89)}...` : repo.description)
      : "Active engineering repository";
    const updated = formatMonthYear(repo.pushed_at);
    return `| ${name} | ${lang} | ${desc} | ${updated} |`;
  });

  return [
    "| Repository | Primary Stack | Summary | Updated |",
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

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    console.warn(`Markers ${startTag} / ${endTag} not found in README.md — skipping README update.`);
    return;
  }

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
  const [user, repos] = await Promise.all([
    ghFetch(`/users/${USERNAME}`),
    ghFetch(`/users/${USERNAME}/repos?per_page=100&type=owner&sort=pushed`),
  ]);

  const originalRepos = repos.filter(
    (r) => !r.fork && !r.archived && r.name.toLowerCase() !== USERNAME.toLowerCase()
  );

  const totalStars = originalRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  // Fetch per-repo byte counts for accurate language distribution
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
  const topSlice = sortedLangs.slice(0, 6);
  const totalTopBytes = topSlice.reduce((sum, [, b]) => sum + b, 0) || 1;

  const topLanguages = topSlice.map(([name, bytes]) => ({
    name,
    bytes,
    pct: (bytes / totalTopBytes) * 100,
    color: LANG_COLORS[name] || "#94A3B8",
  }));

  const syncedDate = new Date().toISOString().slice(0, 10);
  const memberSince = new Date(user.created_at).getUTCFullYear().toString();

  const metrics = {
    originalRepos: originalRepos.length,
    totalStars,
    followers: user.followers || 0,
    languageCount: sortedLangs.length,
    memberSince,
    syncedDate,
    topLanguages,
  };

  fs.mkdirSync(path.join(ROOT, "assets"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "assets", "stats-dark.svg"), renderStatsSvg(metrics, "dark"), "utf8");
  fs.writeFileSync(path.join(ROOT, "assets", "stats-light.svg"), renderStatsSvg(metrics, "light"), "utf8");

  const recentTable = buildRecentReposMarkdown(originalRepos);
  updateReadmeMarkers(path.join(ROOT, "README.md"), "RECENT_REPOS", recentTable);

  console.log("Profile assets updated:", {
    originalRepos: metrics.originalRepos,
    totalStars: metrics.totalStars,
    followers: metrics.followers,
    topLanguages: topLanguages.map((l) => `${l.name} (${l.pct.toFixed(1)}%)`),
  });
}

main().catch((err) => {
  console.error("Failed to update profile:", err);
  process.exit(1);
});
