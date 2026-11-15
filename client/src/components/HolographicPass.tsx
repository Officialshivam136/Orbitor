// Project Orbit — 3D Holographic Pass Visualizer
// Renders dynamic, interactive 3D passes for Movie Tickets, Flight Boarding Passes, and Grocery Deliveries
// Neutral Platinum & Obsidian Luxury Aesthetic

import React, { useState } from 'react';
import { Film, Plane, Zap, CheckCircle2, QrCode, MapPin, Clock, ShieldCheck, Sparkles } from 'lucide-react';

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
  const isGrocery = type === 'GROCERY';

  // Neutral Luxury Obsidian/Slate Palette
  const gradientBg = isMovie
    ? 'from-[#222433] via-[#1a1b26] to-[#222433] border-slate-700/80 ring-1 ring-white/10'
    : isFlight
    ? 'from-[#202336] via-[#191b2b] to-[#202336] border-slate-700/80 ring-1 ring-white/10'
    : 'from-[#222430] via-[#1a1b24] to-[#222430] border-slate-700/80 ring-1 ring-white/10';

  const icon = isMovie ? (
    <Film className="w-5 h-5 text-slate-200" />
  ) : isFlight ? (
    <Plane className="w-5 h-5 text-slate-200" />
  ) : (
    <Zap className="w-5 h-5 text-slate-200" />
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
        className={`relative rounded-3xl p-5 bg-gradient-to-br ${gradientBg} border shadow-2xl transition-transform duration-150 ease-out overflow-hidden`}
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) scale3d(${isHovered ? 1.02 : 1}, ${isHovered ? 1.02 : 1}, 1)`
        }}
      >
        {/* Holographic light sheen reflection */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25 bg-gradient-to-tr from-transparent via-white/20 to-transparent transition-opacity duration-300"
          style={{
            transform: `translateX(${rotate.y * 12}px) translateY(${rotate.x * 12}px)`
          }}
        />

        {/* Card Header */}
        <div className="flex items-start justify-between border-b border-slate-750 pb-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#2a2c3d]/80 backdrop-blur-md border border-slate-700/70 shadow-inner">
              {icon}
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                {isMovie ? 'BookMyShow Digital M-Ticket' : isFlight ? 'Skyscanner Boarding Pass' : 'Zepto Dark-Store Delivery'}
              </div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                <span>{title}</span>
                <CheckCircle2 className="w-4 h-4 text-slate-200 shrink-0" />
              </h3>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl bg-[#262838] text-slate-200 font-bold border border-slate-700 shadow-sm">
              {referenceId}
            </span>
            <div className="text-[10px] text-slate-400 mt-1">{subtitle}</div>
          </div>
        </div>

        {/* Perforated Divider for Movie / Boarding pass */}
        <div className="relative flex items-center justify-between my-2.5">
          <div className="w-3.5 h-7 -ml-6 bg-[#141620] rounded-r-full border-r border-slate-750"></div>
          <div className="flex-1 border-b-2 border-dashed border-slate-750 mx-2"></div>
          <div className="w-3.5 h-7 -mr-6 bg-[#141620] rounded-l-full border-l border-slate-750"></div>
        </div>

        {/* Core Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-3 text-xs">
          {Object.entries(details).map(([key, val], idx) => (
            <div key={idx} className="bg-[#151621]/80 backdrop-blur-sm p-2.5 rounded-2xl border border-slate-750">
              <span className="text-[10px] text-slate-400 block uppercase font-medium">{key}</span>
              <span className="font-bold text-slate-100 truncate block mt-0.5">{val}</span>
            </div>
          ))}
        </div>

        {/* Bottom Bar: Barcode / OTP / Total Paid */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-750 mt-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#262838] border border-slate-700 flex items-center justify-center text-slate-200 shadow-sm">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-mono">CONFIRMED PASS</span>
              <span className="text-xs font-mono font-bold text-slate-100">
                {barcodeOrQr || referenceId}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase font-medium">Total Paid</span>
            <span className="text-base font-black text-white">₹{totalPaid}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
