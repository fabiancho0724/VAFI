import React, { useEffect, useRef, useState } from 'react';

/**
 * CENTAVITO AVATAR 4.0 — PERSONAJE ANIMADO ORIGINAL UPTC (MONEDA DORADA FUTURISTA + ASISTENTE ROBÓTICO)
 *
 * Diseño 100% original (cero activos propietarios copiados):
 *  - Cuerpo compacto tipo moneda dorada metálica UPTC (#FFCC29 / #D99B00 / #8A5A00) con bisel
 *    numismático estriado y visor frontal de cristal oscuro (#0A1020).
 *  - Máquina de 9 estados reales conectados al ciclo cognitivo y vocal de Centavito:
 *    idle | listening | understanding | analyzing | speaking | positive | alert | error | sleep.
 *  - Sincronización labial y facial en tiempo real (Lip Sync) impulsada por audioAmplitude [0..1]
 *    proveniente del Web Audio AnalyserNode (o envolvente silábica en Web Speech).
 *  - Renderizado Canvas2D de alta densidad (HiDPI) en modo 'full' (~0 KB de dependencias externas)
 *    con degradación automática a SVG ligero ('reduced' | 'static_2d') cuando el usuario activa
 *    prefers-reduced-motion o selecciona modo ligero en el panel de configuración.
 */

export type CentavitoAvatarState =
  | 'idle'
  | 'listening'
  | 'understanding'
  | 'analyzing'
  | 'speaking'
  | 'positive'
  | 'alert'
  | 'error'
  | 'sleep';

export type AvatarAnimationLevel = 'full' | 'reduced' | 'static_2d';

export interface CentavitoAvatarProps {
  state: CentavitoAvatarState;
  audioAmplitude?: number; // 0..1 (voz saliente o micrófono entrante)
  size?: 'compact' | 'copilot' | 'immersive';
  animationLevel?: AvatarAnimationLevel;
  showStateLabel?: boolean;
  className?: string;
}

export const AVATAR_STATE_META: Record<
  CentavitoAvatarState,
  { label: string; accent: string; eyeColor: string; glow: string }
> = {
  idle: {
    label: 'Listo',
    accent: '#FFCC29',
    eyeColor: '#38BDF8',
    glow: 'rgba(255, 204, 41, 0.35)',
  },
  listening: {
    label: 'Escuchando',
    accent: '#10B981',
    eyeColor: '#34D399',
    glow: 'rgba(16, 185, 129, 0.45)',
  },
  understanding: {
    label: 'Comprendiendo',
    accent: '#A78BFA',
    eyeColor: '#C4B5FD',
    glow: 'rgba(167, 139, 250, 0.45)',
  },
  analyzing: {
    label: 'Analizando datos',
    accent: '#38BDF8',
    eyeColor: '#7DD3FC',
    glow: 'rgba(56, 189, 248, 0.48)',
  },
  speaking: {
    label: 'Hablando',
    accent: '#FFCC29',
    eyeColor: '#FDE047',
    glow: 'rgba(255, 204, 41, 0.55)',
  },
  positive: {
    label: 'Favorable',
    accent: '#10B981',
    eyeColor: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.48)',
  },
  alert: {
    label: 'Alerta financiera',
    accent: '#F59E0B',
    eyeColor: '#FBBF24',
    glow: 'rgba(245, 158, 11, 0.55)',
  },
  error: {
    label: 'Error / Reintentar',
    accent: '#F43F5E',
    eyeColor: '#FDA4AF',
    glow: 'rgba(244, 63, 94, 0.48)',
  },
  sleep: {
    label: 'En reposo',
    accent: '#64748B',
    eyeColor: '#94A3B8',
    glow: 'rgba(100, 116, 139, 0.22)',
  },
};

