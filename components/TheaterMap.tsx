
import React, { useState } from 'react';
// Added Zap to the imports from lucide-react
import { Maximize2, Crosshair, Map as MapIcon, Zap } from 'lucide-react';
import { RawEvent, TheaterProfile } from '../types';

interface TheaterMapProps {
  theater: TheaterProfile;
  onClick?: () => void;
  expanded?: boolean;
  events?: RawEvent[];
}

const TheaterMap: React.FC<TheaterMapProps> = ({ theater, onClick, expanded = false, events = [] }) => {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  const isAlgeriaSahel = theater.id === 'ALG-SAHEL';

  return (
    <div 
      onClick={onClick}
      className={`relative w-full bg-[#050810] rounded-3xl overflow-hidden border border-slate-800 shadow-2xl group transition-all duration-300 ${
        expanded ? 'h-full' : 'h-[450px] cursor-pointer hover:border-amber-500/40'
      }`}
    >
      {/* Interface HUD Overlay */}
      <div className="absolute top-6 left-6 z-20 flex flex-col gap-2 pointer-events-none">
        <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-700/50 backdrop-blur-md shadow-lg">
           <h4 className="text-[9px] font-black text-amber-500 uppercase tracking-[0.2em] flex items-center gap-2">
             <Crosshair size={12} className="animate-pulse" /> SCAN_RÉGIONAL : {theater.id}
           </h4>
           <div className="text-xs font-black text-slate-100 mt-1">{theater.name}</div>
        </div>
        <div className="flex gap-2">
            <div className="bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20 text-[8px] font-bold text-blue-400 uppercase tracking-tighter">
                SÉCURISÉ
            </div>
            <div className="bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20 text-[8px] font-bold text-amber-400 uppercase tracking-tighter">
                VEILLE_SAT
            </div>
        </div>
      </div>

      {/* Grille de fond pour la profondeur */}
      <div className="absolute inset-0 pointer-events-none opacity-20" 
           style={{ 
             backgroundImage: 'linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)', 
             backgroundSize: '40px 40px' 
           }}>
      </div>

      <svg className="w-full h-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet">
        {/* Radar effect */}
        <circle cx="400" cy="300" r="280" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="5,5" />
        <circle cx="400" cy="300" r="180" fill="none" stroke="#1e293b" strokeWidth="1" />
        <circle cx="400" cy="300" r="80" fill="none" stroke="#1e293b" strokeWidth="1" />
        
        {/* Radar Scan Line */}
        <line x1="400" y1="300" x2="400" y2="20" stroke="rgba(245, 158, 11, 0.2)" strokeWidth="2" className="origin-center animate-[spin_4s_linear_infinite]" />

        {isAlgeriaSahel ? (
          <g>
            {/* Tracés géopolitiques plus visibles pour Algérie-Sahel */}
            <path 
                d="M 340 120 L 480 80 L 520 250 L 410 420 L 320 370 L 250 220 Z" 
                fill="rgba(59, 130, 246, 0.05)" 
                stroke="#3b82f6" 
                strokeWidth="2" 
                strokeDasharray="4,4"
            />
            <path d="M 250 90 L 340 120 L 250 220 L 150 250 Z" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="380" y="240" fill="#3b82f6" fontSize="10" fontWeight="bold" opacity="0.5" className="uppercase tracking-widest">Zone Algérie</text>
            <text x="350" y="420" fill="#f59e0b" fontSize="10" fontWeight="bold" opacity="0.5" className="uppercase tracking-widest">Bande Sahélienne</text>
          </g>
        ) : (
          <g>
            {/* HUD Satellite générique avec formes stylisées */}
            <path d="M 200 150 Q 400 50 600 150 T 600 450 Q 400 550 200 450 T 200 150" fill="none" stroke="#334155" strokeWidth="1" />
            <line x1="50" y1="300" x2="750" y2="300" stroke="#1e293b" strokeWidth="0.5" />
            <line x1="400" y1="50" x2="400" y2="550" stroke="#1e293b" strokeWidth="0.5" />
          </g>
        )}

        {/* Points d'événements dynamiques */}
        {events.map((e, idx) => {
          const x = e.coords?.x || (400 + (Math.sin(idx * 1.5) * 200));
          const y = e.coords?.y || (300 + (Math.cos(idx * 2.1) * 180));
          
          return (
            <g 
              key={e.id || idx} 
              className="cursor-help transition-all duration-300" 
              onMouseEnter={() => setTooltip({ x, y, text: e.content })}
              onMouseLeave={() => setTooltip(null)}
            >
              <circle cx={x} cy={y} r="20" fill="#ef4444" className="opacity-10 animate-ping" />
              <circle cx={x} cy={y} r="10" fill="#f59e0b" className="opacity-20 animate-pulse" />
              <circle cx={x} cy={y} r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" className="drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
            </g>
          );
        })}
      </svg>

      {/* Tooltip Map */}
      {tooltip && (
        <div 
          className="absolute z-50 p-3 bg-slate-900/95 border border-amber-500/50 rounded-xl text-[11px] text-slate-100 max-w-[220px] shadow-2xl backdrop-blur-xl pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -120%)' }}
        >
          <div className="flex items-center gap-2 mb-1">
            {/* Fixed: Zap icon is now imported correctly */}
            <Zap size={10} className="text-amber-500" />
            <span className="font-bold uppercase text-amber-500 text-[9px]">Impact Détecté</span>
          </div>
          {tooltip.text}
        </div>
      )}

      <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end pointer-events-none">
        <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 text-[9px] text-slate-500 uppercase tracking-widest backdrop-blur-sm">
           COORD : 28.0339° N, 1.6596° E
        </div>
        <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 text-[9px] text-slate-500 uppercase tracking-widest backdrop-blur-sm">
           Périmètre : {theater.perimeter.slice(0, 3).join(', ')}...
        </div>
      </div>
    </div>
  );
};

export default TheaterMap;
