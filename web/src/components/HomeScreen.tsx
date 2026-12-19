import { APP_COPY } from '../config/gameConfig';
import { getDailyDelulu } from '../data/dailyDelulu';
import { PixelHeartIcon, PixelSparkleIcon, PixelSpeakerIcon } from './PixelIcons';

interface HomeScreenProps {
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onStart: () => void;
  readonly onStartWithDaily: (scenario: string) => void;
}

export function HomeScreen({ muted, onToggleMute, onStart, onStartWithDaily }: HomeScreenProps) {
  const dailyScenario = getDailyDelulu();

  return (
    <main className="min-h-dvh w-full bg-black text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[560px] flex flex-col gap-5">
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

        <section className="bg-black pixel-border-pink pixel-shadow-pink p-6 sm:p-8 flex flex-col items-center text-center gap-6">
          <div className="flex items-center gap-3">
            <PixelSparkleIcon className="w-6 h-6" />
            <PixelHeartIcon className="w-12 h-12" />
            <PixelSparkleIcon className="w-6 h-6" />
          </div>

          <div className="flex flex-col gap-4">
            <h1 className="font-pixel-heading text-xl sm:text-3xl text-[#fc036b] leading-relaxed">
              {APP_COPY.title}
            </h1>
            <p className="font-pixel-body text-2xl sm:text-3xl text-white">{APP_COPY.tagline}</p>
          </div>

          <div className="w-full border-t-4 border-[#fc036b]/40 pt-5 flex flex-col gap-4 items-center">
            <p className="font-pixel-body text-xl sm:text-2xl text-white/90">
              Drop up to 5 signs from your crush. We measure the delusion.
            </p>
            <button
              type="button"
              onClick={onStart}
              className="pixel-btn-primary w-full sm:w-auto px-8 py-3 font-pixel-heading text-xs sm:text-sm uppercase"
            >
              {APP_COPY.startButton}
            </button>
          </div>
        </section>

        <section aria-label="Today's Daily Delulu" className="w-full">
          <button
            type="button"
            onClick={() => onStartWithDaily(dailyScenario)}
            className="pixel-btn-secondary w-full p-4 text-left flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="font-pixel-heading text-[10px] sm:text-xs text-[#fc036b] uppercase">
                TODAY&apos;S DAILY DELULU
              </span>
              <span className="font-pixel-heading text-[10px] text-white/80 uppercase whitespace-nowrap shrink-0">
                TAP TO USE →
              </span>
            </div>
            <p className="font-pixel-body text-xl sm:text-2xl text-white">
              &ldquo;{dailyScenario}&rdquo;
            </p>
          </button>
        </section>
      </div>
    </main>
  );
}
