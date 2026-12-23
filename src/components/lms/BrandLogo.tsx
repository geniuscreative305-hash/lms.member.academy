import React from 'react';
import { Layers } from 'lucide-react';

interface BrandLogoProps {
  subtitle?: string;
}

export function BrandLogo({ subtitle = 'MEMBER HUB' }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#064E3B] to-[#022C22] border border-[#00E599] flex items-center justify-center text-[#00E599] shadow-[0_0_15px_rgba(0,229,153,0.18)] shrink-0">
        <Layers className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="font-heading text-[15px] font-extrabold text-white tracking-[0.05em] leading-tight">
          ACADEMY AI
        </div>
        <div className="text-[10px] font-semibold text-[#00E599] tracking-[0.1em] uppercase">
          {subtitle}
        </div>
      </div>
    </div>
  );
}
