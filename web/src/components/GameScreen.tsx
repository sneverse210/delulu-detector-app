import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { APP_COPY, GAME_CONFIG, LOADING_LINES } from '../config/gameConfig';
import { pickRealityCheckQuestion, type RealityCheckQuestion } from '../data/realityChecks';
import {
  canLockResult,
  canUseRealityCheck,
  validateSignInput,
  type GameState,
  type RealityCheckChoice,
} from '../logic/gameEngine';
import { DeluluMeter } from './DeluluMeter';
import { PixelBadgeIcon, PixelSparkleIcon, PixelSpeakerIcon } from './PixelIcons';

interface ActiveRealityCheck {
  readonly question: RealityCheckQuestion;
  readonly groundedFirst: boolean;
}

interface GameScreenProps {
  readonly gameState: GameState;
  readonly initialInput: string;
  readonly isAnalyzing: boolean;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onSubmitSign: (sign: string) => Promise<void>;
  readonly onRealityCheck: (question: RealityCheckQuestion, choice: RealityCheckChoice) => void;
  readonly onLockResult: () => void;
}

export function GameScreen({
  gameState,
  initialInput,
  isAnalyzing,
  muted,
  onToggleMute,
  onSubmitSign,
  onRealityCheck,
  onLockResult,
}: GameScreenProps) {
  const shouldReduceMotion = useReducedMotion();
  const [inputValue, setInputValue] = useState(initialInput);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [activeRealityCheck, setActiveRealityCheck] = useState<ActiveRealityCheck | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastShakenEntryIdRef = useRef<string | null>(null);

  const lastFeedItem = gameState.feed[gameState.feed.length - 1];
  const lastSignWasSafety = lastFeedItem?.kind === 'sign' && lastFeedItem.entry.isSafetyReply;

  useEffect(() => {
    setInputValue(initialInput);
    setValidationError(null);
    setActiveRealityCheck(null);
    lastShakenEntryIdRef.current = null;
  }, [initialInput]);

  useEffect(() => {
    const latestEntry = gameState.entries[gameState.entries.length - 1];
    if (!latestEntry || latestEntry.id === lastShakenEntryIdRef.current) {
      return;
    }
    lastShakenEntryIdRef.current = latestEntry.id;

    if (!latestEntry.isSafetyReply && latestEntry.points > GAME_CONFIG.screenShakeThreshold) {
      setShakeTrigger((prev) => prev + 1);
    }
  }, [gameState.entries]);

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingIndex(0);
      return;
    }

    const timer = window.setInterval(() => {
      setLoadingIndex((prev) => (prev + 1) % LOADING_LINES.length);
    }, GAME_CONFIG.loadingRotateMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [isAnalyzing]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [gameState.feed.length, isAnalyzing, activeRealityCheck]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    soundEngine.unlock();
    if (isAnalyzing || gameState.status !== 'playing' || activeRealityCheck) {
      return;
    }

    const result = validateSignInput(inputValue);
    if (!result.ok) {
      setValidationError(result.error);
      return;
    }

    soundEngine.playBlip();
    setValidationError(null);
    setInputValue('');
    await onSubmitSign(result.value);
    inputRef.current?.focus();
  };

  const handleOpenRealityCheck = (): void => {
    soundEngine.unlock();
    if (!canUseRealityCheck(gameState) || isAnalyzing || activeRealityCheck) {
      return;
    }
    soundEngine.playBlip();
    const question = pickRealityCheckQuestion(gameState.usedRealityCheckIds);
    setActiveRealityCheck({
      question,
      groundedFirst: Math.random() < 0.5,
    });
  };

  const handleChooseRealityCheck = (choice: RealityCheckChoice): void => {
    soundEngine.unlock();
    if (!activeRealityCheck) {
      return;
    }
    const { question } = activeRealityCheck;
    setActiveRealityCheck(null);
    onRealityCheck(question, choice);
    inputRef.current?.focus();
  };

  const lockAllowed = canLockResult(gameState) && !isAnalyzing && !activeRealityCheck;
  const realityChecksRemaining = GAME_CONFIG.maxRealityChecks - gameState.realityChecksUsed;
  const realityCheckAllowed = canUseRealityCheck(gameState) && !isAnalyzing && !activeRealityCheck;
  const activeLoadingLine = LOADING_LINES[loadingIndex] ?? LOADING_LINES[0];

  return (
    <div className="h-dvh w-full bg-black text-white flex justify-center overflow-hidden">
      <motion.div
        key={`shake-${shakeTrigger}`}
        animate={
          shakeTrigger > 0 && !shouldReduceMotion
            ? { x: [0, -7, 7, -5, 5, -2, 0], y: [0, 3, -3, 2, -2, 0, 0] }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.32, ease: 'linear' }}
        className="w-full max-w-[560px] h-full flex flex-col p-3 sm:p-4 gap-3"
      >
        <header className="shrink-0 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-pixel-heading text-xs sm:text-sm text-[#fc036b]">
              {APP_COPY.title}
            </h1>

            <div className="flex items-center gap-2">
              <span
                aria-label={`Sign ${gameState.entries.length} of ${GAME_CONFIG.maxSigns}`}
                className="font-pixel-heading text-xs px-3 py-2 bg-black text-white pixel-border-white"
              >
                {gameState.entries.length}/{GAME_CONFIG.maxSigns}
              </span>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                aria-pressed={muted}
                className="pixel-btn-secondary px-3 py-2 flex items-center justify-center"
              >
                <PixelSpeakerIcon muted={muted} />
              </button>
            </div>
          </div>

          <DeluluMeter score={gameState.score} disableAnimation={lastSignWasSafety} />
        </header>

        <main
          aria-label="Signs and roasts feed"
          className="flex-1 min-h-0 overflow-y-auto pixel-border-white bg-black p-3 flex flex-col gap-4"
        >
          {gameState.feed.length === 0 && !isAnalyzing && (
            <div className="my-auto text-center px-4 py-6 border-2 border-dashed border-[#fc036b]/60">
              <p className="font-pixel-body text-2xl sm:text-3xl text-white">
                Type the first &ldquo;sign&rdquo; below.
              </p>
              <p className="font-pixel-body text-xl text-white/75 mt-1">
                Example: &ldquo;They liked my story within 4 minutes.&rdquo;
              </p>
            </div>
          )}

          {gameState.feed.map((item) => {
            if (item.kind === 'reality_check') {
              const rc = item.entry;
              const deltaText = rc.delta > 0 ? `+${rc.delta}` : `${rc.delta}`;
              return (
                <motion.div
                  key={rc.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14 }}
                  className="bg-black text-white pixel-border-pink p-3 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel-heading text-[10px] text-[#fc036b] uppercase">
                      REALITY CHECK
                    </span>
                    <span className="font-pixel-heading text-[10px] text-white">
                      {deltaText} PTS
                    </span>
                  </div>
                  <p className="font-pixel-body text-lg text-white/80 break-words">{rc.question}</p>
                  <p className="font-pixel-body text-xl text-white font-bold break-words">
                    &ldquo;{rc.answer}&rdquo;
                  </p>
                </motion.div>
              );
            }

            const { entry } = item;
            return (
              <div key={entry.id} className="flex flex-col gap-2">
                <div className="self-end max-w-[85%] bg-black text-white pixel-border-white px-3 py-2">
                  <p className="font-pixel-body text-xl sm:text-2xl break-words">{entry.sign}</p>
                </div>

                {entry.isSafetyReply ? (
                  <div className="self-start max-w-[90%] bg-black text-white pixel-border-pink px-3 py-2">
                    <p className="font-pixel-body text-xl sm:text-2xl break-words">{entry.roast}</p>
                  </div>
                ) : (
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className="self-start max-w-[90%] bg-[#fc036b] text-black pixel-border-white pixel-shadow-white px-3 py-2 flex flex-col gap-1"
                  >
                    {entry.rareEvent && (
                      <div className="bg-black text-white px-2 py-1 flex items-center gap-2">
                        <PixelSparkleIcon className="w-4 h-4 shrink-0" />
                        <span className="font-pixel-heading text-[9px] sm:text-[10px] text-[#fc036b] uppercase">
                          RARE: {entry.rareEvent.label}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <span className="font-pixel-heading text-[10px] uppercase">
                        +{entry.points} PTS
                        {entry.rareEvent ? ` (WAS ${entry.basePoints})` : ''}
                      </span>
                      <span className="font-pixel-body text-base uppercase opacity-80">
                        {entry.source}
                      </span>
                    </div>

                    <p className="font-pixel-body text-xl sm:text-2xl font-bold break-words">
                      {entry.roast}
                    </p>
                  </motion.div>
                )}

                {entry.earnedBadges.length > 0 && (
                  <div className="self-start flex flex-wrap gap-2">
                    {entry.earnedBadges.map((badge) => (
                      <span
                        key={badge.id}
                        className="inline-flex items-center gap-1.5 bg-black text-white border-2 border-[#fc036b] px-2 py-1 font-pixel-body text-lg"
                      >
                        <PixelBadgeIcon className="w-4 h-4 shrink-0" />
                        <span>BADGE: {badge.title}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isAnalyzing && (
            <div
              role="status"
              aria-live="polite"
              className="self-start max-w-[90%] bg-[#fc036b] text-black pixel-border-white px-3 py-2"
            >
              <p className="font-pixel-body text-xl sm:text-2xl font-bold">{activeLoadingLine}</p>
            </div>
          )}

          <div ref={feedEndRef} />
        </main>

        {activeRealityCheck && (
          <section
            role="dialog"
            aria-label="Reality Check question"
            className="shrink-0 bg-black text-white pixel-border-pink pixel-shadow-pink p-3 sm:p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel-heading text-[10px] sm:text-xs text-[#fc036b] uppercase">
                REALITY CHECK
              </span>
              <span className="font-pixel-body text-lg text-white/75">Answer honestly</span>
            </div>
            <p className="font-pixel-body text-xl sm:text-2xl text-white">
              {activeRealityCheck.question.question}
            </p>
            <div className="flex flex-col gap-2">
              {(activeRealityCheck.groundedFirst
                ? (['grounded', 'dodging'] as const)
                : (['dodging', 'grounded'] as const)
              ).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handleChooseRealityCheck(choice)}
                  className="pixel-btn-secondary w-full px-3 py-2 text-left font-pixel-body text-xl text-white"
                >
                  {choice === 'grounded'
                    ? activeRealityCheck.question.groundedAnswer
                    : activeRealityCheck.question.dodgingAnswer}
                </button>
              ))}
            </div>
          </section>
        )}

        <footer className="shrink-0 flex flex-col gap-2">
          {validationError && (
            <p role="alert" className="font-pixel-body text-xl text-[#fc036b]">
              {validationError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label htmlFor="sign-input" className="sr-only">
              Crush sign
            </label>
            <input
              ref={inputRef}
              id="sign-input"
              type="text"
              value={inputValue}
              onChange={(event) => {
                setInputValue(event.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              maxLength={GAME_CONFIG.maxSignLength}
              disabled={
                isAnalyzing || gameState.status !== 'playing' || Boolean(activeRealityCheck)
              }
              placeholder={APP_COPY.inputPlaceholder}
              autoComplete="off"
              className="flex-1 min-h-[44px] bg-black text-white pixel-border-pink px-3 py-2 font-pixel-body text-xl sm:text-2xl placeholder:text-white/50"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={
                  isAnalyzing || gameState.status !== 'playing' || Boolean(activeRealityCheck)
                }
                className="pixel-btn-primary flex-1 px-4 py-2 font-pixel-heading text-[10px] sm:text-xs uppercase"
              >
                {APP_COPY.sendButton}
              </button>

              {canUseRealityCheck(gameState) && (
                <button
                  type="button"
                  onClick={handleOpenRealityCheck}
                  disabled={!realityCheckAllowed}
                  className="pixel-btn-secondary flex-1 px-3 py-2 font-pixel-heading text-[10px] sm:text-xs uppercase"
                >
                  {APP_COPY.realityCheckButton} ({realityChecksRemaining})
                </button>
              )}

              {canLockResult(gameState) && (
                <button
                  type="button"
                  onClick={onLockResult}
                  disabled={!lockAllowed}
                  className="pixel-btn-secondary flex-1 px-3 py-2 font-pixel-heading text-[10px] sm:text-xs uppercase"
                >
                  {APP_COPY.lockResultButton}
                </button>
              )}
            </div>
          </form>
        </footer>
      </motion.div>
    </div>
  );
}
