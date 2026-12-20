import React from 'react';

interface MetallicOpeningProps {
  phrase: string;
  hint: string;
}

export function MetallicOpening({ phrase, hint }: MetallicOpeningProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-10 select-none">
      {/* Abstract architectural metallic ring sculpture (non-logo decorative light form) */}
      <div className="relative w-32 h-32 mb-7 flex items-center justify-center" aria-hidden="true">
        {/* Outer specular alloy ring */}
        <div
          className="absolute inset-0 rounded-full animate-orb-slow border border-[var(--hairline-strong)]"
          style={{
            background:
              'conic-gradient(from 40deg, transparent 0deg, rgba(180,190,205,0.28) 70deg, transparent 150deg, rgba(255,255,255,0.35) 240deg, transparent 360deg)',
          }}
        />
        {/* Inner brushed cylinder */}
        <div className="relative w-20 h-20 rounded-full metallic-surface border border-[var(--hairline)] flex items-center justify-center">
          <div className="w-9 h-9 rounded-full border border-[var(--hairline-strong)] animate-sheen bg-[var(--surface-canvas)]/70" />
        </div>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)] max-w-md text-balance">
        {phrase}
      </h1>
      <p className="mt-2 text-xs sm:text-sm text-[var(--ink-muted)] max-w-md">
        {hint}
      </p>
    </div>
  );
}
