// The editor works on a draft. Only Start position hands a validated FEN to the game.
globalThis.PositionEditor=(()=>{
  'use strict';
  const R=Rules, {piece,icon}=Art;
  const key='knightline.positions.v1', rights='KQkq';
  const name=p=>(p===p.toUpperCase()?'White ':'Black ')+
    ({k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'})[p.toLowerCase()];
  const button=(id,label,symbol)=>'<button id="'+id+'">'+(symbol?icon(symbol):'')+label+'</button>';
  const choice=(id,items)=>'<div class="choices" id="'+id+'">'+items.map(([v,label])=>
    '<button data-value="'+v+'">'+label+'</button>').join('')+'</div>';

  function layout() {
    return '<div class="modal-head"><h2 id="editorTitle">'+icon('edit')+'Set up position</h2>'+
      '<button class="icon-btn" id="setupClose" aria-label="Cancel position setup">'+icon('close')+'</button></div>'+
      '<div class="setup-body"><div class="setup-left">'+
      '<div id="setupBoard" role="group" aria-label="Position editor board"></div>'+
      '<div class="setup-bar">'+button('setupUndo','Undo','undo')+button('setupClear','Clear')+
      button('setupStandard','Standard')+button('setupFlip','Flip','flip')+'</div></div>'+
      '<div class="setup-tools">'+choice('setupTab',[['pieces','Setup'],['library','FEN &amp; saved']])+
      '<div id="setupPieces">'+
      '<div class="setup-heading"><strong>Pieces</strong><button data-tool="move">'+icon('pointer')+
      'Move</button><button data-tool="erase">'+icon('erase')+'Erase</button></div>'+
      '<div id="pieceTray">'+[...'KQRBNPkqrbnp'].map(p=>
        '<button title="'+name(p)+'" aria-label="'+name(p)+'" data-tool="'+p+'">'+piece(p)+'</button>').join('')+'</div>'+
      '<div class="setup-caption">Drag pieces or tap to place. Right-click to erase.</div>'+
      '<div class="setup-group"><strong>Side to move</strong>'+
      choice('setupTurn',[['w',piece('P')+'White'],['b',piece('p')+'Black']])+'</div>'+
      '<div class="setup-group"><strong>Play mode</strong>'+
      choice('setupMode',[['local',icon('people')+'Both sides'],['bot',icon('bot')+'Computer']])+
      '<div class="setup-inline" id="setupBot" hidden><select aria-label="Play as" id="setupSide">'+
      '<option value="w">Play White</option><option value="b">Play Black</option></select>'+
      '<select aria-label="Computer level" id="setupLevel"><option>Easy</option><option selected>Medium</option><option>Hard</option></select></div></div>'+
      '<details id="setupRules"><summary>Castling &amp; en passant</summary>'+
      '<div class="setup-rights">'+['White O-O','White O-O-O','Black O-O','Black O-O-O'].map((label,i)=>
        '<label><input type="checkbox" data-right="'+i+'">'+label+'</label>').join('')+'</div>'+
      '<label class="setup-inline">En passant target<select id="setupEP"></select></label></details></div>'+
      '<div id="setupLibrary" hidden><div class="setup-group"><label for="setupFen">Position (FEN)</label>'+
      '<textarea id="setupFen" rows="3" spellcheck="false" autocapitalize="off" maxlength="256"></textarea>'+
      '<div class="setup-inline">'+button('loadFen','Load FEN')+button('copyFen','Copy FEN','copy')+'</div></div>'+
      '<div class="setup-group"><label for="setupName">Save this position</label>'+
      '<div class="setup-inline"><input id="setupName" maxlength="48" placeholder="Position name" autocomplete="off">'+button('savePosition','Save')+'</div>'+
      '<div class="setup-caption">Saved in this browser. Copy the FEN to use it elsewhere.</div></div>'+
      '<div class="setup-group"><label for="setupSaved">Saved positions</label><select id="setupSaved"></select>'+
      '<div class="setup-inline">'+button('loadPosition','Load')+button('deletePosition','Delete')+'</div></div>'+
      '<div id="setupSources" class="setup-inline">'+button('setupCurrent','Current board')+button('setupRoot','Game start')+'</div></div></div></div>'+
      '<div class="setup-footer"><span id="setupMessage" role="status"></span><button id="startPosition" class="primary">Start position'+icon('next')+'</button></div>';
  }

  function open({current,initial,flipped,ongoing,onCancel,onPlay}) {
    const $=id=>document.getElementById(id), dlg=$('positionEditor');
    dlg.innerHTML=layout();
    const board=$('setupBoard'), fen=$('setupFen'), message=$('setupMessage'), ep=$('setupEP');
    const saved=$('setupSaved'), title=$('setupName'), undo=[];
    const clone=s=>({...s,board:s.board.slice()});
    let draft=clone(current), tool='move', mode='local', from=null, drag=null, dirty=false, start=null;
    let focus=R.index('e4'), library=[];
    const face=i=>flipped?63-i:i;
    const report=(msg,error=false)=>{
      message.classList.toggle('error',error);
      message.textContent=msg;
    };
    const status=()=>report(ongoing?'Starting replaces the current game.':'Untimed · '+(mode==='local'?'You control both sides':'Play the computer'));
    const press=(id,value)=>{
      for(const el of $(id).children) el.setAttribute('aria-pressed',el.dataset.value===value);
    };
    const choices=(id,fn)=>$(id).onclick=e=>{
      const el=e.target.closest('[data-value]');
      if(el) fn(el.dataset.value);
    };
    function setTool(value) {
      tool=value; from=null;
      for(const el of dlg.querySelectorAll('[data-tool]')) el.setAttribute('aria-pressed',el.dataset.tool===tool);
      board.dataset.tool=tool;
      board.querySelector('.picked')?.classList.remove('picked');
    }
    const cells=Array.from({length:64},(_,i)=>{
      const el=document.createElement('button');
      el.className='setup-square'+((i%8+(i>>3))%2?' dark':'');
      el.dataset.square=i;
      return el;
    });
    function render() {
      const active=board.contains(document.activeElement);
      for(let i=0;i<64;i++) {
        const el=cells[i], p=draft.board[i], sq=R.coord(i), n=face(i);
        el.innerHTML=(n%8===0?'<span class="coord rank">'+sq[1]+'</span>':'')+
          (n>=56?'<span class="coord file">'+sq[0]+'</span>':'')+(p?piece(p):'');
        el.tabIndex=focus===i?0:-1;
        el.setAttribute('aria-label',sq+', '+(p?name(p):'empty'));
        el.classList.toggle('picked',from===i);
      }
      board.replaceChildren(...(flipped?[...cells].reverse():cells));
      if(active) cells[focus].focus({preventScroll:true});
      $('setupUndo').disabled=!undo.length;
      press('setupTurn',draft.turn);
      const allowed=R.castleOptions(draft.board);
      for(const el of dlg.querySelectorAll('[data-right]')) {
        const i=Number(el.dataset.right);
        el.disabled=!allowed.includes(rights[i]);
        el.checked=!!(draft.castle & (1<<i));
      }
      ep.replaceChildren(new Option('None','-'),...R.epOptions(draft.board,draft.turn).map(s=>new Option(s,s)));
      ep.value=draft.ep===-1?'-':R.coord(draft.ep);
      ep.disabled=ep.options.length===1;
      fen.value=R.fen(draft); dirty=false;
      status();
    }
    function replace(next) {
      if(R.fen(next)!==R.fen(draft)) {
        undo.push(draft);
        if(undo.length>200) undo.shift();
      }
      from=null;
      draft=next;
      render();
    }
    function arrange(to,p,origin=null) {
      if(to===origin || (origin===null && draft.board[to]===p)) return;
      const next=clone(draft), b=next.board;
      if(origin!==null) b[origin]=null;
      if(p==='K'||p==='k') {
        const prior=b.indexOf(p);
        if(prior!==-1) b[prior]=null;
      }
      b[to]=p;
      // Moving a king/rook away revokes its rights. Placement never invents rights.
      const possible=R.castleOptions(b);
      for(let i=0;i<4;i++) if(!possible.includes(rights[i])) next.castle&=~(1<<i);
      next.ep=-1; next.halfmove=0;
      replace(next);
    }
    function tap(i) {
      focus=i;
      if(tool==='erase') arrange(i,null);
      else if(tool!=='move') arrange(i,tool);
      else if(from===null || from===i) {
        from=from===i || !draft.board[i]?null:i;
        render();
      } else arrange(i,draft.board[from],from);
    }

    function stopDrag() {
      if(!drag) return;
      const old=drag;
      drag=null;
      old.ghost?.remove();
      old.el.classList.remove('drag-origin');
      board.querySelector('.drop')?.classList.remove('drop');
      if(dlg.hasPointerCapture(old.id)) dlg.releasePointerCapture(old.id);
    }
    function target(e) {
      const b=board.getBoundingClientRect(), x=Math.floor((e.clientX-b.left)*8/b.width), y=Math.floor((e.clientY-b.top)*8/b.height);
      return x<0 || x>7 || y<0 || y>7?null:face(8*y+x);
    }
    dlg.onpointerdown=e=>{
      if(e.button!==0 || drag || !e.isPrimary) return;
      const el=e.target.closest('[data-square],#pieceTray button');
      if(!el) return;
      e.preventDefault();
      const i=el.dataset.square===undefined?null:Number(el.dataset.square);
      const p=i===null?el.dataset.tool:tool==='move'?draft.board[i]:null;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,i,p,el};
      dlg.setPointerCapture(e.pointerId);
    };
    dlg.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId || !drag.p) return;
      if(!drag.ghost) {
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        const ghost=document.createElement('div');
        ghost.id='setupGhost'; ghost.innerHTML=piece(drag.p);
        ghost.style.width=board.clientWidth/8+'px';
        dlg.append(ghost); drag.ghost=ghost;
        if(drag.i!==null) drag.el.classList.add('drag-origin');
      }
      drag.ghost.style.left=e.clientX+'px'; drag.ghost.style.top=e.clientY+'px';
      board.querySelector('.drop')?.classList.remove('drop');
      cells[target(e)]?.classList.add('drop');
    };
    dlg.onpointerup=e=>{
      if(!drag || drag.id!==e.pointerId) return;
      const {i,p,ghost,el}=drag, to=target(e);
      stopDrag();
      if(ghost) {
        if(to!==null) { focus=to; arrange(to,p,i); setTool('move'); }
      } else if(i===null) setTool(el.dataset.tool);
      else if(to===i) tap(i);
    };
    dlg.onpointercancel=dlg.onlostpointercapture=stopDrag;
    board.oncontextmenu=e=>{
      e.preventDefault();
      const i=target(e);
      if(i!==null) { stopDrag(); arrange(i,null); }
    };
    dlg.onclick=e=>{
      const el=e.target.closest('[data-tool],[data-square]');
      if(!el || (e.detail && el.closest('#pieceTray,#setupBoard'))) return;
      if(el.dataset.tool) setTool(el.dataset.tool);
      else tap(Number(el.dataset.square));
    };
    board.onkeydown=e=>{
      const dir=({ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1})[e.key];
      if(dir) {
        e.preventDefault();
        const a=face(focus), b=a+dir;
        if(b<0 || b>63 || (Math.abs(dir)===1 && (a>>3)!==(b>>3))) return;
        cells[focus].tabIndex=-1;
        focus=face(b);
        cells[focus].tabIndex=0; cells[focus].focus();
      } else if(e.key==='Delete'||e.key==='Backspace') {
        e.preventDefault(); arrange(focus,null);
      }
    };
    $('setupUndo').onclick=()=>{ if(undo.length) { draft=undo.pop(); from=null; render(); } };
    $('setupClear').onclick=()=>{
      replace({...R.start(),board:Array(64).fill(null),castle:0,turn:draft.turn});
      setTool('K');
    };
    $('setupStandard').onclick=()=>{replace(R.start()); setTool('move');};
    $('setupFlip').onclick=()=>{ flipped=!flipped; render(); };
    choices('setupTurn',turn=>{ if(turn!==draft.turn) replace({...draft,turn,ep:-1}); });
    choices('setupMode',value=>{
      mode=value; press('setupMode',mode);
      $('setupBot').hidden=mode==='local';
      status();
    });
    for(const el of dlg.querySelectorAll('[data-right]')) el.onchange=()=>{
      const bit=1<<Number(el.dataset.right);
      replace({...draft,castle:el.checked?draft.castle|bit:draft.castle&~bit});
    };
    ep.onchange=()=>replace({...draft,ep:ep.value==='-'?-1:R.index(ep.value),halfmove:0});
    $('setupRules').ontoggle=e=>{
      if(e.currentTarget.open) e.currentTarget.scrollIntoView({block:'nearest'});
    };
    function validated() {
      try {
        const state=R.setup(dirty?fen.value:R.fen(draft));
        if(dirty) replace(state);
        return state;
      } catch(err) {
        report(err.message,true);
        return null;
      }
    }
    function tab(value) {
      press('setupTab',value);
      $('setupLibrary').hidden=value!=='library';
      $('setupPieces').hidden=value!=='pieces';
      if(value==='library') setTool('move');
    }
    choices('setupTab',value=>{
      if(dirty && value==='pieces' && !validated()) return;
      tab(value);
    });
    fen.oninput=()=>{dirty=true; report('Load FEN to preview the new position.');};
    fen.onkeydown=e=>{
      if(e.key==='Escape' && dirty) {
        e.preventDefault(); e.stopPropagation();
        fen.value=R.fen(draft); dirty=false; status();
      }
    };
    $('loadFen').onclick=()=>{ if(validated()) report('Position loaded.'); };
    $('copyFen').onclick=async()=>{
      if(!validated()) return;
      try { await navigator.clipboard.writeText(fen.value); report('FEN copied.'); }
      catch { fen.focus(); fen.select(); report('Copy the selected FEN.'); }
    };
    function refresh() {
      let ok=true;
      try {
        library=JSON.parse(localStorage.getItem(key)||'[]');
        if(!Array.isArray(library) || library.some(item=>!item || typeof item.name!=='string'||typeof item.fen!=='string')) throw Error();
      } catch { library=[]; ok=false; }
      saved.replaceChildren(...library.map((item,i)=>new Option(item.name,String(i))));
      if(!library.length) saved.add(new Option(ok?'No saved positions':'Storage unavailable',''));
      $('savePosition').disabled=!ok;
      saved.disabled=$('loadPosition').disabled=$('deletePosition').disabled=!library.length;
    }
    function store(list) {
      try { localStorage.setItem(key,JSON.stringify(list)); refresh(); return true; }
      catch { report('Saving failed. Copy the FEN to keep this position.',true); return false; }
    }
    $('savePosition').onclick=()=>{
      const label=title.value.trim();
      if(!label) { report('Give the position a name.',true); title.focus(); return; }
      if(!validated()) return;
      refresh();
      if($('savePosition').disabled) { report('Storage unavailable. Copy the FEN instead.',true); return; }
      if(library.some(item=>item.name===label)) {
        report('That name is taken. Choose another name.',true); title.select(); return;
      }
      if(store([{name:label,fen:fen.value,flipped},...library])) {
        title.value=''; report('Position saved in this browser.');
      }
    };
    function loadState(state) {
      replace(state); setTool('move'); tab('pieces'); report('Position loaded.');
    }
    $('setupCurrent').onclick=()=>loadState(clone(current));
    $('setupRoot').onclick=()=>loadState(clone(initial));
    $('loadPosition').onclick=()=>{
      const item=library[saved.value];
      try {
        const state=R.setup(item.fen);
        flipped=!!item.flipped;
        loadState(state);
      } catch(err) { report(err.message,true); }
    };
    $('deletePosition').onclick=()=>{
      const entry=library[saved.value];
      if(!entry || !confirm('Delete “'+entry.name+'” from this browser?')) return;
      refresh();
      const kept=library.filter(p=>p.name!==entry.name || p.fen!==entry.fen);
      if(!$('savePosition').disabled && kept.length<library.length && store(kept)) report('Saved position deleted.');
    };

    $('startPosition').onclick=()=>{
      const state=validated();
      if(!state) return;
      start={mode,time:0,level:$('setupLevel').value,side:$('setupSide').value,
        startFen:R.fen(state),startFlipped:flipped};
      dlg.close();
    };
    $('setupClose').onclick=()=>dlg.close();
    dlg.onclose=()=>{
      stopDrag();
      dlg.replaceChildren();
      dlg.onclose=dlg.onclick=dlg.onpointerdown=dlg.onpointermove=dlg.onpointerup=dlg.onpointercancel=dlg.onlostpointercapture=null;
      if(start) onPlay(start);
      else onCancel();
    };
    press('setupMode',mode); tab('pieces'); setTool('move'); refresh(); render();
    dlg.showModal();
  }
  return {open};
})();
