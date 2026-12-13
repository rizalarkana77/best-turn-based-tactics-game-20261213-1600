/* Cinder Banner Tactics — synthesized sound effects (WebAudio).
   No audio files: every cue is oscillators and filtered noise, so the
   game stays fully offline. M toggles mute; nothing plays before the
   first user gesture, per browser autoplay rules. */
(function (CB) {
  'use strict';

  var ctx = null;
  CB.muted = false;

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (CB.muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, filterFreq, gain, delay, type) {
    if (CB.muted) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = filterFreq;
    var g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }

  CB.sfx = {
    select:  function () { tone(660, 0.07, 'triangle', 0.08, 880); },
    move:    function () { noise(0.06, 500, 0.05); },
    confirm: function () { tone(523, 0.09, 'triangle', 0.1); tone(784, 0.12, 'triangle', 0.1, null, 0.07); },
    cancel:  function () { tone(392, 0.1, 'triangle', 0.08, 262); },
    slash:   function () { noise(0.16, 2600, 0.2); tone(190, 0.14, 'sawtooth', 0.06, 70); },
    bow:     function () { tone(900, 0.18, 'sine', 0.1, 300); noise(0.1, 1800, 0.08, 0.02); },
    fire:    function () { noise(0.5, 400, 0.28, 0, 'lowpass'); tone(90, 0.45, 'sine', 0.22, 40); },
    heal:    function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.09, null, i * 0.09); }); },
    miss:    function () { noise(0.18, 1200, 0.1); tone(500, 0.16, 'sine', 0.05, 240); },
    crit:    function () { noise(0.22, 3200, 0.26); tone(1200, 0.2, 'square', 0.07, 500); tone(140, 0.25, 'sawtooth', 0.12, 60, 0.03); },
    death:   function () { tone(220, 0.4, 'triangle', 0.14, 55); noise(0.3, 300, 0.12, 0, 'lowpass'); },
    shield:  function () { tone(440, 0.2, 'triangle', 0.1, 660); tone(880, 0.25, 'sine', 0.06, null, 0.08); },
    poison:  function () { tone(700, 0.25, 'sine', 0.08, 350); },
    turn:    function () { tone(587, 0.1, 'triangle', 0.07); },
    victory: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.13, null, i * 0.14); }); },
    defeat:  function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.45, 'triangle', 0.13, null, i * 0.2); }); }
  };

  CB.toggleMute = function () {
    CB.muted = !CB.muted;
    if (!CB.muted) CB.sfx.select();
    return CB.muted;
  };
})(window.CB = window.CB || {});
