import QRStudio from "@/components/QRStudio";

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:pt-14">
        <div className="animate-fade-up flex flex-col items-center text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 animate-float rounded-full bg-brand" />
            QR Studio • สร้าง QR Code คุณภาพระดับพรีเมียม
          </div>
          <h1 className="bg-gradient-to-r from-brand-soft via-brand to-brand-soft bg-clip-text text-4xl font-extrabold leading-tight tracking-tight text-transparent sm:text-6xl">
            สร้าง QR Code
            <br className="sm:hidden" /> สวยล้ำในไม่กี่วินาที
          </h1>
          <p className="mt-4 max-w-xl text-balance text-sm text-muted sm:text-base">
            รองรับ URL, ข้อความ, Wi-Fi และนามบัตร ปรับแต่งสี เฟรม และธีมได้อิสระ
            พร้อมพรีวิวเรียลไทม์ และส่งออกเป็น PNG / SVG
          </p>
        </div>
      </header>

      <QRStudio />

      <footer className="mx-auto max-w-6xl px-4 pb-10 text-center text-xs text-muted">
        สร้างด้วย Next.js + qrcode • ข้อมูลทั้งหมดประมวลผลในเบราว์เซอร์ ไม่ส่งออกที่ใด
      </footer>
    </main>
  );
}
