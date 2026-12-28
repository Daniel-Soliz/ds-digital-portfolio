/* Fundo interativo: os pontos se reorganizam conforme a rolagem e reagem ao dedo ou mouse. */
(function () {
  var canvas = document.getElementById('fundo');
  var ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var button = document.getElementById('pausa');
  var paused = false;
  var W = 0, H = 0, N = 0, points = [], shapes = [];
  var stage = 0, target = 0, time = 0, last = 0, frame = 0;
  var mouse = { x: -999, y: -999, force: 0 }, waves = [];
  var ids = ['inicio', 'experiencia', 'projetos', 'competencias', 'contato'];

  function build() {
    shapes = [[], [], [], [], []];
    for (var i = 0; i < N; i++) {
      var t = i / N, a = i * 2.399963, y = 1 - 2 * t, r = Math.sqrt(1 - y * y);
      shapes[0].push([Math.cos(a) * r, y, Math.sin(a) * r]);                       // esfera
      var turn = t * Math.PI * 9 + (i % 2) * Math.PI;                              // trajetória em hélice
      shapes[1].push([Math.cos(turn) * .55, t * 2.8 - 1.4, Math.sin(turn) * .55]);
      var cols = Math.ceil(Math.sqrt(N)), gx = (i % cols) / (cols - 1) - .5, gz = Math.floor(i / cols) / (cols - 1) - .5;
      shapes[2].push([gx * 3.4, .7 + Math.sin(gx * 9) * Math.cos(gz * 8) * .18, gz * 2.6]); // malha
      var k = i % 3, c = [[-.95, -.45, 0], [.95, -.15, 0], [-.1, .85, 0]][k];      // três grupos
      shapes[3].push([c[0] + Math.cos(a) * r * .48, c[1] + y * .48, c[2] + Math.sin(a) * r * .48]);
      var u = i * 2.399963, v = t * Math.PI * 2;                                   // anel
      shapes[4].push([Math.cos(v) * (1.1 + Math.cos(u) * .22), Math.sin(v) * (1.1 + Math.cos(u) * .22), Math.sin(u) * .22]);
    }
  }
  function resize() {
    var ratio = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var count = W < 700 ? 260 : 440;
    if (count !== N) {
      N = count; build();
      points = shapes[0].map(function () { return { x: Math.random() * W, y: Math.random() * H }; });
    }
    measure();
  }
  function measure() {
    var value = 0;
    for (var i = 1; i < ids.length; i++) {
      var node = document.getElementById(ids[i]);
      if (!node) continue;
      var t = Math.max(0, Math.min(1, (innerHeight * .9 - node.getBoundingClientRect().top) / (innerHeight * .7)));
      value += t * t * (3 - 2 * t);
    }
    // No fim da página o último desenho aparece inteiro.
    var left = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (left < 200) value = Math.max(value, 4 - Math.max(0, left) / 200);
    target = value;
  }
  function draw(ease) {
    ctx.clearRect(0, 0, W, H);
    var index = Math.min(3, Math.floor(stage)), t = stage - index;
    var wide = W >= 900;
    var scale = Math.min(W, H) * (wide ? .34 : .36);
    var centers = wide ? [[.73, .52], [.82, .5], [.5, .6], [.5, .5], [.74, .5]] : [[.66, .9], [.84, .5], [.5, .62], [.5, .5], [.5, .6]];
    var cx = (centers[index][0] * (1 - t) + centers[index + 1][0] * t) * W;
    var cy = (centers[index][1] * (1 - t) + centers[index + 1][1] * t) * H;
    var yaw = time * .12 + scrollY * .0016 + (mouse.x < 0 ? 0 : (mouse.x / W - .5) * .8);
    var tilt = -.25 + (mouse.y < 0 ? 0 : (mouse.y / H - .5) * .5);
    // Os desenhos planos ficam de frente para não sumirem de lado.
    var flat = Math.max(0, 1 - Math.abs(stage - 3)) + Math.max(0, 1 - Math.abs(stage - 4)) * .8;
    yaw = yaw * (1 - flat) + Math.sin(time * .25 + scrollY * .002) * .5 * flat;
    var cosY = Math.cos(yaw), sinY = Math.sin(yaw), cosX = Math.cos(tilt), sinX = Math.sin(tilt);
    var shown = [];
    for (var i = 0; i < N; i++) {
      var a = shapes[index][i], b = shapes[index + 1][i];
      var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      var rx = x * cosY - z * sinY, rz = x * sinY + z * cosY;
      var ry = y * cosX - rz * sinX; rz = y * sinX + rz * cosX;
      var depth = 3.4 / (3.4 + rz);
      var px = cx + rx * scale * depth, py = cy + ry * scale * depth;
      var dx = px - mouse.x, dy = py - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 130 && d > 0) { var push = (1 - d / 130) * 55 * mouse.force; px += dx / d * push; py += dy / d * push; }
      for (var w = 0; w < waves.length; w++) {
        var wx = px - waves[w].x, wy = py - waves[w].y, wd = Math.sqrt(wx * wx + wy * wy) || 1;
        var near = 1 - Math.abs(wd - waves[w].age * 520) / 60;
        if (near > 0) { var kick = near * 34 * (1 - waves[w].age); px += wx / wd * kick; py += wy / wd * kick; }
      }
      var p = points[i];
      p.x += (px - p.x) * ease; p.y += (py - p.y) * ease;
      shown.push([p.x, p.y, depth, d]);
    }
    var soft = 1 - .45 * Math.max(0, 1 - Math.abs(stage - 2)) - (wide ? 0 : .3 * Math.min(1, stage));
    var reach = wide ? 34 : 30;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(126,200,230,' + (.17 * soft) + ')';
    ctx.beginPath();
    for (var m = 0; m < N; m++) for (var n = m + 1; n < N; n++) {
      var lx = shown[m][0] - shown[n][0], ly = shown[m][1] - shown[n][1];
      if (lx * lx + ly * ly < reach * reach) { ctx.moveTo(shown[m][0], shown[m][1]); ctx.lineTo(shown[n][0], shown[n][1]); }
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(169,234,203,' + (.55 * mouse.force) + ')';
    ctx.beginPath();
    for (var q = 0; q < N; q++) if (shown[q][3] < 150) { ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(shown[q][0], shown[q][1]); }
    ctx.stroke();
    for (var s = 0; s < N; s++) {
      var alpha = Math.max(.15, Math.min(1, (shown[s][2] - .65) * 1.7)) * soft;
      ctx.fillStyle = (s % 4 === 0 ? 'rgba(167,139,250,' : 'rgba(169,234,203,') + alpha + ')';
      var size = Math.max(.6, shown[s][2] * (wide ? 2 : 1.7));
      ctx.beginPath(); ctx.arc(shown[s][0], shown[s][1], size, 0, 6.2832); ctx.fill();
    }
  }
  function moving() { return !paused && !still.matches; }
  function loop(now) {
    frame = 0;
    if (document.hidden) return;
    var delta = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!moving()) { stage = target; waves = []; mouse.force = 0; draw(1); return; }
    time += delta;
    stage += (target - stage) * .09;
    mouse.force *= .97;
    waves = waves.filter(function (w) { w.age += delta * 1.1; return w.age < 1; });
    draw(.14);
    frame = requestAnimationFrame(loop);
  }
  function wake() { if (!frame) frame = requestAnimationFrame(loop); }
  function follow(x, y) { if (moving()) { mouse.x = x; mouse.y = y; mouse.force = 1; wake(); } }
  addEventListener('scroll', function () { if (moving()) { measure(); wake(); } }, { passive: true });
  addEventListener('resize', function () { resize(); wake(); }, { passive: true });
  addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') follow(e.clientX, e.clientY); }, { passive: true });
  // touchmove continua avisando enquanto a página rola.
  addEventListener('touchmove', function (e) { if (e.touches[0]) follow(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  addEventListener('pointerdown', function (e) { if (moving()) { waves.push({ x: e.clientX, y: e.clientY, age: 0 }); follow(e.clientX, e.clientY); } }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  if (still.addEventListener) still.addEventListener('change', function () { measure(); wake(); });
  if (button) button.addEventListener('click', function () {
    paused = !paused;
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Ligar animação' : 'Pausar animação';
    measure(); wake();
  });
  resize(); stage = target; wake();
})();

/* Entrada suave dos blocos. Sem JavaScript tudo já aparece normalmente. */
(function () {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('espera'); seen.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('article, .t > li, h2, .destaques li').forEach(function (node) {
    if (node.getBoundingClientRect().top > innerHeight) { node.classList.add('espera'); seen.observe(node); }
  });
})();
