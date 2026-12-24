/* A small, hand-picked set of opening lines. Match the actual move order,
   so departing from a line ends book grading, even after a transposition. */
globalThis.Openings = (() => {
  'use strict';
  const root = { name: '', moves: new Map() };
  // Register short, named branches before their longer variations. An
  // unnamed continuation retains its parent's name. Return the first tip.
  function line(parent, name, ...sequences) {
    let first;
    for (const sequence of sequences) {
      let node = parent;
      for (const uci of sequence.split(' ')) {
        if (!node.moves.has(uci)) node.moves.set(uci, {name: name || parent.name, moves: new Map()});
        node = node.moves.get(uci);
      }
      if (!first) first = node;
    }
    return first;
  }

  const e4 = line(root, "King's Pawn Opening", 'e2e4');
  const d4 = line(root, "Queen's Pawn Opening", 'd2d4');
  const english = line(root, 'English Opening', 'c2c4');
  const nf3 = line(root, 'Zukertort Opening', 'g1f3');
  line(root, "King's Fianchetto", 'g2g3 d7d5 f1g2 e7e5 d2d3');
  line(root, 'Nimzo-Larsen Attack', 'b2b3 e7e5 c1b2 b8c6 e2e3');

  // Open games
  const open = line(e4, "King's Pawn Game", 'e7e5');
  const knight = line(open, "King's Knight Opening", 'g1f3');
  const nc6 = line(knight, '', 'b8c6');
  const italian = line(nc6, 'Italian Game', 'f1c4');
  const piano = line(italian, 'Giuoco Piano', 'f8c5');
  line(piano, '', 'c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 b1c3', 'e1g1 g8f6 d2d3 d7d6');
  line(piano, 'Giuoco Pianissimo', 'd2d3 g8f6 e1g1 d7d6 c2c3 e8g8', 'c2c3 g8f6 d2d3 d7d6 e1g1 e8g8');
  line(piano, 'Evans Gambit', 'b2b4 c5b4 c2c3 b4a5 d2d4');
  const two = line(italian, 'Two Knights Defense', 'g8f6');
  line(two, '', 'd2d3 f8c5 e1g1 d7d6 c2c3', 'd2d4 e5d4 e1g1 f6e4');
  line(two, 'Two Knights, Knight Attack', 'f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6');
  const spanish = line(nc6, 'Ruy Lopez', 'f1b5');
  const morphy = line(spanish, 'Ruy Lopez, Morphy Defense', 'a7a6');
  line(morphy, '', 'b5a4 g8f6 e1g1');
  line(morphy, 'Ruy Lopez, Exchange', 'b5c6 d7c6 e1g1 f7f6');
  line(morphy, 'Closed Ruy Lopez', 'b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3');
  line(morphy, 'Open Ruy Lopez', 'b5a4 g8f6 e1g1 f6e4 d2d4 b7b5 a4b3 d7d5');
  line(spanish, 'Berlin Defense', 'g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5 d1d8 e8d8', 'g8f6 d2d3 f8c5 c2c3');
  line(spanish, 'Classical Ruy Lopez', 'f8c5 c2c3 g8f6 e1g1');
  const scotch = line(nc6, 'Scotch Game', 'd2d4 e5d4');
  line(scotch, '', 'f3d4 g8f6 b1c3 f8b4', 'f3d4 f8c5 c1e3 d8f6');
  line(scotch, 'Scotch Gambit', 'f1c4 g8f6 e4e5 d7d5 c4b5');
  line(nc6, 'Three Knights Game', 'b1c3');
  line(nc6, 'Four Knights Game', 'b1c3 g8f6 f1b5 f8b4 e1g1 e8g8', 'b1c3 g8f6 d2d4 e5d4 f3d4');
  line(knight, "Petrov's Defense", 'g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3', 'g8f6 d2d4 e5d4 e4e5');
  line(knight, 'Philidor Defense', 'd7d6 d2d4 e5d4 f3d4 g8f6 b1c3');
  const vienna = line(open, 'Vienna Game', 'b1c3');
  line(vienna, '', 'g8f6 f1c4 f6e4 d1h5 e4d6', 'b8c6 g1f3 g8f6');
  line(vienna, 'Vienna Gambit', 'g8f6 f2f4 d7d5 f4e5 f6e4');
  line(open, "Bishop's Opening", 'f1c4 g8f6 d2d3 f8c5 g1f3', 'f1c4 b8c6 g1f3 f8c5');
  line(open, "King's Gambit", 'f2f4');
  line(open, "King's Gambit Accepted", 'f2f4 e5f4 g1f3 g7g5 h2h4');
  line(open, "King's Gambit Declined", 'f2f4 f8c5 g1f3 d7d6');

  // Sicilian defenses
  const sic = line(e4, 'Sicilian Defense', 'c7c5');
  const sicN = line(sic, '', 'g1f3');
  line(sicN, '', 'd7d6', 'b8c6', 'e7e6');
  const sicD = line(sicN, 'Open Sicilian', 'd7d6 d2d4 c5d4 f3d4 g8f6 b1c3');
  line(sicD, 'Sicilian, Najdorf', 'a7a6 c1g5 e7e6 f2f4', 'a7a6 c1e3 e7e5 d4b3', 'a7a6 f1e2 e7e5');
  line(sicD, 'Sicilian, Dragon', 'g7g6 c1e3 f8g7');
  line(sicD, 'Dragon, Yugoslav Attack', 'g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6 f1c4');
  line(sicD, 'Sicilian, Scheveningen', 'e7e6 f1e2 f8e7 e1g1 e8g8');
  line(sicD, 'Classical Sicilian', 'b8c6 c1g5 e7e6');
  const sicC = line(sicN, 'Open Sicilian', 'b8c6 d2d4 c5d4 f3d4');
  line(sicC, '', 'g8f6 b1c3');
  line(sicC, 'Sicilian, Sveshnikov', 'g8f6 b1c3 e7e5 d4b5 d7d6 c1g5 a7a6 b5a3 b7b5');
  line(sicC, 'Accelerated Dragon', 'g7g6 b1c3 f8g7 c1e3 g8f6');
  line(sicC, 'Maróczy Bind', 'g7g6 c2c4 f8g7 c1e3');
  const sicE = line(sicN, 'Open Sicilian', 'e7e6 d2d4 c5d4 f3d4');
  line(sicE, 'Sicilian, Kan', 'a7a6 f1d3 g8f6 e1g1');
  line(sicE, 'Sicilian, Taimanov', 'b8c6 b1c3 d8c7 c1e3');
  line(sicN, 'Sicilian, Rossolimo', 'b8c6 f1b5 g7g6 b5c6 d7c6');
  line(sicN, 'Sicilian, Moscow', 'd7d6 f1b5 c8d7 b5d7 d8d7');
  line(sic, 'Sicilian, Alapin', 'c2c3 d7d5 e4d5 d8d5 d2d4', 'c2c3 g8f6 e4e5 f6d5 d2d4');
  line(sic, 'Closed Sicilian', 'b1c3 b8c6 g2g3 g7g6 f1g2 f8g7');
  line(sic, 'Grand Prix Attack', 'b1c3 b8c6 f2f4 g7g6 g1f3');

  // Other replies to 1.e4
  const french = line(e4, 'French Defense', 'e7e6 d2d4 d7d5');
  line(french, '', 'b1c3');
  line(french, 'French, Advance', 'e4e5 c7c5 c2c3 b8c6 g1f3 d8b6');
  line(french, 'French, Exchange', 'e4d5 e6d5 g1f3 g8f6 f1d3');
  line(french, 'French, Winawer', 'b1c3 f8b4 e4e5 c7c5 a2a3 b4c3 b2c3');
  line(french, 'Classical French', 'b1c3 g8f6 c1g5 f8e7 e4e5 f6d7');
  line(french, 'French, Tarrasch', 'b1d2 g8f6 e4e5 f6d7', 'b1d2 c7c5 e4d5 e6d5');
  line(e4, 'French Defense', 'e7e6 g1f3 d7d5 b1c3');
  const caro = line(e4, 'Caro-Kann Defense', 'c7c6 d2d4 d7d5');
  line(e4, 'Caro-Kann Defense', 'c7c6 g1f3 d7d5', 'c7c6 b1c3 d7d5');
  line(caro, '', 'b1c3 d5e4 c3e4', 'b1d2 d5e4 d2e4');
  line(caro, 'Classical Caro-Kann', 'b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6',
    'b1d2 d5e4 d2e4 c8f5 e4g3 f5g6');
  line(caro, 'Caro-Kann, Advance', 'e4e5 c8f5 g1f3 e7e6 f1e2 c6c5', 'e4e5 c6c5 d4c5');
  line(caro, 'Caro-Kann, Exchange', 'e4d5 c6d5 f1d3 b8c6 c2c3');
  line(caro, 'Panov Attack', 'e4d5 c6d5 c2c4 g8f6 b1c3 e7e6');
  line(e4, 'Caro-Kann, Two Knights', 'c7c6 g1f3 d7d5 b1c3 c8g4', 'c7c6 b1c3 d7d5 g1f3 c8g4');
  line(e4, 'Scandinavian Defense', 'd7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6', 'd7d5 e4d5 d8d5 b1c3 d5d6 d2d4',
    'd7d5 e4d5 g8f6 d2d4 f6d5');
  line(e4, 'Pirc Defense', 'd7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7');
  line(e4, 'Pirc, Austrian Attack', 'd7d6 d2d4 g8f6 b1c3 g7g6 f2f4 f8g7 g1f3');
  line(e4, 'Modern Defense', 'g7g6 d2d4 f8g7 b1c3 d7d6');
  line(e4, "Alekhine's Defense", 'g8f6 e4e5 f6d5 d2d4 d7d6 g1f3');

  // Queen's pawn games
  const d5 = line(d4, "Queen's Pawn Game", 'd7d5');
  const gambit = line(d5, "Queen's Gambit", 'c2c4');
  const declined = line(gambit, "Queen's Gambit Declined", 'e7e6');
  line(declined, '', 'b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3', 'g1f3 g8f6 b1c3 f8e7 c1g5');
  line(declined, 'QGD, Exchange', 'b1c3 g8f6 c4d5 e6d5 c1g5 c7c6', 'c4d5 e6d5 b1c3 g8f6');
  line(declined, 'Catalan Opening', 'g1f3 g8f6 g2g3 f8e7 f1g2 e8g8');
  line(declined, 'Tarrasch Defense', 'b1c3 c7c5 c4d5 e6d5 g1f3 b8c6');
  line(gambit, "Queen's Gambit Accepted", 'd5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5', 'd5c4 e2e4 e7e5 g1f3');
  const slav = line(gambit, 'Slav Defense', 'c7c6');
  line(slav, '', 'g1f3 g8f6 b1c3 d5c4 a2a4 c8f5', 'b1c3 g8f6 g1f3');
  line(slav, 'Semi-Slav Defense', 'g1f3 g8f6 b1c3 e7e6 e2e3 b8d7', 'b1c3 g8f6 g1f3 e7e6 c1g5');
  line(slav, 'Slav, Exchange', 'c4d5 c6d5 b1c3 g8f6 c1f4');
  line(d5, '', 'g1f3 g8f6');
  line(d5, 'London System', 'c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3',
    'c1f4 c7c5 e2e3 b8c6 c2c3', 'g1f3 g8f6 c1f4 e7e6 e2e3 c7c5');
  line(d5, "Queen's Gambit", 'g1f3 g8f6 c2c4');
  line(d5, "Queen's Gambit Declined", 'g1f3 g8f6 c2c4 e7e6 b1c3 f8e7');
  line(d5, 'Colle System', 'g1f3 g8f6 e2e3 e7e6 f1d3 c7c5 c2c3');
  const indian = line(d4, 'Indian Defense', 'g8f6');
  const c4 = line(indian, '', 'c2c4');
  const east = line(c4, '', 'g7g6 b1c3');
  line(east, "King's Indian Defense", 'f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1');
  line(east, "King's Indian, Sämisch", 'f8g7 e2e4 d7d6 f2f3 e8g8 c1e3');
  line(east, 'Grünfeld Defense', 'd7d5 g1f3 f8g7 c1f4');
  line(east, 'Grünfeld, Exchange', 'd7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7');
  const west = line(c4, '', 'e7e6');
  line(west, '', 'b1c3', 'g1f3');
  line(west, 'Nimzo-Indian Defense', 'b1c3 f8b4 e2e3 e8g8 f1d3 d7d5', 'b1c3 f8b4 d1c2 e8g8 a2a3 b4c3 c2c3');
  line(west, "Queen's Indian Defense", 'g1f3 b7b6 g2g3 c8b7 f1g2 f8e7');
  line(west, 'Bogo-Indian Defense', 'g1f3 f8b4 c1d2 d8e7');
  line(west, "Queen's Gambit Declined", 'b1c3 d7d5 c1g5 f8e7', 'g1f3 d7d5 b1c3 f8e7');
  line(west, 'Catalan Opening', 'g2g3 d7d5 f1g2 f8e7 g1f3', 'g1f3 d7d5 g2g3 f8e7 f1g2');
  line(c4, 'Benoni Defense', 'c7c5 d4d5');
  line(c4, 'Modern Benoni', 'c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6 e2e4 g7g6');
  line(c4, 'Benko Gambit', 'c7c5 d4d5 b7b5 c4b5 a7a6 b5a6 c8a6');
  line(indian, '', 'g1f3 d7d5');
  line(indian, 'London System', 'g1f3 d7d5 c1f4 c7c5 e2e3 b8c6', 'c1f4 g7g6 e2e3 f8g7 g1f3');
  line(indian, 'Trompowsky Attack', 'c1g5 f6e4 g5f4 d7d5');
  line(d4, 'Dutch Defense', 'f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7');

  // Flank openings
  line(english, 'Reversed Sicilian', 'e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5', 'e7e5 g2g3 g8f6 f1g2');
  line(english, 'Symmetrical English', 'c7c5 g1f3 g8f6 b1c3 b8c6 g2g3', 'c7c5 b1c3 b8c6 g2g3 g7g6');
  line(english, '', 'g8f6 b1c3 e7e6 g1f3 d7d5', 'e7e6 b1c3 d7d5 d2d4');
  line(nf3, '', 'd7d5', 'g8f6');
  line(nf3, 'Réti Opening', 'd7d5 c2c4 e7e6 g2g3 g8f6 f1g2', 'd7d5 c2c4 d5d4 b2b4');
  line(nf3, "King's Indian Attack", 'd7d5 g2g3 g8f6 f1g2 e7e6 e1g1', 'g8f6 g2g3 g7g6 f1g2 f8g7 e1g1');
  line(nf3, 'English Opening', 'g8f6 c2c4 g7g6 b1c3 f8g7');

  function lookup(uciList) {
    let node = root;
    for (const uci of uciList) {
      node = node.moves.get(uci);
      if (!node) break;
    }
    return node;
  }
  return {
    name: uciList => lookup(uciList)?.name || '',
    next: uciList => Array.from(lookup(uciList)?.moves.keys() || [])
  };
})();
