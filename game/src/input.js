// VIRELIA BELT SURVEY — input.js
// Keyboard + mouse state for the game. Tracks held keys and canvas clicks
// translated into world coordinates.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    scanHeld: false, mineHeld: false,
    click: null, // {worldX, worldY, consumed} set on pointerdown
    onKey: null, // callback(code) for one-shot keys (E, R, Tab, P, Enter)
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function onKeyDown(e) {
    if (keyMap[e.code] !== undefined) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Space') {
      input.mineHeld = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyE') {
      input.scanHeld = true;
      e.preventDefault();
      return;
    }
    if (['KeyR', 'Tab', 'KeyP', 'Enter'].includes(e.code)) {
      e.preventDefault();
      if (input.onKey) input.onKey(e.code);
    }
  }

  function onKeyUp(e) {
    if (keyMap[e.code] !== undefined) input[keyMap[e.code]] = false;
    if (e.code === 'Space') input.mineHeld = false;
    if (e.code === 'KeyE') input.scanHeld = false;
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      consumed: false,
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return input;
}
