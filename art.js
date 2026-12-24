// Knightline's piece set, avatars and interface icons. All paths use local coordinates.
globalThis.Art = (() => {
  const icons = {
    plus:'M12 5v14M5 12h14',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.6 2.5c-1.2.7-1.6 1-1.6 2.3M12 17h.01',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 16.7v-5.9M12 7.2h.01',
    settings:'M9.5 4.2 10.2 2h3.6l.7 2.2 2.6 1.5 2.2-.5 1.9 3.3-1.7 1.7v3.5l1.7 1.8-1.9 3.3-2.2-.5-2.6 1.5-.7 2.2h-3.6l-.7-2.2-2.6-1.5-2.2.5-1.9-3.3 1.7-1.8v-3.5L2.8 8.5l1.9-3.3 2.2.5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
    pulse:'M2 12h4l3.5-9 5 18 3.2-9H22',
    history:'M3 11a9 9 0 1 1 2.6 7.4M3 5v6h5.5M12 7v5l3.4 2',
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

  const base = '<path d="M23 75h54l8 10v5H15v-5z"/><path class="shade" d="M19 85h62l1 3H18z"/><path class="detail" d="M24 76h52"/>';
  const shapes = {
    p: '<path d="M21 89v-6q1-6 11-12 10-7 10-19h-6a4 4 0 0 1 0-8h5a15 15 0 1 1 18 0h5a4 4 0 0 1 0 8h-6q0 12 10 19 10 6 11 12v6Z"/>'+
      '<path class="shade" d="M54 17q13 17-10 27h12Q72 30 54 17M46 54q7 18 14 22 6 4 6 8H23v3h54q0-7-5-11-15-10-16-22Z"/>'+
      '<path class="detail" d="M37 52h26"/>',
    r:'<path d="M20 16h13v10h10V16h14v10h10V16h13v22l-9 7 2 24 5 6H22l5-6 2-24-9-7Z"/>'+
      '<path class="shade" d="M58 45h11l2 25H60zM22 36h56l-8 7H30z"/>'+
      '<path class="detail" d="M23 37h54M29 45h42M27 68h46"/>'+base,
    n:'<path d="M22 76c1-13 12-18 19-25q7-6 7-14-4 8-16 10l-10 9q-5 3-10-3l-3-6 16-25 10-5-1-10q8 1 13 8c22 1 36 17 33 43l-3 18Z"/>'+
      '<path class="shade" d="M46 17c20 7 27 30 17 57h12c7-31-1-54-29-57M49 37Q54 56 30 66q12-9 16-15z"/>'+
      '<path class="detail" d="M54 23q18 13 11 39M15 46l1-2"/><path class="eye" d="M27 30q4-6 10-5-3 7-10 5Z"/>'+base,
    b:'<circle cx="50" cy="14" r="7"/><path d="M33 58c-18-14 5-31 17-39l8 6-11 16 16-11q20 17 4 28l-1 8q1 5 10 10H24q9-5 10-10Z"/>'+
      '<path class="shade" d="M64 34q3 19-14 24l3 8 6 8h12q-9-6-6-16 12-7-1-24Z"/>'+
      '<path class="detail" d="M32 58h36M33 66h34"/>'+base,
    q:'<path d="M13 28 31 48l-2-29 14 24 7-31 7 31 14-24-2 29 18-20-14 33-3 8 7 7H23l7-7-3-8Z"/>'+
      '<path class="shade" d="m81 40-9 21-4 8 5 5H59l7-15Z"/>'+
      '<path class="detail" d="M28 61q22-6 44 0M31 68q19-4 38 0"/>'+
      '<circle cx="13" cy="27" r="5.5"/><circle cx="29" cy="18" r="5.5"/><circle cx="50" cy="12" r="5.5"/><circle cx="71" cy="18" r="5.5"/><circle cx="87" cy="27" r="5.5"/>'+base,
    k:'<path d="M46 28V19h-8v-7h8V5h8v7h8v7h-8v9Z"/>'+
      '<path d="M50 43c-3-9-10-15-18-15-17-1-23 15-12 27l9 9v6l-6 6h54l-6-6v-6l9-9c11-12 5-28-12-27-8 0-15 6-18 15Z"/>'+
      '<path class="shade" d="M72 31q9 14-14 28l1 9 4 6h10l-4-5v-6q26-24 3-32Z"/>'+
      '<path class="detail" d="M30 63q20-7 40 0M30 70q20-6 40 0M50 40v12"/>'+base
  };
  function piece(code) {
    return '<svg aria-hidden="true" viewBox="0 0 100 100" class="piece '+(code===code.toUpperCase()?'ivory':'ebony')+'">'+shapes[code.toLowerCase()]+'</svg>';
  }

  const avatars = {
    bot: '<rect width="64" height="64" fill="#aaa0ea"/><path fill="#877dce" d="M0 47L64 15v49H0Z"/><path fill="#f6f2ff" d="m51 5 1.6 5.4L58 12l-5.4 1.7L51 19l-1.7-5.3L44 12l5.3-1.6ZM8 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>'+
      '<g stroke="#282441" stroke-width="3"><path d="M32 13v9"/><circle fill="#fff" cx="32" cy="10" r="4"/><rect fill="#d3c9ff" x="4" y="30" width="56" height="14" rx="5"/><rect fill="#f7f7fe" x="9" y="19" width="46" height="36" rx="14"/></g><rect x="15" y="26" width="34" height="22" fill="#2b2945" rx="10"/><path stroke="#89fddd" stroke-width="5" stroke-linecap="round" d="M25 35v4m14-4v4"/>',
    player:'<rect width="64" height="64" fill="#ffe0a1"/><circle fill="#fff5cd" cx="43" cy="20" r="12"/><path fill="#dda567" d="M0 35 23 11l33 39H0Z"/><path fill="#fff2d4" d="m11 24 12-13 14 17-10-5-4 3-5-5Z"/><path fill="#79a88d" d="M0 25 27 43 64 22v42H0Z"/><path fill="#37776a" d="M0 35q29 6 64 26v3H0Z"/><path fill="#1f4c48" d="M0 63q52-18 64-21v22H0Z"/><path fill="#1e4745" d="m52 24-6 15h3l-6 10h18l-6-10h3Zm-12 9-5 12h2l-5 9h16l-5-9h2Z"/>'
  };
  const avatar = id => '<svg class="avatar" viewBox="0 0 64 64" aria-hidden="true">'+avatars[id]+'</svg>';
  return {piece,icon,avatar};
})();
