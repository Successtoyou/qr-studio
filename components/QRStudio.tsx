"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Segmented from "./Segmented";
import ColorField from "./ColorField";
import {
  buildVCardPayload,
  buildWifiPayload,
  downloadPNG,
  downloadSVG,
  renderCanvas,
  type DotStyle,
  type ECLevel,
  type FrameStyle,
  type QRType,
  type RenderOptions,
  type VCardData,
  type WifiData,
} from "@/lib/qr";

const FG_PRESETS = ["#0F172A", "#000000", "#4F46E5", "#0EA5E9", "#10B981", "#F43F5E", "#A855F7", "#F59E0B"];
const BG_PRESETS = ["#FFFFFF", "#F8FAFC", "#0F172A", "#FEF3C7", "#ECFDF5", "#EFF6FF", "#FDF2F8", "#111827"];

const PAGE_THEMES = [
  { id: "indigo", color: "#6366F1" },
  { id: "violet", color: "#A855F7" },
  { id: "sky", color: "#0EA5E9" },
  { id: "emerald", color: "#10B981" },
  { id: "amber", color: "#F59E0B" },
  { id: "rose", color: "#F43F5E" },
];

export default function QRStudio() {
  // ----- ประเภทข้อมูล -----
  const [type, setType] = useState<QRType>("url");
  const [url, setUrl] = useState("https://");
  const [text, setText] = useState("");
  const [wifi, setWifi] = useState<WifiData>({
    ssid: "",
    password: "",
    encryption: "WPA",
    hidden: false,
  });
  const [vcard, setVcard] = useState<VCardData>({
    firstName: "",
    lastName: "",
    org: "",
    title: "",
    phone: "",
    email: "",
    url: "",
    address: "",
  });

  // ----- การปรับแต่ง QR -----
  const [fgColor, setFgColor] = useState("#0F172A");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [dotStyle, setDotStyle] = useState<DotStyle>("square");
  const [frame, setFrame] = useState<FrameStyle>("none");
  const [frameColor, setFrameColor] = useState("#4F46E5");
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("SCAN ME");
  const [textColor, setTextColor] = useState("#4F46E5");
  const [margin, setMargin] = useState(2);
  const [ecl, setEcl] = useState<ECLevel>("M");

  // ----- ธีมหน้าเว็บ -----
  const [theme, setTheme] = useState("indigo");
  const [mode, setMode] = useState<"dark" | "light">("dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.setAttribute("data-mode", mode);
  }, [mode]);

  // ----- payload ตามประเภท -----
  const payload = useMemo(() => {
    switch (type) {
      case "url":
        return url.trim();
      case "text":
        return text;
      case "wifi":
        return wifi.ssid ? buildWifiPayload(wifi) : "";
      case "vcard":
        return vcard.firstName || vcard.lastName || vcard.phone || vcard.email
          ? buildVCardPayload(vcard)
          : "";
    }
  }, [type, url, text, wifi, vcard]);

  const renderOpts: RenderOptions = useMemo(
    () => ({
      fgColor,
      bgColor,
      dotStyle,
      margin,
      errorCorrectionLevel: ecl,
      frame,
      frameColor,
      topText,
      bottomText,
      textColor,
      size: 480,
    }),
    [fgColor, bgColor, dotStyle, margin, ecl, frame, frameColor, topText, bottomText, textColor]
  );

  // ----- พรีวิวเรียลไทม์ -----
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasData = payload.trim().length > 0;

  useEffect(() => {
    if (!canvasRef.current) return;
    if (!hasData) return;
    try {
      renderCanvas(canvasRef.current, payload, renderOpts, 2);
    } catch (e) {
      console.error(e);
    }
  }, [payload, renderOpts, hasData]);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 lg:grid-cols-[1fr_minmax(360px,460px)] lg:items-start">
      {/* ====================== แผงควบคุม ====================== */}
      <div className="order-2 space-y-5 lg:order-1">
        {/* ประเภทข้อมูล */}
        <section className="glass animate-fade-up rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
            1. ประเภทข้อมูล
          </h2>
          <Segmented<QRType>
            value={type}
            onChange={setType}
            options={[
              { value: "url", label: "URL" },
              { value: "text", label: "ข้อความ" },
              { value: "wifi", label: "Wi-Fi" },
              { value: "vcard", label: "นามบัตร" },
            ]}
          />

          <div className="mt-4 space-y-3">
            {type === "url" && (
              <div>
                <label className="label">ลิงก์ URL</label>
                <input
                  className="field"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
            )}

            {type === "text" && (
              <div>
                <label className="label">ข้อความ</label>
                <textarea
                  className="field min-h-28 resize-y"
                  placeholder="พิมพ์ข้อความที่ต้องการ..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
            )}

            {type === "wifi" && (
              <div className="space-y-3">
                <div>
                  <label className="label">ชื่อเครือข่าย (SSID)</label>
                  <input
                    className="field"
                    placeholder="MyWiFi"
                    value={wifi.ssid}
                    onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">การเข้ารหัส</label>
                    <select
                      className="field"
                      value={wifi.encryption}
                      onChange={(e) =>
                        setWifi({ ...wifi, encryption: e.target.value as WifiData["encryption"] })
                      }
                    >
                      <option value="WPA">WPA/WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">ไม่มีรหัส</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">รหัสผ่าน</label>
                    <input
                      className="field"
                      type="text"
                      placeholder="••••••••"
                      disabled={wifi.encryption === "nopass"}
                      value={wifi.password}
                      onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={wifi.hidden}
                    onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })}
                    className="h-4 w-4 accent-brand"
                  />
                  เครือข่ายแบบซ่อน (Hidden)
                </label>
              </div>
            )}

            {type === "vcard" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">ชื่อ</label>
                  <input
                    className="field"
                    value={vcard.firstName}
                    onChange={(e) => setVcard({ ...vcard, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">นามสกุล</label>
                  <input
                    className="field"
                    value={vcard.lastName}
                    onChange={(e) => setVcard({ ...vcard, lastName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">บริษัท</label>
                  <input
                    className="field"
                    value={vcard.org}
                    onChange={(e) => setVcard({ ...vcard, org: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">ตำแหน่ง</label>
                  <input
                    className="field"
                    value={vcard.title}
                    onChange={(e) => setVcard({ ...vcard, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">โทรศัพท์</label>
                  <input
                    className="field"
                    value={vcard.phone}
                    onChange={(e) => setVcard({ ...vcard, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">อีเมล</label>
                  <input
                    className="field"
                    value={vcard.email}
                    onChange={(e) => setVcard({ ...vcard, email: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label">เว็บไซต์</label>
                  <input
                    className="field"
                    value={vcard.url}
                    onChange={(e) => setVcard({ ...vcard, url: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label">ที่อยู่</label>
                  <input
                    className="field"
                    value={vcard.address}
                    onChange={(e) => setVcard({ ...vcard, address: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* การปรับแต่งสี */}
        <section className="glass animate-fade-up rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
            2. สีและสไตล์
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField label="สี QR Code" value={fgColor} onChange={setFgColor} presets={FG_PRESETS} />
            <ColorField label="สีพื้นหลัง" value={bgColor} onChange={setBgColor} presets={BG_PRESETS} />
          </div>

          <div className="mt-4">
            <label className="label">รูปทรงจุด</label>
            <Segmented<DotStyle>
              value={dotStyle}
              onChange={setDotStyle}
              size="sm"
              options={[
                { value: "square", label: "เหลี่ยม" },
                { value: "rounded", label: "มน" },
                { value: "dots", label: "วงกลม" },
              ]}
            />
          </div>
        </section>

        {/* เฟรมและข้อความ */}
        <section className="glass animate-fade-up rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
            3. เฟรมและข้อความ
          </h2>

          <div>
            <label className="label">เฟรมรอบ QR</label>
            <Segmented<FrameStyle>
              value={frame}
              onChange={setFrame}
              size="sm"
              options={[
                { value: "none", label: "ไม่มี" },
                { value: "square", label: "เหลี่ยม" },
                { value: "rounded", label: "มน" },
              ]}
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">ข้อความด้านบน</label>
              <input
                className="field"
                placeholder="เช่น ชื่อร้าน"
                value={topText}
                onChange={(e) => setTopText(e.target.value)}
              />
            </div>
            <div>
              <label className="label">ข้อความด้านล่าง</label>
              <input
                className="field"
                placeholder="เช่น SCAN ME"
                value={bottomText}
                onChange={(e) => setBottomText(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ColorField label="สีข้อความ" value={textColor} onChange={setTextColor} />
            {frame !== "none" && (
              <ColorField label="สีเฟรม" value={frameColor} onChange={setFrameColor} />
            )}
          </div>
        </section>

        {/* ขั้นสูง */}
        <section className="glass animate-fade-up rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
            4. ตั้งค่าขั้นสูง
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">ระยะขอบ (Quiet zone): {margin}</label>
              <input
                type="range"
                min={0}
                max={6}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>
            <div>
              <label className="label">ระดับการกู้คืน (Error correction)</label>
              <Segmented<ECLevel>
                value={ecl}
                onChange={setEcl}
                size="sm"
                options={[
                  { value: "L", label: "L" },
                  { value: "M", label: "M" },
                  { value: "Q", label: "Q" },
                  { value: "H", label: "H" },
                ]}
              />
            </div>
          </div>
        </section>
      </div>

      {/* ====================== พรีวิว + Export ====================== */}
      <div className="order-1 lg:order-2 lg:sticky lg:top-6">
        <div className="glass animate-fade-up rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
              พรีวิวสด
            </h2>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              Real-time
            </span>
          </div>

          <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[conic-gradient(at_50%_50%,_#0000_0deg,_#00000008_90deg)] p-3">
            {hasData ? (
              <canvas
                ref={canvasRef}
                className="h-full w-full object-contain drop-shadow-2xl"
                style={{ imageRendering: dotStyle === "square" ? "pixelated" : "auto" }}
              />
            ) : (
              <div className="text-center text-muted">
                <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl border border-dashed border-white/20 text-3xl">
                  ⌗
                </div>
                <p className="text-sm">กรอกข้อมูลเพื่อสร้าง QR Code</p>
              </div>
            )}
          </div>

          {/* Export */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!hasData}
              onClick={() => downloadPNG(payload, renderOpts, "qr-studio.png", 4)}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ⬇ PNG
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={() => downloadSVG(payload, renderOpts, "qr-studio.svg")}
              className="flex items-center justify-center gap-2 rounded-xl border border-brand/60 bg-brand/10 px-4 py-3 text-sm font-semibold text-brand transition hover:bg-brand/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ⬇ SVG
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-muted">
            PNG ส่งออกความละเอียดสูง (4×) • SVG เป็นเวกเตอร์คมชัดทุกขนาด
          </p>
        </div>

        {/* ธีมหน้าเว็บ */}
        <div className="glass animate-fade-up mt-5 rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">
              ธีมหน้าเว็บ
            </h2>
            <button
              type="button"
              onClick={() => setMode(mode === "dark" ? "light" : "dark")}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium transition hover:bg-white/10"
            >
              {mode === "dark" ? "🌙 มืด" : "☀️ สว่าง"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {PAGE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                title={t.id}
                className={`h-9 w-9 rounded-full border-2 transition hover:scale-110 ${
                  theme === t.id ? "border-white ring-2 ring-white/40" : "border-white/20"
                }`}
                style={{ backgroundColor: t.color }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
