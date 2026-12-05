/* DINOSPEAR 9/12 "behind the scenes" V01 — a looping little film of someone at their desk at night building the update:
   typing, code scrolling on two screens, a coffee steaming, the 3D city spinning on the second screen. Drawn on a canvas
   (no downloads). Draws only while on screen. Put <canvas data-coder912></canvas> anywhere. */
(function () {
  var reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CODE = [
    ['const', ' update = ', 'new', ' DinoUpdate(', "'9/12'", ');'], ['update', '.add(', "'🦠 giant virus boss'", ');'], ['update', '.add(', "'🏙️ 3D city'", ');'],
    ['for', ' (const game ', 'of', ' games) game.', 'graphics', '(HD);'], ['if', ' (player.', 'medal', ' === ', "'platinum'", ') party();'], ['await', ' server.', 'push', '();'],
    ['// ', 'كل ساعة حاجة جديدة ⏰'], ['city', '.army += ', 'players', ' >= ', '25', ' ? 1 : 0;'], ['stars', '.rain(', '1000', ');'], ['launch', '(', "'2026-12-09T00:00'", ');']
  ];
  var COL = ['#c084fc', '#e2e8f0', '#f472b6', '#e2e8f0', '#86efac', '#e2e8f0'];
  function start(cv) {
    var g = cv.getContext('2d'), W, H, D = Math.min(2, devicePixelRatio || 1), t0 = performance.now(), vis = true, raf = 0;
    function fit() { W = cv.clientWidth || 320; H = cv.clientHeight || 200; cv.width = W * D; cv.height = H * D; g.setTransform(D, 0, 0, D, 0, 0); g.direction = 'ltr'; }
    fit(); addEventListener('resize', fit);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(draw); }).observe(cv);
    function rr(x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
    function screen(x, y, w, h, t, kind) {
      rr(x - 4, y - 4, w + 8, h + 8, 8, '#111827'); rr(x, y, w, h, 5, '#0b1020');
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (kind === 'code') {
        var lh = h / 9, typed = (t * 14) | 0, line = 0, shown = 0, scroll = Math.max(0, Math.floor(typed / 40) - 6);
        for (var i = scroll; i < scroll + 10; i++) {
          var L = CODE[i % CODE.length], cx = x + 8, cy = y + 10 + (i - scroll) * lh, chars = typed - i * 40;
          if (chars <= 0) break;
          g.font = '600 ' + Math.max(8, lh * 0.62) + 'px ui-monospace,Consolas,monospace'; g.textBaseline = 'top';
          g.fillStyle = '#475569'; g.fillText(String(i + 1).padStart(2, ' '), cx, cy); cx += lh * 1.4;
          for (var k = 0; k < L.length && chars > 0; k++) { var part = L[k].slice(0, chars); chars -= L[k].length; g.fillStyle = L[k][0] === "'" ? '#86efac' : L[k].slice(0, 2) === '//' ? '#64748b' : COL[k % COL.length]; g.fillText(part, cx, cy); cx += g.measureText(part).width; }
          if (chars <= 0 && Math.sin(t * 8) > 0) { g.fillStyle = '#f8fafc'; g.fillRect(cx + 1, cy, 2, lh * 0.7); }
        }
      } else {   // a little 3D city turning, + the virus
        var cx2 = x + w / 2, cy2 = y + h * 0.62, a = t * 0.6;
        g.fillStyle = '#1e3a8a'; g.fillRect(x, y, w, h);
        g.fillStyle = '#4d7c0f'; g.beginPath(); g.ellipse(cx2, cy2, w * 0.36, h * 0.16, 0, 0, 7); g.fill();
        for (var b = 0; b < 9; b++) { var ang = a + b * 0.7, px = cx2 + Math.cos(ang) * w * 0.26 * ((b % 3) / 3 + 0.4), py = cy2 + Math.sin(ang) * h * 0.1 * ((b % 3) / 3 + 0.4), bh = h * (0.12 + (b % 4) * 0.06), bw = w * 0.06;
          g.fillStyle = ['#f1e6d2', '#fde68a', '#e2e8f0'][b % 3]; g.fillRect(px - bw / 2, py - bh, bw, bh); g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(px - bw * 0.7, py - bh); g.lineTo(px, py - bh - bw * 0.7); g.lineTo(px + bw * 0.7, py - bh); g.fill(); }
        g.font = (h * 0.22) + 'px system-ui'; g.textAlign = 'center'; g.fillText('🦠', x + w * 0.82, y + h * 0.3 + Math.sin(t * 2) * 4); g.textAlign = 'start';
        g.fillStyle = '#fde68a'; g.font = '800 ' + (h * 0.1) + 'px system-ui'; g.fillText('9/12', x + 8, y + 6 + h * 0.1);
      }
      g.restore();
      // screen glow on the desk
      var gl = g.createRadialGradient(x + w / 2, y + h, 4, x + w / 2, y + h, w * 0.8); gl.addColorStop(0, 'rgba(129,140,248,.18)'); gl.addColorStop(1, 'rgba(129,140,248,0)'); g.fillStyle = gl; g.fillRect(x - w * 0.4, y, w * 1.8, h * 1.6);
    }
    function draw(now) {
      raf = 0; if (!vis || !cv.isConnected) return;
      var t = (now - t0) / 1000; if (reduce) t = 6;
      // room
      var bgc = g.createLinearGradient(0, 0, 0, H); bgc.addColorStop(0, '#1e1b4b'); bgc.addColorStop(1, '#0f172a'); g.fillStyle = bgc; g.fillRect(0, 0, W, H);
      // window with the night and the moon
      rr(W * 0.04, H * 0.08, W * 0.2, H * 0.34, 6, '#0b1240'); g.fillStyle = '#fef9c3'; g.beginPath(); g.arc(W * 0.1, H * 0.17, H * 0.04, 0, 7); g.fill();
      for (var s = 0; s < 6; s++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.6 * Math.abs(Math.sin(t + s))) + ')'; g.fillRect(W * (0.06 + s * 0.03), H * (0.12 + (s * 37 % 20) / 100), 1.5, 1.5); }
      g.strokeStyle = '#334155'; g.lineWidth = 3; g.strokeRect(W * 0.04, H * 0.08, W * 0.2, H * 0.34); g.beginPath(); g.moveTo(W * 0.14, H * 0.08); g.lineTo(W * 0.14, H * 0.42); g.stroke();
      // desk
      var dy = H * 0.72; rr(0, dy, W, H * 0.06, 0, '#7c4a2d'); g.fillStyle = '#5b3420'; g.fillRect(0, dy + H * 0.06, W, H);
      // two screens
      var sw = W * 0.34, sh = H * 0.36;
      screen(W * 0.3, dy - sh - H * 0.1, sw, sh, t, 'code');
      screen(W * 0.66, dy - sh * 0.85 - H * 0.1, sw * 0.8, sh * 0.85, t, 'city');
      g.fillStyle = '#111827'; g.fillRect(W * 0.3 + sw / 2 - 4, dy - H * 0.1, 8, H * 0.1); g.fillRect(W * 0.66 + sw * 0.4 - 4, dy - H * 0.1, 8, H * 0.1);
      // the person (back view, hoodie), head bobbing a little, hands typing
      var px = W * 0.47, py = H * 0.98, bob = Math.sin(t * 2) * 1.5;
      rr(px - W * 0.09, py - H * 0.34, W * 0.18, H * 0.4, W * 0.05, '#7c3aed');                              // hoodie
      g.fillStyle = '#6d28d9'; g.beginPath(); g.arc(px, py - H * 0.36 + bob, H * 0.1, Math.PI, 0); g.fill();   // hood
      g.fillStyle = '#5b3a24'; g.beginPath(); g.arc(px, py - H * 0.42 + bob, H * 0.085, 0, 7); g.fill(); g.fillStyle = '#3f2717'; g.beginPath(); g.arc(px, py - H * 0.45 + bob, H * 0.07, Math.PI, 0); g.fill();       // hair
      g.fillStyle = '#e5e7eb'; g.beginPath(); g.arc(px - H * 0.085, py - H * 0.42 + bob, H * 0.025, 0, 7); g.arc(px + H * 0.085, py - H * 0.42 + bob, H * 0.025, 0, 7); g.fill();   // headphones
      g.strokeStyle = '#e5e7eb'; g.lineWidth = 3; g.beginPath(); g.arc(px, py - H * 0.42 + bob, H * 0.09, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      // keyboard and hands
      rr(px - W * 0.12, dy - H * 0.03, W * 0.24, H * 0.03, 3, '#1f2937');
      for (var h = -1; h <= 1; h += 2) { var tap = Math.max(0, Math.sin(t * 18 + h * 1.7)) * 3; g.fillStyle = '#f2c9a0'; g.beginPath(); g.ellipse(px + h * W * 0.05, dy - H * 0.035 - tap, W * 0.022, H * 0.018, 0, 0, 7); g.fill(); }
      // coffee with steam
      var mx = W * 0.2, my = dy; rr(mx - 9, my - 22, 18, 22, 4, '#f8fafc'); g.strokeStyle = '#f8fafc'; g.lineWidth = 3; g.beginPath(); g.arc(mx + 10, my - 12, 5, -1.4, 1.4); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (var k = 0; k < 2; k++) { g.beginPath(); for (var j = 0; j < 12; j++) { var sy = my - 26 - j * 3, sx = mx - 3 + k * 6 + Math.sin(t * 3 + j * 0.6 + k) * 3; j ? g.lineTo(sx, sy) : g.moveTo(sx, sy); } g.stroke(); }
      // a little dino figure on the desk
      g.font = (H * 0.09) + 'px system-ui'; g.fillText('🦖', W * 0.9, dy - 2);
      if (!reduce) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
  }
  function go() { document.querySelectorAll('canvas[data-coder912]').forEach(function (c) { if (!c.dsOn) { c.dsOn = 1; start(c); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
