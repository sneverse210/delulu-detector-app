import { motion, useReducedMotion } from 'framer-motion';
import { GAME_CONFIG } from '../config/gameConfig';
import { clampScore, getTitleForScore } from '../logic/gameEngine';

interface DeluluMeterProps {
  readonly score: number;
  readonly showHeader?: boolean;
  readonly disableAnimation?: boolean;
}

export function DeluluMeter({
  score,
  showHeader = true,
  disableAnimation = false,
}: DeluluMeterProps) {
  const shouldReduceMotion = useReducedMotion();
  const clamped = clampScore(score);
  const title = getTitleForScore(clamped);
  const filledSegments = Math.round((clamped / GAME_CONFIG.maxScore) * GAME_CONFIG.meterSegments);
  const instant = shouldReduceMotion || disableAnimation;

  return (
    <section aria-label="Delulu Meter" className="w-full bg-black pixel-border-pink p-3">
      {showHeader && (
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="font-pixel-heading text-[10px] sm:text-xs text-white uppercase tracking-wide">
            {title}
          </span>
          <span className="font-pixel-heading text-xs sm:text-sm text-[#fc036b] shrink-0">
            {clamped}/{GAME_CONFIG.maxScore}
          </span>
        </div>
      )}

      <div
        role="progressbar"
        aria-label="Delulu score"
        aria-valuemin={GAME_CONFIG.minScore}
        aria-valuemax={GAME_CONFIG.maxScore}
        aria-valuenow={clamped}
        className="grid gap-1 bg-black p-1 border-2 border-white"
        style={{
          gridTemplateColumns: `repeat(${GAME_CONFIG.meterSegments}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: GAME_CONFIG.meterSegments }, (_, index) => {
          const isFilled = index < filledSegments;
          return (
            <motion.div
              key={index}
              initial={false}
              animate={{
                opacity: isFilled ? 1 : 0.2,
                scaleY: isFilled ? 1 : 0.85,
              }}
              transition={instant ? { duration: 0 } : { duration: 0.14 }}
              className={`h-4 sm:h-5 ${isFilled ? 'bg-[#fc036b]' : 'bg-white/25'}`}
            />
          );
        })}
      </div>
    </section>
  );
}
