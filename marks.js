// White foregrounds for the move-rating circles. Use paths so the punctuation
// keeps its weight and spacing across platforms, including at history-row size.
globalThis.Marks = (() => {
  'use strict';
  const bang = '<path d="M2 0h11q2 0 2 2l-1 37q0 2-2 2H3q-2 0-2-2L0 2Q0 0 2 0Z"/>'+
    '<rect x=".4" y="49" width="14.2" height="14" rx="1.6"/>';
  const question = '<path d="M1 7Q8 0 18 0C28 0 35 5.7 35 15.7c0 13-15 15.5-15 24.5q0 1.8-1.8 1.8H9.6Q8 42 8 40.3v-3.4c0-11.6 13.8-13.9 13.8-20.3 0-6.1-8.7-6.2-14.2-.5q-1.2 1.2-2.3-.3L.6 9.4Q-.3 8 1 7Z"/>'+
    '<rect x="7.1" y="49" width="14.1" height="14" rx="1.6"/>';

  // One full-weight question mark at every size. Negative spacing overlaps
  // the curves of adjacent marks while the stems and dots remain distinct.
  const punctuation = {
    '!': [bang,15,63,0], '!!': [bang,15,63,10], '!!!': [bang,15,63,9],
    '?': [question,36,63,0], '??': [question,37,63,-4.5],
    '???': [question,32,56,-6], '????': [question,26.5,47,-6],
    '?????': [question,22,40,-5.25]
  };
  const thumb = '<path d="M38 44c8-6 15-11 17-23q1-5 5-4c8 2 7 11 4 19q-1 4 3 4h8c5 0 6 5 4 9q3 5-1 10 2 4-2 8 0 8-8 8-8 0-21-3l-9-1Z"/>'+
    '<rect x="22" y="42" width="12" height="30" rx="2"/>';
  const shapes = {
    draw: '<path fill="currentColor" d="M14 32q10 0 13-10h8v32H24V40H14ZM57 19h11L37 81H26Zm-4 38q1-13 17-13 16 0 16 12 0 9-12 14l-5 3h17v8H52q0-11 14-18 9-4 9-7 0-4-5-4-6 0-6 5Z"/>',
    flag: '<path fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" d="M27 35 40 79"/><path fill="currentColor" d="M33 31c13-15 27 2 38-11q4-4 5 0l7 22q1 3-3 5c-11 12-29-3-39 10Z"/>',
    timeout: '<path fill="currentColor" fill-rule="evenodd" d="M41 12h18v7h-5v4a29 29 0 1 1-8 0v-4h-5Zm9 20a20 20 0 1 0 .01 40A20 20 0 1 0 50 32ZM48 38h4l3 15-5 5-5-5Z"/>',
    '#': '<path fill="currentColor" d="M36 19h10l-2 14h15l2-14h10l-2 14h11v10H67l-2 14h12v10H63l-2 14H51l2-14H38l-2 14H26l2-14H17V57h13l2-14H20V33h14ZM42 43l-2 14h15l2-14Z" fill-rule="evenodd"/>',
    crown: '<path fill="#191916" d="M17 37q-2-6 3-3l16 11 12-23q2-4 4 0l12 23 16-11q5-3 3 3L72 73q-1 3-4 3H32q-3 0-4-3Z"/>',
    diamond: '<path d="M13 38 23 22l9 16Zm14-18h19l-9.5 16Zm14 18 9-16 9 16Zm13-18h19l-9.5 16Zm14 18 9-16 10 16ZM13 41h21l11 43Zm25 0h24L50 88Zm28 0h21L55 84Z"/>',
    star: '<path d="M48 17q2-5 4 0l8 21 21 1q5 .1 2 4L66 57l6 21q1 5-3 3L50 69 31 81q-4 2-3-3l6-21-17-14q-3-4 2-4l21-1Z"/>',
    thumb,
    down: '<g transform="translate(0 100) scale(1 -1)">'+thumb+'</g>',
    check: '<path d="M17 48 27 38q2-2 4 0l12 12 27-27q2-2 4 0l10 10q2 2 0 4L45 76q-2 2-4 0L17 52q-2-2 0-4Z"/>',
    book: '<path d="M15 22q17-1 32 6v49q-14-7-32-6Zm70 0q-17-1-32 6v49q14-7 32-6Z"/>',
    fine: '<path d="M17 50 26 41q2-2 4 0l12 12 7-7-6-6q-2-2 0-4l8-8q2-2 4 0l6 6 9-9q2-2 4 0l9 9q2 2 0 4l-9 9 6 6q2 2 0 4l-9 9q-2 2-4 0l-6-6-17 17q-2 2-4 0L17 54q-2-2 0-4Z"/>',
    dubious: '<path d="M29 21v58q-8 0-8-8V29q0-8 8-8Zm5 0h35q9 0 9 9v40q0 9-9 9H34Z"/>',
    miss: '<circle cx="50" cy="50" r="27.5" fill="none" stroke="white" stroke-width="11"/><circle cx="50" cy="50" r="10.5"/>',
    cross: '<path d="M22 34q-2-2 0-4l9-9q2-2 4 0l15 16 15-16q2-2 4 0l9 9q2 2 0 4L63 50l15 15q2 2 0 4l-9 9q-2 2-4 0L50 63 35 78q-2 2-4 0l-9-9q-2-2 0-4l15-15Z"/>',
    burst: '<path stroke="white" stroke-width="2.7" stroke-linejoin="round" d="m50 18 6 13 12-8-2 15 15-1-10 12 11 8-15 3 5 14-14-7-8 15-8-15-14 7 5-14-15-3 11-8-10-12 15 1-2-15 12 8Z"/>',
    execution: '<g stroke="white" stroke-width="4" stroke-linecap="round"><path d="M29 19v63m42-63v63M36 82h28"/></g>'+
      '<path d="M35 21q0-3 3-3h24q3 0 3 3v4l-30 7Zm0 14 30-7v5q0 2-2 2l-25 6q-3 .6-3-2ZM35 68h30v4q0 2-2 2h-5c-3 0-3-3-8-3s-5 3-8 3h-5q-2 0-2-2Z"/>',
    extinction: '<path fill-rule="evenodd" d="M28 39 66 14 50 35l33-18-18 32 20-14-24 37a23.5 23.5 0 1 1-33-33Zm9 12a6 6 0 1 0 0 12 6 6 0 1 0 0-12Zm12 13a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 1 0 0-7.2Z"/>'
  };

  function place(shape,x,y,sx=1,sy=1) {
    return '<g transform="translate('+x+' '+y+') scale('+sx.toFixed(3)+' '+sy.toFixed(3)+')">'+shape+'</g>';
  }
  for(const [mark,[glyph,width,height,gap]] of Object.entries(punctuation)) {
    const first=(100-mark.length*(width+gap)+gap)/2;
    const [w,h]=[glyph===bang?15:35,63];
    shapes[mark]=Array.from(mark,(_,i)=>place(glyph,first+i*(width+gap),(100-height)/2,width/w,height/h)).join('');
  }
  shapes['?!']=place(question,20,18.5)+place(bang,60,18.5);
  shapes['!?']=place(bang,23,18.5)+place(question,43,18.5);
  const icons=new Map(Object.entries(shapes).map(([name,art])=>[name,
    '<svg viewBox="0 0 100 100" class="mark-art" aria-hidden="true" fill="white" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>']));
  return {svg: mark=>icons.get(mark)||''};
})();
