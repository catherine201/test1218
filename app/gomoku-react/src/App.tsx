import { useEffect, useMemo, useState } from "react";
import {
  BOARD_SIZE,
  type Board,
  type Player,
  type WinResult,
  checkWin,
  createBoard,
  findBestMove,
} from "./game";

type Mode = "pvp" | "ai";

type GameState = {
  board: Board;
  current: Player;
  win: WinResult;
  moves: [number, number][];
};

const STAR_POINTS: ReadonlyArray<readonly [number, number]> = [
  [7, 7],
  [3, 3],
  [3, 11],
  [11, 3],
  [11, 11],
];

function initialState(): GameState {
  return { board: createBoard(), current: 1, win: null, moves: [] };
}

export default function App() {
  const [mode, setMode] = useState<Mode>("pvp");
  const [state, setState] = useState<GameState>(initialState);
  const [thinking, setThinking] = useState(false);

  const gameOver =
    state.win !== null || state.moves.length === BOARD_SIZE * BOARD_SIZE;

  const reset = (nextMode: Mode) => {
    setMode(nextMode);
    setState(initialState());
    setThinking(false);
  };

  const applyMove = (x: number, y: number) => {
    setState((s) => {
      if (s.win || s.board[x][y] !== 0) return s;
      const board = s.board.map((row) => row.slice());
      const player = s.current;
      board[x][y] = player;
      const win = checkWin(board, x, y);
      return {
        board,
        current: win ? player : player === 1 ? 2 : 1,
        win,
        moves: [...s.moves, [x, y]],
      };
    });
  };

  const handleClick = (x: number, y: number) => {
    if (gameOver || state.board[x][y] !== 0) return;
    if (mode === "ai" && state.current === 2) return;
    applyMove(x, y);
  };

  // 人机模式：轮到 AI(白棋) 时延迟落子
  useEffect(() => {
    if (mode !== "ai" || state.current !== 2 || state.win) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      setThinking(false);
      const move = findBestMove(state.board, 2);
      if (move) applyMove(move[0], move[1]);
    }, 400);
    return () => {
      window.clearTimeout(timer);
      setThinking(false);
    };
  }, [mode, state]);

  const undo = () => {
    if (state.moves.length === 0) return;
    let n = 1;
    if (mode === "ai") {
      // 撤销后必须轮到玩家（黑棋）
      while (state.moves.length - n > 0 && (state.moves.length - n) % 2 !== 0) n++;
    }
    setState((s) => {
      const moves = s.moves.slice(0, s.moves.length - n);
      const board = createBoard();
      moves.forEach(([x, y], i) => {
        board[x][y] = i % 2 === 0 ? 1 : 2;
      });
      return {
        board,
        current: moves.length % 2 === 0 ? 1 : 2,
        win: null,
        moves,
      };
    });
    setThinking(false);
  };

  const statusText = (() => {
    if (state.win) return `${state.win.player === 1 ? "黑棋" : "白棋"}获胜！`;
    if (state.moves.length === BOARD_SIZE * BOARD_SIZE) return "平局！棋盘已满";
    if (thinking) return "AI 思考中…";
    return `轮到${state.current === 1 ? "黑棋" : "白棋"}落子`;
  })();

  const winCells = useMemo(() => {
    const set = new Set<string>();
    state.win?.cells.forEach(([x, y]) => set.add(`${x},${y}`));
    return set;
  }, [state.win]);

  const lastMove = state.moves[state.moves.length - 1];

  return (
    <div className="app">
      <header className="header">
        <h1>五子棋对弈</h1>
        <p className="subtitle">React + TypeScript · 15×15 棋盘 · 五连即胜</p>
      </header>

      <div className="toolbar">
        <div className="mode-switch">
          <button
            className={mode === "pvp" ? "active" : ""}
            onClick={() => reset("pvp")}
          >
            双人对弈
          </button>
          <button
            className={mode === "ai" ? "active" : ""}
            onClick={() => reset("ai")}
          >
            人机对弈
          </button>
        </div>
        <div className="actions">
          <button onClick={undo} disabled={state.moves.length === 0}>
            悔棋
          </button>
          <button onClick={() => reset(mode)}>重新开始</button>
        </div>
      </div>

      <div className={`status ${state.win ? "status-win" : ""}`}>
        <span
          className={`turn-dot ${state.current === 1 ? "dot-black" : "dot-white"} ${
            gameOver ? "hidden" : ""
          }`}
        />
        <span>{statusText}</span>
      </div>

      <div className="board" role="grid" aria-label="五子棋棋盘">
        {state.board.map((row, x) =>
          row.map((cell, y) => {
            const isStar = STAR_POINTS.some(([sx, sy]) => sx === x && sy === y);
            const isWin = winCells.has(`${x},${y}`);
            const isLast = lastMove !== undefined && lastMove[0] === x && lastMove[1] === y;
            return (
              <div
                key={`${x}-${y}`}
                className="cell"
                role="gridcell"
                aria-label={`第${x + 1}行第${y + 1}列`}
                onClick={() => handleClick(x, y)}
              >
                {isStar && <span className="star" />}
                {cell !== 0 && (
                  <span
                    className={`stone ${cell === 1 ? "black" : "white"} ${
                      isWin ? "win" : ""
                    } ${isLast ? "last" : ""}`}
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      <aside className="history">
        <h2>落子记录（共 {state.moves.length} 手）</h2>
        {state.moves.length === 0 ? (
          <p className="empty">暂无落子，点击棋盘开始对弈</p>
        ) : (
          <ol className="move-list">
            {state.moves.map((m, i) => (
              <li key={i} className={i % 2 === 0 ? "mv-black" : "mv-white"}>
                {i + 1}. {i % 2 === 0 ? "黑" : "白"} ({m[0] + 1},{m[1] + 1})
              </li>
            ))}
          </ol>
        )}
      </aside>

      <footer className="footer">
        {mode === "ai" ? "人机模式：执黑先行，AI 执白" : "双人模式：黑棋先行，轮流落子"}
      </footer>
    </div>
  );
}