const SIZE_PX: Record<'compact' | 'copilot' | 'immersive', number> = {
  compact: 46,
  copilot: 64,
  immersive: 164,
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

/** Versión SVG ligera 2D (accesible, cero costo GPU, ideal para prefers-reduced-motion o modo ligero) */
const CentavitoStatic2DSvg: React.FC<{
  state: CentavitoAvatarState;
  amp: number;
  px: number;
}> = ({ state, amp, px }) => {
  const meta = AVATAR_STATE_META[state];
  const mouthOpen = state === 'speaking' ? Math.max(2, Math.min(10, 2 + amp * 10)) : state === 'positive' ? 4 : 2;
  const eyeRy = state === 'sleep' ? 1.5 : state === 'positive' ? 3.5 : 5.2;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Avatar Centavito — Estado: ${meta.label}`}
      className="select-none shrink-0"
    >
      <defs>
        <radialGradient id="centavitoGoldRim" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFF3B0" />
          <stop offset="42%" stopColor="#FFCC29" />
          <stop offset="78%" stopColor="#D49400" />
          <stop offset="100%" stopColor="#7C5000" />
        </radialGradient>
        <linearGradient id="centavitoVisor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#141F38" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>
      </defs>

      {/* Halo de estado */}
      <circle cx="60" cy="62" r="54" fill="none" stroke={meta.accent} strokeWidth="2.5" strokeOpacity="0.55" />

      {/* Cresta neuronal / antena superior */}
      <line x1="60" y1="16" x2="60" y2="8" stroke="#EAB308" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="7" r="4" fill={meta.accent} />

      {/* Cuerpo moneda dorada UPTC */}
      <circle cx="60" cy="62" r="44" fill="url(#centavitoGoldRim)" stroke="#FEF08A" strokeWidth="1.5" />
      <circle cx="60" cy="62" r="38" fill="none" stroke="#926000" strokeWidth="1.4" strokeDasharray="4 3" />

      {/* Visor digital */}
      <rect x="27" y="40" width="66" height="44" rx="18" fill="url(#centavitoVisor)" stroke="#FFCC29" strokeWidth="1.8" />

      {/* Ojos digitales */}
      <ellipse cx="45" cy="57" rx="5.5" ry={eyeRy} fill={meta.eyeColor} />
      <ellipse cx="75" cy="57" rx="5.5" ry={eyeRy} fill={meta.eyeColor} />

      {/* Boca reactiva */}
      {state === 'positive' ? (
        <path d="M 48 70 Q 60 79 72 70" fill="none" stroke={meta.eyeColor} strokeWidth="2.8" strokeLinecap="round" />
      ) : state === 'alert' || state === 'error' ? (
        <line x1="49" y1="73" x2="71" y2="73" stroke={meta.eyeColor} strokeWidth="2.8" strokeLinecap="round" />
      ) : (
        <rect x="49" y={73 - mouthOpen / 2} width="22" height={mouthOpen} rx={mouthOpen / 2} fill={meta.eyeColor} />
      )}
    </svg>
  );
};

export const CentavitoAvatar: React.FC<CentavitoAvatarProps> = ({
  state,
  audioAmplitude = 0,
  size = 'copilot',
  animationLevel = 'full',
  showStateLabel = false,
  className = '',
}) => {
  const prefersReduced = usePrefersReducedMotion();
  const effectiveLevel: AvatarAnimationLevel = prefersReduced ? 'static_2d' : animationLevel;
  const px = SIZE_PX[size];
  const meta = AVATAR_STATE_META[state];

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<CentavitoAvatarState>(state);
  const ampRef = useRef<number>(audioAmplitude);

  stateRef.current = state;
  ampRef.current = Math.max(0, Math.min(1, audioAmplitude));

  useEffect(() => {
    if (effectiveLevel === 'static_2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = px * dpr;
    canvas.height = px * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let t = 0;
    let smoothAmp = 0;
    let blinkTimer = 140;
    let blinkProgress = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const curState = stateRef.current;
      const targetAmp = ampRef.current;
      const speedMul =
        effectiveLevel === 'reduced'
          ? 0.35
          : curState === 'sleep'
            ? 0.25
            : curState === 'analyzing'
              ? 1.8
              : curState === 'listening'
                ? 1.4
                : 1.0;

      t += dt * speedMul;
      smoothAmp += (targetAmp - smoothAmp) * Math.min(1, dt * 16);

      // Parpadeo natural orgánico
      if (curState === 'sleep') {
        blinkProgress = 0.82;
      } else {
        blinkTimer -= dt * 60;
        if (blinkTimer <= 0) {
          blinkProgress += dt * 14;
          if (blinkProgress >= 2) {
            blinkProgress = 0;
            blinkTimer = 150 + Math.random() * 170;
          }
        }
      }
      const eyelidClosure = curState === 'sleep' ? 0.82 : blinkProgress <= 1 ? blinkProgress : 2 - blinkProgress;

      const curMeta = AVATAR_STATE_META[curState];
      const cx = px / 2;
      const floatY = effectiveLevel === 'reduced' ? 0 : Math.sin(t * 2.2) * (px * 0.025);
      const cy = px * 0.52 + floatY;
      const r = px * 0.35;

      ctx.clearRect(0, 0, px, px);

      // 1. Resplandor ambiental volumétrico (3D feel)
      const glowRadius = r * (1.32 + smoothAmp * 0.22);
      const aura = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, glowRadius);
      aura.addColorStop(0, curMeta.glow);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Anillos reactivos de voz / datos alrededor de la moneda
      if (curState === 'listening' || curState === 'speaking') {
        const ringR = r * (1.08 + smoothAmp * 0.2);
        ctx.save();
        ctx.strokeStyle = curMeta.accent;
        ctx.globalAlpha = 0.45 + smoothAmp * 0.45;
        ctx.lineWidth = Math.max(1.5, px * 0.02);
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (curState === 'analyzing' || curState === 'understanding') {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (curState === 'analyzing' ? 2.4 : 1.4));
        ctx.strokeStyle = curMeta.accent;
        ctx.lineWidth = Math.max(1.6, px * 0.022);
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const startA = (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.15, startA, startA + 0.9);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Antena / cresta tecnológica superior
      const antTopY = cy - r * 1.24;
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = Math.max(1.8, px * 0.028);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.96);
      ctx.lineTo(cx, antTopY);
      ctx.stroke();

      ctx.fillStyle = curMeta.accent;
      ctx.beginPath();
      ctx.arc(cx, antTopY, Math.max(2.2, px * 0.035) * (1 + smoothAmp * 0.25), 0, Math.PI * 2);
      ctx.fill();

      // 4. Cuerpo moneda dorada metálica 3D (esfera/moneda con iluminación especular)
      const tiltX = Math.sin(t * 1.1) * (r * 0.08);
      const bodyGrad = ctx.createRadialGradient(
        cx - r * 0.32 + tiltX,
        cy - r * 0.34,
        r * 0.08,
        cx,
        cy,
        r
      );
      bodyGrad.addColorStop(0, '#FFF6C2');
      bodyGrad.addColorStop(0.35, '#FFCC29');
      bodyGrad.addColorStop(0.75, '#D18F00');
      bodyGrad.addColorStop(1, '#6E4600');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Bisel numismático estriado (identidad de moneda financiera UPTC)
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 248, 200, 0.55)';
      ctx.lineWidth = Math.max(1, px * 0.014);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(110, 70, 0, 0.55)';
      ctx.setLineDash([Math.max(2, px * 0.03), Math.max(1.5, px * 0.025)]);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.87, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 5. Visor frontal de vidrio oscuro redondeado
      const vw = r * 1.46;
      const vh = r * 0.96;
      const vx = cx - vw / 2 + tiltX * 0.35;
      const vy = cy - vh / 2 + r * 0.02;
      const vr = vh * 0.42;

      const visorGrad = ctx.createLinearGradient(vx, vy, vx, vy + vh);
      visorGrad.addColorStop(0, '#16223D');
      visorGrad.addColorStop(0.55, '#0B1222');
      visorGrad.addColorStop(1, '#050912');

      ctx.fillStyle = visorGrad;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = Math.max(1.1, px * 0.015);
      ctx.beginPath();
      ctx.roundRect(vx, vy, vw, vh, vr);
      ctx.fill();
      ctx.stroke();

      // Reflejo cristalino sutil en el visor
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(cx - vw * 0.14, vy + vh * 0.2, vw * 0.28, vh * 0.11, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 6. Ojos digitales expresivos + orientación sutil
      const lookX =
        curState === 'analyzing'
          ? Math.sin(t * 4.5) * (vw * 0.07)
          : curState === 'understanding'
            ? Math.sin(t * 2.0) * (vw * 0.04)
            : Math.sin(t * 0.8) * (vw * 0.025);
      const eyeOffsetX = vw * 0.21;
      const eyeY = vy + vh * 0.42;
      const eyeRx = Math.max(2.4, vw * 0.085);
      const eyeRyBase = Math.max(2.4, vh * 0.145);
      const eyeRy = Math.max(1.0, eyeRyBase * (1 - eyelidClosure * 0.85));

      ctx.save();
      ctx.shadowColor = curMeta.eyeColor;
      ctx.shadowBlur = px * 0.07;
      ctx.fillStyle = curMeta.eyeColor;
      ctx.strokeStyle = curMeta.eyeColor;
      ctx.lineWidth = Math.max(1.6, px * 0.022);
      ctx.lineCap = 'round';

      [-1, 1].forEach((side) => {
        const ex = cx + side * eyeOffsetX + lookX;
        if (curState === 'positive') {
          // Ojos sonrientes en arco cálido
          ctx.beginPath();
          ctx.arc(ex, eyeY + eyeRyBase * 0.3, eyeRx * 1.05, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cejas expresivas en alerta / comprensión / error
        if (curState === 'alert' || curState === 'error' || curState === 'understanding') {
          const tilt = curState === 'understanding' ? -side * 1.5 : side * 2.2;
          ctx.beginPath();
          ctx.moveTo(ex - eyeRx, eyeY - eyeRyBase * 1.35 + tilt);
          ctx.lineTo(ex + eyeRx, eyeY - eyeRyBase * 1.35 - tilt);
          ctx.stroke();
        }
      });

      // 7. Boca / Lip Sync sincronizada con amplitud real de audio
      const mouthY = vy + vh * 0.74;
      const mouthW = vw * 0.34;
      if (curState === 'speaking') {
        // Barras ecualizadoras vocales + cápsula labial orgánica
        const bars = 5;
        const gap = mouthW / bars;
        for (let i = 0; i < bars; i++) {
          const centerWeight = 1 - Math.abs(i - 2) * 0.25;
          const waveMod = 0.65 + 0.35 * Math.sin(t * 18 + i * 1.3);
          const barH = Math.max(
            px * 0.022,
            vh * 0.26 * Math.max(0.18, smoothAmp) * centerWeight * waveMod
          );
          const bx = cx - mouthW / 2 + i * gap + gap * 0.18;
          ctx.fillStyle = curMeta.eyeColor;
          ctx.beginPath();
          ctx.roundRect(bx, mouthY - barH / 2, gap * 0.64, barH, barH / 2);
          ctx.fill();
        }
      } else if (curState === 'listening') {
        // Onda reactiva al micrófono
        const mh = Math.max(1.8, vh * (0.06 + smoothAmp * 0.18));
        ctx.beginPath();
        ctx.roundRect(cx - mouthW * 0.45, mouthY - mh / 2, mouthW * 0.9, mh, mh / 2);
        ctx.fill();
      } else if (curState === 'positive') {
        ctx.beginPath();
        ctx.moveTo(cx - mouthW * 0.42, mouthY - 1);
        ctx.quadraticCurveTo(cx, mouthY + vh * 0.16, cx + mouthW * 0.42, mouthY - 1);
        ctx.stroke();
      } else if (curState === 'alert' || curState === 'error') {
        ctx.beginPath();
        ctx.moveTo(cx - mouthW * 0.35, mouthY + 1);
        ctx.lineTo(cx + mouthW * 0.35, mouthY + 1);
        ctx.stroke();
      } else {
        // Sonrisa serena sutil en reposo
        ctx.beginPath();
        ctx.moveTo(cx - mouthW * 0.3, mouthY);
        ctx.quadraticCurveTo(cx, mouthY + vh * 0.08, cx + mouthW * 0.3, mouthY);
        ctx.stroke();
      }
      ctx.restore();

      // 8. Partícula orbital dorada en modo inmersivo/copilot
      if (size !== 'compact' && effectiveLevel === 'full' && curState !== 'sleep') {
        const orbA = t * 1.6;
        const ox = cx + Math.cos(orbA) * (r * 1.24);
        const oy = cy + Math.sin(orbA) * (r * 0.44);
        ctx.fillStyle = curMeta.accent;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(1.8, px * 0.02), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [effectiveLevel, px, size]);

  return (
    <div className={`inline-flex flex-col items-center gap-1 select-none ${className}`}>
      {effectiveLevel === 'static_2d' ? (
        <CentavitoStatic2DSvg state={state} amp={audioAmplitude} px={px} />
      ) : (
        <canvas
          ref={canvasRef}
          width={px}
          height={px}
          style={{ width: px, height: px }}
          role="img"
          aria-label={`Avatar interactivo Centavito — Estado: ${meta.label}`}
          className="block shrink-0"
        />
      )}
      {showStateLabel && (
        <span
          className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/15 bg-slate-950/75 text-slate-200 inline-flex items-center gap-1.5"
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: meta.accent }}
          />
          {meta.label}
        </span>
      )}
    </div>
  );
};
