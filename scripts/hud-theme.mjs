/**
 * Shared Neon Cyberpunk HUD SVG Primitives
 * Chamfered frames, layered neon glows, corner accents, and XML escaping.
 */

export const HUD = {
  bgDeep: "#060B14",
  bgCardTop: "#091321",
  bgCardBottom: "#060C16",
  bgInner: "#0B1728",
  bgPill: "#0D1E32",
  neonCyan: "#00F5C4",
  neonBlue: "#00D4FF",
  neonPurple: "#A855F7",
  neonPink: "#F472B6",
  neonGold: "#FBBF24",
  textPrimary: "#F1F5F9",
  textSecondary: "#CBD5E1",
  textMuted: "#8BA3BE",
  borderDim: "#16324A",
  fontSans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  fontMono: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
};

export function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Generates an octagonal chamfered SVG path for a box of size (w x h) at (x, y)
 */
export function chamferPath(x, y, w, h, cut = 16) {
  const x2 = x + w;
  const y2 = y + h;
  return `M ${x + cut} ${y} L ${x2 - cut} ${y} L ${x2} ${y + cut} L ${x2} ${y2 - cut} L ${x2 - cut} ${y2} L ${x + cut} ${y2} L ${x} ${y2 - cut} L ${x} ${y + cut} Z`;
}

/**
 * Shared glowing chamfered HUD container (defs + outer neon frame + grid + header)
 */
export function renderHudFrame({ id, w, h, title = "", subtitle = "", cut = 18, accent = HUD.neonCyan }) {
  const pad = 4;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  const frameD = chamferPath(pad, pad, iw, ih, cut);
  const clipId = `clip-${id}`;
  const bgId = `bg-${id}`;
  const gridId = `grid-${id}`;
  const lineId = `line-${id}`;
  const glowId = `glow-${id}`;

  const cornerTL = `M ${pad} ${pad + cut + 14} L ${pad} ${pad + cut} L ${pad + cut} ${pad} L ${pad + cut + 14} ${pad}`;
  const cornerTR = `M ${w - pad - cut - 14} ${pad} L ${w - pad - cut} ${pad} L ${w - pad} ${pad + cut} L ${w - pad} ${pad + cut + 14}`;
  const cornerBL = `M ${pad} ${h - pad - cut - 14} L ${pad} ${h - pad - cut} L ${pad + cut} ${h - pad} L ${pad + cut + 14} ${h - pad}`;
  const cornerBR = `M ${w - pad - cut - 14} ${h - pad} L ${w - pad - cut} ${h - pad} L ${w - pad} ${h - pad - cut} L ${w - pad} ${h - pad - cut - 14}`;

  const headerMarkup = title
    ? `
    <text x="26" y="38" fill="${accent}" font-family="${HUD.fontMono}" font-size="16" font-weight="700" letter-spacing="0.4">&gt; ${esc(title)}</text>
    ${subtitle ? `<text x="${w - 26}" y="37" text-anchor="end" fill="${HUD.textMuted}" font-family="${HUD.fontMono}" font-size="11.5">${esc(subtitle)}</text>` : ""}
    <rect x="24" y="50" width="${w - 48}" height="1.5" fill="url(#${lineId})"/>`
    : "";

  return {
    defs: `
    <linearGradient id="${bgId}" x1="0" y1="0" x2="${w}" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#081220"/>
      <stop offset="55%" stop-color="#07101C"/>
      <stop offset="100%" stop-color="#0A1727"/>
    </linearGradient>
    <radialGradient id="${glowId}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${Math.round(w * 0.15)} ${Math.round(h * 0.12)}) scale(${Math.round(w * 0.65)} ${Math.round(h * 0.65)})">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${lineId}" x1="24" y1="0" x2="${w - 24}" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.85"/>
      <stop offset="55%" stop-color="${HUD.neonBlue}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${HUD.neonBlue}" stop-opacity="0.05"/>
    </linearGradient>
    <pattern id="${gridId}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${accent}" stroke-width="0.5" stroke-opacity="0.06"/>
    </pattern>
    <clipPath id="${clipId}">
      <path d="${frameD}"/>
    </clipPath>`,
    background: `
    <path d="${frameD}" fill="none" stroke="${accent}" stroke-width="6" stroke-opacity="0.10"/>
    <path d="${frameD}" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.22"/>
    <g clip-path="url(#${clipId})">
      <rect width="${w}" height="${h}" fill="url(#${bgId})"/>
      <rect width="${w}" height="${h}" fill="url(#${gridId})"/>
      <rect width="${w}" height="${h}" fill="url(#${glowId})"/>
      ${headerMarkup}
    </g>
    <path d="${frameD}" fill="none" stroke="${accent}" stroke-width="1.35" stroke-opacity="0.82"/>
    <path d="${cornerTL}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${cornerTR}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${cornerBL}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${cornerBR}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>`,
  };
}

export function wrapSvg({ w, h, label, defs = "", body = "" }) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}">
  <defs>${defs}
  </defs>
  ${body}
</svg>
`;
}
