/* Orthodox chess, shared by the board and the search worker.
   Squares run from a8 (0) to h1 (63). Pass legal moves to play() and san(). */
globalThis.Rules = (() => {
  'use strict';
  const INITIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const files = 'abcdefgh';
  const coord = n => files[n & 7] + (8 - (n >> 3));
  const index = s => /^[a-h][1-8]$/.test(s) ? files.indexOf(s[0]) + 8 * (8 - Number(s[1])) : -1;
  const uci = m => coord(m.from) + coord(m.to) + (m.promotion || '');
  const colors = { K:'w', Q:'w', R:'w', B:'w', N:'w', P:'w', k:'b', q:'b', r:'b', b:'b', n:'b', p:'b' };
  const squareTable = fn => Array.from({length:64}, (_, i) => fn(i));
  const directions = [[1,0], [-1,0], [0,1], [0,-1], [1,1], [1,-1], [-1,1], [-1,-1]];
  const leaps = [[2,1],[1,2],[-1,2],[-2,1],[-2,-1],[-1,-2],[1,-2],[2,-1]];
  function ray(square, dx, dy) {
    const result = [];
    let x = square & 7, y = square >> 3;
    while (true) {
      x += dx;
      y += dy;
      if (x < 0 || x > 7 || y < 0 || y > 7) return result;
      result.push(y * 8 + x);
    }
  }
  const rays = squareTable(i => directions.map(([dx,dy]) => ray(i,dx,dy)));
  const knights = squareTable(i => leaps.flatMap(([dx,dy]) => ray(i,dx,dy).slice(0,1)));
  const kings = rays.map(lines => lines.flatMap(line => line.slice(0,1)));
  const pawns = [-1, 1].map(dy => squareTable(i =>
    [-1, 1].flatMap(dx => ray(i, dx, dy).slice(0,1))));
  const aligned = rays.map(lines => {
    const flags = new Uint8Array(64);
    for (const line of lines) for (const i of line) flags[i] = 1;
    return flags;
  });
  const keepRights = new Uint8Array(64).fill(15);
  keepRights[0] = 7; keepRights[4] = 3; keepRights[7] = 11;
  keepRights[56] = 13; keepRights[60] = 12; keepRights[63] = 14;
  const rightsText = Array.from({length:16}, (_, n) =>
    Array.from('KQkq').filter((_, i) => n & (1 << i)).join('') || '-');

  function parse(fen) {
    const [position, turn, rights, target, half = '0', full = '1'] = fen.trim().split(/\s+/);
    const ranks = position.split('/');
    if (ranks.length !== 8 || !/^[wb]$/.test(turn) || !/^(?:-|K?Q?k?q?)$/.test(rights) ||
        !/^(?:-|[a-h][36])$/.test(target) || !/^\d+$/.test(half) || !/^[1-9]\d*$/.test(full))
      throw new Error('Invalid FEN');
    const board = [];
    for (const rank of ranks) {
      const start = board.length;
      for (const token of rank) {
        if (colors[token]) board.push(token);
        else if (/^[1-8]$/.test(token)) for (let n = Number(token); n; n--) board.push(null);
        else throw new Error('Invalid FEN piece');
      }
      if (board.length - start !== 8) throw new Error('Invalid FEN rank');
    }
    const wk = board.indexOf('K'), bk = board.indexOf('k');
    if (wk < 0 || bk < 0 || wk !== board.lastIndexOf('K') || bk !== board.lastIndexOf('k'))
      throw new Error('Expected a king of each color');
    return {board, turn, castle:rightsText.indexOf(rights), ep:index(target), wk, bk,
            halfmove:Number(half), fullmove:Number(full)};
  }

  // For repetition, an en passant square counts only if a legal capture exists.
  function position(s, effectiveEP) {
    let str = '';
    for (let row = 0; row < 64; row += 8) {
      if (row) str += '/';
      let blanks = 0;
      for (let i = row; i < row + 8; i++) {
        const p = s.board[i];
        if (!p) { blanks++; continue; }
        if (blanks) str += blanks;
        blanks = 0;
        str += p;
      }
      if (blanks) str += blanks;
    }
    const ep = s.ep !== -1 && (!effectiveEP || tactical(s).some(m => m.enPassant));
    return str + ' ' + s.turn + ' ' + rightsText[s.castle] + ' ' + (ep ? coord(s.ep) : '-');
  }
  const fen = s => position(s, false) + ' ' + s.halfmove + ' ' + s.fullmove;
  const key = s => position(s, true);
  const start = () => parse(INITIAL);

  // Return true if the square is attacked by an opponent of the given side.
  function unsafe(board, square, white) {
    const pawn = white ? 'p' : 'P', knight = white ? 'n' : 'N', king = white ? 'k' : 'K';
    const p = pawns[white ? 0 : 1][square], n = knights[square], k = kings[square];
    for (let i = 0; i < p.length; i++) if (board[p[i]] === pawn) return true;
    for (let i = 0; i < n.length; i++) if (board[n[i]] === knight) return true;
    for (let i = 0; i < k.length; i++) if (board[k[i]] === king) return true;
    const queen = white ? 'q' : 'Q', rook = white ? 'r' : 'R', bishop = white ? 'b' : 'B';
    const lines = rays[square];
    for (let d = 0; d < 8; d++) {
      const line = lines[d];
      for (let i = 0; i < line.length; i++) {
        const piece = board[line[i]];
        if (!piece) continue;
        if (piece === queen || piece === (d < 4 ? rook : bishop)) return true;
        break;
      }
    }
    return false;
  }
  function inCheck(state, side = state.turn) {
    return unsafe(state.board, side === 'w' ? state.wk : state.bk, side === 'w');
  }
  const attacked = (state, square, bySide) => unsafe(state.board, square, bySide === 'b');

  // Quiet moves can be skipped for quiescence search, except for promotions.
  function generate(s, tacticalOnly, firstOnly = false) {
    const b = s.board, side = s.turn, white = side === 'w', king = white ? s.wk : s.bk;
    const checked = unsafe(b, king, white), pinLines = aligned[king];
    const moves = [], step = white ? -8 : 8;
    let from, piece;
    function add(to, ep = false, castle = null) {
      const victim = b[to], capture = ep ? b[to-step] : victim;
      // Only a move from a king ray, a king move or en passant can expose
      // the king to a new attack. Check all evasions if already in check.
      if (checked || from === king || pinLines[from] || ep) {
        b[from] = null;
        b[to] = piece;
        if (ep) b[to-step] = null;
        const bad = unsafe(b, from === king ? to : king, white);
        b[from] = piece;
        b[to] = victim;
        if (ep) b[to-step] = capture;
        if (bad) return;
      }
      if ((piece === 'P' || piece === 'p') && (to < 8 || to >= 56)) {
        for (const promotion of ['q','r','b','n'])
          moves.push({from,to,piece,capture,promotion,enPassant:ep,castle});
      } else {
        moves.push({from,to,piece,capture,promotion:undefined,enPassant:ep,castle});
      }
    }
    for (from = 0; from < 64; from++) {
      if (firstOnly && moves.length) break;
      piece = b[from];
      if (!piece || colors[piece] !== side) continue;
      if (piece === 'P' || piece === 'p') {
        const next = from + step;
        if (b[next] === null && (!tacticalOnly || next < 8 || next >= 56)) {
          add(next);
          if ((from >> 3) === (white ? 6 : 1) && !b[next+step]) add(next+step);
        }
        const targets = pawns[white ? 0 : 1][from];
        for (let i = 0; i < targets.length; i++) {
          const to = targets[i];
          if (b[to] && colors[b[to]] !== side) add(to);
          else if (to === s.ep && !b[to] && b[to-step] === (white ? 'p' : 'P')) add(to, true);
        }
      } else if (from === king || piece === 'N' || piece === 'n') {
        const targets = from === king ? kings[from] : knights[from];
        for (let i = 0; i < targets.length; i++) {
          const to = targets[i];
          if (b[to] ? colors[b[to]] !== side : !tacticalOnly) add(to);
        }
        if (tacticalOnly || checked || from !== king || from !== (white ? 60 : 4)) continue;
        const rook = white ? 'R' : 'r';
        if ((s.castle & (white ? 1 : 4)) && !b[from+1] && !b[from+2] && b[from+3] === rook &&
            !unsafe(b, from+1, white)) add(from+2, false, 'k');
        if ((s.castle & (white ? 2 : 8)) && !b[from-1] && !b[from-2] && !b[from-3] && b[from-4] === rook &&
            !unsafe(b, from-1, white)) add(from-2, false, 'q');
      } else {
        const first = piece === 'B' || piece === 'b' ? 4 : 0;
        const last = piece === 'R' || piece === 'r' ? 4 : 8;
        for (let d = first; d < last; d++) {
          const line = rays[from][d];
          for (let i = 0; i < line.length; i++) {
            const to = line[i];
            if (b[to]) {
              if (colors[b[to]] !== side) add(to);
              break;
            }
            if (!tacticalOnly) add(to);
          }
        }
      }
    }
    return moves;
  }
  const legal = s => generate(s, false);
  const tactical = s => generate(s, true);
  const hasLegal = s => generate(s, false, true).length > 0;

  function play(s, m) {
    const {from, to, promotion} = m, board = s.board.slice(), piece = board[from];
    const white = s.turn === 'w', pawn = piece === 'P' || piece === 'p';
    const reset = pawn || board[to] !== null;
    if (pawn && to === s.ep && !board[to]) board[to + (white ? 8 : -8)] = null;
    if ((piece === 'K' || piece === 'k') && Math.abs(to - from) === 2) {
      const rook = to > from ? from + 3 : from - 4;
      board[(from + to) / 2] = board[rook];
      board[rook] = null;
    }
    board[from] = null;
    board[to] = promotion ? (white ? promotion.toUpperCase() : promotion) : piece;
    return {
      board, turn:white ? 'b' : 'w', castle:s.castle & keepRights[from] & keepRights[to],
      ep:pawn && Math.abs(to-from) === 16 ? (from + to) / 2 : -1,
      wk:piece === 'K' ? to : s.wk, bk:piece === 'k' ? to : s.bk,
      halfmove:reset ? 0 : s.halfmove + 1, fullmove:s.fullmove + (white ? 0 : 1)
    };
  }

  function san(s, m, all) {
    const {from, to, promotion} = m, piece = s.board[from], type = piece.toUpperCase();
    const capture = !!s.board[to] || (type === 'P' && to === s.ep);
    let result = '';
    if (type === 'K' && Math.abs(to-from) === 2) {
      result = to > from ? 'O-O' : 'O-O-O';
    } else {
      if (type === 'P') {
        if (capture) result = files[from & 7];
      } else {
        result = type;
        const others = (all || legal(s)).filter(x => x.to === to && x.from !== from && s.board[x.from] === piece);
        if (others.length) {
          if (!others.some(x => (x.from & 7) === (from & 7))) result += files[from & 7];
          else if (!others.some(x => (x.from >> 3) === (from >> 3))) result += 8 - (from >> 3);
          else result += coord(from);
        }
      }
      if (capture) result += 'x';
      result += coord(to);
      if (promotion) result += '=' + promotion.toUpperCase();
    }
    const after = play(s, m);
    if (inCheck(after)) result += hasLegal(after) ? '+' : '#';
    return result;
  }

  function insufficient(s) {
    let shade = -1, knight = false;
    for (let i = 0; i < 64; i++) {
      const p = s.board[i];
      if (!p || p === 'K' || p === 'k') continue;
      if (p === 'B' || p === 'b') {
        const color = ((i >> 3) + i) & 1;
        if (knight || (shade !== -1 && color !== shade)) return false;
        shade = color;
      } else if (p === 'N' || p === 'n') {
        if (knight || shade !== -1) return false;
        knight = true;
      } else return false;
    }
    return true;
  }

  // Prove a narrow kind of dead position. Every pawn must be permanently
  // blocked, and neither king may be able to break the wall by capturing one.
  function lockedPawns(s) {
    const b = s.board;
    let hasPawn = false;
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p || p === 'K' || p === 'k') continue;
      if (p !== 'P' && p !== 'p') return false;
      hasPawn = true;
      const white = p === 'P', front = b[i + (white ? -8 : 8)];
      if (front !== 'P' && front !== 'p') return false;
      for (const to of pawns[white ? 0 : 1][i]) {
        if (b[to] === (white ? 'p' : 'P') || (to === s.ep && colors[p] === s.turn)) return false;
      }
    }
    if (!hasPawn || inCheck(s,'w') || inCheck(s,'b')) return false;

    // Ignore the other king, which can move away. Even with that extra
    // freedom, a king cannot cross a pawn attack or pass through its own pawns.
    function canBreak(white) {
      const enemy = white ? 'p' : 'P', own = white ? 'P' : 'p';
      const queue = [white ? s.wk : s.bk], seen = new Uint8Array(64);
      seen[queue[0]] = 1;
      for (const square of queue) {
        for (const to of kings[square]) {
          if (seen[to]) continue;
          seen[to] = 1;
          if (b[to] === own || pawns[white ? 0 : 1][to].some(i => b[i] === enemy)) continue;
          if (b[to] === enemy) return true;
          queue.push(to);
        }
      }
      return false;
    }
    return !canBreak(true) && !canBreak(false);
  }
  return {start, legal, tactical, hasLegal, play, inCheck, attacked, san, fen, parse, key, insufficient, lockedPawns, coord, index, uci};
})();
