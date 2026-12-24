// Knightline's piece set, avatars and interface icons. All paths use local coordinates.
globalThis.Art = (() => {
  const icons = {
    plus:'M12 5v14M5 12h14',
    edit:'m4 16 12-12q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1zM14 6l4 4M13 21h8',
    restart:'M4 10a8.5 8.5 0 1 1 1.5 7M4 4v6h6',
    pointer:'M4 3l6 17 2-7 7-2zM12 13l7 7',
    erase:'M3 12L13 2l8 8-11 11H8l-5-5q-2-2 0-4ZM6 9l8 8M10 21h11',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.6 2.5c-1.2.7-1.6 1-1.6 2.3M12 17h.01',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 16.7v-5.9M12 7.2h.01',
    settings:'M9.5 4.2 10.2 2h3.6l.7 2.2 2.6 1.5 2.2-.5 1.9 3.3-1.7 1.7v3.5l1.7 1.8-1.9 3.3-2.2-.5-2.6 1.5-.7 2.2h-3.6l-.7-2.2-2.6-1.5-2.2.5-1.9-3.3 1.7-1.8v-3.5L2.8 8.5l1.9-3.3 2.2.5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
    pulse:'M2 12h4l3.5-9 5 18 3.2-9H22',
    history:'M3 11a9 9 0 1 1 2.6 7.4M3 5v6h5.5M12 7v5l3.4 2',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    restore:'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
    copy:'M9 8h10q2 0 2 2v10q0 2-2 2H9q-2 0-2-2V10q0-2 2-2ZM16 5V4q0-2-2-2H5Q3 2 3 4v11q0 2 1 2',
    first:'M6 5v14M18 5l-7 7 7 7',last:'M18 5v14M6 5l7 7-7 7',
    prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    undo:'M9 4 3 10l6 6M3 10h10q8 0 8 9',
    hint:'M9 17c0-3-4-3.8-4-8a7 7 0 1 1 14 0c0 4.2-4 5-4 8zM10 21h4',
    flip:'M3 11V9q0-4 4-4h12M15 1.5 19 5l-4 3.5M21 13v2q0 4-4 4H5m4 3.5L5 19l4-3.5',
    flag:'M5 22V3c6-4 8 4 15 0v11c-7 4-9-4-15 0',
    close:'M6 6l12 12M6 18 18 6',
    check:'M5 12l4 4L19 6',good:'M8 10l3-5q1-4 3-1v5h5q2 0 1 3l-2 7H8zM4 10v9',
    book:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14',
    bot:'M12 7V3H9M6 7h12q3 0 3 3v7q0 3-3 3H6q-3 0-3-3v-7q0-3 3-3M8 12v3m8-3v3',
    people:'M14 21v-2a6 5 0 0 0-12 0v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 7m1 4q5 0 5 6',
    star:'M12 2 15 8.4l7 1-5 5 1.3 7-6.3-3.3-6.3 3.3 1.3-7-5-5 7-1Z',
    chevrons:'M5 7l7 7 7-7M5 13l7 7 7-7',
  };
  function icon(id) {
    return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="'+(id==='star'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(id==='check'?3.4:2)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
  }

  // The uploaded board has 87.5px squares. Keep its proportions at any zoom.
  const base='<path d="M19 79c0-10 1-13 10-14.3Q43.8 63 58.6 64.7c9 1.3 10 4.3 10 14.3Z"/>'+
    '<path class="glint" d="M20 77q0-10 8-11 18-2 32 .2 5 1 6 5c-9-5-38-5-46 0Z"/>'+
    '<path class="shade" d="M23 77.8h44.4q0-8-4-9 1 3-1 7H24Z"/>';
  const shapes = {
    p:'<path d="M21.5 78.7c.2-8 2.6-11.6 8.2-15.1 5.2-3.3 7.2-8.3 8.3-14.3h-5.4c-2.8 0-2.6-4.2.8-6.3l4.8-2.6a11.3 11.3 0 1 1 11.2 0l4.8 2.6c3.4 2.1 3.6 6.3.8 6.3h-5.4c1.1 6 3.1 11 8.3 14.3 5.6 3.5 8 7.1 8.2 15.1Z"/>'+
      '<path class="shade" d="M46 22q9 10-1 18l5 4 3 1-6-5q14-9-1-18M36 47h19q1 1-1 1h-6q2 12 9 16 7 4 8 13.5H23l.3-2.4h32.3q-.2-6-5-10-6-6-7.8-16.5H34Z"/>'+
      '<path class="glint" d="M34 31q1-10 13-9-9 1-13 9M23 75q1-7 8-11 6-4 9-14 0 12-7 16-6 3-10 9Z"/>',
    r:'<path d="M26.5 66 30 34h27.5L61 66Z"/>'+
      '<path class="shade" d="M30.5 36h26l3.2 28-5-.6q-2-23-24.2-27.4Z"/>'+
      '<path d="m23 19 1 12q.2 6 6 5l8-.4q5.8-.5 11.6 0l8 .4q5.8 1 6-5l1-12q-4-2-9.7-2l-1.6 8H50l-.8-9a38 38 0 0 0-10.8 0l-.8 9h-3.3l-1.6-8Q27 17 23 19Z"/>'+
      '<path class="shade" d="M62.9 20 62 30q0 5-5 5l-26-.4Q58 33 59 30l1-11Z"/>'+
      '<path class="glint" d="m25 20 6-1 1 4-5-1v9ZM40 17h8v2h-6l-2 4Z"/>'+base,
    n:'<path d="M27 66c2-8 6-12 12-17 4-3 6-7 5-11-3 5-9 7-13 7l-5 6q-2 3-7 0l-4-3q-3-2 0-7l8-12 3-8q2-3 5-4l2-6q1-3 4 0l5 5c12 1 21 9 25 20 3 10 1 21-2 30Z"/>'+
      '<path class="shade" d="M49 19c23 9 21 29 15 45l-14-1c15-19 6-36-1-44ZM43 49q5-6 0-14l-1 4q-5 4-10 5 10 1 13-4Z"/>'+
      '<path class="eye" d="M31 30q1-4 5-5c2 3-1 5-5 5Z"/>'+
      '<path class="glint" d="m16 44 9-14 3-8 4-3 3-7-1 8q-5 2-6 9Z"/>'+base,
    b:'<path d="M29 65C17 54 19 37 36 21q2-2 1-3a6.3 6.3 0 1 1 10.2-1.6Q38 31 39 46h6q0-13 6-22c14 13 16 31 6 41Z"/>'+
      '<path class="shade" d="M52 27q18 20 4 37H40Q63 53 52 27M44 10q1 5-3 13l-4 16q1-12 9-24Z"/>'+
      '<path class="glint" d="M24 52q-4-14 15-32-13 16-15 32Z"/>'+base,
    q:'<path d="M27 66 15 38a6.4 6.4 0 1 1 8-4l8.6 9.5-1-20.5a7.2 7.2 0 1 1 7.2.2l6 18.2 6-18.2a7.2 7.2 0 1 1 7.2-.2l-1 20.5 8.6-9.5a6.4 6.4 0 1 1 8 4l-12 28Z"/>'+
      '<path class="shade" d="M70 26q6 8-1 11L55 55l1-9 10-12q-3-6 4-8ZM70 40 60 64l-18-1q17-3 28-23M53 12q9 3 0 10l-6 15 4-15q-5-5 2-10Z"/>'+
      '<path class="glint" d="M30 17q1-7 9-5-6 0-9 5M17 39l3 1 8 22Z"/>'+base,
    k:'<path fill-rule="evenodd" d="M26 66 14 54C1 40 13 20 33 26l6 2v-5h-6v-9h6V8h9.5v6h6v9h-6v5l6-2C74.5 20 86.5 40 73.5 54l-12 12Zm11-24q-8-7-13-1-3 4 11 13h2Zm13.5 0v12h2q14-9 11-13-5-6-13 1Z"/>'+
      '<path class="shade" d="M72 32q11 12-3 24l-9 8-10-1q30-17 22-31M32 36q7 1 7 7v9l-1-11Z"/>'+
      '<path class="glint" d="M12 46q-3-19 16-20-15 3-16 20M40 10h7v2h-5v9h-2Z"/>'+base
  };
  function piece(code) {
    return '<svg aria-hidden="true" viewBox="0 0 87.5 87.5" class="piece '+(code===code.toUpperCase()?'ivory':'ebony')+'">'+shapes[code.toLowerCase()]+'</svg>';
  }

  const avatars = {
    bot: '<rect width="64" height="64" fill="#494744"/><path fill="#272522" d="M7 59q0-12 6-14l11-5v-4q-4-4-4-14Q20 8 32 8t12 14q0 10-4 14v4l11 5q6 2 6 14Z"/>',
    player: '<rect width="64" height="64" fill="#e9e8e6"/><path fill="#949391" d="M15 55q0-8 7-11 5-3 6-14h-5q-3-5 5-8a8 8 0 1 1 8 0q8 3 5 8h-5q1 11 6 14 7 3 7 11-14 4-34 0Z"/><path fill="#bdbcb9" d="M25 17q-1-9 8-9 6 5 0 13l4 6H26l4-5q-5-2-5-5Zm4 14h3q2 17-14 19l8-9Z"/><path fill="#d4d3d1" d="M25 15q1-7 7-7 4 4-1 9l-3 2Z"/>'
  };
  const avatar = id => '<svg class="avatar" viewBox="0 0 64 64" aria-hidden="true">'+avatars[id]+'</svg>';
  // Render the flag in the supplied player row even on systems without flag emoji.
  const flag='<svg class="flag" viewBox="0 0 72 48" role="img" aria-label="South Korea">'+
    '<rect width="72" height="48" fill="white"/><g transform="translate(36 24) rotate(33.69)">'+
    '<circle r="12" fill="#cd2e3a"/><path fill="#0047a0" d="M-12 0a6 6 0 0 0 12 0 6 6 0 0 1 12 0 12 12 0 0 1-24 0"/>'+
    '<path stroke="#151515" stroke-width="2" d="M-25-6v12m3-12v12m3-12v12M19-6v12m3-12v12m3-12v12"/>'+
    '<path stroke="white" d="M18 0h8"/></g><g transform="translate(36 24) rotate(-33.69)">'+
    '<path stroke="#151515" stroke-width="2" d="M-25-6v12m3-12v12m3-12v12M19-6v12m3-12v12m3-12v12"/>'+
    '<path stroke="white" d="M-23 0h2m39 0h2m4 0h2"/></g></svg>';
  return {piece,icon,avatar,flag};
})();
