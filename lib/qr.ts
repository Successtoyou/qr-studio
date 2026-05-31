import QRCode from "qrcode";

/* ---------------------------------------------------------------------------
 * Payload builders — แปลงข้อมูลแต่ละประเภทให้เป็นสตริงมาตรฐานของ QR Code
 * ------------------------------------------------------------------------- */

export type QRType = "url" | "text" | "wifi" | "vcard";

export interface WifiData {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

export interface VCardData {
  firstName: string;
  lastName: string;
  org: string;
  title: string;
  phone: string;
  email: string;
  url: string;
  address: string;
}

const escapeWifi = (v: string) =>
  v.replace(/([\\;,:"])/g, "\\$1");

const escapeVCard = (v: string) =>
  v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

export function buildWifiPayload(d: WifiData): string {
  const hidden = d.hidden ? "H:true;" : "";
  if (d.encryption === "nopass") {
    return `WIFI:T:nopass;S:${escapeWifi(d.ssid)};${hidden};`;
  }
  return `WIFI:T:${d.encryption};S:${escapeWifi(d.ssid)};P:${escapeWifi(d.password)};${hidden};`;
}

export function buildVCardPayload(d: VCardData): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCard(d.lastName)};${escapeVCard(d.firstName)};;;`,
    `FN:${escapeVCard(`${d.firstName} ${d.lastName}`.trim())}`,
  ];
  if (d.org) lines.push(`ORG:${escapeVCard(d.org)}`);
  if (d.title) lines.push(`TITLE:${escapeVCard(d.title)}`);
  if (d.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(d.phone)}`);
  if (d.email) lines.push(`EMAIL:${escapeVCard(d.email)}`);
  if (d.url) lines.push(`URL:${escapeVCard(d.url)}`);
  if (d.address) lines.push(`ADR;TYPE=HOME:;;${escapeVCard(d.address)};;;;`);
  lines.push("END:VCARD");
  return lines.join("\n");
}

/* ---------------------------------------------------------------------------
 * Render options
 * ------------------------------------------------------------------------- */

export type DotStyle = "square" | "rounded" | "dots";
export type FrameStyle = "none" | "square" | "rounded";
export type ECLevel = "L" | "M" | "Q" | "H";

export interface RenderOptions {
  fgColor: string;
  bgColor: string;
  dotStyle: DotStyle;
  margin: number; // quiet zone in modules
  errorCorrectionLevel: ECLevel;
  frame: FrameStyle;
  frameColor: string;
  topText: string;
  bottomText: string;
  textColor: string;
  /** ขนาดด้าน (px) ของพื้นที่ QR ล้วน ๆ ไม่รวมเฟรม/ข้อความ */
  size: number;
}

interface Layout {
  totalW: number;
  totalH: number;
  qrSize: number;
  qrOffsetX: number;
  qrOffsetY: number;
  framePad: number;
  topBand: number;
  bottomBand: number;
  fontSize: number;
  borderRadius: number;
}

function computeLayout(opts: RenderOptions): Layout {
  const hasFrame = opts.frame !== "none";
  const framePad = hasFrame ? Math.round(opts.size * 0.06) : 0;
  const fontSize = Math.round(opts.size * 0.07);
  const bandPad = Math.round(fontSize * 0.9);
  const topBand = opts.topText ? fontSize + bandPad : 0;
  const bottomBand = opts.bottomText ? fontSize + bandPad : 0;

  const qrSize = opts.size;
  const totalW = qrSize + framePad * 2;
  const totalH = qrSize + framePad * 2 + topBand + bottomBand;

  return {
    totalW,
    totalH,
    qrSize,
    qrOffsetX: framePad,
    qrOffsetY: framePad + topBand,
    framePad,
    topBand,
    bottomBand,
    fontSize,
    borderRadius: opts.frame === "rounded" ? Math.round(opts.size * 0.06) : 0,
  };
}

interface Matrix {
  size: number;
  get: (r: number, c: number) => boolean;
}

function createMatrix(data: string, ecl: ECLevel): Matrix {
  const qr = QRCode.create(data || " ", { errorCorrectionLevel: ecl });
  const size = qr.modules.size;
  const bits = qr.modules.data;
  return {
    size,
    get: (r, c) => bits[r * size + c] === 1,
  };
}

/* ---------------------------------------------------------------------------
 * SVG renderer
 * ------------------------------------------------------------------------- */

export function renderSVG(data: string, opts: RenderOptions): string {
  const m = createMatrix(data, opts.errorCorrectionLevel);
  const L = computeLayout(opts);
  const quiet = opts.margin;
  const modules = m.size + quiet * 2;
  const cell = L.qrSize / modules;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L.totalW}" height="${L.totalH}" viewBox="0 0 ${L.totalW} ${L.totalH}">`
  );

  // Background (whole canvas)
  parts.push(
    `<rect x="0" y="0" width="${L.totalW}" height="${L.totalH}" rx="${L.borderRadius}" fill="${opts.bgColor}"/>`
  );

  // Frame border
  if (opts.frame !== "none") {
    const sw = Math.max(2, Math.round(opts.size * 0.012));
    parts.push(
      `<rect x="${sw / 2}" y="${sw / 2}" width="${L.totalW - sw}" height="${
        L.totalH - sw
      }" rx="${Math.max(0, L.borderRadius - sw / 2)}" fill="none" stroke="${
        opts.frameColor
      }" stroke-width="${sw}"/>`
    );
  }

  // QR background patch (in case bg differs visually around quiet zone) — same as bg, skip.

  // Modules
  const ox = L.qrOffsetX + quiet * cell;
  const oy = L.qrOffsetY + quiet * cell;

  let path = "";
  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (!m.get(r, c)) continue;
      const x = ox + c * cell;
      const y = oy + r * cell;
      if (opts.dotStyle === "dots") {
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        const rad = cell * 0.46;
        parts.push(
          `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${rad.toFixed(
            2
          )}" fill="${opts.fgColor}"/>`
        );
      } else if (opts.dotStyle === "rounded") {
        const rad = cell * 0.28;
        path += `M${(x).toFixed(2)},${(y + rad).toFixed(2)} a${rad.toFixed(
          2
        )},${rad.toFixed(2)} 0 0 1 ${rad.toFixed(2)},${(-rad).toFixed(
          2
        )} h${(cell - 2 * rad).toFixed(2)} a${rad.toFixed(2)},${rad.toFixed(
          2
        )} 0 0 1 ${rad.toFixed(2)},${rad.toFixed(2)} v${(cell - 2 * rad).toFixed(
          2
        )} a${rad.toFixed(2)},${rad.toFixed(2)} 0 0 1 ${(-rad).toFixed(
          2
        )},${rad.toFixed(2)} h${(-(cell - 2 * rad)).toFixed(2)} a${rad.toFixed(
          2
        )},${rad.toFixed(2)} 0 0 1 ${(-rad).toFixed(2)},${(-rad).toFixed(2)} z`;
      } else {
        path += `M${x.toFixed(2)},${y.toFixed(2)} h${cell.toFixed(
          2
        )} v${cell.toFixed(2)} h${(-cell).toFixed(2)} z`;
      }
    }
  }
  if (path) {
    parts.push(`<path d="${path}" fill="${opts.fgColor}"/>`);
  }

  // Text bands
  const fontFamily =
    "Inter, 'Noto Sans Thai', system-ui, sans-serif";
  if (opts.topText) {
    parts.push(
      `<text x="${L.totalW / 2}" y="${
        L.framePad + L.topBand / 2
      }" font-family="${fontFamily}" font-size="${
        L.fontSize
      }" font-weight="700" fill="${
        opts.textColor
      }" text-anchor="middle" dominant-baseline="central">${escapeXml(
        opts.topText
      )}</text>`
    );
  }
  if (opts.bottomText) {
    parts.push(
      `<text x="${L.totalW / 2}" y="${
        L.qrOffsetY + L.qrSize + L.framePad + L.bottomBand / 2
      }" font-family="${fontFamily}" font-size="${
        L.fontSize
      }" font-weight="700" fill="${
        opts.textColor
      }" text-anchor="middle" dominant-baseline="central">${escapeXml(
        opts.bottomText
      )}</text>`
    );
  }

  parts.push("</svg>");
  return parts.join("");
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/* ---------------------------------------------------------------------------
 * Canvas renderer (สำหรับ preview สดและ export PNG)
 * ------------------------------------------------------------------------- */

