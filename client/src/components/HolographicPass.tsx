// Project Orbit — 3D Holographic Pass Visualizer
// Renders dynamic, interactive 3D passes for Movie Tickets, Flight Boarding Passes, and Grocery Deliveries

import React, { useState } from 'react';
import { Film, Plane, Zap, CheckCircle2, QrCode, MapPin, Clock, ShieldCheck, ExternalLink, Sparkles } from 'lucide-react';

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

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;

    setRotate({ x: rotateX, y: rotateY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
    setIsHovered(false);
  };

  const isMovie = type === 'MOVIE';
  const isFlight = type === 'FLIGHT';
  const isGrocery = type === 'GROCERY';

  const gradientBg = isMovie
    ? 'from-rose-950 via-slate-900 to-amber-950 border-rose-500/40'
    : isFlight
    ? 'from-sky-950 via-slate-900 to-indigo-950 border-sky-500/40'
    : 'from-emerald-950 via-slate-900 to-amber-950 border-emerald-500/40';

  const icon = isMovie ? (
    <Film className="w-5 h-5 text-rose-400" />
  ) : isFlight ? (
    <Plane className="w-5 h-5 text-sky-400" />
  ) : (
    <Zap className="w-5 h-5 text-amber-400" />
  );

  return (
    <div
      className="perspective-1000 my-2 select-none"
      style={{ perspective: '1000px' }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`relative rounded-2xl p-4 bg-gradient-to-br ${gradientBg} border shadow-2xl transition-transform duration-150 ease-out overflow-hidden`}
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) scale3d(${isHovered ? 1.02 : 1}, ${isHovered ? 1.02 : 1}, 1)`
        }}
      >
        {/* Holographic light sheen reflection */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20 bg-gradient-to-tr from-transparent via-white/30 to-transparent transition-opacity duration-300"
          style={{
            transform: `translateX(${rotate.y * 15}px) translateY(${rotate.x * 15}px)`
          }}
        />

        {/* Card Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/10">
              {icon}
            </div>
            <div>
              <div className="text-[11px] uppercase font-bold tracking-wider text-slate-400">
                {isMovie ? 'BookMyShow Digital M-Ticket' : isFlight ? 'Skyscanner Verified Boarding Pass' : 'Zepto Dark-Store Delivery'}
              </div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>{title}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              </h3>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-emerald-300 font-bold border border-white/10">
              {referenceId}
            </span>
            <div className="text-[10px] text-slate-400 mt-1">{subtitle}</div>
          </div>
        </div>

        {/* Perforated Divider for Movie / Boarding pass */}
        <div className="relative flex items-center justify-between my-2">
          <div className="w-3 h-6 -ml-5 bg-[#0b141a] rounded-r-full border-r border-white/20"></div>
          <div className="flex-1 border-b-2 border-dashed border-white/20 mx-2"></div>
          <div className="w-3 h-6 -mr-5 bg-[#0b141a] rounded-l-full border-l border-white/20"></div>
        </div>

        {/* Core Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-3 text-xs">
          {Object.entries(details).map(([key, val], idx) => (
            <div key={idx} className="bg-black/30 backdrop-blur-sm p-2 rounded-xl border border-white/5">
              <span className="text-[10px] text-slate-400 block uppercase font-medium">{key}</span>
              <span className="font-bold text-slate-100 truncate block mt-0.5">{val}</span>
            </div>
          ))}
        </div>

        {/* Bottom Bar: Barcode / OTP / Total Paid */}
        <div className="flex items-center justify-between pt-2 border-t border-white/10 mt-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
              <QrCode className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-mono">CONFIRMED PASS</span>
              <span className="text-[11px] font-mono font-bold text-emerald-300">
                {barcodeOrQr || referenceId}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase">Total Paid</span>
            <span className="text-sm font-extrabold text-white">₹{totalPaid}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
