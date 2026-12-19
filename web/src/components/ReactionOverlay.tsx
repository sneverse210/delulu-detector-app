import { motion, useReducedMotion } from 'framer-motion';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ReactionKind } from '../logic/gameEngine';
import { PixelHeartIcon } from './PixelIcons';

export interface ActiveReaction {
  readonly id: string;
  readonly kind: ReactionKind;
}

interface ReactionParticle {
  readonly index: number;
  readonly leftPercent: number;
  readonly driftX: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly sizePx: number;
}

const LAUGH_PARTICLES: readonly ReactionParticle[] = Array.from(
  { length: GAME_CONFIG.laughEmojiCount },
  (_, index) => ({
    index,
    leftPercent: 10 + ((index * 19) % 80),
    driftX: ((index % 5) - 2) * 20,
    delaySec: (index % 8) * 0.08,
    durationSec: 1.55 + (index % 4) * 0.2,
    sizePx: index % 3 === 0 ? 40 : 32,
  }),
);

const LOVE_PARTICLES: readonly ReactionParticle[] = Array.from(
  { length: GAME_CONFIG.loveEmojiCount },
  (_, index) => ({
    index,
    leftPercent: 14 + ((index * 23) % 72),
    driftX: ((index % 5) - 2) * 16,
    delaySec: (index % 5) * 0.09,
    durationSec: 1.45 + (index % 3) * 0.2,
    sizePx: index % 2 === 0 ? 38 : 30,
  }),
);

function PixelLaughEmojiIcon({ sizePx }: { readonly sizePx: number }) {
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {/* Pixel face silhouette */}
      <rect x="3" y="1" width="6" height="1" fill="#ffffff" />
      <rect x="2" y="2" width="8" height="2" fill="#ffffff" />
      <rect x="1" y="4" width="10" height="4" fill="#ffffff" />
      <rect x="2" y="8" width="8" height="2" fill="#ffffff" />
      <rect x="3" y="10" width="6" height="1" fill="#ffffff" />

      {/* Squinting laughing eyes */}
      <rect x="3" y="4" width="1" height="1" fill="#000000" />
      <rect x="4" y="3" width="1" height="1" fill="#000000" />
      <rect x="7" y="3" width="1" height="1" fill="#000000" />
      <rect x="8" y="4" width="1" height="1" fill="#000000" />

      {/* Wide laughing mouth */}
      <rect x="3" y="6" width="6" height="1" fill="#000000" />
      <rect x="4" y="7" width="4" height="2" fill="#000000" />
      <rect x="5" y="8" width="2" height="1" fill="#fc036b" />

      {/* Pink laughing tears bursting from both corners */}
      <rect x="1" y="5" width="2" height="1" fill="#fc036b" />
      <rect x="0" y="6" width="2" height="2" fill="#fc036b" />
      <rect x="9" y="5" width="2" height="1" fill="#fc036b" />
      <rect x="10" y="6" width="2" height="2" fill="#fc036b" />
    </svg>
  );
}

interface ReactionOverlayProps {
  readonly reaction: ActiveReaction | null;
}

export function ReactionOverlay({ reaction }: ReactionOverlayProps) {
  const shouldReduceMotion = useReducedMotion();

  if (!reaction || shouldReduceMotion) {
    return null;
  }

  const particles = reaction.kind === 'laugh' ? LAUGH_PARTICLES : LOVE_PARTICLES;

  return (
    <div
      key={reaction.id}
      aria-hidden="true"
      data-testid="reaction-overlay"
      data-reaction-kind={reaction.kind}
      className="absolute inset-0 pointer-events-none overflow-hidden z-30"
    >
      {particles.map((particle) => (
        <motion.div
          key={`${reaction.id}-${particle.index}`}
          initial={{ y: 0, x: 0, opacity: 0, scale: 0.7 }}
          animate={{
            y: '-92dvh',
            x: particle.driftX,
            opacity: [0, 1, 1, 0],
            scale: [0.7, 1.15, 1, 0.85],
          }}
          transition={{
            duration: particle.durationSec,
            delay: particle.delaySec,
            ease: 'easeOut',
            times: [0, 0.14, 0.78, 1],
          }}
          style={{
            position: 'absolute',
            bottom: '52px',
            left: `${particle.leftPercent}%`,
          }}
        >
          {reaction.kind === 'laugh' ? (
            <PixelLaughEmojiIcon sizePx={particle.sizePx} />
          ) : (
            <div style={{ width: particle.sizePx, height: particle.sizePx }}>
              <PixelHeartIcon className="w-full h-full" />
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
