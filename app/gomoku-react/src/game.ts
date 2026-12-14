export type Player = 1 | 2;
export type Cell = 0 | 1 | 2;
export type Board = Cell[][];
export type Position = [number, number];

export const BOARD_SIZE = 15;

export function createBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () => Array<Cell>(BOARD_SIZE).fill(0));
}

export function other(p: Player): Player {
  return p === 1 ? 2 : 1;
}

export type WinResult = { player: Player; cells: Position[] } | null;

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

/** 检查落在 (x, y) 的棋子是否形成五连，返回获胜方与连线坐标 */
export function checkWin(board: Board, x: number, y: number): WinResult {
  const player = board[x][y];
  if (player === 0) return null;
  for (const [dx, dy] of DIRECTIONS) {
    const cells: Position[] = [[x, y]];
    for (const sign of [1, -1] as const) {
      let nx = x + dx * sign;
      let ny = y + dy * sign;
      while (inBounds(nx, ny) && board[nx][ny] === player) {
        cells.push([nx, ny]);
        nx += dx * sign;
        ny += dy * sign;
      }
    }
    if (cells.length >= 5) return { player, cells };
  }
  return null;
}

const WIN_SCORE = 100000;

function patternScore(count: number, openEnds: number): number {
  if (count >= 5) return WIN_SCORE;
  if (openEnds === 0) return 0;
  if (count === 4) return openEnds === 2 ? 10000 : 1000;
  if (count === 3) return openEnds === 2 ? 1000 : 100;
  if (count === 2) return openEnds === 2 ? 100 : 10;
  return openEnds === 2 ? 10 : 1;
}

/** 评估在空位 (x, y) 落 player 一子的进攻价值 */
function evaluatePoint(board: Board, x: number, y: number, player: Player): number {
  let total = 0;
  for (const [dx, dy] of DIRECTIONS) {
    let count = 1;
    let openEnds = 0;
    for (const sign of [1, -1] as const) {
      let nx = x + dx * sign;
      let ny = y + dy * sign;
      while (inBounds(nx, ny) && board[nx][ny] === player) {
        count++;
        nx += dx * sign;
        ny += dy * sign;
      }
      if (inBounds(nx, ny) && board[nx][ny] === 0) openEnds++;
    }
    total += patternScore(count, openEnds);
  }
  return total;
}

/** 简单启发式 AI：在已有棋子附近挑选进攻+防守综合评分最高的空位 */
export function findBestMove(board: Board, ai: Player): Position | null {
  const opponent = other(ai);
  const seen = new Set<string>();
  const candidates: Position[] = [];
  let hasStone = false;
  for (let x = 0; x < BOARD_SIZE; x++) {
    for (let y = 0; y < BOARD_SIZE; y++) {
      if (board[x][y] === 0) continue;
      hasStone = true;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const nx = x + dx;
          const ny = y + dy;
          const key = `${nx},${ny}`;
          if (inBounds(nx, ny) && board[nx][ny] === 0 && !seen.has(key)) {
            seen.add(key);
            candidates.push([nx, ny]);
          }
        }
      }
    }
  }
  if (!hasStone) return [7, 7];
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestScore = -Infinity;
  for (const [x, y] of candidates) {
    const attack = evaluatePoint(board, x, y, ai);
    const defend = evaluatePoint(board, x, y, opponent);
    let score = attack + defend * 0.9;
    if (attack >= WIN_SCORE) score = Infinity;
    else if (defend >= WIN_SCORE) score = WIN_SCORE * 10;
    if (score > bestScore) {
      bestScore = score;
      best = [x, y];
    }
  }
  return best;
}
