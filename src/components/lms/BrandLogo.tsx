import React from 'react';
import { Layers } from 'lucide-react';

interface BrandLogoProps {
  subtitle?: string;
}

export function BrandLogo({ subtitle = 'MEMBER HUB' }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="w-[34px] h-[34px] rounded-[9px] flex items-center justify-center shrink-0"
        style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
          color: '#060a08',
          boxShadow: '0 0 15px var(--primary-glow)',
        }}
      >
        <Layers className="w-[19px] h-[19px]" strokeWidth={2.5} />
      </div>
      <div className="min-w-0">
        <div
          className="text-[15px] font-extrabold tracking-[0.5px] leading-[1.1]"
          style={{ color: 'var(--text-main)' }}
        >
          ACADEMY AI
        </div>
        <div
          className="text-[10px] font-bold tracking-[1.2px] uppercase"
          style={{ color: 'var(--primary)' }}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
}
