(function (global) {
  'use strict';

  var ctx = null;
  var soundEnabled = true;
  var musicEnabled = false;
  var musicTimer = null;
  var musicStep = 0;

  function ensureCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, endFreq, delay) {
    if (!soundEnabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.1, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function startMusic() {
    if (!musicEnabled || musicTimer) return;
    var ac = ensureCtx();
    if (!ac) return;
    var notes = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 220.0];
    musicTimer = setInterval(function () {
      if (!musicEnabled || !ctx || ctx.state !== 'running') return;
      var freq = notes[musicStep % notes.length];
      musicStep++;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.02, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.25);
    }, 1150);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  global.ArrowSound = {
    unlock: function () {
      ensureCtx();
      if (musicEnabled) startMusic();
    },
    setSound: function (v) { soundEnabled = !!v; },
    setMusic: function (v) {
      musicEnabled = !!v;
      if (musicEnabled) startMusic();
      else stopMusic();
    },
    click: function () { tone(540, 0.055, 'triangle', 0.06, 360); },
    exit: function (combo) {
      var scale = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      var f = scale[Math.min(combo || 0, scale.length - 1)];
      tone(f, 0.16, 'sine', 0.11, f * 1.18);
    },
    blocked: function () { tone(165, 0.09, 'triangle', 0.12, 90); },
    undo: function () { tone(450, 0.1, 'sine', 0.06, 310); },
    hint: function () {
      tone(659.25, 0.15, 'sine', 0.07);
      tone(987.77, 0.22, 'triangle', 0.05, 0, 0.07);
    },
    victory: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, 0.34, 'sine', 0.1, 0, i * 0.075);
      });
    },
    gameOver: function () {
      [329.63, 293.66, 246.94].forEach(function (f, i) {
        tone(f, 0.3, 'triangle', 0.08, f * 0.94, i * 0.11);
      });
    },
  };
})(window);
