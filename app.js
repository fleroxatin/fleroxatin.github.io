(() => {
  'use strict';
  const R=Rules, C=Coach, {icon,piece,avatar}=Art;
  const $=id=>document.getElementById(id);
  const board=$('board'), modal=$('modal'), overlay=$('overlay');
  const names={p:'pawn',n:'knight',r:'rook',b:'bishop',q:'queen',k:'king'};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey='knightline.game.v1', prefKey='knightline.prefs.v1';
  const practice=new URLSearchParams(location.search).get('practice')==='en-passant';
  const defaults={mode:'bot',level:'Medium',side:'w',time:0};
  const prefs={theme:'classic',bar:'auto',coords:true,dots:true,badges:true,motion:null,nickname:'',historyOnly:false};
  const read=key=>{try {return JSON.parse(localStorage.getItem(key))} catch {return null}};
  const write=(key,value)=>{try {localStorage.setItem(key,JSON.stringify(value))} catch {}};
  Object.assign(prefs,read(prefKey));
  const cleanName=text=>String(text??'').replace(/[\x00-\x1f"\\]/g,'').trim().slice(0,24);
  prefs.nickname=cleanName(prefs.nickname);
  if(practice) prefs.dots=true;
  document.documentElement.dataset.theme=prefs.theme;
  const motion=()=>prefs.motion ?? !reduced.matches;
  function applyMotion() {
    document.documentElement.dataset.motion=motion()?'on':'off';
    if($('motion')) $('motion').checked=motion();
  }
  applyMotion();
  reduced.addEventListener('change',applyMotion);
  const narrow=matchMedia('(max-width:860px)');
  function placeBar() {
    document.documentElement.dataset.bar=prefs.bar==='auto' ? (narrow.matches?'top':'left') : prefs.bar;
    if(frames?.length) updateAnalysis();
  }
  let config,frames,view,flipped,result,clock,anchor,date;
  let editing=false;
  let selected=null,press=null,hint=false,focusSquare=R.index('e2'),toastTimer;
  let worker=null,job=null,serial=0,botTimer=null,noWorker=false;
  const last=()=>frames.at(-1), atEnd=()=>view===frames.length-1, showing=()=>frames[view];
  const botSide=()=>config.mode==='bot'?C.other(config.side):null;
  const isBot=()=>!result && last().state.turn===botSide();
  const canPlay=()=>atEnd() && !result && !isBot();
  const canUndo=()=>frames.length>(practice && !config.startFen?5:botSide()===frames[0].state.turn?2:1);
  const playerName=side=>config.mode==='local'?C.color(side):side===config.side?(prefs.nickname||'You'):'Opponent';
  const facing=index=>flipped?63-index:index;
  const point=i=>({x:facing(i)%8,y:facing(i)>>3});
  const today=()=>new Date().toLocaleDateString('sv-SE').replaceAll('-','.');
  const buttons=document.querySelectorAll('[data-icon]');
  for(const button of buttons) button.insertAdjacentHTML('afterbegin',icon(button.dataset.icon));
  function toast(text) {
    clearTimeout(toastTimer);
    $('toast').textContent=text;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,2300);
  }
  function badge(label,side) {
    if(!Object.hasOwn(C.ratings,label)) return '';
    const [mark,tone]=C.ratings[label];
    const variant=label==='Checkmate' && side ? ' mate-'+side : '';
    return '<i class="badge'+variant+'" style="--tone:'+tone+'" title="'+label+'" aria-label="'+label+'">'+Marks.svg(mark)+'</i>';
  }
  function endMark(side,mark,label) {
    return '<i class="badge mate-'+side+'" aria-label="'+label+'">'+Marks.svg(mark)+'</i>';
  }
  function kingMarks(state,end) {
    if(end && !end.winner) return new Map([
      [state.wk,endMark('w','draw','Draw')],[state.bk,endMark('b','draw','Draw')]
    ]);
    const winner=end?.winner||C.other(state.turn), loser=C.other(winner);
    const winSquare=winner==='w'?state.wk:state.bk;
    const lossSquare=loser==='w'?state.wk:state.bk;
    const crown='<i class="badge crown" aria-label="'+C.color(winner)+' wins">'+Marks.svg('crown')+'</i>';
    const loss=end?.reason==='Resignation'?endMark(loser,'flag','Resigned'):
      end?.reason==='Time out'?endMark(loser,'timeout','Time out'):badge('Checkmate',loser);
    return new Map([[winSquare,crown],[lossSquare,loss]]);
  }
  function resultBadge(gameResult) {
    return gameResult?.reason==='Checkmate' ? badge('Checkmate',gameResult.winner) : '';
  }

  function record() {
    if(practice) return;
    write(storageKey,{
      config,flipped,date,result,clock,ratingVersion:2,
      game:frames.map((f,i)=>({uci:f.uci,clocks:f.clocks,grade:f.grade,
        analysis:!f.analysis?null : i>=frames.length-3 ? f.analysis : {...f.analysis,lines:[]}}))
    });
  }
  function reset(setup,save=null) {
    cancelJobs();
    config={...setup};
    flipped=save?save.flipped:config.mode==='bot'?config.side==='b':!!config.startFlipped;
    date=save?.date || today();
    clock={w:config.time*60000,b:config.time*60000};
    frames=[config.startFen?C.next([],null,R.setup(config.startFen)):C.next([])];
    frames[0].clocks={...clock};
    if(save) {
      for(const [i,item] of save.game.entries()) {
        if(i) {
          const move=C.byUci(last(),item.uci);
          if(!move) throw Error('Invalid saved move');
          frames.push(C.next(frames,move));
        }
        last().clocks=item.clocks;
        if(!last().result) last().analysis=item.analysis;
        // Reconstruct mate from the board even if an older save called it Best.
        last().grade=!i?null:last().result?.reason==='Checkmate' ? 'Checkmate' :
          Object.hasOwn(C.ratings,item.grade) ? item.grade : null;
        if(i && save.ratingVersion!==2) {
          const previous=frames[i-1];
          if(previous.analysis?.lines?.length || C.selfmates.has(C.grade(previous,last()))) {
            last().grade=C.grade(previous,last()) || last().grade;
          }
        }
      }
      clock=save.clock;
      if(!last().analysis?.lines?.length && !last().result) last().analysis=null;
    }
    result=last().result||save?.result||null;
    view=frames.length-1;
    focusSquare=R.index(flipped?'e7':'e2');
    selected=null; hint=false; anchor=performance.now();
    $('announcement').textContent='';
    draw();
    record();
    analyse();
  }

  // A single queue keeps every played position, even when both people move quickly.
  // Cancelled work can never update a different game or a replayed variation.
  function cancelJobs() {
    serial++;
    clearTimeout(botTimer); botTimer=null;
    if(worker) worker.terminate();
    worker=null; job=null;
  }
  function analyse() {
    if(job) return;
    const i=frames.findIndex(f=>!f.analysis);
    if(i<0) { scheduleBot(); return; }
    const frame=frames[i], id=++serial;
    const options={
      history:frames.slice(Math.max(0,i-frame.state.halfmove),i).map(f=>f.key),
      ms:i===0?310:config.level==='Hard' && isBot()?820:460,
      maxDepth:7
    };
    job={id,i,frame};
    if(!worker && !noWorker) {
      try {
        worker=new Worker('worker.js?v=11');
        worker.onmessage=event=>complete(event.data);
        worker.onerror=event=>{
          event.preventDefault(); noWorker=true; cancelJobs(); analyse();
        };
      } catch { noWorker=true }
    }
    if(worker) worker.postMessage({id,state:frame.state,options});
    else {
      const fallback=()=>{
        if(job?.id===id) complete({id,analysis:Engine.search(frame.state,{...options,ms:100})});
      };
      if(globalThis.Engine) setTimeout(fallback,20);
      else {
        const script=document.createElement('script');
        script.src='engine.js?v=11'; script.onload=fallback;
        script.onerror=()=>toast('Analysis failed to load. Reload the page to retry.');
        document.head.append(script);
      }
    }
  }
  function complete({id,analysis}) {
    if(!job || job.id!==id) return;
    const {i,frame}=job;
    job=null; frame.analysis=analysis;
    for(const j of [i,i+1]) {
      if(j>0 && j<frames.length) frames[j].grade=C.grade(frames[j-1],frames[j]);
    }
    if(frame.grade) $('announcement').textContent=frame.san+', '+frame.grade;
    updateAnalysis();
    renderPlayers();
    record();
    analyse();
  }
  function scheduleBot() {
    if(editing || !isBot() || botTimer!==null || !last().analysis) return;
    const frame=last();
    botTimer=setTimeout(()=>{
      botTimer=null;
      if(last()!==frame || !isBot()) return;
      const uci=C.choose(frames,config.level);
      const m=C.byUci(frame,uci);
      if(m) play(m,true);
    },frames.length===1 ? 340 : motion()?720:480);
  }

  function tick() {
    const now=performance.now();
    if(editing) { anchor=now; return; }
    if(!result && frames.length>1 && config.time) {
      const side=last().state.turn;
      clock[side]=Math.max(0,clock[side]-(now-anchor));
      if(clock[side]===0) {
        const opponent=C.other(side);
        const pieces=last().state.board.filter(p=>p && C.side(p)===opponent && p.toLowerCase()!=='k');
        const loneKing=last().state.board.every(p=>!p || C.side(p)!==side || p.toLowerCase()==='k');
        const cannotMate=!pieces.length || (loneKing && pieces.length===1 && /[bn]/i.test(pieces[0]));
        result=cannotMate ? {reason:'Time out without mating material',winner:null} : {reason:'Time out',winner:opponent};
        finish();
      }
    }
    anchor=now;
    updateClocks();
  }
  function formatTime(ms) {
    if(!config.time) return '∞';
    const secs=Math.ceil(ms/1000);
    return String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
  }
  function updateClocks() {
    for(const side of ['w','b']) {
      const el=$('time-'+side);
      if(!el) continue;
      const t=atEnd()?clock[side]:showing().clocks[side];
      el.textContent=formatTime(t);
      el.parentNode.classList.toggle('low',!!config.time && t<30000);
    }
  }
  function play(move,bot=false,slide=true) {
    if(!bot && !canPlay()) return;
    tick();
    if(result) return;
    const watching=atEnd();
    const frame=C.next(frames,move);
    frame.clocks={...clock};
    frame.grade=C.grade(last(),frame);
    frames.push(frame);
    if(watching) view++;
    selected=null; hint=false;
    result=frame.result||null;
    $('announcement').textContent=frame.san;
    draw();
    if(watching && slide) animate(move.from,move.to);
    if(watching && move.castle) animate(rookStart(move),(move.from+move.to)/2);
    record();
    analyse();
    if(result) finish();
  }
  function animate(from,to) {
    if(!motion()) return;
    const a=point(from), b=point(to);
    const square=board.clientWidth/8;
    const el=squares[to].querySelector('.piece');
    if(el) el.animate([{transform:'translate('+(a.x-b.x)*square+'px,'+(a.y-b.y)*square+'px)'},{transform:'none'}],{duration:145,easing:'ease-out'});
  }
  function outcome() {
    return !result.winner?'Draw':C.color(result.winner)+' wins';
  }
  function finish() {
    clearTimeout(botTimer); botTimer=null;
    release();
    go(frames.length-1); record();
    // Leave the final board and both king markers unobstructed for recording.
    if(config.startFen) { if(modal.open) modal.close(); return; }
    dialog(outcome(),'<p class="game-result">'+resultBadge(result)+result.reason+' · '+(result.winner==='w'?'1–0':result.winner==='b'?'0–1':'½–½')+'</p>'+
      '<button class="primary" id="again">New game</button><button class="secondary" id="review">Review game</button>');
    $('again').onclick=$('newGame').onclick;
    if(practice) $('again').textContent='Try again';
    $('review').onclick=()=>modal.close();
  }
  function undo() {
    if(!canUndo()) return;
    cancelJobs();
    frames.pop();
    if(botSide() && last().state.turn===botSide()) frames.pop();
    clock={...last().clocks};
    if(!last().analysis?.lines?.length) last().analysis=null;
    result=null; anchor=performance.now();
    go(frames.length-1); record(); analyse();
  }
  function go(n) {
    release();
    selected=null; hint=false;
    const previous=view;
    view=Math.max(0,Math.min(frames.length-1,n));
    draw();
    if(Math.abs(view-previous)===1 && frames[previous]) {
      const forward=view>previous, m=frames[Math.max(view,previous)].move;
      const slide=(a,b)=>forward?animate(a,b):animate(b,a);
      slide(m.from,m.to);
      if(m.castle) slide(rookStart(m),(m.from+m.to)/2);
    }
  }
  function draw() {
    renderBoard(); renderPlayers(); updateAnalysis();
    $('lesson').hidden=!practice || !!config.startFen;
    if(!$('lesson').hidden) {
      const success=frames[5]?.move.enPassant;
      $('lesson').textContent=view<4?'Review the moves leading to d5':view===4?
        'En passant · Move e5 to d6':success?'En passant! The d5 pawn is gone.':'The chance has passed. Try again.';
    }
    $('undo').disabled=!canUndo() || !atEnd();
    $('resign').disabled=!!result;
    $('hint').disabled=!!showing().result || atEnd() && (!!result || isBot());
    $('first').disabled=$('prev').disabled=view===0;
    $('last').disabled=$('next').disabled=atEnd();
    $('copy').disabled=frames.length===1 && !config.startFen;
    $('restart').hidden=!config.startFen;
    $('restart').disabled=frames.length===1 && !result;
  }

  const squares=Array.from({length:64},(_,i)=>{
    const el=document.createElement('button');
    el.dataset.index=i;
    el.id='square-'+R.coord(i);
    el.className='sq';
    return el;
  });
  // For en passant the captured pawn is beside us, one rank off the landing square.
  const epPawn=m=>(m.from & 56) | (m.to & 7);
  const rookStart=m=>m.from+(m.castle==='k'?3:-4);
  function epDescription(m) {
    return 'En passant · '+R.coord(m.from)+' → '+R.coord(m.to)+' captures '+R.coord(epPawn(m));
  }
  function renderBoard() {
    const frame=showing(), {state,move,check}=frame;
    const targets=selected===null?[]:frame.legal.filter(m=>m.from===selected);
    const ep=targets.find(m=>m.enPassant);
    const castles=targets.filter(m=>m.castle);
    const order=flipped?squares.slice().reverse():squares;
    if(board.firstChild!==order[0]) board.replaceChildren(...order);
    for(let i=0;i<64;i++) {
      const square=squares[i], code=state.board[i], {x,y}=point(i);
      const coord=R.coord(i), target=targets.find(m=>m.to===i);
      const active=code && C.side(code)===state.turn && canPlay();
      const classes=['sq'];
      if((x+y)%2===1) classes.push('dark');
      if(i===move?.to || i===move?.from) classes.push('last');
      if(active) classes.push('playable');
      if(i===selected) classes.push('selected');
      if(target) {
        classes.push('legal');
        if(prefs.dots) classes.push(target.capture?'capture':'dot');
      }
      const epVictim=ep && i===epPawn(ep);
      const castle=target?.castle ? target : castles.find(m=>rookStart(m)===i);
      if(epVictim || castle) classes.push('legal');
      if(prefs.dots && epVictim) classes.push('ep-victim');
      if(prefs.dots && target?.enPassant) classes.push('ep-target');
      if(check && i===(state.turn==='w'?state.wk:state.bk)) classes.push('in-check');
      square.className=classes.join(' ');
      square.tabIndex=i===focusSquare?0:-1;
      const detail=epVictim || target?.enPassant ? epDescription(ep) :
        castle ? 'Castle '+(castle.castle==='k'?'kingside':'queenside') : '';
      square.title=detail;
      square.setAttribute('aria-label',coord+(code?' '+C.color(C.side(code))+' '+names[code.toLowerCase()]:'')+
        (detail?' '+detail:target?' legal move':''));
      square.setAttribute('aria-pressed',String(selected===i));
      const key=(code||'-')+String(prefs.coords)+flipped;
      if(square.dataset.draw!==key) {
        square.dataset.draw=key;
        square.innerHTML=(prefs.coords && x===0?'<span class="coord rank">'+coord[1]+'</span>':'')+
          (prefs.coords && y===7?'<span class="coord file">'+coord[0]+'</span>':'')+(code?piece(code):'');
      }
    }
    renderOverlay();
  }
  let markedFrame,markedGrade,markedFlip,markedResult;
  function renderOverlay() {
    const f=showing();
    for(const s of board.querySelectorAll('.error-move')) s.classList.remove('error-move');
    if(f.move && prefs.badges && C.errors.has(f.grade)) {
      squares[f.move.to].classList.add('error-move');
      squares[f.move.from].classList.add('error-move');
    }
    $('hint').classList.toggle('on',hint);
    // Preserve a visible annotation when analysis finishes on a different move.
    overlay.style.visibility=selected!==null?'hidden':'visible';
    const end=atEnd()?result:f.result;
    const showMark=(end || (f.move && f.grade)) && prefs.badges && !hint;
    if(showMark && markedFrame===f && markedGrade===f.grade && markedFlip===flipped && markedResult===end) return;
    overlay.replaceChildren();
    markedFrame=showMark?f:null;
    markedGrade=f.grade;
    markedFlip=flipped;
    markedResult=end;
    if(showMark) {
      const marks=end ? kingMarks(f.state,end) : [[f.move.to,badge(f.grade)]];
      for(const [square,html] of marks) {
        const {x,y}=point(square);
        overlay.insertAdjacentHTML('beforeend',html);
        const el=overlay.lastElementChild;
        el.style.left=(x+1)*12.5+'%';
        el.style.top=y*12.5+'%';
        if(x===7) el.classList.add('at-edge');
        if(y===0) el.classList.add('at-top');
      }
    }
    if(hint && f.analysis?.best) {
      const m=C.byUci(f,f.analysis.best);
      if(!m) return;
      const a=point(m.from), b=point(m.to);
      const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy);
      const angle=Math.atan2(dy,dx)*180/Math.PI;
      overlay.innerHTML='<svg class="arrow" viewBox="0 0 800 800"><g transform="translate('+(a.x*100+50)+' '+(a.y*100+50)+') rotate('+angle+')" fill="#fa9c22" opacity=".91">'+
        '<path stroke="rgba(110,64,5,.4)" stroke-width="2" d="M0 -9H'+(len*100-41)+'v-19l43 28-43 28V9H0Z"/></g></svg>';
    }
  }

  function renderPlayers() {
    const f=showing(), turn=f.state.turn;
    const captures={w:[],b:[]};
    for(const fr of frames.slice(1,view+1)) {
      if(fr.move.capture) captures[C.other(fr.state.turn)].push(fr.move.capture);
    }
    const balance=f.state.board.reduce((total,p)=>p?total+C.value(p)*(C.side(p)==='w'?1:-1):total,0);
    for(const side of ['w','b']) {
      const area=$(side===(flipped?'b':'w')?'bottom':'top');
      const bot=side===botSide(), active=side===turn && (!result || !atEnd());
      const adv=side==='w'?balance:-balance;
      const taken=captures[side].sort((a,b)=>C.value(a)-C.value(b)).map(piece).join('');
      const ownGrade=botSide() && !bot && atEnd() && view>1 && turn===side && frames[view-1].grade;
      let status='';
      if(!atEnd() && active) status='Review';
      else if(result && atEnd() && (side===result.winner || !result.winner && side===turn)) status=result.winner?'Winner':'Draw';
      else if(active && f.check) status='Check';
      else if(active && bot) status='Thinking…';
      const portrait=bot || (config.mode==='local' && side==='b')?'bot':'player';
      area.innerHTML=avatar(portrait)+'<div class="player-info"><strong></strong>'+
        (bot?'<span class="sr">Computer · '+config.level+'</span>':'')+
        (active && !status?'<span class="turn" aria-label="To move"></span>':'')+
        (status?'<span class="status '+(status==='Check'?'check':'')+'">'+status+'</span>':'')+
        (ownGrade?'<span class="own-mark">'+badge(ownGrade)+ownGrade+'</span>':'')+
        '<span class="captures">'+taken+(adv>0?'<b>+'+adv+'</b>':'')+'</span></div>'+
        (config.time?'<div class="clock'+(active?' active':'')+'">'+icon('clock')+'<span id="time-'+side+'"></span></div>':'');
      const name=area.querySelector('strong'), text=playerName(side);
      name.textContent=text.replace(/🇰🇷$/u,'').trimEnd();
      if(text.endsWith('🇰🇷')) name.insertAdjacentHTML('beforeend',Art.flag);
    }
    updateClocks();
  }

  $('whiteIcon').innerHTML=piece('P');
  $('blackIcon').innerHTML=piece('p');
  $('whiteMoves').insertAdjacentHTML('afterbegin',piece('P'));
  $('blackMoves').insertAdjacentHTML('afterbegin',piece('p'));
  const historyToggle=$('historyToggle');
  function applyHistoryLayout() {
    const expanded=prefs.historyOnly;
    $('analysis').classList.toggle('history-only',expanded);
    historyToggle.setAttribute('aria-expanded',String(expanded));
    historyToggle.innerHTML=expanded?icon('restore')+'Restore':icon('expand')+'Expand';
    historyToggle.title=expanded?'Restore all panels':'Expand move history';
  }
  applyHistoryLayout();
  historyToggle.onclick=()=>{
    prefs.historyOnly=!prefs.historyOnly;
    if(!practice) write(prefKey,prefs);
    applyHistoryLayout();
    if(!prefs.historyOnly) fitRatings();
    updateAnalysis();
    if(narrow.matches) historyToggle.scrollIntoView({block:'nearest'});
  };
  const countsPanel=$('counts');
  countsPanel.innerHTML=C.order.map(label=>
    '<div class="rating-row" role="listitem" title="'+C.ratings[label][2]+'">'+badge(label)+
    '<span>'+label+'</span><b class="count" data-count="w'+label+'">0</b>'+
    '<b class="count" data-count="b'+label+'">0</b></div>'
  ).join('');
  const counters=[...countsPanel.querySelectorAll('.count')];
  let lastMarkedCell;
  // Keep the two pawn headers aligned with the counts on systems that
  // reserve space for a scrollbar. Fit whole rows within the desktop panel.
  const ratingsHost=countsPanel.parentElement;
  function fitRatings() {
    if(prefs.historyOnly) return;
    const width=countsPanel.offsetWidth-countsPanel.clientWidth;
    ratingsHost.style.setProperty('--gutter',width+'px');
    if(narrow.matches) {
      countsPanel.style.removeProperty('--row-fit');
      return;
    }
    const height=countsPanel.clientHeight;
    if(!height) return;
    const ideal=Math.max(29,Math.min(40,innerHeight*.044));
    const step=height/Math.max(1,Math.round(height/ideal));
    countsPanel.style.setProperty('--row-fit',step+'px');
  }
  fitRatings();
  new ResizeObserver(fitRatings).observe(countsPanel);
  function showRating(frame) {
    if(prefs.historyOnly) return;
    const id=frame?.grade && C.other(frame.state.turn)+frame.grade;
    const cell=counters.find(el=>el.dataset.count===id);
    if(lastMarkedCell===cell) return;
    lastMarkedCell?.parentElement.classList.remove('recent');
    lastMarkedCell=cell;
    if(!cell) {
      if(!view) countsPanel.scrollTop=0;
      return;
    }
    const row=cell.parentElement;
    row.classList.add('recent');
    // Only move the ratings scroll area. Keep the board in place on phones.
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if(top<countsPanel.scrollTop-1 || bottom>countsPanel.scrollTop+countsPanel.clientHeight+1) {
      const height=row.getBoundingClientRect().height;
      const slots=Math.round(countsPanel.clientHeight/height);
      countsPanel.scrollTo({top:top-Math.floor(slots/2)*height,
        behavior:'instant'});
    }
  }

  let previousList,previousFeedback;
  const list=$('moves');
  function revealCurrentMove() {
    const current=list.querySelector('.current');
    if(!current) { list.scrollTop=0; return; }
    const r=current.parentElement.getBoundingClientRect(), box=list.getBoundingClientRect();
    if(r.bottom>box.bottom) list.scrollTop+=r.bottom-box.bottom;
    else if(r.top<box.top) list.scrollTop+=r.top-box.top;
  }
  new ResizeObserver(revealCurrentMove).observe(list);
  function pulse(el) {
    if(motion()) el.animate([
      {scale:'1',opacity:.65},{scale:'1.16',opacity:1,offset:.36},{scale:'1',opacity:1}
    ],{duration:400,easing:'ease-out'});
  }
  function updateAnalysis() {
    const frame=showing();
    const a=frame.analysis;
    const counts={};
    for(let i=1;i<=view;i++) {
      const f=frames[i], id=C.other(f.state.turn)+f.grade;
      if(f.grade) counts[id]=(counts[id]||0)+1;
    }
    for(const counter of counters) {
      const total=counts[counter.dataset.count]||0;
      if(counter.textContent!==String(total)) {
        counter.textContent=total;
        counter.setAttribute('aria-label',C.color(counter.dataset.count[0])+' '+total);
      }
      counter.classList.toggle('played',!!total);
    }
    // Preserve the move that forced mate when the only reply ends the game.
    const previous=frames[view-1];
    const rated=frame.grade==='Checkmate' && C.selfmates.has(previous?.grade) ? previous :
      frame.grade ? frame : previous;
    showRating(rated);
    const evaluation=$('evaluation');
    const shown=view===0 && !frame.custom ? {score:0,mate:null} : a;
    const score=shown?.score||0;
    evaluation.classList.toggle('flipped',flipped);
    // Hold the last measured position while the worker catches up. Only move
    // the boundary when the displayed position actually gets a score.
    const value=$('evalValue');
    if(shown) {
      evaluation.classList.toggle('negative',score<0);
      const share=shown.mate!=null ? (score>0?1:0) : .5+.46*Math.tanh(score/520);
      evaluation.style.setProperty('--share',share);
      const wide=document.documentElement.dataset.bar==='top';
      const formatted=wide && shown.mate==null ? (score/100).toFixed(2) : C.scoreText(shown,true);
      if(value.textContent!==formatted && view) pulse(value);
      value.textContent=formatted;
    } else {
      value.textContent='…';
      if(!view) {
        evaluation.classList.remove('negative');
        evaluation.style.setProperty('--share',.5);
      }
    }
    const label=frame.result?.winner?C.color(frame.result.winner)+' wins by checkmate':
      !shown?'Evaluating':score===0?'Equal position':(score>0?'White':'Black')+' ahead · '+C.scoreText(shown);
    evaluation.title=label;
    evaluation.setAttribute('aria-label','Position evaluation. '+label);
    renderOverlay();
    let html='';
    if(frames.length===1) {
      const prompt=result?result.reason:config.startFen?C.color(frame.state.turn)+' to move':'Make a move to begin';
      html='<div class="empty">'+prompt+'<button data-edit>'+icon('edit')+(config.startFen?'Edit position':'Set up position')+'</button></div>';
    } else {
      const root=frames[0].state, first=root.turn==='b'?0:1;
      for(let i=first;i<frames.length;i+=2) {
        html+='<div class="move-row"><span>'+(root.fullmove+(i-first)/2)+'.</span>';
        for(const j of [i,i+1]) {
          if(!j) { html+='<span aria-label="Black moves first">…</span>'; continue; }
          const f=frames[j];
          if(!f) break;
          html+='<button data-ply="'+j+'" class="'+(view===j?'current':'')+'" '+(view===j?'aria-current="step" ':'')+'title="'+(f.book||f.grade||'Analyzing')+'">'+
            f.san+(f.grade?badge(f.grade,f.result?.winner):'<span class="pending">…</span>')+'</button>';
        }
        html+='</div>';
      }
    }
    const changedMove=list.querySelector('.current')?.dataset.ply!==String(view);
    if(previousList!==html) {
      previousList=html;
      const scroll=list.scrollTop;
      list.innerHTML=html;
      list.scrollTop=scroll;
    }
    const feedback=$('feedback');
    let htmlFeedback='';
    const ep=prefs.dots && frame.legal.find(m=>m.enPassant && m.from===selected);
    if(atEnd() && result) {
      htmlFeedback=resultBadge(result)+'<span>'+outcome()+' · '+result.reason+'</span>';
    } else if(!atEnd()) {
      htmlFeedback='<span>'+(view ? frame.san+' · '+(frame.grade||'Analyzing')+' · '+C.scoreText(a):'Starting position')+'</span><button id="live">Return to game</button>';
    } else if(ep) {
      htmlFeedback='<span>'+epDescription(ep)+'</span>';
    } else if(hint && a?.best) {
      const m=C.byUci(frame,a.best);
      htmlFeedback='<span>Try '+R.san(frame.state,m,frame.legal)+' · '+R.coord(m.from)+' → '+R.coord(m.to)+'</span>';
    } else if(view) {
      // Keep the human's feedback visible while the opponent answers.
      const j=botSide() && view>1 && frame.state.turn===config.side ? view-1 : view;
      const f=frames[j], prev=frames[j-1];
      const best=C.byUci(prev,prev.analysis?.best);
      const corrective=C.improvements.has(f.grade);
      htmlFeedback=badge(f.grade)+'<span>'+f.san+' · '+(f.book||f.grade||'Analyzing…')+'</span>';
      if(corrective && best && prev.analysis.best!==f.uci) htmlFeedback+='<button id="better">Try '+R.san(prev.state,best,prev.legal)+'</button>';
    }
    feedback.hidden=!htmlFeedback;
    if(previousFeedback!==htmlFeedback) {
      previousFeedback=htmlFeedback;
      feedback.innerHTML=htmlFeedback;
    }
    if(changedMove) revealCurrentMove();
    if($('live')) $('live').onclick=()=>go(frames.length-1);
    if($('better')) $('better').onclick=()=>{
      go(view-(botSide() && frame.state.turn===config.side && view>1?2:1));
      hint=true; renderOverlay();
    };
  }

  function release() {
    if(!press) return;
    if(board.hasPointerCapture(press.id)) board.releasePointerCapture(press.id);
    squares[press.from].classList.remove('lift');
    $('floating')?.remove();
    board.querySelector('.over')?.classList.remove('over');
    press=null;
  }
  function targetAt(e) {
    const b=board.getBoundingClientRect();
    const x=Math.floor((e.clientX-b.left)*8/b.width), y=Math.floor((e.clientY-b.top)*8/b.height);
    return x<0||x>=8||y<0||y>=8?null:facing(8*y+x);
  }
  function movesTo(from,to) {
    if(from===null || to===null) return [];
    const f=last();
    // Tapping or dropping on the adjacent pawn is a shortcut for the same
    // legal diagonal capture. Never create a move outside the rules engine.
    const moves=f.legal.filter(m=>m.from===from &&
      (m.to===to || (m.enPassant && epPawn(m)===to) || (m.castle && rookStart(m)===to)));
    if(!moves.length) {
      const {board,turn,ep}=f.state, white=turn==='w', step=white?-8:8;
      if(board[from]===(white?'P':'p') && (from>>3)===(white?3:4) && Math.abs((from&7)-(to&7))===1) {
        const beside=(from&56)|(to&7);
        if(board[beside]===(white?'p':'P') && (to===beside || (to===beside+step && !board[to]))) {
          toast(ep===beside+step?'En passant would leave your king in check.':
            'En passant is only possible right after that pawn advances two squares.');
        }
      }
    }
    return moves;
  }
  function select(i) {
    if(!canPlay()) {
      if(!atEnd()) toast('Return to the latest move to play.');
      return;
    }
    const f=last();
    const candidates=movesTo(selected,i);
    if(candidates.length>1) { promote(candidates); return; }
    if(candidates.length) { play(candidates[0]); return; }
    const code=f.state.board[i];
    selected=code && C.side(code)===f.state.turn && selected!==i ? i : null;
    hint=false;
    renderBoard(); updateAnalysis();
  }
  board.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary || modal.open || press) return;
    const from=targetAt(e);
    if(from===null) return;
    e.preventDefault();
    focusSquare=from;
    const code=showing().state.board[from];
    if(!canPlay() || !code || C.side(code)!==last().state.turn) {
      select(from); return;
    }
    const repeat=from===selected;
    if(!repeat) select(from);
    if(selected!==from) return;
    press={from,code,id:e.pointerId,x:e.clientX,y:e.clientY,repeat,drag:false};
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove',e=>{
    if(!press || e.pointerId!==press.id) return;
    if(!press.drag && Math.hypot(e.clientX-press.x,e.clientY-press.y)<5) return;
    if(!press.drag) {
      press.drag=true;
      squares[press.from].classList.add('lift');
      const floating=document.createElement('div');
      floating.id='floating'; floating.innerHTML=piece(press.code);
      document.body.append(floating);
    }
    const el=$('floating');
    el.style.left=e.clientX+'px'; el.style.top=e.clientY+'px';
    board.querySelector('.over')?.classList.remove('over');
    const to=targetAt(e);
    if(to!==null) squares[to].classList.add('over');
  });
  board.addEventListener('pointerup',e=>{
    if(!press || press.id!==e.pointerId) return;
    const {from,drag,repeat}=press;
    const to=targetAt(e);
    release();
    if(!drag) { if(repeat) select(from); return; }
    if(!canPlay()) return;
    const moves=movesTo(from,to);
    if(moves.length>1) promote(moves);
    else if(moves.length) play(moves[0],false,moves[0].to!==to);
    else { selected=null; renderBoard(); updateAnalysis(); }
  });
  board.addEventListener('pointercancel',release);
  board.addEventListener('lostpointercapture',release);
  board.addEventListener('contextmenu',e=>e.preventDefault());
  board.addEventListener('click',e=>{
    if(e.detail===0 && e.target.closest('.sq')) select(+e.target.closest('.sq').dataset.index);
  });
  $('moves').onclick=e=>{
    if(e.target.closest('[data-edit]')) return openEditor();
    const cell=e.target.closest('[data-ply]');
    if(cell) go(+cell.dataset.ply);
  };
  $('flip').onclick=()=>{
    release(); flipped=!flipped; draw(); record();
  };
  $('undo').onclick=undo;
  $('hint').onclick=()=>{
    hint=!hint; selected=null;
    renderBoard(); updateAnalysis();
    if(hint && !showing().analysis) toast('Finding a move…');
  };
  $('first').onclick=()=>go(0);
  $('prev').onclick=()=>go(view-1);
  $('next').onclick=()=>go(view+1);
  $('last').onclick=()=>go(frames.length-1);
  $('copy').onclick=async()=>{
    const text=C.pgn(frames,result,{w:playerName('w'),b:playerName('b')},date);
    try { await navigator.clipboard.writeText(text); toast('Game copied as PGN'); }
    catch {
      dialog('Copy game','<textarea id="notation" readonly rows="10" style="width:100%"></textarea>');
      $('notation').value=text;
      $('notation').select();
    }
  };
  window.addEventListener('keydown',e=>{
    if(editing || modal.open || e.metaKey || e.ctrlKey || e.altKey || press) return;
    if(e.key==='Escape') { hint=false; selected=null; renderBoard(); updateAnalysis(); return; }
    const dir={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
    if(dir && e.target.closest('.sq')) {
      e.preventDefault();
      const a=facing(+e.target.dataset.index), b=a+dir;
      if(b<0 || b>63 || Math.abs(dir)===1 && a>>3!==b>>3) return;
      focusSquare=facing(b);
      renderBoard();
      squares[focusSquare].focus();
      return;
    }
    const action={ArrowLeft:'prev',ArrowRight:'next',Home:'first',End:'last',f:'flip',u:'undo',h:'hint',e:'editPosition',r:'restart'}[e.key];
    if(action) { e.preventDefault(); if(!e.repeat || dir) $(action).click(); }
  });

  function dialog(title,html) {
    release();
    $('dialogTitle').textContent=title;
    $('dialogBody').innerHTML=html;
    if(!modal.open) modal.showModal();
  }
  $('close').onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target===modal) {
    const b=modal.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) modal.close();
  }};
  function placePromotion() {
    const picker=$('promote');
    if(!picker || !modal.open) return;
    const cell=squares[+picker.dataset.square].getBoundingClientRect();
    const size=Math.min(cell.width,(window.innerHeight-40)/4);
    const lower=facing(+picker.dataset.square)>7;
    const top=lower?cell.bottom-4*size-32:cell.top;
    modal.style.setProperty('--pick-size',size+'px');
    modal.style.setProperty('--pick-top',Math.max(0,Math.min(top,innerHeight-4*size-32))+'px');
    modal.style.setProperty('--pick-left',(cell.left+(cell.width-size)/2)+'px');
    picker.classList.toggle('lower',lower);
  }
  window.addEventListener('resize',placePromotion);
  window.addEventListener('scroll',placePromotion,{passive:true});
  function promote(options) {
    const white=last().state.turn==='w';
    dialog('Promote your pawn','<div id="promote" data-square="'+options[0].to+'">'+options.map(({promotion:p})=>
      '<button aria-label="'+names[p]+'" data-promotion="'+p+'">'+piece(white?p.toUpperCase():p)+'</button>').join('')+'</div>');
    placePromotion();
    $('promote').firstElementChild.focus({preventScroll:true});
    $('promote').onclick=e=>{
      const button=e.target.closest('button');
      if(!button) return;
      modal.close();
      play(options.find(m=>m.promotion===button.dataset.promotion));
    };
  }
  function openEditor() {
    if(editing) return;
    release();
    if(modal.open) modal.close();
    editing=true;
    clearTimeout(botTimer); botTimer=null;
    PositionEditor.open({
      current:showing().state, initial:frames[0].state, flipped, ongoing:frames.length>1 && !result,
      onCancel() { editing=false; anchor=performance.now(); scheduleBot(); },
      onPlay(setup) { editing=false; reset(setup); window.scrollTo(0,0); }
    });
  }
  $('editPosition').onclick=openEditor;
  $('restart').onclick=()=>{
    if(!config.startFen) return;
    reset({...config,startFlipped:flipped});
    window.scrollTo(0,0);
  };
  function newGame() {
    const {mode,level,side,time}=config;
    const options={mode,level,side,time};
    const groups=[
      ['mode','Opponent',[['bot',icon('bot')+'Computer'],['local',icon('people')+'Two players']]],
      ['level','Computer level',[['Easy','Easy'],['Medium','Medium'],['Hard','Hard']]],
      ['side','Play as',[['w','White'],['random','Random'],['b','Black']]],
      ['time','Time per player',[[0,'∞'],[3,'3 min'],[5,'5 min'],[10,'10 min'],[30,'30 min']]]
    ];
    dialog('New game',groups.map(([key,label,items])=>
      '<div class="field" id="field-'+key+'"><span>'+label+'</span><div class="choices">'+items.map(([v,text])=>
        '<button data-key="'+key+'" data-choice="'+v+'" '+(v===0?'title="Untimed" aria-label="Untimed"':'')+'>'+text+'</button>').join('')+'</div></div>'
    ).join('')+'<p id="modeNote"></p><button id="start" class="primary">Start game</button>'+
      '<button id="positionFromNew" class="secondary">'+icon('edit')+'Set up position</button>');
    $('positionFromNew').onclick=openEditor;
    function update() {
      const local=options.mode==='local';
      $('field-level').hidden=$('field-side').hidden=local;
      $('modeNote').textContent=(local?'Take turns on this device. ':'')+(frames.length>1 && !result?'Starting a new game replaces this one.':'');
      $('modeNote').hidden=!$('modeNote').textContent;
      for(const b of modal.querySelectorAll('[data-key]')) b.setAttribute('aria-pressed',String(options[b.dataset.key])===b.dataset.choice);
    }
    update();
    for(const b of modal.querySelectorAll('[data-key]')) b.onclick=()=>{
      options[b.dataset.key]=b.dataset.key==='time'?Number(b.dataset.choice):b.dataset.choice;
      update();
    };
    $('start').onclick=()=>{
      if(options.side==='random') options.side=Math.random()<.5?'w':'b';
      modal.close(); reset(options);
    };
  }
  $('newGame').onclick=newGame;
  $('resign').onclick=()=>{
    const side=config.mode==='bot'?config.side:last().state.turn;
    dialog('Resign game?','<p>'+C.color(C.other(side))+' will win by resignation.</p><button id="confirm" class="primary danger">Resign</button><button id="cancel" class="secondary">Keep playing</button>');
    $('confirm').onclick=()=>{result={reason:'Resignation',winner:C.other(side)};finish()};
    $('cancel').onclick=()=>modal.close();
  };
  $('settings').onclick=()=>{
    dialog('Settings','<div class="field"><label for="nickname">Player name on this device</label><input id="nickname" maxlength="24" autocomplete="off" placeholder="You"></div>'+
      '<div class="field"><label for="theme">Board color</label><select id="theme"><option value="classic">Classic green</option><option value="sage">Sage</option><option value="coast">Coast</option><option value="walnut">Walnut</option></select></div>'+
      '<div class="field"><label for="bar">Evaluation bar</label><select id="bar"><option value="auto">Auto · top on small screens</option><option value="top">Above the board</option><option value="left">Left of the board</option></select></div>'+
      [['historyOnly','Expand move history'],['coords','Board coordinates'],['dots','Legal move dots'],['badges','Move ratings on the board'],['motion','Animate pieces and evaluation']].map(([id,label])=>
        '<label class="toggle"><input type="checkbox" id="'+id+'" '+((id==='motion'?motion():prefs[id])?'checked':'')+'>'+label+'</label>').join('')+
      '<button id="done" class="primary">Done</button>');
    $('theme').value=prefs.theme;
    $('nickname').value=prefs.nickname;
    $('bar').value=prefs.bar;
    for(const el of modal.querySelectorAll('select,input')) el.onchange=()=>{
      prefs[el.id]=el.type==='checkbox'?el.checked:el.value;
      if(el.id==='nickname') { prefs.nickname=cleanName(el.value); renderPlayers(); }
      if(el.id==='motion') applyMotion();
      if(el.id==='historyOnly') applyHistoryLayout();
      document.documentElement.dataset.theme=prefs.theme;
      if(!practice) write(prefKey,prefs);
      renderBoard(); placeBar();
    };
    $('done').onclick=()=>modal.close();
  };
  // A legal miniature where a single queen move reverses mate in one.
  // These positions are separate from the player's timers, history and saved game.
  $('example').onclick=()=>{
    const start=R.parse('3Q4/8/8/4N3/8/6pk/8/6BK w - - 0 40');
    const step=(state,uci)=>{
      const m=R.legal(state).find(move=>R.uci(move)===uci);
      return {state:R.play(state,m),m};
    };
    const mistake=step(start,'d8d4');
    const examples=[
      {state:start,button:'Start',text:'White can checkmate immediately. Compare the two queen moves.'},
      {...mistake,button:'Qd4',label:'Extinction',text:'The queen blocks the black king’s last escape. Black has only one legal move, pushing the pawn to g2.'},
      {...step(mistake.state,'g3g2'),button:'…g2#',label:'Checkmate',text:'Black’s pawn checks the king. White cannot capture it or escape. Black had no choice but to win.'},
      {...step(start,'d8h8'),button:'Qh8#',label:'Checkmate',text:'From the starting position, Qh8 gives immediate checkmate. White wins instead.'}
    ];
    dialog('Extinction','<div id="exampleBoard" role="img"></div><div class="choices" id="exampleSteps">'+
      examples.map((item,i)=>'<button data-step="'+i+'">'+item.button+'</button>').join('')+'</div><p id="exampleText"></p>');
    function showExample(i) {
      const {state,m,label,text}=examples[i];
      const board=$('exampleBoard');
      board.setAttribute('aria-label',examples[i].button+'. '+text);
      const markers=label==='Checkmate'?kingMarks(state):new Map(m?[[m.to,badge(label)]]:[]);
      board.innerHTML=state.board.map((p,n)=>{
        const dark=((n>>3)+n)%2;
        const changed=m && (m.from===n || m.to===n);
        const active=changed ? (i===1?' error-move':' last'):'';
        return '<div class="mini-sq'+(dark?' dark':'')+active+'">'+(p?piece(p):'')+
          (markers.get(n)||'')+'</div>';
      }).join('');
      $('exampleText').textContent=text;
      for(const b of $('exampleSteps').children) b.setAttribute('aria-pressed',+b.dataset.step===i);
    }
    $('exampleSteps').onclick=e=>{
      const b=e.target.closest('button');
      if(b) showExample(+b.dataset.step);
    };
    showExample(1);
  };
  $('ratingHelp').onclick=()=>{
    dialog('Move ratings','<p>Counts show each side’s moves up to the position you’re viewing. Select a move in the history to see its mark.</p>'+
      C.order.map(label=>'<div class="definition">'+badge(label)+'<div><strong>'+label+'</strong> · '+C.ratings[label][2]+'</div></div>').join('')+
      '<p>Disaster through Extinction require every legal reply to be checkmate. The grade depends on what you gave up.</p>'+
      '<p>Knightline estimates the value of each position. Evaluations can change with search depth.</p>');
    modal.scrollTop=0;
  };
  $('evaluation').onclick=()=>{
    const frame=showing(), a=frame.analysis, points=view===0 && !frame.custom?0:a?.score;
    const side=points>0?'White':'Black';
    const text=points==null?'Evaluating…':!points?'The position is even.':a.mate===0?side+' has won by checkmate.':
      a.mate!=null?side+' has a forced mate in '+Math.abs(a.mate)+'.':side+' has an estimated advantage of '+(Math.abs(points)/100).toFixed(2)+' pawns.';
    dialog('Position evaluation','<p><strong>'+text+'</strong></p><p>The larger section of the bar shows which side is ahead. One point is worth about a pawn. M3 means the engine sees checkmate in three moves.</p><p>Click a move in the history to see its evaluation.</p>');
  };
  $('help').onclick=()=>{
    dialog('How to play','<p><strong>White moves first.</strong> Drag a piece or select it and tap a highlighted square. Capture by landing on an opponent’s piece. Trap their king in check to win.</p>'+
      '<p><strong>Pieces</strong> · Rooks move straight, bishops diagonally, and queens do both. A knight moves two squares along one axis and one across. Kings move one square.</p>'+
      '<p><strong>Pawns</strong> · Move forward one square, or two on the first move. Capture one square diagonally forward. Reach the other end to promote.</p>'+
      '<p><strong>Castling</strong> · Move your king two squares toward a rook or select the king and tap that rook. Neither piece can have moved. The path must be clear, and the king cannot be in check or cross or land on an attacked square.</p>'+
      '<p><strong>En passant</strong> · If a pawn advances two squares and lands beside yours, you can capture it on your very next move. For example, after Black plays d7 to d5 beside your pawn on e5, move to d6 (marked e.p.) or tap the pawn on d5. Your king must stay safe. <a href="?practice=en-passant" target="_blank" rel="noopener">Practice en passant</a></p>'+
      '<p><strong>Practice</strong> · The timer starts after White’s first move. Choose ∞ in New game for untimed play. Threefold repetition and the fifty-move rule trigger a draw automatically.</p>'+
      '<p><strong>Custom positions</strong> · Press E or use the pencil in Move history. Arrange pieces, load a FEN or save a setup in this browser. Press R to restart a custom game.</p>'+
      '<p><strong>Controls</strong> · Use ← and → to review, H for a hint, F to flip and U to undo. Click the evaluation bar or the information icon beside Move ratings for details.</p>'+
      '<button class="primary" id="understood">Got it</button>');
    $('understood').onclick=()=>modal.close();
  };

  narrow.addEventListener('change',placeBar);
  placeBar();
  if(practice) {
    // Replay real moves so the temporary capture right comes from normal gameplay.
    // This untimed board never writes to the player's saved game or preferences.
    const exercise=()=>{
      const clock={w:0,b:0};
      const game=[null,'e2e4','a7a6','e4e5','d7d5'].map(uci=>({uci,clocks:clock}));
      reset({...defaults,mode:'local',time:0},{game,clock,flipped:false,ratingVersion:2});
    };
    $('lesson').hidden=false;
    $('newGame').textContent='Try again';
    $('newGame').onclick=exercise;
    exercise();
  } else {
    const save=read(storageKey);
    try { reset(save?.config||defaults,save); }
    catch(error) { if(!save) throw error; reset(defaults); }
  }
  setInterval(tick,200);
  window.addEventListener('pagehide',()=>{tick();record()});
})();
