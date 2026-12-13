/* Cinder Banner Tactics — mouse and keyboard input.
   Mouse: hover previews paths/forecasts, click moves and strikes,
   right-click cancels. Keyboard: arrows/WASD move the cursor,
   Enter/Space confirms (same as clicking the cursor tile), Esc cancels,
   Tab cycles strike targets, 1/2/U/E/H/M/P are command hotkeys. */
(function (CB) {
  'use strict';

  CB.hoverButton = null;

  function toGameCoords(canvas, event) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * CB.LAYOUT.W / rect.width,
      y: (event.clientY - rect.top) * CB.LAYOUT.H / rect.height
    };
  }

  function buttonAt(px, py) {
    for (var i = CB.uiButtons.length - 1; i >= 0; i--) {
      var b = CB.uiButtons[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
    }
    return null;
  }

  CB.attachInput = function (canvas) {
    var state = CB.state;

    canvas.addEventListener('mousemove', function (event) {
      var p = toGameCoords(canvas, event);
      var button = buttonAt(p.x, p.y);
      CB.hoverButton = button ? button.id : null;
      canvas.style.cursor = button ? 'pointer' : 'crosshair';
      var tile = CB.pixelToTile(p.x, p.y);
      state.hover = tile;
      if (tile && state.screen === 'battle' && !state.overlay) {
        state.cursor = tile;
      }
    });

    canvas.addEventListener('mouseleave', function () {
      state.hover = null;
      CB.hoverButton = null;
    });

    canvas.addEventListener('click', function (event) {
      canvas.focus();
      var p = toGameCoords(canvas, event);
      var button = buttonAt(p.x, p.y);
      if (button) { CB.pressButton(button.id); return; }
      var tile = CB.pixelToTile(p.x, p.y);
      if (tile && state.screen === 'battle') CB.clickTile(tile.x, tile.y);
    });

    canvas.addEventListener('contextmenu', function (event) {
      event.preventDefault();
      CB.cancelAction();
    });

    canvas.addEventListener('keydown', function (event) {
      var key = event.key;
      var lower = key.toLowerCase();
      var handled = true;

      if (key === 'ArrowUp' || lower === 'w') moveCursor(0, -1);
      else if (key === 'ArrowDown' || lower === 's') moveCursor(0, 1);
      else if (key === 'ArrowLeft' || lower === 'a') moveCursor(-1, 0);
      else if (key === 'ArrowRight' || lower === 'd') moveCursor(1, 0);
      else if (key === 'Enter' || key === ' ') confirmKey();
      else if (key === 'Escape') CB.cancelAction();
      else if (key === 'Tab') CB.cycleTarget();
      else if (lower === 'e') CB.pressButton('act-wait');
      else if (lower === 'u') CB.pressButton('act-undo');
      else if (key === '1') CB.pressButton('act-attack');
      else if (key === '2') CB.pressButton('act-ability');
      else if (lower === 'h') CB.pressButton('help');
      else if (lower === 'm') CB.pressButton('mute');
      else if (lower === 'p') {
        if (state.screen === 'battle') {
          state.overlay = state.overlay === 'pause' ? null : 'pause';
        }
      } else handled = false;

      if (handled) event.preventDefault();
    });

    function moveCursor(dx, dy) {
      if (state.screen !== 'battle' || state.overlay) return;
      state.cursor = {
        x: Math.max(0, Math.min(CB.BOARD_W - 1, state.cursor.x + dx)),
        y: Math.max(0, Math.min(CB.BOARD_H - 1, state.cursor.y + dy))
      };
      state.hover = state.cursor;
      CB.sfx.move();
    }

    function confirmKey() {
      if (state.overlay === 'help') { state.overlay = null; return; }
      if (state.overlay === 'pause') { state.overlay = null; return; }
      switch (state.screen) {
        case 'menu': CB.pressButton('menu-campaign'); break;
        case 'intro': CB.pressButton('intro-start'); break;
        case 'victory':
          CB.pressButton(state.stageIndex >= CB.STAGES.length - 1
            ? 'victory-again' : 'victory-next');
          break;
        case 'defeat': CB.pressButton('defeat-retry'); break;
        case 'battle': CB.clickTile(state.cursor.x, state.cursor.y); break;
      }
    }
  };
})(window.CB = window.CB || {});
