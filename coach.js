// Grade positions from White's perspective, then convert changes to the mover's side.
globalThis.Coach = (() => {
  const R = Rules;
  // Labels also serve as PGN comments. Mate takes priority over move quality.
  const ratings = {
    Brilliant:['!!','#18aaa4','A top move that offers a valuable piece while keeping a sound position.'],
    Great:['!','#218da9','A standout move when the alternatives are much weaker.'],
    Best:['star','#9bbd4e','The top move found by the engine.'],
    Excellent:['thumb','#4c9239','Very close to the best move.'],
    Good:['check','#96b18b','Gives up only a small advantage.'],
    Book:['book','#ad8c6d','Follows a known opening line.'],
    Inaccuracy:['?!','#f6bf45','Gives the other side a better chance.'],
    Mistake:['?','#e38d27','Loses a significant advantage or material.'],
    Blunder:['??','#c53330','Loses a major advantage or allows a forced mate.'],
    Checkmate:['#','#ef6554','Ends the game. The winning king gets a crown and the checkmated king gets a #.'],
    Perfect:['diamond','#df8bc8','Sets up a forced mate with an underpromotion, en passant or castling.'],
    Outstanding:['!!!','#a474c6','Finds a forced mate beyond one move when the next choice looks no better than equal.'],
    Tricky:['!?','#7265ca','A sound check with a piece the opponent could take for less.'],
    Fine:['fine','#9fa371','The only legal move in the position.'],
    Dubious:['dubious','#627ba7','A small evaluation drop just short of an inaccuracy.'],
    Miss:['miss','#ed6d5b','Overlooks a free rook or queen and gives up a clear advantage.'],
    'Missed Win':['cross','#c43835','Gives up a forced mate and leaves the game close to equal.'],
    'Worst Move':['burst','#d3b34b','The lowest rated move, well behind every other choice.'],
    Terrible:['down','#b03944','Gives away at least a queen’s worth of evaluation in one move.'],
    Disaster:['???','#922120','Every legal reply delivers checkmate. Another move could have avoided immediate mate.'],
    Atrocious:['????','#590d14','Forces the opponent to mate you from an advantage of at least 3 pawns.'],
    Catastrophic:['?????','#080809','Forces the opponent to mate you from an advantage of at least 9 pawns.'],
    'Public Execution':['execution','#646467','You could force mate in two or more moves. Instead, every reply checkmates you.'],
    Extinction:['extinction','#a0a2a6','You had checkmate in one. You chose a move that makes every legal reply checkmate you.']
  };
  const order=[
    'Checkmate','Perfect','Outstanding','Brilliant','Great','Tricky','Best','Excellent','Good','Book','Fine',
    'Dubious','Inaccuracy','Mistake','Miss','Missed Win','Worst Move','Terrible','Blunder',
    'Disaster','Atrocious','Catastrophic','Public Execution','Extinction'
  ];
  const selfmates=new Set(['Disaster','Atrocious','Catastrophic','Public Execution','Extinction']);
  const errors=new Set(['Mistake','Blunder','Miss','Missed Win','Worst Move','Terrible',...selfmates]);
  const improvements=new Set(['Inaccuracy','Dubious',...errors]);
  const values = {p:1,n:3,b:3,r:5,q:9,k:0};
  const value = code => code ? values[code.toLowerCase()] : 0;
  const side = code => code === code.toUpperCase() ? 'w' : 'b';
  const color = s => s==='w'?'White':'Black';
  const other = s => s==='w'?'b':'w';
  const byUci = (frame,uci) => frame.legal.find(m => R.uci(m)===uci);
  function next(frames, move, initialState) {
    const prev=frames.at(-1), state=move ? R.play(prev.state,move) : initialState || R.start();
    const legal=R.legal(state), key=R.key(state), check=R.inCheck(state);
    const frame={state,move,legal,key,check,analysis:null,grade:null};
    if(!move && initialState) frame.custom=true;
    if(move) {
      frame.san=R.san(prev.state,move,prev.legal);
      frame.uci=R.uci(move);
      frame.book=!frames[0].custom && frames.length<=30 ? Openings.name([...frames.slice(1).map(f=>f.uci),frame.uci]) : '';
      if(frame.book) frame.grade='Book';
      if(!legal.length && check) frame.grade='Checkmate';
    }
    let reason='', winner=null;
    if(!legal.length) {
      reason=check?'Checkmate':'Stalemate';
      if(check) winner=other(state.turn);
    } else if(R.insufficient(state)) reason='Insufficient material';
    else if(R.lockedPawns(state)) reason='Dead position';
    else if(state.halfmove>=100) reason='Fifty-move rule';
    else if(frames.filter(f=>f.key===key).length>=2) reason='Threefold repetition';
    if(reason) {
      frame.result={winner,reason};
      frame.analysis={score:winner ? (winner==='w'?30000:-30000):0, mate:winner?0:null,lines:[],best:null,depth:0};
    }
    return frame;
  }

  function matesInOne(state,move) {
    const next=R.play(state,move);
    return R.inCheck(next) && !R.hasLegal(next);
  }

  // This is a selfmate in one. Test EVERY legal reply, including underpromotions,
  // instead of inferring an obligation to mate from the engine's best line.
  function selfmateGrade(before,after,start) {
    if(after.result || !after.legal.length || before.legal.length<2) return null;
    if(!after.legal.every(reply=>matesInOne(after.state,reply))) return null;
    const alternatives=before.legal.filter(m=>R.uci(m)!==after.uci);
    if(alternatives.some(m=>matesInOne(before.state,m))) return 'Extinction';
    const escape=alternatives.some(m=>{
      const next=R.play(before.state,m);
      return R.insufficient(next) || next.halfmove>=100 ||
        !R.legal(next).some(reply=>matesInOne(next,reply));
    });
    if(!escape) return null;
    if(start>29000) return 'Public Execution';
    if(start>=900) return 'Catastrophic';
    if(start>=300) return 'Atrocious';
    return 'Disaster';
  }

  function grade(before,after) {
    const m=after.move;
    if(after.result?.reason==='Checkmate') return 'Checkmate';
    if(before.legal.length===1) return 'Fine';
    if(after.book) return 'Book';
    if(!before.analysis) return null;
    const sign=before.state.turn==='w'?1:-1;
    const {best,lines}=before.analysis;
    const start=before.analysis.score*sign;
    const extreme=selfmateGrade(before,after,start);
    if(extreme) return extreme;
    if(!after.analysis) return null;
    const end=after.analysis.score*sign;
    if(end>29000 && (m.castle || m.enPassant || (m.promotion && m.promotion!=='q'))) return 'Perfect';
    const played=lines.find(x=>x.uci===after.uci);
    const loss=Math.max(0,start-end);
    const rootLoss=played ? Math.max(0,start-played.score*sign) : loss;
    const difference=Math.round(loss*.75 + rootLoss*.25);
    if(start>=-29000 && end< -29000) return 'Blunder';
    if(start>29000 && end<29000) {
      if(Math.abs(end)<120) return 'Missed Win';
      return end<0 ? 'Blunder' : end<450 ? 'Mistake':'Inaccuracy';
    }
    const offered=value(m.piece)-value(m.capture)>=2 &&
      after.legal.some(reply=>reply.to===m.to && reply.capture &&
        (value(reply.piece)<value(m.piece) || !R.attacked(after.state,m.to,before.state.turn)));
    if(after.uci===best || (start>29000 && end>29000 && end>=start)) {
      const runnerUp=lines[1]?.score*sign;
      const gap=lines.length>1 ? start-runnerUp : 0;
      if(start>29000 && end>29000 && runnerUp<=30) return 'Outstanding';
      if(offered && end>=-40 && start<450 && gap>45) return 'Brilliant';
      return gap>=125 && start>-200 && start<29500 ? 'Great':'Best';
    }
    if((start>29000 && end>29000) || (start< -29000 && end< -29000)) return 'Good';
    if(after.check && offered && difference<35 && end>=-50) return 'Tricky';
    if(loss>=900 && difference>=800) return 'Terrible';
    const opportunity=byUci(before,best);
    if(start>=160 && end<80 && difference>=100 && value(opportunity?.capture)>=5 &&
       !R.attacked(R.play(before.state,opportunity),opportunity.to,after.state.turn)) return 'Miss';
    if(difference>=300 && lines.length>=3 && lines.at(-1).uci===after.uci &&
      sign*(lines.at(-2).score-played.score)>=200) return 'Worst Move';
    if(difference>=200) return 'Blunder';
    if(difference>=95) return 'Mistake';
    if(difference>=45) return 'Inaccuracy';
    if(difference>=35) return 'Dubious';
    if(difference>=20) return 'Good';
    return 'Excellent';
  }

  function choose(frames,difficulty) {
    const f=frames.at(-1), {lines, best, mate}=f.analysis;
    const sign=f.state.turn==='w'?1:-1;
    const random=list=>list[Math.floor(Math.random()*list.length)];
    if(mate!==null && mate*sign>0) return best;
    const book=frames[0].custom ? [] : Openings.next(frames.slice(1).map(t=>t.uci));
    const useful=book.filter(u=>lines.some(l=>l.uci===u && sign*(f.analysis.score-l.score)<70));
    if(useful.length && (frames.length<=2 || Math.random()<.85)) return random(useful.slice(0,4));
    if(difficulty==='Hard') return best;
    const easy=difficulty==='Easy';
    if(Math.random()<(easy?.14:.53)) return best;
    const options=lines.filter(l=>sign*(f.analysis.score-l.score)<=(easy?270:85));
    return random(options.slice(0,easy?12:5))?.uci||best;
  }

  function scoreText(a, unsigned=false) {
    if(!a) return '…';
    const sign=unsigned || !a.score ? '' : a.score<0?'−':'+';
    if(a.mate!=null) return sign+(a.mate===0?'#':'M'+Math.abs(a.mate));
    const amount=Math.abs(a.score)/100;
    return sign+(amount>=10 ? Math.round(amount) : amount.toFixed(1));
  }
  function pgn(frames,result,players,date) {
    const end=!result?'*':result.winner==='w'?'1-0':result.winner==='b'?'0-1':'1/2-1/2';
    const tags={Event:'Knightline',Site:'Local',Date:date,Round:'-',White:players.w,Black:players.b,Result:end};
    if(frames[0]?.custom) {
      tags.SetUp='1';
      tags.FEN=R.fen(frames[0].state);
    }
    const text=Object.entries(tags).map(([k,v])=>'['+k+' "'+v+'"]').join('\n');
    const moves=frames.slice(1).map((f,i)=>{
      const {turn,fullmove}=frames[i].state;
      const prefix=turn==='w'?fullmove+'. ':i===0?fullmove+'... ':'';
      return prefix+f.san+(f.grade?' {'+f.grade+'}':'');
    });
    return text+'\n\n'+moves.concat(end).join(' ');
  }
  return {ratings,order,selfmates,errors,improvements,side,color,other,value,byUci,next,grade,choose,scoreText,pgn};
})();
