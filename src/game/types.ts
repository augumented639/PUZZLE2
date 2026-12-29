export type Direction = 'up' | 'right' | 'down' | 'left';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type GameMode = 'campaign' | 'daily' | 'practice';

export type GameScreen = 'title' | 'playing' | 'levels' | 'daily' | 'settings' | 'howto';

export type PlayStatus = 'playing' | 'paused' | 'victory' | 'gameover';

export interface Cell {
  row: number;
  col: number;
}

export interface ArrowTile {
  id: string;
  dir: Direction;
  /** Ordered cells occupied by this arrow (length 1 or 2). */
  cells: Cell[];
  /** Visual length (1 or 2). */
  length: number;
}

export interface WallTile {
  id: string;
  row: number;
  col: number;
}

export interface PuzzleBoard {
  rows: number;
  cols: number;
  arrows: ArrowTile[];
  walls: WallTile[];
}

export interface BlockerInfo {
  type: 'arrow' | 'wall';
  id: string;
  row: number;
  col: number;
}

export interface LevelDefinition {
  id: number;
  title: string;
  difficulty: Difficulty;
  size: number;
  parMoves: number;
  parTimeSec: number;
  maxMistakes: number;
  seed: number;
  board: PuzzleBoard;
  isDaily?: boolean;
  dailyDate?: string;
}

export interface MoveResult {
  success: boolean;
  removedArrow?: ArrowTile;
  blocker?: BlockerInfo;
  nextBoard: PuzzleBoard;
  cleared: boolean;
}

export interface LevelRecord {
  stars: number;
  bestTimeSec: number;
  bestMoves: number;
  completedAt: string;
}

export interface GameSettings {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  musicEnabled: boolean;
  relaxedMode: boolean;
  showPathPreview: boolean;
  reducedMotion: boolean;
}

export interface PlayerProgress {
  highestUnlockedLevel: number;
  levels: Record<number, LevelRecord>;
  currentStreak: number;
  bestStreak: number;
  dailyStreak: number;
  lastDailyDate: string | null;
  completedDailyDates: string[];
  totalArrowsCleared: number;
  totalLevelsWon: number;
}

export interface RunSummary {
  levelId: number;
  title: string;
  difficulty: Difficulty;
  mode: GameMode;
  moves: number;
  mistakes: number;
  hintsUsed: number;
  timeSec: number;
  stars: number;
  streak: number;
  isNewBest: boolean;
  arrowsRemaining: number;
  totalArrows: number;
}
