"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";

// Dock horizontal do app (base: componente "3D frosted glass dock" pedido pelo usuário).
// Ícones SVG e física de mola do original; tirados: auto-demo, quique ao clicar, reflexos (peso) e estilos globais.
// O CSS fica em src/app/estilos/dock.css.

type DockSettings = { magnification: number; influenceRadius: number; maxLift: number };

// Valores do original, um pouco mais contidos para não pesar.
const AJUSTES: DockSettings = { magnification: 1.3, influenceRadius: 150, maxLift: 12 };

/**
 * Smoothstep falloff returning 1 at distance 0 and 0 at distance >= radius.
 */
function computeProximityIntensity(distance: number, influenceRadius: number): number {
  if (influenceRadius <= 0) return 0;
  const s = Math.max(0, 1 - Math.abs(distance) / influenceRadius);
  return s * s * (3 - 2 * s);
}

/**
 * Allocation-free target calculation writing into pre-allocated arrays for 60/120fps rAF loops.
 */
function writeDockIconTargets(params: {
  count: number;
  baseSize: number;
  gap: number;
  pointerX: number | null;
  settings: DockSettings;
  outScales: number[];
  outLifts: number[];
  outZIndices: number[];
}): void {
  const { count, baseSize, gap, pointerX, settings, outScales, outLifts, outZIndices } = params;

  if (pointerX === null || settings.magnification <= 1.001) {
    for (let i = 0; i < count; i++) {
      outScales[i] = 1;
      outLifts[i] = 0;
      outZIndices[i] = 3;
    }
    return;
  }

  const step = baseSize + gap;
  const scaleDelta = settings.magnification - 1;

  for (let i = 0; i < count; i++) {
    const iconCenterX = i * step + baseSize / 2;
    const distance = pointerX - iconCenterX;
    const intensity = computeProximityIntensity(distance, settings.influenceRadius);
    outScales[i] = 1 + scaleDelta * intensity;
    outLifts[i] = -settings.maxLift * intensity;
    outZIndices[i] = 3 + Math.round(10 * intensity);
  }
}

interface SpringStepResult {
  value: number;
  velocity: number;
  settled: boolean;
}

/**
 * Sub-stepped semi-implicit Euler damped spring for frame-rate-independent,
 * interruptible macOS-style motion with continuous velocity on rapid reversals.
 */
function stepSpring(
  value: number,
  velocity: number,
  target: number,
  dtSeconds: number,
  options?: {
    stiffness?: number;
    damping?: number;
    valueThreshold?: number;
    velocityThreshold?: number;
  }
): SpringStepResult {
  const stiffness = options?.stiffness ?? 460;
  const damping = options?.damping ?? 36;
  const valueThreshold = options?.valueThreshold ?? 0.0005;
  const velocityThreshold = options?.velocityThreshold ?? 0.001;

  const clampedDt = Math.min(0.032, Math.max(0.001, dtSeconds));
  const subDt = clampedDt * 0.5;

  let x = value;
  let v = velocity;

  for (let s = 0; s < 2; s++) {
    const force = (target - x) * stiffness;
    const accel = force - v * damping;
    v += accel * subDt;
    x += v * subDt;
  }

  if (Math.abs(target - x) < valueThreshold && Math.abs(v) < velocityThreshold) {
    return { value: target, velocity: 0, settled: true };
  }

  return { value: x, velocity: v, settled: false };
}

// ============================================================================
// 3D Vector Icons
// ============================================================================
const SQUIRCLE_PATH =
  'M 31 6 H 89 C 105.5 6 114 14.5 114 31 V 89 C 114 105.5 105.5 114 89 114 H 31 C 14.5 114 6 105.5 6 89 V 31 C 6 14.5 14.5 6 31 6 Z';

