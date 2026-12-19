import { useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { ResultScreen } from './components/ResultScreen';
import { GAME_CONFIG } from './config/gameConfig';
import type { RealityCheckQuestion } from './data/realityChecks';
import {
  applyRealityCheckResult,
  applySignResult,
  createInitialGameState,
  lockGameResult,
  type GameState,
  type RealityCheckChoice,
} from './logic/gameEngine';
import { analyzeSign } from './services/analyzeClient';

type Screen = 'home' | 'game' | 'result';

function readInitialMutePreference(): boolean {
  try {
    return window.localStorage.getItem(GAME_CONFIG.muteStorageKey) === 'true';
  } catch {
    return false;
  }
}

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [prefilledSign, setPrefilledSign] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [muted, setMuted] = useState<boolean>(readInitialMutePreference);
  const abortRef = useRef<AbortController | null>(null);
  const entryCounterRef = useRef(0);
  const prevScreenRef = useRef<Screen>('home');
  const lastSoundedEntryIdRef = useRef<string | null>(null);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (screen === 'game' && gameState.status === 'finished') {
      setScreen('result');
    }
  }, [screen, gameState.status]);

  useEffect(() => {
    if (prevScreenRef.current !== 'result' && screen === 'result') {
      const hasScoreActivity =
        gameState.entries.some((entry) => !entry.isSafetyReply) ||
        gameState.feed.some((item) => item.kind === 'reality_check');
      if (hasScoreActivity) {
        if (gameState.score >= GAME_CONFIG.maxScore) {
          soundEngine.playMaxDeluluSiren();
        } else {
          soundEngine.playResultFanfare();
        }
      }
    }
    prevScreenRef.current = screen;
  }, [screen, gameState.score, gameState.entries, gameState.feed]);

  useEffect(() => {
    const latestEntry = gameState.entries[gameState.entries.length - 1];
    if (!latestEntry || latestEntry.id === lastSoundedEntryIdRef.current) {
      return;
    }
    lastSoundedEntryIdRef.current = latestEntry.id;

    if (latestEntry.isSafetyReply) {
      return;
    }

    if (gameState.status !== 'finished') {
      soundEngine.playMeterClimb();
      if (latestEntry.earnedBadges.length > 0) {
        soundEngine.playBadgeJingle();
      }
    }
  }, [gameState.entries, gameState.status]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleToggleMute = (): void => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next) {
        soundEngine.unlock();
        soundEngine.playBlip();
      }
      try {
        window.localStorage.setItem(GAME_CONFIG.muteStorageKey, String(next));
      } catch {
        // Ignore storage errors (e.g. private browsing restrictions).
      }
      return next;
    });
  };

  const startDiagnosis = (initialSign: string): void => {
    soundEngine.unlock();
    soundEngine.playBlip();
    abortRef.current?.abort();
    setGameState(createInitialGameState());
    setPrefilledSign(initialSign);
    setIsAnalyzing(false);
    lastSoundedEntryIdRef.current = null;
    setScreen('game');
  };

  const handleStart = (): void => {
    startDiagnosis('');
  };

  const handleStartWithDaily = (scenario: string): void => {
    startDiagnosis(scenario);
  };

  const handleSubmitSign = async (sign: string): Promise<void> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsAnalyzing(true);

    try {
      const response = await analyzeSign(sign, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      entryCounterRef.current += 1;
      const entryId = `sign-${entryCounterRef.current}`;

      setGameState((prev) => applySignResult(prev, sign, response, entryId));
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      throw error;
    } finally {
      if (abortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  const handleRealityCheck = (question: RealityCheckQuestion, choice: RealityCheckChoice): void => {
    soundEngine.unlock();
    soundEngine.playRealityCheck();
    entryCounterRef.current += 1;
    const checkId = `rc-${entryCounterRef.current}`;
    setGameState((prev) => applyRealityCheckResult(prev, question, choice, checkId));
  };

  const handleLockResult = (): void => {
    soundEngine.unlock();
    soundEngine.playBlip();
    abortRef.current?.abort();
    setIsAnalyzing(false);
    setGameState((prev) => lockGameResult(prev));
    setScreen('result');
  };

  if (screen === 'home') {
    return (
      <HomeScreen
        muted={muted}
        onToggleMute={handleToggleMute}
        onStart={handleStart}
        onStartWithDaily={handleStartWithDaily}
      />
    );
  }

  if (screen === 'result') {
    return (
      <ResultScreen
        gameState={gameState}
        muted={muted}
        onToggleMute={handleToggleMute}
        onPlayAgain={handleStart}
      />
    );
  }

  return (
    <GameScreen
      gameState={gameState}
      initialInput={prefilledSign}
      isAnalyzing={isAnalyzing}
      muted={muted}
      onToggleMute={handleToggleMute}
      onSubmitSign={handleSubmitSign}
      onRealityCheck={handleRealityCheck}
      onLockResult={handleLockResult}
    />
  );
}
