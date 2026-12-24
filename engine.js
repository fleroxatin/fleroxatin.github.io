// Local chess analysis. Scores inside the search are relative to the side
// to move. Only the public results use White's perspective.
(() => {
  'use strict';

  const R = globalThis.Rules;
  const MATE = 30000, WON = 29000, INF = 32000;
  const value = { p: 100, n: 320, b: 335, r: 505, q: 940, k: 10000 };
  const endValue = { p: 118, n: 305, b: 330, r: 530, q: 945, k: 10000 };
  const weight = { p: 0, n: 1, b: 1, r: 2, q: 4, k: 0 };
  const pieces = Object.create(null);

  // Build mirrored positional tables once. Row zero is the piece's home
  // rank here, regardless of which way the board is displayed.
  for (const p of 'pnbrqkPNBRQK') {
    const type = p.toLowerCase(), sign = p === type ? -1 : 1;
    const mid = new Int16Array(64), end = new Int16Array(64);
    for (let i = 0; i < 64; i++) {
      const file = i & 7, row = sign === 1 ? 7 - (i >> 3) : i >> 3;
      const dx = Math.abs(file - 3.5), dy = Math.abs(row - 3.5);
      const center = 7 - dx - dy, square = dx * dx + dy * dy;
      let m = 0, e = 0;
      switch (type) {
        case 'p':
          m = [0, 0, 3, 9, 14, 27, 55, 0][row] +
            (dx < 1 && row < 5 ? [0, -10, 8, 23, 19][row] : 0) +
            (dx === 1.5 && row === 3 ? 8 : 0);
          e = [0, 0, 4, 10, 20, 37, 64, 0][row] + center;
          break;
        case 'n':
          m = 24 - 2.8 * square - (row === 0 ? 11 : 0) - (dx === 3.5 ? 9 : 0);
          e = 21 - 2.5 * square;
          break;
        case 'b':
          m = 2 * center - (row === 0 ? 14 : 0) + (dx === dy ? 6 : 0);
          e = 3 * center;
          break;
        case 'r':
          m = (row === 6 ? 19 : 0) + (dx < 1 ? 5 : 0) - (row === 1 ? 5 : 0);
          e = (row === 6 ? 21 : 0) + center;
          break;
        case 'q':
          m = center - (row > 1 ? 9 : 0);
          e = 3 * center;
          break;
        case 'k':
          m = (row === 0 && (file === 6 || file === 2) ? 37 : 0) -
            12 * Math.min(row, 4) - (row > 0 ? center * 3 : 0);
          e = 8 * center - square;
          break;
      }
      mid[i] = sign * (value[type] + Math.round(m));
      end[i] = sign * (endValue[type] + Math.round(e));
    }
    pieces[p] = { type, sign, mid, end, phase: weight[type],
      // A king capture is safe by definition and should be tried early.
      value: type === 'k' ? 0 : value[type] };
  }

  // Shared scratch space is used only during a single static evaluation.
  const white = new Uint8Array(10), black = new Uint8Array(10);
  const pawns = new Uint8Array(32), rooks = new Uint8Array(64);
  const passed = [0, 3, 7, 13, 25, 54, 98, 0];
  function evaluate(s) {
    const b = s.board;
    let mg = 0, eg = 0, phase = 0, np = 0, nr = 0, wb = 0, bb = 0;
    white.fill(0);
    black.fill(0);
    for (let i = 0; i < 64; i++) {
      if (!b[i]) continue;
      const p = pieces[b[i]];
      mg += p.mid[i];
      eg += p.end[i];
      phase += p.phase;
      if (p.type === 'p') {
        const f = (i & 7) + 1, files = p.sign === 1 ? white : black;
        if (files[f]) {
          mg -= 13 * p.sign;
          eg -= 19 * p.sign;
        }
        files[f] |= 1 << (i >> 3);
        pawns[np++] = i;
      } else if (p.type === 'r') rooks[nr++] = i;
      else if (p.type === 'b') p.sign === 1 ? wb++ : bb++;
    }

    const pair = +(wb >= 2) - +(bb >= 2);
    mg += 26 * pair;
    eg += 37 * pair;
    for (let j = 0; j < np; j++) {
      const i = pawns[j], f = (i & 7) + 1, row = i >> 3;
      const sign = b[i] === 'P' ? 1 : -1;
      const mine = sign === 1 ? white : black, other = sign === 1 ? black : white;
      const near = mine[f - 1] | mine[f + 1];
      const ahead = sign === 1 ? (1 << row) - 1 : 256 - (2 << row);
      if (!near) {
        mg -= 11 * sign;
        eg -= 9 * sign;
      } else if (near & (1 << (row + sign))) {
        mg += 7 * sign;
        eg += 10 * sign;
      }
      if (!((other[f - 1] | other[f] | other[f + 1] | mine[f]) & ahead)) {
        const bonus = passed[sign === 1 ? 7 - row : row];
        mg += Math.floor(bonus / 2) * sign;
        eg += bonus * sign;
      }
    }
    for (let j = 0; j < nr; j++) {
      const i = rooks[j], f = (i & 7) + 1, sign = b[i] === 'R' ? 1 : -1;
      const mine = sign === 1 ? white : black;
      if (!mine[f]) {
        mg += (white[f] || black[f] ? 11 : 21) * sign;
        eg += 7 * sign;
      }
    }
    if (phase > 8) {
      // Value a pawn shield and the option of castling in crowded positions.
      const wk = (s.wk & 7) + 1, bk = (s.bk & 7) + 1;
      for (let j = -1; j <= 1; j++) {
        if (s.wk >= 48 && (white[wk + j] & 64)) mg += 7;
        if (s.bk < 16 && (black[bk + j] & 2)) mg -= 7;
      }
      mg += 10 * (+(!!(s.castle & 3)) - +(!!(s.castle & 12)));
    }
    if (!np && Math.abs(eg) > 400) {
      // With a bare king to hunt, bring the winning king closer.
      const distance = Math.abs((s.wk >> 3) - (s.bk >> 3)) +
        Math.abs((s.wk & 7) - (s.bk & 7));
      eg += Math.sign(eg) * (14 - distance) * 7;
    }
    phase = Math.min(24, phase);
    const score = Math.round((mg * phase + eg * (24 - phase)) / 24);
    // Even a composed board full of queens must rank below a proven mate.
    const relative = (s.turn === 'w' ? score : -score) + 7;
    return Math.max(1 - WON, Math.min(WON - 1, relative));
  }

  const id = m => (m.from << 6) + m.to;
  function order(moves, preferred, killers, history) {
    for (const m of moves) {
      const code = id(m);
      m.priority = code === preferred ? 500000 :
        m.promotion || m.capture ? 200000 + (m.promotion ? value[m.promotion] * 16 : 0) +
          (m.capture ? pieces[m.capture].value * 16 : 0) - pieces[m.piece].value :
          code === killers[0] ? 100000 : code === killers[1] ? 90000 : history[code];
    }
    return moves.sort((a, b) => b.priority - a.priority);
  }

  // Correct mate scores when a transposition moves to a different ply.
  const shiftMate = (score, n) => Math.abs(score) > WON ? score + Math.sign(score) * n : score;
  const expired = Symbol('time budget');
  const now = () => performance.now();

  function search(state, { ms = 450, maxDepth = 6, history = [] } = {}) {
    const stop = now() + Math.max(1, ms);
    const table = new Map(), counts = new Map();
    const killers = Array.from({ length: 80 }, () => [-1, -1]);
    const quiet = [new Int32Array(4096), new Int32Array(4096)];
    let nodes = 0;
    for (const key of history) counts.set(key, (counts.get(key) || 0) + 1);

    function draw(s, key) {
      return s.halfmove >= 100 || R.insufficient(s) || counts.get(key) >= 2;
    }

    function visit(s, depth, alpha, beta, ply) {
      if ((++nodes & 127) === 0 && now() >= stop) throw expired;
      const check = R.inCheck(s);
      const key = depth > 0 || s.halfmove >= 4 ? R.key(s) : null;
      const repeated = counts.get(key) || 0;
      if (draw(s, key)) return check && !R.legal(s).length ? ply - MATE : 0;

      // In quiescence there is no standing pat in check. All evasions,
      // including blocks and quiet king steps, remain in the search.
      const q = depth <= 0;
      let best = -INF, bestMove = -1, moves;
      const startAlpha = alpha;
      const cacheKey = !q ? key + ' ' + s.halfmove + ' ' + repeated : null;
      const entry = q ? null : table.get(cacheKey);
      if (entry && entry.depth >= depth) {
        const v = shiftMate(entry.score, -ply);
        if (entry.bound === 0 || (entry.bound === 1 ? v >= beta : v <= alpha)) return v;
      }
      if (q && !check) {
        if (!R.hasLegal(s)) return 0;
        best = evaluate(s);
        if (best >= beta || depth <= -8) return best;
        alpha = Math.max(alpha, best);
        moves = R.tactical(s);
        if (!moves.length) return best;
      } else {
        moves = R.legal(s);
        if (!moves.length) return check ? ply - MATE : 0;
        if (depth <= -16) return evaluate(s);
      }

      const hist = quiet[s.turn === 'w' ? 0 : 1];
      if (moves.length > 1) order(moves, entry ? entry.move : -1, killers[ply], hist);
      if (key !== null) counts.set(key, repeated + 1);
      const standPat = best;
      for (let j = 0; j < moves.length; j++) {
        const move = moves[j], child = R.play(s, move), code = id(move);
        const isQuiet = !move.capture && !move.promotion;
        // Do not follow an otherwise harmless exchange when even winning
        // its entire material value would leave this branch well behind.
        if (q && !check && !move.promotion && move.capture) {
          const victim = pieces[move.capture].value;
          if (standPat + victim + 180 < alpha && !R.inCheck(child)) continue;
          // Within a capture sequence, skip costly undefended recaptures
          // unless the move checks the opposing king.
          if (depth < 0 && pieces[move.piece].value > victim + 150 &&
              R.attacked(child, move.to, child.turn) && !R.attacked(child, move.to, s.turn) &&
              !R.inCheck(child)) continue;
        }
        let v;
        if (q || j === 0) {
          v = -visit(child, depth - 1, -beta, -alpha, ply + 1);
        } else {
          // Search late quiet moves more shallowly first. Recheck anything
          // that challenges the principal variation at full depth.
          const reduce = depth >= 3 && j >= 4 && isQuiet && !check &&
            !move.castle && code !== killers[ply][0] && !R.inCheck(child);
          v = -visit(child, depth - 1 - (reduce ? 1 : 0), -alpha - 1, -alpha, ply + 1);
          if (reduce && v > alpha) {
            v = -visit(child, depth - 1, -alpha - 1, -alpha, ply + 1);
          }
          if (v > alpha && v < beta) {
            v = -visit(child, depth - 1, -beta, -alpha, ply + 1);
          }
        }
        if (v > best) {
          best = v;
          bestMove = code;
        }
        if (v > alpha) alpha = v;
        if (alpha >= beta) {
          if (isQuiet && !q) {
            if (killers[ply][0] !== code) {
              killers[ply][1] = killers[ply][0];
              killers[ply][0] = code;
            }
            hist[code] = Math.min(80000, hist[code] + depth * depth);
          }
          break;
        }
      }
      if (key !== null) {
        if (repeated) counts.set(key, repeated);
        else counts.delete(key);
      }
      if (!q && table.size < 100000 && (!entry || entry.depth <= depth)) {
        const bound = best <= startAlpha ? -1 : best >= beta ? 1 : 0;
        table.set(cacheKey, { depth, score: shiftMate(best, ply), bound, move: bestMove });
      }
      return best;
    }

    const sign = state.turn === 'w' ? 1 : -1;
    const moves = R.legal(state), root = R.key(state);
    if (!moves.length || draw(state, root)) {
      const checkmate = !moves.length && R.inCheck(state);
      return { score: checkmate ? -sign * MATE : 0, best: null, depth: 0,
        lines: [], mate: checkmate ? 0 : null };
    }
    counts.set(root, (counts.get(root) || 0) + 1);

    // Seed a complete fallback even for extreme time limits. Preserve the
    // last *finished* iteration, so a timeout never drops legal alternatives.
    let lines = moves.map(m => {
      const next = R.play(state, m);
      const score = !R.hasLegal(next) ? (R.inCheck(next) ? MATE - 1 : 0) :
        draw(next, R.key(next)) ? 0 : -evaluate(next);
      return { uci: R.uci(m), next, score };
    }).sort((a, b) => b.score - a.score);
    let depth = 0;
    try {
      for (let d = 1; d <= Math.min(32, maxDepth); d++) {
        const next = [];
        let top = -INF;
        for (const line of lines) {
          if (now() >= stop) throw expired;
          // Score every candidate with a full window at depth one. At
          // higher depths retain previous estimates for clear non-contenders
          // when a tighter window has already ruled them out.
          const margin = d === 2 ? 180 : d === 3 ? 75 : 35;
          const floor = d === 1 ? -INF : Math.max(-INF, top - margin);
          let v = -visit(line.next, d - 1, -INF, -floor, 1);
          if (v <= floor) v = Math.min(v, line.score);
          top = Math.max(top, v);
          next.push({ uci: line.uci, next: line.next, score: v });
        }
        lines = next.sort((a, b) => b.score - a.score);
        depth = d;
        if (Math.abs(top) > WON && MATE - Math.abs(top) <= d) break;
      }
    } catch (err) {
      if (err !== expired) throw err;
    }
    const score = lines[0].score * sign || 0;
    const mate = Math.abs(score) > WON ? Math.sign(score) * Math.ceil((MATE - Math.abs(score)) / 2) : null;
    return { score, best: lines[0].uci, depth, mate,
      lines: lines.map(line => ({ uci: line.uci, score: line.score * sign || 0 })) };
  }

  globalThis.Engine = { search };
})();