function SquircleShell({
  uid,
  topColor,
  midColor,
  bottomColor,
  rimColor = 'rgba(255,255,255,0.52)',
  children,
  overflowVisible = false,
}: {
  uid: string;
  topColor: string;
  midColor: string;
  bottomColor: string;
  rimColor?: string;
  children: React.ReactNode;
  overflowVisible?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-full h-full select-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="52%" stopColor={midColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={rimColor} />
          <stop offset="28%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="75%" stopColor="rgba(255,255,255,0.03)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
        </linearGradient>
        <radialGradient id={`${uid}-topglow`} cx="0.5" cy="0.06" r="0.65">
          <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        {!overflowVisible && (
          <clipPath id={`${uid}-clip`}>
            <path d={SQUIRCLE_PATH} />
          </clipPath>
        )}
      </defs>

      {/* Baked ambient squircle shadow (replaces expensive CSS filter: drop-shadow) */}
      <path d={SQUIRCLE_PATH} transform="translate(0.9, 6.5) scale(0.985)" fill="rgba(8, 10, 26, 0.14)" />
      <path d={SQUIRCLE_PATH} transform="translate(0, 3.8)" fill="rgba(8, 10, 26, 0.26)" />

      <path d={SQUIRCLE_PATH} fill={`url(#${uid}-bg)`} />
      <path d={SQUIRCLE_PATH} fill={`url(#${uid}-topglow)`} />

      <g clipPath={overflowVisible ? undefined : `url(#${uid}-clip)`}>{children}</g>

      <path
        d={SQUIRCLE_PATH}
        fill="none"
        stroke={`url(#${uid}-rim)`}
        strokeWidth="2.1"
      />
    </svg>
  );
}

function CodeFolderIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#1978a8"
      midColor="#0e4f7b"
      bottomColor="#083051"
      rimColor="rgba(140, 224, 255, 0.65)"
    >
      <defs>
        <linearGradient id={`${uid}-folder`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b83b6" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#08365a" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${uid}-win`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#092138" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#04101f" stopOpacity="0.97" />
        </linearGradient>
      </defs>

      <path
        className="dock-code-folder"
        d="M 22 33 C 22 29 25 26 29 26 H 46 C 49 26 51 28 53 31 L 56 35 H 88 C 92 35 95 38 95 42 V 82 C 95 86 92 89 88 89 H 29 C 25 89 22 86 22 82 Z"
        fill={`url(#${uid}-folder)`}
        stroke="#5ad4ff"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />

      <g className="dock-code-card">
        <rect x="26" y="45.5" width="74" height="52" rx="8" fill="#020b16" fillOpacity="0.55" />
        <rect
          x="26"
          y="42"
          width="74"
          height="52"
          rx="8"
          fill={`url(#${uid}-win)`}
          stroke="#4ecbff"
          strokeOpacity="0.52"
          strokeWidth="1.3"
        />
        <line x1="33" y1="43.5" x2="93" y2="43.5" stroke="rgba(165, 236, 255, 0.35)" strokeWidth="1" />

        <circle className="dock-code-dot dock-code-dot-1" cx="34.5" cy="50" r="2.1" fill="#ff5f56" />
        <circle className="dock-code-dot dock-code-dot-2" cx="41.5" cy="50" r="2.1" fill="#ffbd2e" />
        <circle className="dock-code-dot dock-code-dot-3" cx="48.5" cy="50" r="2.1" fill="#27c93f" />

        {/* Layered cyan bloom + animated </> */}
        <g
          fill="none"
          stroke="#3ae8ff"
          strokeOpacity="0.28"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline className="dock-code-left" points="51,62 42,69 51,76" />
          <line className="dock-code-slash" x1="65" y1="59.5" x2="59" y2="78.5" />
          <polyline className="dock-code-right" points="73,62 82,69 73,76" />
        </g>
        <g
          fill="none"
          stroke="#6af6ff"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline className="dock-code-left" points="51,62 42,69 51,76" />
          <line className="dock-code-slash" x1="65" y1="59.5" x2="59" y2="78.5" />
          <polyline className="dock-code-right" points="73,62 82,69 73,76" />
        </g>

        <g className="dock-code-lines" stroke="rgba(148, 226, 255, 0.45)" strokeWidth="1.4" strokeLinecap="round">
          <line x1="33" y1="81" x2="43" y2="81" />
          <line x1="33" y1="85" x2="49" y2="85" />
          <line x1="33" y1="89" x2="39" y2="89" />
          <line x1="43" y1="89" x2="54" y2="89" strokeOpacity="0.6" />
        </g>
      </g>
    </SquircleShell>
  );
}

function ProfileIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#a22382"
      midColor="#74125c"
      bottomColor="#48083b"
      rimColor="rgba(255, 178, 232, 0.65)"
    >
      <defs>
        <radialGradient id={`${uid}-head`} cx="0.38" cy="0.28" r="0.68">
          <stop offset="0%" stopColor="#fffaf8" />
          <stop offset="48%" stopColor="#e6d6da" />
          <stop offset="85%" stopColor="#9d7b87" />
          <stop offset="100%" stopColor="#cba99a" />
        </radialGradient>
        <radialGradient id={`${uid}-bust`} cx="0.4" cy="0.22" r="0.72">
          <stop offset="0%" stopColor="#fff8f5" />
          <stop offset="45%" stopColor="#decbce" />
          <stop offset="85%" stopColor="#896573" />
          <stop offset="100%" stopColor="#d2ae95" />
        </radialGradient>
      </defs>

      <g className="dock-profile-bust">
        <path
          d="M 27 94 C 27 73 41.5 65.5 60 65.5 C 78.5 65.5 93 73 93 94 C 93 100 86 102.5 60 102.5 C 34 102.5 27 100 27 94 Z"
          fill="#290221"
          fillOpacity="0.45"
        />
        <path
          d="M 27 90 C 27 69 41.5 61.5 60 61.5 C 78.5 61.5 93 69 93 90 C 93 96 86 98.5 60 98.5 C 34 98.5 27 96 27 90 Z"
          fill={`url(#${uid}-bust)`}
        />
        <path
          d="M 28 89.5 C 28 70 42 62.5 60 62.5 C 78 62.5 92 70 92 89.5"
          fill="none"
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1.2"
        />
        <path
          d="M 30 93.5 C 36 97 47 97.8 60 97.8 C 73 97.8 84 97 90 93.5"
          fill="none"
          stroke="rgba(245, 206, 168, 0.58)"
          strokeWidth="1.3"
        />
      </g>

      <g className="dock-profile-head">
        <circle cx="60" cy="43" r="16.5" fill="#290221" fillOpacity="0.45" />
        <circle cx="60" cy="39" r="16.5" fill={`url(#${uid}-head)`} />
        <circle cx="60" cy="39" r="15.8" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
      </g>
    </SquircleShell>
  );
}

function ResumeDocIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#2b64de"
      midColor="#1942aa"
      bottomColor="#0e2670"
      rimColor="rgba(165, 204, 255, 0.72)"
    >
      <defs>
        <linearGradient id={`${uid}-doc`} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#e5eeff" />
          <stop offset="48%" stopColor="#a7bce8" />
          <stop offset="100%" stopColor="#7289c4" />
        </linearGradient>
        <linearGradient id={`${uid}-fold`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5f8ff" />
          <stop offset="100%" stopColor="#adc0ea" />
        </linearGradient>
      </defs>

      <g className="dock-resume-sheet">
        <path
          d="M 33 25 H 74 L 93 44 V 97 C 93 100.5 90.5 103 87 103 H 33 C 29.5 103 27 100.5 27 97 V 31 C 27 27.5 29.5 25 33 25 Z"
          fill="#041038"
          fillOpacity="0.45"
        />
        <path
          d="M 33 21 H 74 L 93 40 V 93 C 93 96.5 90.5 99 87 99 H 33 C 29.5 99 27 96.5 27 93 V 27 C 27 23.5 29.5 21 33 21 Z"
          fill={`url(#${uid}-doc)`}
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="1.2"
        />
        <path d="M 74 40 L 93 40 L 93 45 L 76 42 Z" fill="rgba(16, 36, 98, 0.25)" />
        <path
          d="M 74 21 V 35 C 74 38 76 40 79 40 H 93 Z"
          fill={`url(#${uid}-fold)`}
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="0.9"
        />

        <g className="dock-resume-avatar">
          <rect
            x="35"
            y="30"
            width="19"
            height="21"
            rx="4"
            fill="#2249ad"
            fillOpacity="0.28"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="0.9"
          />
          <circle cx="44.5" cy="37.5" r="3.6" fill="#173891" />
          <path
            d="M 38.2 47.5 C 38.2 43.8 41 42.2 44.5 42.2 C 48 42.2 50.8 43.8 50.8 47.5 Z"
            fill="#173891"
          />
        </g>

        <rect x="60" y="34" width="18" height="4.2" rx="2.1" fill="#edf3ff" fillOpacity="0.92" />
        <rect x="60" y="42.5" width="23" height="4.2" rx="2.1" fill="#dfe9ff" fillOpacity="0.82" />
        <rect className="dock-resume-line dock-resume-line-1" x="35" y="59" width="50" height="4.4" rx="2.2" fill="#f3f7ff" fillOpacity="0.9" />
        <rect className="dock-resume-line dock-resume-line-2" x="35" y="68.5" width="50" height="4.4" rx="2.2" fill="#e9f0ff" fillOpacity="0.86" />
        <rect className="dock-resume-line dock-resume-line-3" x="35" y="78" width="50" height="4.4" rx="2.2" fill="#e2ebff" fillOpacity="0.82" />
        <rect className="dock-resume-line dock-resume-line-4" x="35" y="87.5" width="38" height="4.4" rx="2.2" fill="#dbe5ff" fillOpacity="0.78" />
      </g>
    </SquircleShell>
  );
}

function FountainPenIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#21294b"
      midColor="#121731"
      bottomColor="#080b19"
      rimColor="rgba(130, 148, 210, 0.45)"
    >
      <defs>
        <linearGradient id={`${uid}-barrel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#42518b" />
          <stop offset="45%" stopColor="#1e2752" />
          <stop offset="100%" stopColor="#0d1229" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff0b3" />
          <stop offset="45%" stopColor="#dfa83d" />
          <stop offset="100%" stopColor="#8c5e12" />
        </linearGradient>
        <linearGradient id={`${uid}-nib`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#c9d3e8" />
          <stop offset="100%" stopColor="#6e7994" />
        </linearGradient>
        <linearGradient id={`${uid}-ink`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffe599" />
          <stop offset="65%" stopColor="#d9a13b" />
          <stop offset="100%" stopColor="#946214" />
        </linearGradient>
      </defs>

      <g className="dock-ink-group">
        <path
          className="dock-ink-ambient"
          d="M 33 88 C 44 88 53 77 62 77 C 71 77 65 92 78 92 C 88 92 94 84 99 81"
          fill="none"
          stroke="rgba(255, 212, 110, 0.22)"
          strokeWidth="6.5"
          strokeLinecap="round"
          pathLength="100"
        />
        <path
          className="dock-ink-stroke"
          d="M 33 88 C 44 88 53 77 62 77 C 71 77 65 92 78 92 C 88 92 94 84 99 81"
          fill="none"
          stroke={`url(#${uid}-ink)`}
          strokeWidth="3.2"
          strokeLinecap="round"
          pathLength="100"
        />
        <path
          className="dock-ink-sheen"
          d="M 33 88 C 44 88 53 77 62 77 C 71 77 65 92 78 92 C 88 92 94 84 99 81"
          fill="none"
          stroke="#fff2b8"
          strokeWidth="1.8"
          strokeLinecap="round"
          pathLength="100"
        />
      </g>

      <g className="dock-pen-nib">
        <g transform="translate(62, 64) rotate(45) translate(-60, -60)" opacity="0.5">
          <path d="M 48 -18 H 72 V 42 H 48 Z" fill="#02030a" />
          <path d="M 49 50.5 H 71 L 74.5 64 L 60 95 L 45.5 64 Z" fill="#02030a" />
        </g>

        <g transform="translate(60, 60) rotate(45) translate(-60, -60)">
          <path
            d="M 48 -18 H 72 V 42 H 48 Z"
            fill={`url(#${uid}-barrel)`}
            stroke="rgba(165, 185, 255, 0.28)"
            strokeWidth="1"
          />
          <rect x="52.5" y="-16" width="5" height="56" fill="rgba(255,255,255,0.16)" />
          <rect x="46.5" y="40" width="27" height="7" rx="2" fill={`url(#${uid}-gold)`} />
          <rect x="48.5" y="47" width="23" height="3.5" rx="1" fill="#182040" />
          <path
            d="M 49 50.5 H 71 L 74.5 64 L 60 95 L 45.5 64 Z"
            fill={`url(#${uid}-nib)`}
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="0.8"
          />
          <path d="M 60 50.5 H 71 L 74.5 64 L 60 95 Z" fill="rgba(20, 28, 52, 0.16)" />
          <line x1="60" y1="68" x2="60" y2="95" stroke="#182038" strokeWidth="1.4" />
          <circle cx="60" cy="66" r="2.7" fill="#182038" />
          {/* Luminous gold writing flare at the active nib tip */}
          <circle cx="60" cy="95" r="3.2" fill="#fff7d6" className="dock-nib-flare" />
        </g>
      </g>
    </SquircleShell>
  );
}

