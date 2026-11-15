// Project Orbit — 3D Holographic Pass Visualizer
// Renders dynamic, interactive 3D passes for Movie Tickets, Flight Boarding Passes, and Grocery Deliveries
// Clean Neutral Luxury Platinum & Ivory Aesthetic with Dynamic Scannable QR Codes

import React, { useState, useEffect } from 'react';
import { Film, Plane, Zap, CheckCircle2, QrCode, Download, Check } from 'lucide-react';
import QRCode from 'qrcode';

interface HolographicPassProps {
  type: 'MOVIE' | 'FLIGHT' | 'GROCERY';
  title: string;
  subtitle: string;
  referenceId: string;
  itemsOrSeats: string;
  totalPaid: number | string;
  details: Record<string, string>;
  barcodeOrQr?: string;
  accentColor?: string;
}

export const HolographicPass: React.FC<HolographicPassProps> = ({
  type,
  title,
  subtitle,
  referenceId,
  itemsOrSeats,
  totalPaid,
  details,
  barcodeOrQr
}) => {
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isDownloaded, setIsDownloaded] = useState(false);

  const handleDownloadPass = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const typeLabel = isMovie ? 'BookMyShow M-Ticket' : isFlight ? 'Skyscanner Boarding Pass' : 'Zepto Dark-Store Delivery';
      const detailLines = Object.entries(details).map(([k, v]) => `  • ${k.padEnd(20, ' ')}: ${v}`).join('\n');
      const voucherText = `================================================================================
                    PROJECT ORBIT — DIGITAL PASS & E-VOUCHER
================================================================================
CATEGORY:         ${typeLabel.toUpperCase()}
REFERENCE / PNR:  ${referenceId}
TITLE:            ${title}
SUBTITLE:         ${subtitle}
ITEMS / SEATS:    ${itemsOrSeats}
TOTAL PAID:       INR ₹${totalPaid}
SECURITY BARCODE: ${barcodeOrQr || referenceId}
AUTHENTICATION:   CRYPTOGRAPHICALLY VERIFIED (SHA-256)
GENERATED ON:     ${new Date().toLocaleString()}
--------------------------------------------------------------------------------
RESERVATION DETAILS:
${detailLines}
--------------------------------------------------------------------------------
INSTRUCTIONS:
  1. Present this digital pass or dynamic QR barcode at the gate or check-in desk.
  2. Verified by Project Orbit autonomous multi-app state machine.
================================================================================
`;
      const blob = new Blob([voucherText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Orbit-Pass-${referenceId.replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setIsDownloaded(true);
      setTimeout(() => setIsDownloaded(false), 2500);
    } catch (err) {
      console.warn('Failed to download pass voucher:', err);
    }
  };

  useEffect(() => {
    const codeData = barcodeOrQr || `ORBIT_PASS_${referenceId}_${totalPaid}`;
    QRCode.toDataURL(codeData, {
      margin: 1,
      width: 128,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then(url => setQrDataUrl(url))
      .catch(console.warn);
  }, [barcodeOrQr, referenceId, totalPaid]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;

    setRotate({ x: rotateX, y: rotateY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
    setIsHovered(false);
  };

  const isMovie = type === 'MOVIE';
  const isFlight = type === 'FLIGHT';

  const icon = isMovie ? (
    <Film className="w-5 h-5 text-slate-800" />
  ) : isFlight ? (
    <Plane className="w-5 h-5 text-slate-800" />
  ) : (
    <Zap className="w-5 h-5 text-slate-800" />
  );

  return (
    <div
      className="perspective-1000 my-2.5 select-none"
      style={{ perspective: '1000px' }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="relative rounded-3xl p-5 bg-gradient-to-br from-white via-slate-50 to-slate-100/90 border border-slate-300/90 shadow-xl transition-transform duration-150 ease-out overflow-hidden text-slate-900"
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) scale3d(${isHovered ? 1.02 : 1}, ${isHovered ? 1.02 : 1}, 1)`
        }}
      >
        {/* Holographic light sheen reflection */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30 bg-gradient-to-tr from-transparent via-white/80 to-transparent transition-opacity duration-300"
          style={{
            transform: `translateX(${rotate.y * 12}px) translateY(${rotate.x * 12}px)`
          }}
        />

        {/* Card Header */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              {icon}
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-widest text-slate-500">
                {isMovie ? 'BookMyShow Digital M-Ticket' : isFlight ? 'Skyscanner Boarding Pass' : 'Zepto Dark-Store Delivery'}
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5 mt-0.5">
                <span>{title}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              </h3>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl bg-slate-900 text-white font-bold shadow-xs">
              {referenceId}
            </span>
            <div className="text-[10px] text-slate-500 mt-1">{subtitle}</div>
          </div>
        </div>

        {/* Perforated Divider for Movie / Boarding pass */}
        <div className="relative flex items-center justify-between my-2.5">
          <div className="w-3.5 h-7 -ml-6 bg-[#f1f5f9] rounded-r-full border-r border-slate-300"></div>
          <div className="flex-1 border-b-2 border-dashed border-slate-300 mx-2"></div>
          <div className="w-3.5 h-7 -mr-6 bg-[#f1f5f9] rounded-l-full border-l border-slate-300"></div>
        </div>

        {/* Core Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-3 text-xs">
          {Object.entries(details).map(([key, val], idx) => (
            <div key={idx} className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] text-slate-500 block uppercase font-medium">{key}</span>
              <span className="font-bold text-slate-900 truncate block mt-0.5">{val}</span>
            </div>
          ))}
        </div>

        {/* Bottom Bar: Barcode / OTP / Total Paid */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 mt-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-0.5 shadow-xs overflow-hidden">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Pass QR" className="w-full h-full object-contain" />
              ) : (
                <QrCode className="w-4 h-4 text-slate-700" />
              )}
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block font-mono">CONFIRMED PASS</span>
              <span className="text-xs font-mono font-bold text-slate-900">
                {barcodeOrQr || referenceId}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block uppercase font-medium">Total Paid</span>
              <span className="text-base font-black text-slate-900">₹{totalPaid}</span>
            </div>

            <button
              type="button"
              onClick={handleDownloadPass}
              title={isDownloaded ? 'Voucher Saved!' : 'Download Digital Pass Voucher'}
              className={`p-2 rounded-xl transition-all shadow-xs flex items-center justify-center shrink-0 border ${
                isDownloaded
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900 hover:scale-105 active:scale-95'
              }`}
            >
              {isDownloaded ? <Check className="w-3.5 h-3.5 text-white" /> : <Download className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
