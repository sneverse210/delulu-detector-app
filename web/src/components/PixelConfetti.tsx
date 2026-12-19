import { motion, useReducedMotion } from 'framer-motion';
import { GAME_CONFIG } from '../config/gameConfig';

interface ConfettiPiece {
  readonly id: number;
  readonly leftPercent: number;
  readonly sizePx: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly driftX: number;
  readonly isPink: boolean;
}

const CONFETTI_PIECES: readonly ConfettiPiece[] = Array.from(
  { length: GAME_CONFIG.confettiCount },
  (_, index) => ({
    id: index,
    leftPercent: (index * 29 + 7) % 96,
    sizePx: index % 3 === 0 ? 12 : 8,
    delaySec: (index % 9) * 0.14,
    durationSec: 2.2 + (index % 5) * 0.35,
    driftX: ((index % 7) - 3) * 14,
    isPink: index % 2 === 0,
  }),
);

export function PixelConfetti() {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-20">
      {CONFETTI_PIECES.map((piece) => (
        <motion.div
          key={piece.id}
          initial={{ y: -24, x: 0, opacity: 1 }}
          animate={{
            y: '105dvh',
            x: piece.driftX,
            opacity: [1, 1, 0],
          }}
          transition={{
            duration: piece.durationSec,
            delay: piece.delaySec,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            position: 'absolute',
            left: `${piece.leftPercent}%`,
            width: piece.sizePx,
            height: piece.sizePx,
            backgroundColor: piece.isPink ? '#fc036b' : '#ffffff',
          }}
        />
      ))}
    </div>
  );
}