function NotebookPencilIcon() {
  const uid = useId().replace(/:/g, '');
  const ringYs = [26, 43, 60, 77, 94];

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full select-none overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cover`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#ffc254" />
          <stop offset="55%" stopColor="#ec9623" />
          <stop offset="100%" stopColor="#cc6f12" />
        </linearGradient>
        <linearGradient id={`${uid}-spine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9d4b12" />
          <stop offset="55%" stopColor="#c4661a" />
          <stop offset="100%" stopColor="#7a3409" />
        </linearGradient>
        <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#d0d7e3" />
          <stop offset="100%" stopColor="#697387" />
        </linearGradient>
        <linearGradient id={`${uid}-pwood`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffa23d" />
          <stop offset="55%" stopColor="#de6d14" />
          <stop offset="100%" stopColor="#9e4107" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,244,214,0.75)" />
          <stop offset="40%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <path d={SQUIRCLE_PATH} />
        </clipPath>
      </defs>

      <path d={SQUIRCLE_PATH} transform="translate(0.9, 6.5) scale(0.985)" fill="rgba(8, 10, 26, 0.14)" />
      <path d={SQUIRCLE_PATH} transform="translate(0, 3.8)" fill="rgba(8, 10, 26, 0.26)" />

      <path d={SQUIRCLE_PATH} fill={`url(#${uid}-cover)`} />

      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="6" y="6" width="26" height="108" fill={`url(#${uid}-spine)`} />
        <line x1="32" y1="6" x2="32" y2="114" stroke="rgba(255, 224, 170, 0.35)" strokeWidth="1.1" />
      </g>

      {/* Ruled notepad paper lines & active pencil sketch */}
      <g className="dock-notebook-paper">
        <line x1="38" y1="42" x2="88" y2="42" stroke="rgba(120, 50, 10, 0.22)" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="38" y1="58" x2="88" y2="58" stroke="rgba(120, 50, 10, 0.22)" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="38" y1="74" x2="88" y2="74" stroke="rgba(120, 50, 10, 0.22)" strokeWidth="1.2" strokeLinecap="round" />

        {/* Drawn graphite note doodle */}
        <path
          className="dock-pencil-stroke"
          d="M 40 42 Q 52 39 64 42 T 80 42"
          fill="none"
          stroke="#422006"
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength="100"
        />

        {/* Drawn graphite checkmark */}
        <path
          className="dock-pencil-check"
          d="M 40 58 L 47 64 L 62 52"
          fill="none"
          stroke="#261003"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
        />
      </g>

      <path d={SQUIRCLE_PATH} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="2.1" />

      {ringYs.map((ry, idx) => (
        <g key={ry} className={`dock-notebook-ring dock-notebook-ring-${idx + 1}`}>
          <circle cx="22" cy={ry} r="3.4" fill="#3a1604" />
          <rect
            x="-2"
            y={ry - 2.6}
            width="25"
            height="5.2"
            rx="2.6"
            fill={`url(#${uid}-ring)`}
            stroke="rgba(30, 15, 5, 0.35)"
            strokeWidth="0.6"
          />
        </g>
      ))}

      <g className="dock-pencil">
        <g transform="translate(80, 66) rotate(36) translate(-83, -62)" opacity="0.34">
          <rect x="76.5" y="14" width="13" height="65" rx="3.5" fill="#4a1c02" />
          <polygon points="76.5,79 89.5,79 83,96.5" fill="#4a1c02" />
        </g>
        <g transform="translate(83, 62) rotate(36) translate(-83, -62)">
          <rect x="76.5" y="14" width="13" height="11" rx="3.5" fill="#eb7575" />
          <rect x="78" y="15" width="4" height="8" rx="1.5" fill="rgba(255,255,255,0.35)" />
          <rect x="76.2" y="23" width="13.6" height="8" rx="1" fill="#d8dee9" />
          <line x1="76.2" y1="25.5" x2="89.8" y2="25.5" stroke="#858f9e" strokeWidth="1" />
          <line x1="76.2" y1="28.5" x2="89.8" y2="28.5" stroke="#858f9e" strokeWidth="1" />
          <rect x="76.5" y="31" width="13" height="48" fill={`url(#${uid}-pwood)`} />
          <rect x="79.5" y="31" width="3.5" height="48" fill="rgba(255, 224, 175, 0.35)" />
          <polygon points="76.5,79 89.5,79 83,96" fill="#f2cf9e" />
          <polygon points="83,79 89.5,79 83,96" fill="rgba(160, 96, 36, 0.25)" />
          <polygon points="80.8,90 85.2,90 83,96.5" fill="#231f20" />
        </g>
      </g>
    </svg>
  );
}

function SlidersIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#6b75a8"
      midColor="#4e5684"
      bottomColor="#353b5f"
      rimColor="rgba(198, 206, 255, 0.58)"
    >
      <defs>
        <linearGradient id={`${uid}-fillL`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6c80d6" />
          <stop offset="100%" stopColor="#b2c2ff" />
        </linearGradient>
        <linearGradient id={`${uid}-fillR`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b2c2ff" />
          <stop offset="100%" stopColor="#7789de" />
        </linearGradient>
        <radialGradient id={`${uid}-knob`} cx="0.35" cy="0.32" r="0.72">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#ccd4e8" />
          <stop offset="100%" stopColor="#8d98b5" />
        </radialGradient>
      </defs>

      <rect x="24" y="37.5" width="72" height="11" rx="5.5" fill="#222642" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <rect className="dock-track-fill-top" x="25" y="38.5" width="24" height="9" rx="4.5" fill={`url(#${uid}-fillL)`} />

      <rect x="24" y="71.5" width="72" height="11" rx="5.5" fill="#222642" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <rect className="dock-track-fill-bot" x="74" y="72.5" width="21" height="9" rx="4.5" fill={`url(#${uid}-fillR)`} />

      <g className="dock-knob-top">
        <circle cx="47" cy="46.5" r="11.5" fill="#151933" fillOpacity="0.48" />
        <circle cx="47" cy="43" r="11.5" fill={`url(#${uid}-knob)`} />
        <circle cx="47" cy="43" r="10.8" fill="none" stroke="#e2c6ba" strokeWidth="1.4" />
        <path className="dock-knob-top-spin" d="M 38 38 L 56 48 M 38 48 L 56 38" stroke="rgba(255,255,255,0.34)" strokeWidth="2.5" />
      </g>

      <g className="dock-knob-bot">
        <circle cx="74" cy="80.5" r="11.5" fill="#151933" fillOpacity="0.48" />
        <circle cx="74" cy="77" r="11.5" fill={`url(#${uid}-knob)`} />
        <circle cx="74" cy="77" r="10.8" fill="none" stroke="#e2c6ba" strokeWidth="1.4" />
        <path className="dock-knob-bot-spin" d="M 65 72 L 83 82 M 65 82 L 83 72" stroke="rgba(255,255,255,0.34)" strokeWidth="2.5" />
      </g>
    </SquircleShell>
  );
}

// Ícones feitos para o Oásis no mesmo molde (concha, sombra embutida, borda de luz).

/** Relatórios: folha de papel com gráfico de barras e linha de tendência. */
function PaperChartIcon() {
  const uid = useId().replace(/:/g, '');

  return (
    <SquircleShell
      uid={uid}
      topColor="#18a891"
      midColor="#0d7466"
      bottomColor="#06433b"
      rimColor="rgba(160, 255, 232, 0.62)"
    >
      <defs>
        <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e3f1ee" />
          <stop offset="100%" stopColor="#b9d6d0" />
        </linearGradient>
        <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#21c4a8" />
          <stop offset="100%" stopColor="#0b7a6a" />
        </linearGradient>
      </defs>

      <g className="dock-chart-sheet">
        <path d="M 31 26 H 78 L 92 40 V 97 C 92 100 90 102 87 102 H 31 C 28 102 26 100 26 97 V 31 C 26 28 28 26 31 26 Z" fill="#022a24" fillOpacity="0.45" />
        <path
          d="M 31 22 H 78 L 92 36 V 93 C 92 96 90 98 87 98 H 31 C 28 98 26 96 26 93 V 27 C 26 24 28 22 31 22 Z"
          fill={`url(#${uid}-paper)`}
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="1.2"
        />
        <path d="M 78 22 V 32 C 78 34.5 79.5 36 82 36 H 92 Z" fill="#cfe5e0" stroke="rgba(255,255,255,0.8)" strokeWidth="0.9" />

        <rect x="34" y="30" width="26" height="4" rx="2" fill="#0d7466" fillOpacity="0.55" />
        <line x1="34" y1="87" x2="84" y2="87" stroke="#7aa9a0" strokeWidth="1.4" strokeLinecap="round" />

        <rect className="dock-chart-bar dock-chart-bar-1" x="36" y="68" width="8" height="19" rx="2" fill={`url(#${uid}-bar)`} />
        <rect className="dock-chart-bar dock-chart-bar-2" x="48" y="58" width="8" height="29" rx="2" fill={`url(#${uid}-bar)`} />
        <rect className="dock-chart-bar dock-chart-bar-3" x="60" y="63" width="8" height="24" rx="2" fill={`url(#${uid}-bar)`} />
        <rect className="dock-chart-bar dock-chart-bar-4" x="72" y="48" width="8" height="39" rx="2" fill={`url(#${uid}-bar)`} />

        <polyline
          className="dock-chart-line"
          points="40,58 52,47 64,53 76,38"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
        />
        <circle className="dock-chart-dot" cx="76" cy="38" r="3.2" fill="#fff7e0" stroke="#f59e0b" strokeWidth="1.6" />
      </g>
    </SquircleShell>
  );
}

