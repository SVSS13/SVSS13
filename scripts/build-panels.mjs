#!/usr/bin/env node
/**
 * Generates all static Neon Cyberpunk Developer Dashboard HUD SVG panels.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HUD, esc, chamferPath, renderHudFrame, wrapSvg } from "./hud-theme.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(__dirname, "..", "assets");

function buildAboutPanel() {
  const w = 540;
  const h = 360;
  const frame = renderHudFrame({ id: "about", w, h, title: "about_me", cut: 18 });

  const meta = [
    { icon: "pin", text: "Bengaluru, India", color: HUD.textPrimary, dot: HUD.neonCyan },
    { icon: "work", text: "Technology Intern @ Exdion Health", color: HUD.textPrimary, dot: HUD.neonBlue },
    { icon: "edu", text: "B.Tech CSE, Dayananda Sagar University (2026)", color: HUD.textPrimary, dot: HUD.neonPurple },
    { icon: "web", text: "sujalsvs.in", color: HUD.neonCyan, dot: HUD.neonCyan },
  ];

  const metaMarkup = meta
    .map((m, i) => {
      const y = 232 + i * 28;
      return `
    <circle cx="35" cy="${y - 4.5}" r="7" fill="${m.dot}" fill-opacity="0.16" stroke="${m.dot}" stroke-width="1.2"/>
    <circle cx="35" cy="${y - 4.5}" r="2.6" fill="${m.dot}"/>
    <text x="54" y="${y}" fill="${m.color}" font-family="${HUD.fontSans}" font-size="13.5" font-weight="${m.icon === "web" ? "700" : "500"}">${esc(m.text)}</text>`;
    })
    .join("");

  // Subtle decorative Torii silhouette at bottom right
  const torii = `
    <g opacity="0.22">
      <rect x="434" y="272" width="76" height="4" rx="2" fill="${HUD.neonCyan}"/>
      <rect x="440" y="283" width="64" height="3" rx="1.5" fill="${HUD.neonCyan}"/>
      <rect x="448" y="276" width="4" height="64" fill="${HUD.neonCyan}"/>
      <rect x="492" y="276" width="4" height="64" fill="${HUD.neonCyan}"/>
      <rect x="470" y="276" width="4" height="8" fill="${HUD.neonCyan}"/>
    </g>`;

  const body = `
    ${frame.background}
    ${torii}
    <text x="26" y="84" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="14.5">Computer Science undergraduate at Dayananda Sagar</text>
    <text x="26" y="106" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="14.5">University, Bengaluru — currently working as a</text>
    <text x="26" y="128" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="14.5" font-weight="700">Technology Intern at Exdion Health.</text>

    <text x="26" y="162" fill="${HUD.textMuted}" font-family="${HUD.fontSans}" font-size="14">I engineer end-to-end software systems — from</text>
    <text x="26" y="183" fill="${HUD.textMuted}" font-family="${HUD.fontSans}" font-size="14">responsive web apps and resilient APIs to cloud</text>
    <text x="26" y="204" fill="${HUD.textMuted}" font-family="${HUD.fontSans}" font-size="14">observability pipelines and grounded AI systems.</text>

    ${metaMarkup}
  `;

  return wrapSvg({ w, h, label: "About SVS Sujal", defs: frame.defs, body });
}

function buildExperiencePanel() {
  const w = 660;
  const h = 360;
  const frame = renderHudFrame({ id: "exp", w, h, title: "experience", subtitle: "PRODUCTION ENGINEERING", cut: 18 });

  const bullets = [
    "Built full-stack cloud observability dashboards using React & Django REST.",
    "Engineered AWS CloudWatch and S3 telemetry & log aggregation pipelines.",
    "Developed multi-tenant analytics, auth flows, and anomaly trend insights.",
    "Contributed to production migration analysis and reliability hardening.",
    "Delivered in Agile Scrum sprints with Docker, Gunicorn, and Nginx.",
  ];

  const bulletMarkup = bullets
    .map((line, i) => {
      const y = 166 + i * 32;
      return `
    <circle cx="52" cy="${y - 4.5}" r="3" fill="${HUD.neonCyan}"/>
    <text x="68" y="${y}" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="14">${esc(line)}</text>`;
    })
    .join("");

  const body = `
    ${frame.background}
    <!-- Glowing Timeline Rail -->
    <line x1="36" y1="96" x2="36" y2="314" stroke="${HUD.neonCyan}" stroke-width="2" stroke-opacity="0.35"/>
    <circle cx="36" cy="96" r="8" fill="${HUD.neonCyan}" fill-opacity="0.18"/>
    <circle cx="36" cy="96" r="4.5" fill="${HUD.neonCyan}"/>

    <!-- Role Header Geometric Cube Emblem -->
    <rect x="54" y="74" width="44" height="44" rx="10" fill="${HUD.bgPill}" stroke="${HUD.neonCyan}" stroke-width="1.2" stroke-opacity="0.75"/>
    <polygon points="76,83 88,90 76,97 64,90" fill="${HUD.neonCyan}" fill-opacity="0.28" stroke="${HUD.neonCyan}" stroke-width="1.5"/>
    <polygon points="64,90 76,97 76,109 64,102" fill="${HUD.neonBlue}" fill-opacity="0.22" stroke="${HUD.neonCyan}" stroke-width="1.4"/>
    <polygon points="88,90 76,97 76,109 88,102" fill="${HUD.neonCyan}" fill-opacity="0.14" stroke="${HUD.neonCyan}" stroke-width="1.4"/>

    <!-- Role Title & Dates -->
    <text x="112" y="94" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="18.5" font-weight="700">Technology Intern — Exdion Health</text>
    <text x="112" y="116" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="12.5">Feb 2026 – Present  ·  Bengaluru, India</text>

    <!-- Status Pill -->
    <rect x="498" y="76" width="134" height="24" rx="12" fill="#0B2D2A" stroke="${HUD.neonCyan}" stroke-width="1" stroke-opacity="0.7"/>
    <circle cx="513" cy="88" r="3.5" fill="${HUD.neonCyan}"/>
    <text x="524" y="92" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="11" font-weight="700">ACTIVE ROLE</text>

    <line x1="54" y1="136" x2="632" y2="136" stroke="${HUD.borderDim}" stroke-width="1"/>

    ${bulletMarkup}

    <!-- Bottom Focus Strip -->
    <rect x="54" y="316" width="578" height="26" rx="6" fill="${HUD.bgInner}" stroke="${HUD.borderDim}" stroke-width="1"/>
    <text x="68" y="333" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11.5">FOCUS:</text>
    <text x="122" y="333" fill="${HUD.neonBlue}" font-family="${HUD.fontMono}" font-size="11.5">Enterprise Full-Stack · AWS Observability · Distributed Reliability</text>
  `;

  return wrapSvg({ w, h, label: "Experience at Exdion Health", defs: frame.defs, body });
}

function buildTechStackPanel() {
  const w = 1200;
  const h = 342;
  const frame = renderHudFrame({ id: "stack", w, h, title: "tech_stack", subtitle: "FULL-STACK · CLOUD · AI/ML ARCHITECTURE", cut: 18 });

  const rows = [
    {
      label: "Languages",
      accent: "#38BDF8",
      items: [
        { name: "Python", dot: "#38BDF8" },
        { name: "TypeScript", dot: "#3178C6" },
        { name: "JavaScript", dot: "#FACC15" },
        { name: "Java", dot: "#FB923C" },
        { name: "SQL", dot: "#F59E0B" },
        { name: "HTML5 / CSS3", dot: "#F43F5E" },
      ],
    },
    {
      label: "Frontend",
      accent: "#00F5C4",
      items: [
        { name: "React", dot: "#61DAFB" },
        { name: "Next.js", dot: "#F8FAFC" },
        { name: "Vite", dot: "#818CF8" },
        { name: "Tailwind CSS", dot: "#22D3EE" },
      ],
    },
    {
      label: "Backend",
      accent: "#34D399",
      items: [
        { name: "Node.js", dot: "#4ADE80" },
        { name: "Django REST", dot: "#44B78B" },
        { name: "FastAPI", dot: "#14B8A6" },
        { name: "WebSockets", dot: "#00D4FF" },
        { name: "REST APIs", dot: "#A855F7" },
      ],
    },
    {
      label: "Databases",
      accent: "#60A5FA",
      items: [
        { name: "PostgreSQL", dot: "#60A5FA" },
        { name: "pgvector", dot: "#00F5C4" },
        { name: "MySQL", dot: "#38BDF8" },
        { name: "MongoDB", dot: "#4ADE80" },
        { name: "Redis", dot: "#F87171" },
      ],
    },
    {
      label: "Cloud & DevOps",
      accent: "#F59E0B",
      items: [
        { name: "AWS · CloudWatch · S3", dot: "#FF9900" },
        { name: "Docker", dot: "#38BDF8" },
        { name: "Nginx", dot: "#4ADE80" },
        { name: "Gunicorn", dot: "#34D399" },
        { name: "Jenkins", dot: "#F87171" },
        { name: "GitHub Actions", dot: "#60A5FA" },
        { name: "Linux", dot: "#FACC15" },
        { name: "Cloudflare", dot: "#FB923C" },
      ],
    },
    {
      label: "AI / ML & CV",
      accent: "#C084FC",
      items: [
        { name: "PyTorch", dot: "#FB7185" },
        { name: "TensorFlow", dot: "#FB923C" },
        { name: "OpenCV", dot: "#818CF8" },
        { name: "YOLOv8", dot: "#00F5C4" },
        { name: "Scikit-learn", dot: "#FBBF24" },
        { name: "Gemini · Groq · Ollama", dot: "#38BDF8" },
      ],
    },
  ];

  const rowsMarkup = rows
    .map((row, rIdx) => {
      const y = 74 + rIdx * 43;
      const sep = rIdx > 0 ? `<line x1="26" y1="${y - 9}" x2="1174" y2="${y - 9}" stroke="${HUD.borderDim}" stroke-width="0.9" stroke-opacity="0.7"/>` : "";

      let cx = 204;
      const pills = row.items
        .map((item) => {
          const pillW = Math.round(Math.max(76, item.name.length * 8.1 + 36));
          const markup = `
      <rect x="${cx}" y="${y}" width="${pillW}" height="28" rx="6" fill="${HUD.bgPill}" stroke="${HUD.borderDim}" stroke-width="1"/>
      <circle cx="${cx + 13}" cy="${y + 14}" r="4" fill="${item.dot}"/>
      <text x="${cx + 24}" y="${y + 18.5}" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="12.5" font-weight="600">${esc(item.name)}</text>`;
          cx += pillW + 8;
          return markup;
        })
        .join("");

      return `
    ${sep}
    <circle cx="38" cy="${y + 14}" r="6" fill="${row.accent}" fill-opacity="0.22"/>
    <circle cx="38" cy="${y + 14}" r="3" fill="${row.accent}"/>
    <text x="54" y="${y + 18.5}" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="14" font-weight="700">${esc(row.label)}</text>
    ${pills}`;
    })
    .join("");

  const body = `
    ${frame.background}
    ${rowsMarkup}
  `;

  return wrapSvg({ w, h, label: "Full-Stack Technology Stack", defs: frame.defs, body });
}

function buildProjectsHeader() {
  const w = 1200;
  const h = 44;
  const d = chamferPath(4, 4, w - 8, h - 8, 10);
  const body = `
    <path d="${d}" fill="#081322" stroke="${HUD.neonCyan}" stroke-width="1.2" stroke-opacity="0.75"/>
    <text x="24" y="27" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="15.5" font-weight="700">&gt; featured_projects</text>
    <text x="1174" y="26.5" text-anchor="end" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11.5">CLICK ANY CARD TO OPEN REPOSITORY</text>
  `;
  return wrapSvg({ w, h, label: "Featured Projects", body });
}

function buildProjectCard(cfg) {
  const w = 594;
  const h = 154;
  const frame = renderHudFrame({ id: cfg.id, w, h, cut: 14, accent: cfg.accent || HUD.neonCyan });

  const liveBadge = cfg.live
    ? `<rect x="${cfg.liveX}" y="22" width="52" height="20" rx="10" fill="#0B3B2E" stroke="${HUD.neonCyan}" stroke-width="1"/>
       <circle cx="${cfg.liveX + 12}" cy="32" r="3" fill="${HUD.neonCyan}"/>
       <text x="${cfg.liveX + 20}" y="36" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="10" font-weight="700">LIVE</text>`
    : "";

  let tx = 84;
  const tagsMarkup = cfg.tags
    .map((t) => {
      const tw = Math.round(Math.max(48, t.length * 6.8 + 16));
      const res = `
      <rect x="${tx}" y="110" width="${tw}" height="22" rx="5" fill="${HUD.bgPill}" stroke="${HUD.borderDim}" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="125" text-anchor="middle" fill="${HUD.neonBlue}" font-family="${HUD.fontMono}" font-size="10.6" font-weight="600">${esc(t)}</text>`;
      tx += tw + 6;
      return res;
    })
    .join("");

  const body = `
    ${frame.background}
    <!-- Left Neon Icon Box -->
    <rect x="20" y="24" width="48" height="48" rx="10" fill="${HUD.bgPill}" stroke="${cfg.accent || HUD.neonCyan}" stroke-width="1.3" stroke-opacity="0.8"/>
    ${cfg.icon}

    <!-- Title & Optional Live Badge -->
    <text x="84" y="38" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="17.5" font-weight="700">${esc(cfg.title)}</text>
    ${liveBadge}

    <!-- External Arrow Pill -->
    <rect x="530" y="22" width="40" height="24" rx="6" fill="${HUD.bgPill}" stroke="${cfg.accent || HUD.neonCyan}" stroke-width="1" stroke-opacity="0.55"/>
    <text x="550" y="38.5" text-anchor="middle" fill="${cfg.accent || HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="13" font-weight="700">-&gt;</text>

    <!-- Description -->
    <text x="84" y="64" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="13">${esc(cfg.desc1)}</text>
    <text x="84" y="84" fill="${HUD.textMuted}" font-family="${HUD.fontSans}" font-size="13">${esc(cfg.desc2)}</text>

    <!-- Tech Stack Tags -->
    ${tagsMarkup}
  `;

  return wrapSvg({ w, h, label: `${cfg.title} project card`, defs: frame.defs, body });
}

function buildAchievementsPanel() {
  const w = 540;
  const h = 320;
  const frame = renderHudFrame({ id: "ach", w, h, title: "achievements", subtitle: "CERTIFICATIONS & HONORS", cut: 18 });

  const items = [
    { title: "Galactic Problem Solver", sub: "NASA Space Apps Challenge 2024 / ISRO", color: HUD.neonGold },
    { title: "Linux Foundation Certification", sub: "Infosys Springboard", color: HUD.neonCyan },
    { title: "Practical Jenkins CI/CD", sub: "Infosys Springboard", color: HUD.neonBlue },
    { title: "Scrum Foundation: Scrum in Action", sub: "Infosys Springboard", color: HUD.neonCyan },
    { title: "MATLAB Onramp", sub: "MathWorks", color: HUD.neonPurple },
    { title: "Product Management Simulation", sub: "EA / Forage", color: HUD.neonBlue },
  ];

  const listMarkup = items
    .map((item, idx) => {
      const y = 84 + idx * 38;
      return `
    <circle cx="38" cy="${y - 4}" r="11" fill="${item.color}" fill-opacity="0.14" stroke="${item.color}" stroke-width="1.2" stroke-opacity="0.7"/>
    <polygon points="38,${y - 9} 40,${y - 5} 44,${y - 4.5} 41,${y - 1.5} 41.8,${y + 2.5} 38,${y + 0.5} 34.2,${y + 2.5} 35,${y - 1.5} 32,${y - 4.5} 36,${y - 5}" fill="${item.color}"/>
    <text x="60" y="${y - 4}" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="13.8" font-weight="700">${esc(item.title)}</text>
    <text x="60" y="${y + 12}" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11">${esc(item.sub)}</text>`;
    })
    .join("");

  const body = `
    ${frame.background}
    ${listMarkup}
  `;

  return wrapSvg({ w, h, label: "Achievements and Certifications", defs: frame.defs, body });
}

function buildFooterBar() {
  const w = 1200;
  const h = 92;
  const leftD = chamferPath(4, 6, 834, 80, 14);
  const rightD = chamferPath(852, 6, 344, 80, 14);

  const hobbies = [
    { label: "Anime Enthusiast", dot: "#F472B6" },
    { label: "Gaming · RPGs", dot: "#00F5C4" },
    { label: "Manga & Novels", dot: "#FBBF24" },
    { label: "Exploring Tech", dot: "#38BDF8" },
    { label: "Fitness", dot: "#A855F7" },
  ];

  let hx = 178;
  const hobbyMarkup = hobbies
    .map((hb) => {
      const pw = Math.round(Math.max(82, hb.label.length * 6.8 + 28));
      const res = `
      <rect x="${hx}" y="31" width="${pw}" height="30" rx="15" fill="${HUD.bgPill}" stroke="${HUD.borderDim}" stroke-width="1"/>
      <circle cx="${hx + 13}" cy="46" r="3.5" fill="${hb.dot}"/>
      <text x="${hx + 23}" y="50" fill="${HUD.textSecondary}" font-family="${HUD.fontSans}" font-size="11.5" font-weight="600">${esc(hb.label)}</text>`;
      hx += pw + 8;
      return res;
    })
    .join("");

  const body = `
    <!-- Left Box: > beyond_code -->
    <path d="${leftD}" fill="#081322" stroke="${HUD.neonCyan}" stroke-width="5" stroke-opacity="0.10"/>
    <path d="${leftD}" fill="#081322" stroke="${HUD.neonCyan}" stroke-width="1.35" stroke-opacity="0.82"/>
    <text x="24" y="51" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="15" font-weight="700">&gt; beyond_code</text>
    <line x1="164" y1="24" x2="164" y2="68" stroke="${HUD.borderDim}" stroke-width="1"/>
    ${hobbyMarkup}

    <!-- Right Box: Quote -->
    <path d="${rightD}" fill="#081322" stroke="${HUD.neonBlue}" stroke-width="5" stroke-opacity="0.10"/>
    <path d="${rightD}" fill="#081322" stroke="${HUD.neonBlue}" stroke-width="1.35" stroke-opacity="0.82"/>
    <text x="872" y="53" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="20" font-weight="800">&lt;/&gt;</text>
    <text x="922" y="42" fill="${HUD.textPrimary}" font-family="${HUD.fontSans}" font-size="13" font-weight="600">"The best way to predict the</text>
    <text x="922" y="61" fill="${HUD.neonCyan}" font-family="${HUD.fontSans}" font-size="13" font-weight="700">future is to build it."</text>
  `;

  return wrapSvg({ w, h, label: "Beyond Code and Engineering Quote", body });
}

function main() {
  fs.mkdirSync(ASSETS, { recursive: true });

  fs.writeFileSync(path.join(ASSETS, "panel-about.svg"), buildAboutPanel(), "utf8");
  fs.writeFileSync(path.join(ASSETS, "panel-experience.svg"), buildExperiencePanel(), "utf8");
  fs.writeFileSync(path.join(ASSETS, "panel-tech-stack.svg"), buildTechStackPanel(), "utf8");
  fs.writeFileSync(path.join(ASSETS, "projects-header.svg"), buildProjectsHeader(), "utf8");
  fs.writeFileSync(path.join(ASSETS, "panel-achievements.svg"), buildAchievementsPanel(), "utf8");
  fs.writeFileSync(path.join(ASSETS, "panel-footer-cyberpunk.svg"), buildFooterBar(), "utf8");

  const projects = [
    {
      file: "project-krikbuzz.svg",
      id: "proj-krikbuzz",
      title: "Krikbuzz Live",
      live: true,
      liveX: 212,
      accent: HUD.neonCyan,
      desc1: "Real-time cricket centre with continuous match simulation, WebSockets,",
      desc2: "sequenced ball replay, prediction locking & grounded AI commentary.",
      tags: ["Next.js", "TypeScript", "Node.js", "PostgreSQL", "WebSockets", "Gemini"],
      icon: `<polygon points="44,34 47,42 56,42 49,47 51,56 44,51 37,56 39,47 32,42 41,42" fill="${HUD.neonGold}" fill-opacity="0.28" stroke="${HUD.neonGold}" stroke-width="1.5"/>
             <circle cx="44" cy="46" r="3" fill="${HUD.neonGold}"/>`,
    },
    {
      file: "project-agent-network.svg",
      id: "proj-agents",
      title: "Agent Network",
      live: false,
      accent: HUD.neonPurple,
      desc1: "Multi-agent LLM routing platform matching enterprise opportunities",
      desc2: "via an 8-stage pipeline: pgvector embeddings, Redis & LLM judge.",
      tags: ["FastAPI", "React", "PostgreSQL", "pgvector", "Redis", "Gemini"],
      icon: `<line x1="44" y1="38" x2="34" y2="55" stroke="${HUD.textMuted}" stroke-width="1.6"/>
             <line x1="44" y1="38" x2="54" y2="55" stroke="${HUD.textMuted}" stroke-width="1.6"/>
             <line x1="34" y1="55" x2="54" y2="55" stroke="${HUD.textMuted}" stroke-width="1.6"/>
             <circle cx="44" cy="38" r="4.5" fill="${HUD.neonPurple}"/>
             <circle cx="34" cy="55" r="4.5" fill="${HUD.neonCyan}"/>
             <circle cx="54" cy="55" r="4.5" fill="${HUD.neonBlue}"/>`,
    },
    {
      file: "project-linux-assistant.svg",
      id: "proj-linux",
      title: "Linux Hardware Q&A Assistant",
      live: false,
      accent: HUD.neonBlue,
      desc1: "Privacy-first local LLM assistant answering Linux hardware & system",
      desc2: "questions using typed, read-only tools with grounded verification.",
      tags: ["Python", "FastAPI", "Ollama", "React", "Linux"],
      icon: `<rect x="30" y="36" width="28" height="22" rx="4" fill="#071324" stroke="${HUD.neonBlue}" stroke-width="1.6"/>
             <text x="44" y="51.5" text-anchor="middle" fill="${HUD.neonCyan}" font-family="${HUD.fontMono}" font-size="12" font-weight="800">&gt;_</text>`,
    },
    {
      file: "project-cyberpunk-cloud.svg",
      id: "proj-cyberpunk",
      title: "AI Cyberpunk Cloud Platform",
      live: true,
      liveX: 344,
      accent: HUD.neonPink,
      desc1: "Full-stack interactive cloud platform combining React/Vite UI, Django",
      desc2: "REST APIs, Groq AI assistant, visitor telemetry & Docker/AWS CI/CD.",
      tags: ["React", "Vite", "Django", "Groq", "Docker", "AWS"],
      icon: `<polygon points="44,34 56,41 44,48 32,41" fill="${HUD.neonPink}" fill-opacity="0.30" stroke="${HUD.neonPink}" stroke-width="1.5"/>
             <polygon points="44,41 56,48 44,55 32,48" fill="${HUD.neonCyan}" fill-opacity="0.18" stroke="${HUD.neonCyan}" stroke-width="1.4"/>
             <polygon points="44,48 56,55 44,62 32,55" fill="${HUD.neonBlue}" fill-opacity="0.15" stroke="${HUD.neonBlue}" stroke-width="1.3"/>`,
    },
  ];

  for (const p of projects) {
    fs.writeFileSync(path.join(ASSETS, p.file), buildProjectCard(p), "utf8");
  }

  console.log("Generated all static cyberpunk HUD panels in assets/.");
}

main();
