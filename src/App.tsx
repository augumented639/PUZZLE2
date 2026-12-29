import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  cloneBoard,
  computeStars,
  getArrowBounds,
  pickHintArrowId,
} from './game/engine';
import {
  TOTAL_LEVELS,
  createRandomPracticeLevel,
  getDailyChallenge,
  getLevel,
} from './game/levels';
import { getTodayKey } from './game/rng';
import { soundEngine } from './game/sound';
import {
  clearProgress,
  loadProgress,
  loadSettings,
  recordCampaignWin,
  recordDailyWin,
  recordLoss,
  saveProgress,
  saveSettings,
} from './game/storage';
import type {
  ArrowTile,
  Difficulty,
  GameMode,
  GameScreen,
  GameSettings,
  LevelDefinition,
  PlayStatus,
  PlayerProgress,
  PuzzleBoard,
  RunSummary,
} from './game/types';
import type { ExitingArrow, ParticleDot } from './components/ArrowBoard';
import { DailyChallengeView } from './components/DailyChallengeView';
import { GameplayView } from './components/GameplayView';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LevelSelectView } from './components/LevelSelectView';
import { SettingsModal } from './components/SettingsModal';
import { GameOverModal, PauseModal, VictoryModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';

const DIR_HEX = {
  up: '#2563EB',
  right: '#059669',
  down: '#D97706',
  left: '#E11D48',
};

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<GameScreen>('title');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showHowToModal, setShowHowToModal] = useState(false);

  // Active gameplay state
  const [mode, setMode] = useState<GameMode>('campaign');
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(() => getLevel(1));
  const [board, setBoard] = useState<PuzzleBoard>(() => cloneBoard(getLevel(1).board));
  const [history, setHistory] = useState<Array<{ board: PuzzleBoard; arrowId: string }>>([]);
  const [playStatus, setPlayStatus] = useState<PlayStatus>('playing');
  const [moves, setMoves] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [timeSec, setTimeSec] = useState(0);
  const [combo, setCombo] = useState(0);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  // Transient animation state
  const [exitingArrows, setExitingArrows] = useState<ExitingArrow[]>([]);
  const [bumpedArrowId, setBumpedArrowId] = useState<string | null>(null);
  const [blockerFlashId, setBlockerFlashId] = useState<string | null>(null);
  const [hintArrowId, setHintArrowId] = useState<string | null>(null);
  const [undoArrowId, setUndoArrowId] = useState<string | null>(null);
  const [particles, setParticles] = useState<ParticleDot[]>([]);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);

  const feedbackTimerRef = useRef<number | null>(null);
  const bumpTimerRef = useRef<number | null>(null);
  const todayKey = useMemo(() => getTodayKey(), []);
  const dailyLevel = useMemo(() => getDailyChallenge(todayKey), [todayKey]);
  const dailyCompleted = progress.completedDailyDates.includes(todayKey);

  // Sync theme class & meta theme-color on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', settings.theme === 'dark' ? '#0D131E' : '#F4F1EA');
    }
    saveSettings(settings);
  }, [settings]);

  // Sync sound engine preferences
  useEffect(() => {
    soundEngine.setSoundEnabled(settings.soundEnabled);
    soundEngine.setMusicEnabled(settings.musicEnabled);
  }, [settings.soundEnabled, settings.musicEnabled]);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    if (screen === 'playing') {
      if (playStatus === 'victory' || playStatus === 'gameover') {
        document.body.dataset.state = 'gameover';
      } else if (playStatus === 'paused') {
        document.body.dataset.state = 'paused';
      } else {
        document.body.dataset.state = 'playing';
      }
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen, playStatus]);

  // Elapsed timer during active play
  useEffect(() => {
    if (screen !== 'playing' || playStatus !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeSec((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, playStatus]);

  const showTempFeedback = useCallback((msg: string, ms = 1800) => {
    setFeedbackText(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackText(null);
    }, ms);
  }, []);

  const spawnExitParticles = useCallback((arrow: ArrowTile, cols: number, rows: number) => {
    const bounds = getArrowBounds(arrow);
    const cx = ((bounds.minCol + bounds.colSpan / 2) / cols) * 100;
    const cy = ((bounds.minRow + bounds.rowSpan / 2) / rows) * 100;
    const color = DIR_HEX[arrow.dir];
    const burst: ParticleDot[] = Array.from({ length: 8 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 28 + Math.random() * 44;
      return {
        id: Date.now() + i + Math.random(),
        xPct: cx,
        yPct: cy,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        rot: (Math.random() - 0.5) * 260,
        color,
      };
    });
    setParticles((prev) => [...prev, ...burst]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !burst.some((b) => b.id === p.id)));
    }, 640);
  }, []);

  const launchLevel = useCallback((lvl: LevelDefinition, nextMode: GameMode) => {
    setMode(nextMode);
    setActiveLevel(lvl);
    setBoard(cloneBoard(lvl.board));
    setHistory([]);
    setMoves(0);
    setMistakes(0);
    setHintsUsed(0);
    setTimeSec(0);
    setCombo(0);
    setExitingArrows([]);
    setBumpedArrowId(null);
    setBlockerFlashId(null);
    setHintArrowId(null);
    setUndoArrowId(null);
    setParticles([]);
    setFeedbackText(null);
    setRunSummary(null);
    setPlayStatus('playing');
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handlePlayContinue = useCallback(() => {
    const nextId = Math.min(progress.highestUnlockedLevel, TOTAL_LEVELS);
    launchLevel(getLevel(nextId), 'campaign');
  }, [progress.highestUnlockedLevel, launchLevel]);

  const handleStartCampaignLevel = useCallback(
    (levelId: number) => {
      soundEngine.unlock();
      soundEngine.playClick();
      launchLevel(getLevel(levelId), 'campaign');
    },
    [launchLevel]
  );

  const handleStartDaily = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    launchLevel(dailyLevel, 'daily');
  }, [dailyLevel, launchLevel]);

  const handleStartPractice = useCallback(
    (diff: Difficulty) => {
      soundEngine.unlock();
      soundEngine.playClick();
      launchLevel(createRandomPracticeLevel(diff), 'practice');
    },
    [launchLevel]
  );

  // Support ?autostart=1 for automated testing
  const autostartDone = useRef(false);
  useEffect(() => {
    if (autostartDone.current) return;
    autostartDone.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        launchLevel(getLevel(1), 'campaign');
      }
    } catch {
      // Ignore
    }
  }, [launchLevel]);

  const handleArrowClick = useCallback(
    (arrowId: string) => {
      if (screen !== 'playing' || playStatus !== 'playing') return;
      soundEngine.unlock();

      const res = applyMove(board, arrowId);
      if (!res.success) {
        if (!res.blocker) return;
        soundEngine.playBlocked();
        setCombo(0);
        setBumpedArrowId(arrowId);
        setBlockerFlashId(res.blocker.id);
        if (bumpTimerRef.current !== null) window.clearTimeout(bumpTimerRef.current);
        bumpTimerRef.current = window.setTimeout(() => {
          setBumpedArrowId(null);
          setBlockerFlashId(null);
        }, 380);

        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        showTempFeedback(
          res.blocker.type === 'wall'
            ? 'Blocked by a stone wall'
            : 'Path blocked — clear the arrow ahead first'
        );

        if (!settings.relaxedMode && nextMistakes >= activeLevel.maxMistakes) {
          soundEngine.playGameOver();
          const nextProg = recordLoss(progress);
          setProgress(nextProg);
          saveProgress(nextProg);
          setRunSummary({
            levelId: activeLevel.id,
            title: activeLevel.title,
            difficulty: activeLevel.difficulty,
            mode,
            moves,
            mistakes: nextMistakes,
            hintsUsed,
            timeSec,
            stars: 0,
            streak: 0,
            isNewBest: false,
            arrowsRemaining: board.arrows.length,
            totalArrows: activeLevel.board.arrows.length,
          });
          window.setTimeout(() => {
            setPlayStatus('gameover');
          }, 260);
        }
        return;
      }

      const removed = res.removedArrow!;
      const nextCombo = combo + 1;
      const nextMoves = moves + 1;
      soundEngine.playArrowExit(combo);
      setCombo(nextCombo);
      setMoves(nextMoves);
      setHintArrowId(null);
      setHistory((prev) => [...prev, { board: cloneBoard(board), arrowId: removed.id }]);
      setExitingArrows((prev) => [...prev, { arrow: removed, startedAt: Date.now() }]);
      setBoard(res.nextBoard);
      spawnExitParticles(removed, board.cols, board.rows);

      window.setTimeout(() => {
        setExitingArrows((prev) => prev.filter((item) => item.arrow.id !== removed.id));
      }, 310);

      if (res.cleared) {
        soundEngine.playVictory();
        const stars = computeStars({
          mistakes,
          hintsUsed,
          timeSec,
          parTimeSec: activeLevel.parTimeSec,
        });

        let updatedProgress = progress;
        let isNewBest = false;
        if (mode === 'campaign') {
          const out = recordCampaignWin(progress, {
            levelId: activeLevel.id,
            stars,
            timeSec,
            moves: nextMoves,
            arrowsCleared: activeLevel.board.arrows.length,
            totalLevels: TOTAL_LEVELS,
          });
          updatedProgress = out.next;
          isNewBest = out.isNewBest;
        } else if (mode === 'daily' && activeLevel.dailyDate) {
          updatedProgress = recordDailyWin(progress, {
            dateKey: activeLevel.dailyDate,
            arrowsCleared: activeLevel.board.arrows.length,
          });
        } else {
          updatedProgress = {
            ...progress,
            currentStreak: progress.currentStreak + 1,
            bestStreak: Math.max(progress.bestStreak, progress.currentStreak + 1),
            totalArrowsCleared: progress.totalArrowsCleared + activeLevel.board.arrows.length,
            totalLevelsWon: progress.totalLevelsWon + 1,
          };
        }

        setProgress(updatedProgress);
        saveProgress(updatedProgress);
        setRunSummary({
          levelId: activeLevel.id,
          title: activeLevel.title,
          difficulty: activeLevel.difficulty,
          mode,
          moves: nextMoves,
          mistakes,
          hintsUsed,
          timeSec,
          stars,
          streak: updatedProgress.currentStreak,
          isNewBest,
          arrowsRemaining: 0,
          totalArrows: activeLevel.board.arrows.length,
        });

        window.setTimeout(() => {
          setPlayStatus('victory');
        }, 320);
      }
    },
    [
      screen,
      playStatus,
      board,
      mistakes,
      settings.relaxedMode,
      activeLevel,
      progress,
      mode,
      moves,
      hintsUsed,
      timeSec,
      combo,
      showTempFeedback,
      spawnExitParticles,
    ]
  );

  const handleUndo = useCallback(() => {
    if (screen !== 'playing' || playStatus !== 'playing' || history.length === 0) return;
    soundEngine.playUndo();
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setBoard(last.board);
    setMoves((m) => Math.max(0, m - 1));
    setHintArrowId(null);
    setUndoArrowId(last.arrowId);
    window.setTimeout(() => {
      setUndoArrowId((curr) => (curr === last.arrowId ? null : curr));
    }, 220);
  }, [screen, playStatus, history]);

  const handleHint = useCallback(() => {
    if (screen !== 'playing' || playStatus !== 'playing') return;
    const hintId = pickHintArrowId(board);
    if (!hintId) return;
    soundEngine.playHint();
    setHintArrowId(hintId);
    setHintsUsed((h) => h + 1);
    showTempFeedback('Highlighted arrow has a clear exit', 2400);
  }, [screen, playStatus, board, showTempFeedback]);

  const handleRestart = useCallback(() => {
    soundEngine.playClick();
    launchLevel(activeLevel, mode);
  }, [activeLevel, mode, launchLevel]);

  const handleNextAfterVictory = useCallback(() => {
    soundEngine.playClick();
    if (mode === 'campaign' && activeLevel.id < TOTAL_LEVELS) {
      launchLevel(getLevel(activeLevel.id + 1), 'campaign');
    } else if (mode === 'practice') {
      launchLevel(createRandomPracticeLevel(activeLevel.difficulty), 'practice');
    } else if (mode === 'daily') {
      const nextId = Math.min(progress.highestUnlockedLevel, TOTAL_LEVELS);
      launchLevel(getLevel(nextId), 'campaign');
    } else {
      setScreen('levels');
    }
  }, [mode, activeLevel, progress.highestUnlockedLevel, launchLevel]);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = clearProgress();
    setProgress(fresh);
    soundEngine.playClick();
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (showSettingsModal || showHowToModal) {
        if (key === 'escape') {
          setShowSettingsModal(false);
          setShowHowToModal(false);
        }
        return;
      }

      if (screen === 'title' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playClick();
        handlePlayContinue();
        return;
      }

      if (screen !== 'playing') {
        if (key === 'escape' && screen !== 'title') {
          setScreen('title');
        }
        return;
      }

      if (key === 'escape' || key === 'p') {
        e.preventDefault();
        if (playStatus === 'playing') {
          soundEngine.playClick();
          setPlayStatus('paused');
        } else if (playStatus === 'paused') {
          soundEngine.playClick();
          setPlayStatus('playing');
        }
      } else if (key === 'z' && playStatus === 'playing') {
        e.preventDefault();
        handleUndo();
      } else if (key === 'h' && playStatus === 'playing') {
        e.preventDefault();
        handleHint();
      } else if (key === 'r' && (playStatus === 'playing' || playStatus === 'paused')) {
        e.preventDefault();
        handleRestart();
      } else if (key === 'm') {
        e.preventDefault();
        handleToggleSound();
      } else if ((key === 'enter' || key === ' ') && playStatus === 'victory') {
        e.preventDefault();
        handleNextAfterVictory();
      } else if ((key === 'enter' || key === ' ') && playStatus === 'gameover') {
        e.preventDefault();
        handleRestart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    playStatus,
    showSettingsModal,
    showHowToModal,
    handlePlayContinue,
    handleUndo,
    handleHint,
    handleRestart,
    handleToggleSound,
    handleNextAfterVictory,
  ]);

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          progress={progress}
          dailyCompleted={dailyCompleted}
          onPlay={handlePlayContinue}
          onOpenDaily={() => setScreen('daily')}
          onOpenLevels={() => setScreen('levels')}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenHowTo={() => setShowHowToModal(true)}
        />
      )}

      {screen === 'levels' && (
        <LevelSelectView
          progress={progress}
          onSelectLevel={handleStartCampaignLevel}
          onStartRandom={handleStartPractice}
          onBack={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'daily' && (
        <DailyChallengeView
          dailyLevel={dailyLevel}
          progress={progress}
          onPlayDaily={handleStartDaily}
          onBack={() => {
            soundEngine.playClick();
            setScreen('title');
          }}
        />
      )}

      {screen === 'playing' && (
        <>
          <GameplayView
            level={activeLevel}
            board={board}
            status={playStatus}
            moves={moves}
            mistakes={mistakes}
            timeSec={timeSec}
            canUndo={history.length > 0}
            soundEnabled={settings.soundEnabled}
            relaxedMode={settings.relaxedMode}
            showPathPreview={settings.showPathPreview}
            isPractice={mode === 'practice'}
            exitingArrows={exitingArrows}
            bumpedArrowId={bumpedArrowId}
            blockerFlashId={blockerFlashId}
            hintArrowId={hintArrowId}
            undoArrowId={undoArrowId}
            particles={particles}
            feedbackText={feedbackText}
            onArrowClick={handleArrowClick}
            onUndo={handleUndo}
            onHint={handleHint}
            onRestart={handleRestart}
            onNewPractice={() => handleStartPractice(activeLevel.difficulty)}
            onToggleSound={handleToggleSound}
            onPause={() => {
              soundEngine.playClick();
              setPlayStatus('paused');
            }}
            onHome={() => {
              soundEngine.playClick();
              setScreen('title');
            }}
          />

          {playStatus === 'paused' && (
            <PauseModal
              levelTitle={activeLevel.title}
              timeSec={timeSec}
              moves={moves}
              onResume={() => {
                soundEngine.playClick();
                setPlayStatus('playing');
              }}
              onRestart={handleRestart}
              onHome={() => {
                soundEngine.playClick();
                setScreen('title');
              }}
            />
          )}

          {playStatus === 'victory' && runSummary && (
            <VictoryModal
              summary={runSummary}
              onNext={handleNextAfterVictory}
              onReplay={handleRestart}
              onHome={() => {
                soundEngine.playClick();
                setScreen('title');
              }}
            />
          )}

          {playStatus === 'gameover' && runSummary && (
            <GameOverModal
              summary={runSummary}
              onRetry={handleRestart}
              onSwitchRelaxed={() => {
                handleUpdateSettings({ relaxedMode: true });
                setPlayStatus('playing');
                showTempFeedback('Relaxed Mode enabled — continue freely', 2200);
              }}
              onHome={() => {
                soundEngine.playClick();
                setScreen('title');
              }}
            />
          )}
        </>
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdate={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundEngine.playClick();
            setShowSettingsModal(false);
          }}
        />
      )}

      {showHowToModal && (
        <HowToPlayModal
          onClose={() => {
            soundEngine.playClick();
            setShowHowToModal(false);
          }}
          onStartPlaying={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setShowHowToModal(false);
            if (screen === 'title') {
              handlePlayContinue();
            }
          }}
        />
      )}
    </>
  );
}