export function renderCanvas(
  canvas: HTMLCanvasElement,
  data: string,
  opts: RenderOptions,
  scale = 1
): void {
  const m = createMatrix(data, opts.errorCorrectionLevel);
  const L = computeLayout(opts);
  const quiet = opts.margin;
  const modules = m.size + quiet * 2;
  const cell = L.qrSize / modules;

  canvas.width = Math.round(L.totalW * scale);
  canvas.height = Math.round(L.totalH * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;

  // Background
  roundRectPath(ctx, 0, 0, L.totalW, L.totalH, L.borderRadius);
  ctx.fillStyle = opts.bgColor;
  ctx.fill();

  // Frame
  if (opts.frame !== "none") {
    const sw = Math.max(2, Math.round(opts.size * 0.012));
    roundRectPath(
      ctx,
      sw / 2,
      sw / 2,
      L.totalW - sw,
      L.totalH - sw,
      Math.max(0, L.borderRadius - sw / 2)
    );
    ctx.lineWidth = sw;
    ctx.strokeStyle = opts.frameColor;
    ctx.stroke();
  }

  // Modules
  const ox = L.qrOffsetX + quiet * cell;
  const oy = L.qrOffsetY + quiet * cell;
  ctx.fillStyle = opts.fgColor;

  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (!m.get(r, c)) continue;
      const x = ox + c * cell;
      const y = oy + r * cell;
      if (opts.dotStyle === "dots") {
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * 0.46, 0, Math.PI * 2);
        ctx.fill();
      } else if (opts.dotStyle === "rounded") {
        roundRectPath(ctx, x, y, cell, cell, cell * 0.28);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      }
    }
  }

  // Text
  ctx.fillStyle = opts.textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${L.fontSize}px Inter, 'Noto Sans Thai', system-ui, sans-serif`;
  if (opts.topText) {
    ctx.fillText(opts.topText, L.totalW / 2, L.framePad + L.topBand / 2);
  }
  if (opts.bottomText) {
    ctx.fillText(
      opts.bottomText,
      L.totalW / 2,
      L.qrOffsetY + L.qrSize + L.framePad + L.bottomBand / 2
    );
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/* ---------------------------------------------------------------------------
 * Export helpers
 * ------------------------------------------------------------------------- */

export function downloadPNG(
  data: string,
  opts: RenderOptions,
  filename = "qrcode.png",
  scale = 4
): void {
  const canvas = document.createElement("canvas");
  renderCanvas(canvas, data, opts, scale);
  const url = canvas.toDataURL("image/png");
  triggerDownload(url, filename);
}

export function downloadSVG(
  data: string,
  opts: RenderOptions,
  filename = "qrcode.svg"
): void {
  const svg = renderSVG(data, opts);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
