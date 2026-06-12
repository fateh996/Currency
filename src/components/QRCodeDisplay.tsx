import React from 'react';
import { QrCode, ShieldCheck } from 'lucide-react';

interface QRCodeDisplayProps {
  data: string;
  title: string;
  subtitle?: string;
  points?: number | string;
}

export default function QRCodeDisplay({ data, title, subtitle, points }: QRCodeDisplayProps) {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&color=0-240-255&bgcolor=11-15-25&data=${encodeURIComponent(data)}`;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-slate-900/90 border border-cyan-500/30 rounded-xl relative overflow-hidden backdrop-blur-md">
      {/* Cybernetic corners */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan-400"></div>
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-cyan-400"></div>
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-cyan-400"></div>
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-cyan-400"></div>

      <div className="text-center mb-4">
        <h4 className="text-xs tracking-widest text-cyan-400 font-mono uppercase">{subtitle || 'S-System Private Payload'}</h4>
        <h3 className="text-lg font-sans font-bold text-white tracking-tight">{title}</h3>
        {points !== undefined && (
          <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-950/50 border border-cyan-400/20 rounded-full">
            <span className="text-sm font-mono text-cyan-300 font-bold">{points} SP</span>
          </div>
        )}
      </div>

      {/* QR CONTAINER */}
      <div className="relative p-4 bg-[#0B0F19] border-2 border-cyan-500/20 rounded-lg shadow-[0_0_15px_rgba(6,182,212,0.15)] flex items-center justify-center">
        <img 
          src={qrUrl} 
          alt="S-System QR Code" 
          className="w-48 h-48 md:w-56 md:h-56 filter drop-shadow-[0_0_8px_rgba(6,182,212,0.3)] transition-all"
          referrerPolicy="no-referrer"
        />
        {/* Crest overlay in center */}
        <div className="absolute inset-0 m-auto w-12 h-12 bg-slate-900 border border-cyan-400 rounded-full flex items-center justify-center shadow-lg">
          <QrCode className="w-6 h-6 text-cyan-400" />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400 font-mono">
        <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
        <span>Secured S-System Verification Node</span>
      </div>
    </div>
  );
}
