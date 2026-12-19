import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { APP_COPY, GAME_CONFIG } from '../config/gameConfig';
import { getBestRoast, getTitleForScore, type GameState } from '../logic/gameEngine';
import { shareDiagnosisCard } from '../services/shareCard';
import { DeluluMeter } from './DeluluMeter';
import { PixelConfetti } from './PixelConfetti';
import { PixelBadgeIcon, PixelHeartIcon, PixelSparkleIcon, PixelSpeakerIcon } from './PixelIcons';

interface ResultScreenProps {
  readonly gameState: GameState;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onPlayAgain: () => void;
}

export function ResultScreen({ gameState, muted, onToggleMute, onPlayAgain }: ResultScreenProps) {
  const shouldReduceMotion = useReducedMotion();
  const [isSharing, setIsSharing] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const title = getTitleForScore(gameState.score);
  const bestRoast = getBestRoast(gameState.entries);
  const isMaxDelulu = gameState.score === GAME_CONFIG.maxScore;

  const handleShare = async (): Promise<void> => {
    soundEngine.unlock();
    soundEngine.playBlip();
    if (isSharing) {
      return;
    }

    setIsSharing(true);
    setShareStatus(null);
    try {
      const outcome = await shareDiagnosisCard(gameState);
      if (outcome === 'shared') {
        setShareStatus('Shared diagnosis card!');
      } else if (outcome === 'downloaded') {
        setShareStatus('Saved diagnosis card PNG!');
      }
    } catch {
      setShareStatus('Could not create share card on this device.');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <main className="min-h-dvh w-full bg-black text-white flex flex-col items-center justify-center p-4 relative">
      {isMaxDelulu && <PixelConfetti />}

      <div className="w-full max-w-[560px] flex flex-col gap-4 relative z-10">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={muted}
            className="pixel-btn-secondary px-3 py-2 flex items-center gap-2 font-pixel-body text-xl"
          >
            <PixelSpeakerIcon muted={muted} />
            <span>{muted ? 'MUTED' : 'SOUND'}</span>
          </button>
        </div>

        <section className="bg-black pixel-border-pink pixel-shadow-pink p-5 sm:p-7 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel-heading text-[10px] sm:text-xs text-white/80 uppercase">
              FINAL DIAGNOSIS
            </span>
            <div className="flex items-center gap-2">
              <PixelSparkleIcon className="w-5 h-5" />
              <PixelHeartIcon className="w-6 h-6" />
            </div>
          </div>

          <div className="text-center flex flex-col gap-3 py-2">
            <p className="font-pixel-heading text-3xl sm:text-4xl text-[#fc036b]">
              {gameState.score}/{GAME_CONFIG.maxScore}
            </p>
            <motion.h1
              animate={
                isMaxDelulu && !shouldReduceMotion
                  ? {
                      x: [0, -3, 3, -2, 2, 0],
                      opacity: [1, 0.7, 1, 0.8, 1],
                    }
                  : { x: 0, opacity: 1 }
              }
              transition={
                isMaxDelulu && !shouldReduceMotion
                  ? { duration: 0.45, repeat: Infinity, repeatDelay: 1.6, ease: 'linear' }
                  : { duration: 0 }
              }
              className="font-pixel-heading text-base sm:text-xl text-white leading-relaxed"
            >
              {title}
            </motion.h1>
          </div>

          <DeluluMeter score={gameState.score} showHeader={false} />

          <div className="bg-[#fc036b] text-black pixel-border-white pixel-shadow-white p-4 flex flex-col gap-2">
            <span className="font-pixel-heading text-[10px] uppercase">BEST ROAST</span>
            {bestRoast ? (
              <>
                <p className="font-pixel-body text-2xl sm:text-3xl font-bold break-words">
                  &ldquo;{bestRoast.roast}&rdquo;
                </p>
                <p className="font-pixel-body text-lg opacity-85 break-words">
                  For: &ldquo;{bestRoast.sign}&rdquo; (+{bestRoast.points} pts)
                </p>
              </>
            ) : (
              <p className="font-pixel-body text-2xl font-bold">{APP_COPY.safetyFallbackNote}</p>
            )}
          </div>

          <section
            aria-label="Badges earned"
            className="pixel-border-white bg-black p-4 flex flex-col gap-3"
          >
            <span className="font-pixel-heading text-[10px] text-[#fc036b] uppercase">
              BADGES UNLOCKED ({gameState.badges.length})
            </span>

            {gameState.badges.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {gameState.badges.map((badge) => (
                  <li
                    key={badge.id}
                    className="flex items-start gap-3 border-2 border-[#fc036b]/60 p-2"
                  >
                    <PixelBadgeIcon className="w-6 h-6 shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="font-pixel-heading text-[10px] sm:text-xs text-white">
                        {badge.title}
                      </span>
                      <span className="font-pixel-body text-lg text-white/80">
                        {badge.description}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-pixel-body text-xl text-white/75">
                No special badges unlocked this round.
              </p>
            )}
          </section>

          {shareStatus && (
            <p
              role="status"
              aria-live="polite"
              className="font-pixel-body text-xl text-[#fc036b] text-center"
            >
              {shareStatus}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleShare}
              disabled={isSharing}
              className="pixel-btn-primary flex-1 px-6 py-3 font-pixel-heading text-xs sm:text-sm uppercase"
            >
              {isSharing ? 'CREATING...' : APP_COPY.shareButton}
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="pixel-btn-secondary flex-1 px-6 py-3 font-pixel-heading text-xs sm:text-sm uppercase"
            >
              {APP_COPY.playAgainButton}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