/** Equipe: três pessoas, a da frente maior. */
function TeamIcon() {
  const uid = useId().replace(/:/g, '');

  const pessoa = (cx: number, cy: number, r: number, fill: string) => (
    <>
      <circle cx={cx} cy={cy + 3} r={r} fill="#3a0c06" fillOpacity="0.4" />
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      <path
        d={`M ${cx - r * 1.9} ${cy + r * 3.6} C ${cx - r * 1.9} ${cy + r * 1.7} ${cx - r} ${cy + r * 1.35} ${cx} ${cy + r * 1.35} C ${cx + r} ${cy + r * 1.35} ${cx + r * 1.9} ${cy + r * 1.7} ${cx + r * 1.9} ${cy + r * 3.6} Z`}
        fill={fill}
      />
    </>
  );

  return (
    <SquircleShell
      uid={uid}
      topColor="#f2735f"
      midColor="#c9452f"
      bottomColor="#8a2618"
      rimColor="rgba(255, 200, 185, 0.65)"
    >
      <defs>
        <radialGradient id={`${uid}-back`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0%" stopColor="#ffe6dc" />
          <stop offset="100%" stopColor="#e9a993" />
        </radialGradient>
        <radialGradient id={`${uid}-front`} cx="0.38" cy="0.28" r="0.8">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#fbe3da" />
          <stop offset="100%" stopColor="#d89a86" />
        </radialGradient>
      </defs>

      <g className="dock-team-left">{pessoa(36, 46, 10, `url(#${uid}-back)`)}</g>
      <g className="dock-team-right">{pessoa(84, 46, 10, `url(#${uid}-back)`)}</g>
      <g className="dock-team-front">{pessoa(60, 50, 13, `url(#${uid}-front)`)}</g>
    </SquircleShell>
  );
}

// ============================================================================
// Dock do Oásis
// ============================================================================

// [destino, nome, ícone, outros caminhos que também acendem o item]
const ITENS: [string, string, () => React.ReactElement, string[]][] = [
  ["/painel", "Início", ProfileIcon, ["/busca", "/candidato"]],
  ["/favoritos", "Favoritos", CodeFolderIcon, ["/portfolios"]],
  ["/comparacoes", "Comparações", ResumeDocIcon, ["/comparar"]],
  ["/semelhantes", "Semelhantes", FountainPenIcon, []],
  ["/historico", "Histórico", NotebookPencilIcon, []],
  ["/equipe", "Equipe", TeamIcon, []],
  ["/relatorios", "Relatórios", PaperChartIcon, []],
  ["/configuracoes", "Configurações", SlidersIcon, []],
];

/** Tamanho do ícone: fixo na primeira pintura (igual no servidor), medido depois. Cabe n ícones + vãos + bordas da prateleira. */
const tamanhoPara = (largura: number) =>
  largura >= 768 ? 52 : Math.max(30, Math.min(46, Math.floor((largura - 16) / (ITENS.length * 1.2 + 0.52))));

/** Barra de navegação horizontal fixa embaixo, com ícones que crescem perto do mouse (mola amortecida). */
export default function Dock() {
  const caminho = usePathname();
  const n = ITENS.length;
  const [base, setBase] = useState(52);
  const gap = Math.round(base * 0.2);

  const linha = useRef<HTMLDivElement>(null);
  const visuais = useRef<(HTMLSpanElement | null)[]>([]);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const raf = useRef(0);
  const ultimoQuadro = useRef(0);
  const ponteiroX = useRef<number | null>(null);
  const reduzir = useRef(false);
  // Buffers fixos: nada é alocado a cada quadro.
  const escala = useRef(new Array(n).fill(1));
  const velEscala = useRef(new Array(n).fill(0));
  const alvoEscala = useRef(new Array(n).fill(1));
  const elevacao = useRef(new Array(n).fill(0));
  const velElevacao = useRef(new Array(n).fill(0));
  const alvoElevacao = useRef(new Array(n).fill(0));
  const alvoZ = useRef(new Array(n).fill(3));
  const geo = useRef({ base, gap });
  useEffect(() => {
    geo.current = { base, gap };
  }, [base, gap]);

  useEffect(() => {
    const medir = () => setBase(tamanhoPara(window.innerWidth));
    medir();
    window.addEventListener("resize", medir);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduzir.current = mq.matches;
    const mudou = (e: MediaQueryListEvent) => (reduzir.current = e.matches);
    mq.addEventListener("change", mudou);
    return () => {
      window.removeEventListener("resize", medir);
      mq.removeEventListener("change", mudou);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const aplicarAlvos = useCallback(() => {
    const { base: b, gap: g } = geo.current;
    const rect = linha.current?.getBoundingClientRect();
    const x = ponteiroX.current === null || !rect ? null : ponteiroX.current - rect.left;
    writeDockIconTargets({
      count: n,
      baseSize: b,
      gap: g,
      pointerX: x,
      settings: { ...AJUSTES, influenceRadius: AJUSTES.influenceRadius * (b / 52), maxLift: AJUSTES.maxLift * (b / 52) },
      outScales: alvoEscala.current,
      outLifts: alvoElevacao.current,
      outZIndices: alvoZ.current,
    });
    for (let i = 0; i < n; i++) {
      const s = slots.current[i];
      if (s) s.style.zIndex = String(alvoZ.current[i]);
    }
  }, [n]);

  // Laço da mola num ref: ele se reagenda a cada quadro até tudo parar.
  const quadro = useRef<(agora: number) => void>(() => {});
  useEffect(() => {
    quadro.current = (agora: number) => {
      aplicarAlvos();
      const dt = (agora - (ultimoQuadro.current || agora - 16.667)) / 1000;
      ultimoQuadro.current = agora;
      let continuar = false;
      for (let i = 0; i < n; i++) {
        const e = stepSpring(escala.current[i], velEscala.current[i], alvoEscala.current[i], dt, { velocityThreshold: 0.002 });
        const l = stepSpring(elevacao.current[i], velElevacao.current[i], alvoElevacao.current[i], dt, { valueThreshold: 0.02, velocityThreshold: 0.08 });
        escala.current[i] = e.value;
        velEscala.current[i] = e.velocity;
        elevacao.current[i] = l.value;
        velElevacao.current[i] = l.velocity;
        if (!e.settled || !l.settled) continuar = true;
        const v = visuais.current[i];
        if (v) v.style.transform = `translate3d(0, ${l.value.toFixed(2)}px, 0) scale(${e.value.toFixed(4)})`;
      }
      if (continuar) raf.current = requestAnimationFrame(quadro.current);
      else {
        raf.current = 0;
        ultimoQuadro.current = 0;
      }
    };
  }, [aplicarAlvos, n]);

  const mover = (x: number | null) => {
    ponteiroX.current = x;
    if (reduzir.current) return; // sem movimento: os ícones ficam parados
    if (!raf.current) raf.current = requestAnimationFrame(quadro.current);
  };

  const largura = n * base + (n - 1) * gap;
  const prateleira = Math.round(base * 0.58);
  const espessura = Math.round(base * 0.29);
  const deque = Math.round(base * 0.17);
  const raio = Math.round(prateleira * 0.48);

  return (
    <nav aria-label="Seções" className="dock">
      <div className="dock-area" style={{ paddingBottom: espessura + deque + 4 }}>
        {/* Prateleira de vidro: fixa, nunca muda de tamanho. */}
        <div aria-hidden className="dock-prateleira" style={{ width: largura + Math.round(base * 0.36) * 2, height: prateleira + espessura }}>
          <div className="dock-placa" style={{ borderRadius: raio }} />
          <div className="dock-borda" style={{ height: prateleira, borderRadius: raio }} />
        </div>
        <div
          ref={linha}
          className="dock-linha"
          style={{ width: largura, gap }}
          onPointerMove={(e) => e.pointerType === "mouse" && mover(e.clientX)}
          onPointerLeave={() => mover(null)}
        >
          {ITENS.map(([href, nome, Icone, extras], i) => {
            const ativo = [href, ...extras].some((c) => caminho.startsWith(c));
            return (
              <div
                key={href}
                ref={(el) => {
                  slots.current[i] = el;
                }}
                className="dock-item"
                data-ativo={ativo ? "" : undefined}
                style={{ width: base, height: base }}
              >
                <Link
                  href={href}
                  aria-label={nome}
                  aria-current={ativo ? "page" : undefined}
                  className="dock-botao"
                  onFocus={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    mover(r.left + r.width / 2);
                  }}
                  onBlur={() => mover(null)}
                >
                  <span
                    ref={(el) => {
                      visuais.current[i] = el;
                    }}
                    className="dock-visual"
                  >
                    <Icone />
                  </span>
                </Link>
                {/* Nome só da página atual, parado embaixo do ícone (fora do .dock-visual, não cresce com ele). */}
                {ativo && (
                  <span aria-hidden className="dock-nome" style={{ top: base + Math.round(base * 0.1) }}>
                    {nome}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
