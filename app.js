(() => {
  const DATA = {
    caption: "时差把夜色拉长，这边的窗灯刚亮，那边的雪大概也落了。把今年没来得及当面说的话，折进一张小卡片里，跨海寄给你们。点开看看，灯火都在。",
    publicTitle: "隔着半个地球，给你寄一盏灯",
    publicLetter: [
      "隔着半个地球过圣诞，总觉得少了点什么——大概是你们凑在一起吵吵闹闹的声响，还有热汤冒出的白气。",
      "",
      "这一年各自赶路，忙着应付账单、汇报和突然袭来的疲惫，好在还能在深夜里回一句“在”。我把这阵子的风、岸边的倒影和一点不值钱的偏心，都塞进了这个网页里。",
      "",
      "不用回长消息，忙完手头的事，挑个安静的夜晚拆开就行。祝你们冬夜有暖气，归途有灯亮。"
    ].join("\n"),
    privateTpl: "{name}，这封没走快递。跨洋把几句废话折成光，先飞去你那边亮一会儿。别急着回，也别太晚睡，改天回城吃顿热乎的，算我欠你那杯。圣诞快乐，还是老样子，有事随时喊我。",
    fortunes: (window.FRIEND_BLESSINGS && window.FRIEND_BLESSINGS.length) ? window.FRIEND_BLESSINGS : [
      "今年辛苦了，能撑到现在已经很牛了。",
      "圣诞快乐老友，愿你冬夜有暖气，归途有灯亮。"
    ],
    signs: [
      ["顺 风", "愿你今年少一点硬扛，多一点顺手。"],
      ["灯 亮", "熬过去的夜，后来都会变成下酒菜。"],
      ["早 睡", "别总硬撑着熬夜，吃好睡好比什么都强。"],
      ["暖 归", "远是远了点，有机会回去老地方碰一杯。"],
      ["松 弛", "不用非得活得多完美，开心一点就够了。"],
      ["回 响", "你认真亮着的微光，总会照到另一个人。"],
      ["加 薪", "祝你钱包鼓一点，烦恼少一点。"],
      ["好 运", "今年那些糟心事就翻篇吧，不带进 2027。"],
      ["相 逢", "刷到你朋友圈开心一下，就是最好的问候。"],
      ["有 我", "不管多晚发一句“在吗”，看到肯定回。"],
      ["顺 心", "遇到的都是好人，碰上的都是顺手的事。"],
      ["自 在", "周末永远睡到自然醒，想去哪儿就能去哪儿。"]
    ],
    credits: [
      ["朝日胜往夕", "把零散念头压成能落地的东西，谢谢大家陪它跑完。"],
      ["Antigravity", "替每一帧算好退路，让热闹不掉帧。"],
      ["Muse", "跑过实地、对过细节，没让远方只剩想象。"],
      ["Gemini", "留住呼吸感，少写一句废话。"]
    ]
  };

  const body = document.body;
  const acts = Array.from(document.querySelectorAll('.act'));
  const railBtns = Array.from(document.querySelectorAll('#rail button'));
  const params = new URLSearchParams(window.location.search);
  const toName = (params.get('to') || '').trim().slice(0, 12);
  const prevLeg = parseInt(params.get('leg') || '0', 10) || 0;
  const prevMsg = (params.get('msg') || '').trim().slice(0, 24);
  const curLeg = prevLeg + 1;

  let cur = 0;
  let wheelLock = 0;

  // 若是朋友接力打开，在启幕屏和第3幕显示接力提示
  if (prevLeg > 0) {
    document.getElementById('gateEyebrow').textContent = `RELAY #${curLeg} · 来自上一站的跨洋灯火`;
    if (prevMsg) document.getElementById('gateLine').textContent = `上一站留话：“${prevMsg}”`;
    const rb = document.getElementById('relayBanner');
    rb.textContent = prevMsg ? `第 ${prevLeg} 站留下的灯火：“${prevMsg}”` : `你接过了来自第 ${prevLeg} 站的跨洋暖光`;
    rb.classList.add('show');
  }
  document.getElementById('legNum').textContent = String(curLeg);

  try {
    const t = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    document.getElementById('bjTime').textContent = `北京时间 ${t}`;
  } catch {}

  function go(idx) {
    idx = Math.max(0, Math.min(acts.length - 1, idx));
    if (idx === cur) return;
    cur = idx;
    acts.forEach((a, i) => {
      a.classList.toggle('active', i === cur);
      const v = a.querySelector('video');
      if (v && i === cur) v.play().catch(() => {});
    });
    railBtns.forEach((b, i) => b.classList.toggle('active', i === cur));
    if (cur === 1) { preloadGlobeArc(); sizeGlobeSnow(); }
    if (cur === 3) preloadEnvFrames();
  }

  railBtns.forEach(b => b.addEventListener('click', () => go(Number(b.dataset.goto))));
  document.querySelectorAll('[data-next]').forEach(el => el.addEventListener('click', () => go(Number(el.dataset.next))));

  window.addEventListener('wheel', e => {
    if (!body.classList.contains('entered')) return;
    const now = Date.now();
    if (now - wheelLock < 900 || Math.abs(e.deltaY) < 28) return;
    wheelLock = now;
    go(cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: true });

  window.addEventListener('mousemove', e => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    const mw = acts[cur]?.querySelector('.media-wrap');
    if (mw) {
      const k = Number(mw.dataset.parallax || 12);
      mw.style.transform = `translate3d(${(-nx * k).toFixed(1)}px, ${(-ny * k * 0.65).toFixed(1)}px, 0)`;
    }
  });

  // ---------- Web Audio API：温柔八音盒 + 声呐灯塔泛音 + 容错和弦 ----------
  let actx = null, delay = null, playing = false, seq = null, step = 0;
  const MEL = [
    [392,1.8],[440,0.6],[392,1.2],[329.6,3.2],[392,1.8],[440,0.6],[392,1.2],[329.6,3.2],
    [587.3,2.2],[587.3,1.1],[493.9,3.2],[523.3,2.2],[523.3,1.1],[392,3.2],
    [440,2.0],[440,1.0],[523.3,1.5],[493.9,0.5],[440,1.0],[392,1.5],[440,0.5],[392,1.0],[329.6,3.2],
    [587.3,2.0],[587.3,1.0],[698.5,1.5],[587.3,0.5],[493.9,1.0],[523.3,3.0],[659.3,3.0],
    [523.3,1.5],[392,0.5],[329.6,1.0],[392,1.5],[349.2,0.5],[293.7,1.0],[261.6,4.6]
  ];
  const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33]; // 五声大调/C大调温柔容错音阶

  function ensureAudio() {
    if (actx) { if (actx.state === 'suspended') actx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    actx = new AC();
    delay = actx.createDelay(1); delay.delayTime.value = 0.34;
    const fb = actx.createGain(); fb.gain.value = 0.28;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(actx.destination);
    return true;
  }
  function bell(f, d = 2.4, v = 0.062) {
    if (!actx) return;
    const t = actx.currentTime, g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = actx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
    const g2 = actx.createGain(); g2.gain.value = 0.14;
    o1.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(actx.destination); g.connect(delay);
    o1.start(t); o2.start(t); o1.stop(t + d + 0.05); o2.stop(t + d + 0.05);
  }
  function playSonarEcho() {
    if (!ensureAudio()) return;
    bell(523.25, 3.0, 0.07);
    setTimeout(() => bell(659.25, 2.8, 0.055), 140);
    setTimeout(() => bell(783.99, 3.2, 0.06), 280);
    setTimeout(() => bell(1046.5, 3.5, 0.045), 520);
  }
  function tickMusic() {
    if (!playing) return;
    const [f, b] = MEL[step];
    bell(f, Math.max(1.9, b * 0.78), 0.050);
    if (b >= 2) bell(f * 0.5, 2.9, 0.018);
    step = (step + 1) % MEL.length;
    seq = setTimeout(tickMusic, b * 450);
  }
  const audioBtn = document.getElementById('audioBtn');
  const audioLbl = document.getElementById('audioLbl');
  function setAudio(on) {
    if (!ensureAudio()) return;
    playing = on;
    audioBtn.classList.toggle('playing', on);
    audioLbl.textContent = on ? '聆听中' : '已静音';
    clearTimeout(seq);
    if (on) tickMusic();
  }
  audioBtn.addEventListener('click', () => setAudio(!playing));

  document.getElementById('gate').addEventListener('click', () => {
    document.getElementById('gate').classList.add('gone');
    body.classList.add('entered');
    setAudio(true);
    bell(880, 2.8, 0.065);
    acts[0].querySelector('video')?.play().catch(() => {});
  });

  // 全局极细金色浮尘
  const dust = document.getElementById('dust');
  const dctx = dust.getContext('2d');
  let W = 0, H = 0, storm = 0;
  function szDust() { W = dust.width = window.innerWidth; H = dust.height = window.innerHeight; }
  window.addEventListener('resize', szDust); szDust();
  const flakes = Array.from({ length: 28 }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    r: 0.7 + Math.random() * 1.5, vy: 0.2 + Math.random() * 0.55, vx: (Math.random() - 0.5) * 0.2,
    a: 0.14 + Math.random() * 0.34, w: Math.random() < 0.65
  }));
  const bursts = [];
  function spawnBurst(cx, cy, count = 42) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const sp = 1.2 + Math.random() * 2.8;
      bursts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.3, life: 1, r: 1.4 + Math.random() * 2 });
    }
  }
  function drawDust() {
    storm *= 0.96;
    dctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.vy * (1 + storm * 3.8); f.x += f.vx + Math.sin(f.y * 0.015) * 0.25 + storm * 2.0;
      if (f.y > H + 8) { f.y = -6; f.x = Math.random() * W; }
      if (f.x > W + 8) f.x = -6;
      dctx.beginPath(); dctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      dctx.fillStyle = f.w ? `rgba(255,224,158,${f.a})` : `rgba(240,246,255,${f.a})`;
      dctx.fill();
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.x += b.vx; b.y += b.vy; b.vy += 0.025; b.life -= 0.016;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      dctx.beginPath(); dctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
      dctx.fillStyle = `rgba(248, 214, 130, ${b.life})`;
      dctx.fill();
    }
    requestAnimationFrame(drawDust);
  }
  requestAnimationFrame(drawDust);

  // ---------- 第 1 幕：航线风切变调谐 + 对岸灯塔声呐共鸣 ----------
  const arcC = document.getElementById('arcCanvas');
  const actx2 = arcC.getContext('2d');
  const tunerRange = document.getElementById('tunerRange');
  const driftDeg = document.getElementById('driftDeg');
  const signalPct = document.getElementById('signalPct');
  const tuneStatus = document.getElementById('tuneStatus');
  let tunedLocked = false;
  let ripples = [];
  function szArc() { arcC.width = window.innerWidth; arcC.height = window.innerHeight; }
  window.addEventListener('resize', szArc); szArc();

  function drawArc() {
    if (cur === 0) {
      const aw = arcC.width, ah = arcC.height;
      actx2.clearRect(0, 0, aw, ah);
      const val = Number(tunerRange.value);
      const target = 66;
      const dist = Math.abs(val - target);
      const res = Math.max(0, 1 - dist / 52);

      // 绘制优雅跨洋光弧（受风切变偏航影响）
      const x0 = aw * 0.14, y0 = ah * 0.62;
      const x2 = aw * 0.62, y2 = ah * 0.36; // 指向海湾远岸双烟花灯塔
      const bend = (val - target) * 3.8;
      const cx = (x0 + x2) / 2, cy = ah * 0.18 + bend;

      actx2.save();
      actx2.beginPath(); actx2.moveTo(x0, y0); actx2.quadraticCurveTo(cx, cy, x2, y2);
      actx2.strokeStyle = tunedLocked ? 'rgba(255, 224, 148, 0.78)' : `rgba(240, 207, 136, ${0.18 + res * 0.55})`;
      actx2.lineWidth = tunedLocked ? 2.4 : 1.5;
      actx2.setLineDash(tunedLocked ? [] : [6, 8]);
      actx2.stroke();
      actx2.restore();

      // 远岸目标灯塔微光点
      actx2.beginPath(); actx2.arc(x2, y2, 4 + res * 5, 0, Math.PI * 2);
      actx2.fillStyle = `rgba(255, 232, 166, ${0.4 + res * 0.6})`;
      actx2.fill();

      // 声呐共鸣涟漪
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]; rp.r += 2.6; rp.a -= 0.015;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        actx2.beginPath(); actx2.arc(x2, y2, rp.r, 0, Math.PI * 2);
        actx2.strokeStyle = `rgba(248, 214, 134, ${rp.a})`;
        actx2.lineWidth = 1.6; actx2.stroke();
      }
    }
    requestAnimationFrame(drawArc);
  }
  requestAnimationFrame(drawArc);

  tunerRange.addEventListener('input', () => {
    const val = Number(tunerRange.value);
    const diff = val - 66;
    const res = Math.max(0, Math.round((1 - Math.abs(diff) / 52) * 100));
    driftDeg.textContent = `${diff >= 0 ? '+' : ''}${Math.round(diff * 0.4)}°`;
    signalPct.textContent = `共鸣 ${res}%`;
    if (Math.abs(diff) <= 6 && !tunedLocked) {
      tunedLocked = true;
      tuneStatus.textContent = '航线已锁死 · 灯塔回响';
      document.getElementById('act1Sub').textContent = '已接通跨洋顺风走廊，灯火回应了你。向下轻滑把玩掌中水晶球。';
      ripples.push({ r: 8, a: 0.95 }, { r: 30, a: 0.7 });
      spawnBurst(window.innerWidth * 0.62, window.innerHeight * 0.36, 48);
      playSonarEcho();
      showToast('航线锁死 · 收到对岸灯塔回响');
    } else if (Math.abs(diff) > 10 && tunedLocked) {
      tunedLocked = false;
      tuneStatus.textContent = '校准跨洋航向';
    }
  });

  // ---------- 第 2 幕：Blender 光追水晶球 + 400 颗球内物理雪暴 + 容错八音盒 + 定格 1080x1350 明信片 ----------
  const GLOBE_FRAMES = 25;
  const globeImgs = new Array(GLOBE_FRAMES);
  const globeFrameEl = document.getElementById('globeFrame');
  const globeStage = document.getElementById('globeStage');
  let globePreloaded = false, gIdx = 12, gTarget = 12, gDragging = false, gStartX = 0, gStartIdx = 12;
  let lastTickFrame = 12, combo = 0;

  function pad2(n) { return String(n).padStart(2, '0'); }
  function preloadGlobeArc() {
    if (globePreloaded) return;
    globePreloaded = true;
    for (let i = 0; i < GLOBE_FRAMES; i++) {
      const im = new Image(); im.src = `./assets/globe_arc/g_${pad2(i)}.webp`; globeImgs[i] = im;
    }
  }
  function setGlobeIdx(idx) {
    const clamped = Math.max(0, Math.min(GLOBE_FRAMES - 1, Math.round(idx)));
    globeFrameEl.src = globeImgs[clamped]?.complete ? globeImgs[clamped].src : `./assets/globe_arc/g_${pad2(clamped)}.webp`;
  }

  // 球内 400 颗物理金色雪暴
  const gSnowC = document.getElementById('globeSnowCanvas');
  const gsCtx = gSnowC.getContext('2d');
  let gsSize = 260, gStorm = 0.25;
  function sizeGlobeSnow() {
    gsSize = gSnowC.clientWidth || 260;
    gSnowC.width = gsSize; gSnowC.height = gsSize;
  }
  window.addEventListener('resize', sizeGlobeSnow);
  const gFlakes = Array.from({ length: 340 }, () => {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.48;
    return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, vx: (Math.random() - 0.5) * 0.002, vy: 0.001 + Math.random() * 0.002, r: 0.8 + Math.random() * 1.9, gold: Math.random() < 0.45 };
  });
  function drawGlobeSnow() {
    if (cur === 1) {
      gStorm *= 0.975;
      gsCtx.clearRect(0, 0, gsSize, gsSize);
      for (const f of gFlakes) {
        const dx = f.x - 0.5, dy = f.y - 0.5;
        if (gStorm > 0.05) { f.vx += -dy * 0.006 * gStorm; f.vy += dx * 0.003 * gStorm; }
        f.vx = f.vx * 0.96 + (Math.random() - 0.5) * 0.0002;
        f.vy = f.vy * 0.96 + 0.0022 * 0.04;
        f.x += f.vx; f.y += f.vy;
        if (Math.hypot(f.x - 0.5, f.y - 0.5) > 0.49) { f.y = 0.08 + Math.random() * 0.15; f.x = 0.2 + Math.random() * 0.6; f.vy = 0.001; }
        gsCtx.beginPath(); gsCtx.arc(f.x * gsSize, f.y * gsSize, f.r, 0, Math.PI * 2);
        gsCtx.fillStyle = f.gold ? 'rgba(255, 224, 148, 0.78)' : 'rgba(244, 248, 255, 0.72)';
        gsCtx.fill();
      }
    }
    requestAnimationFrame(drawGlobeSnow);
  }
  requestAnimationFrame(drawGlobeSnow);

  // 容错八音盒奏乐反馈
  function triggerChime(noteIdx) {
    ensureAudio();
    const freq = SCALE[noteIdx % SCALE.length];
    bell(freq, 2.3, 0.068);
    combo++;
    document.getElementById('comboNum').textContent = String(Math.min(8, combo));
    const btn = document.querySelector(`#chimeKeys button[data-note="${noteIdx % 7}"]`);
    if (btn) { btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 260); }
    gStorm = Math.min(1.0, gStorm + 0.22);
    if (combo >= 8) {
      combo = 0;
      document.getElementById('comboNum').textContent = '0';
      playSonarEcho();
      spawnBurst(window.innerWidth * 0.66, window.innerHeight * 0.26, 58);
      spawnBurst(window.innerWidth * 0.36, window.innerHeight * 0.22, 48);
      showToast('八音满响 · 金色烟花为你绽放');
    }
  }
  document.querySelectorAll('#chimeKeys button').forEach(b =>
    b.addEventListener('click', () => triggerChime(Number(b.dataset.note)))
  );
  window.addEventListener('keydown', e => {
    if (cur !== 1 || e.target.tagName === 'INPUT') return;
    const map = { a:0, s:1, d:2, f:3, g:4, h:5, j:6, '1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6 };
    if (e.key.toLowerCase() in map) triggerChime(map[e.key.toLowerCase()]);
  });

  globeStage.addEventListener('pointerdown', e => {
    if (e.target.id === 'plaqueLive') return;
    preloadGlobeArc(); gDragging = true; gStartX = e.clientX; gStartIdx = gTarget;
    globeStage.setPointerCapture(e.pointerId);
  });
  globeStage.addEventListener('pointermove', e => {
    if (!gDragging) return;
    gTarget = Math.max(0, Math.min(GLOBE_FRAMES - 1, gStartIdx - (e.clientX - gStartX) / 11));
  });
  window.addEventListener('pointerup', () => { gDragging = false; });

  function stepGlobe() {
    gIdx += (gTarget - gIdx) * 0.18;
    const f = Math.round(gIdx);
    if (cur === 1 && Math.abs(gTarget - gIdx) > 0.04) setGlobeIdx(f);
    if (cur === 1 && Math.abs(f - lastTickFrame) >= 3) {
      lastTickFrame = f;
      triggerChime(f);
    }
    requestAnimationFrame(stepGlobe);
  }
  requestAnimationFrame(stepGlobe);

  document.getElementById('shakeBtn').addEventListener('click', () => {
    storm = 1.0; gStorm = 1.0;
    let k = 0;
    const t = setInterval(() => {
      globeStage.style.transform = `translateY(-52%) translateX(${Math.sin(k*2.5)*(11-k*0.8)}px) rotate(${Math.sin(k*2.2)*(3-k*0.2)}deg)`;
      k++; if (k > 13) { clearInterval(t); globeStage.style.transform = 'translateY(-52%)'; }
    }, 30);
    playSonarEcho();
    showToast('趁雪暴最美时点「定格明信片」');
  });

  // 铭牌改刻字
  const plaqueLive = document.getElementById('plaqueLive');
  function editPlaque() {
    const nv = window.prompt('输入水晶球黄铜铭牌刻字（建议 ≤ 10 字）：', plaqueLive.textContent);
    if (nv && nv.trim()) {
      plaqueLive.textContent = nv.trim().slice(0, 12);
      plaqueLive.classList.add('custom');
      showToast(`已镌刻：${plaqueLive.textContent}`);
    }
  }
  plaqueLive.addEventListener('click', editPlaque);
  document.getElementById('plaqueBtn').addEventListener('click', editPlaque);

  // 重力冻结明信片（离屏 Canvas 导出 1080×1350 高定竖屏明信片 PNG）
  document.getElementById('freezeBtn').addEventListener('click', async () => {
    const cw = 1080, ch = 1350;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d');
    // 背景深邃电影底
    const bgImg = new Image(); bgImg.src = './assets/s1_ocean_1080p.jpg';
    await new Promise(res => { bgImg.onload = res; bgImg.onerror = res; });
    if (bgImg.complete && bgImg.naturalWidth) {
      const sc = Math.max(cw / bgImg.naturalWidth, ch / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * sc, dh = bgImg.naturalHeight * sc;
      ctx.filter = 'blur(8px) brightness(0.45)';
      ctx.drawImage(bgImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      ctx.filter = 'none';
    } else { ctx.fillStyle = '#060c18'; ctx.fillRect(0, 0, cw, ch); }

    // 合成当前角度的 Blender 光追水晶球
    const gIm = new Image(); gIm.src = globeFrameEl.src;
    await new Promise(res => { gIm.onload = res; gIm.onerror = res; });
    ctx.drawImage(gIm, 90, 175, 900, 900);

    // 冻结当下雪暴粒子
    for (const f of gFlakes.slice(0, 220)) {
      const px = 90 + (0.26 + f.x * 0.48) * 900;
      const py = 175 + (0.20 + f.y * 0.48) * 900;
      ctx.beginPath(); ctx.arc(px, py, f.r * 2.1, 0, Math.PI * 2);
      ctx.fillStyle = f.gold ? 'rgba(255,224,148,0.8)' : 'rgba(244,248,255,0.75)';
      ctx.fill();
    }
    // 金线边框 + 铭牌 + 联合署名
    ctx.strokeStyle = 'rgba(240,207,136,0.42)'; ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, cw - 84, ch - 84);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0cf88'; ctx.font = '24px "Songti SC", serif';
    ctx.fillText('2026 · ACROSS THE OCEAN', cw / 2, 118);
    ctx.fillStyle = '#fff6e0'; ctx.font = '46px "Songti SC", serif';
    ctx.fillText(plaqueLive.textContent, cw / 2, 1125);
    ctx.fillStyle = 'rgba(250,243,228,0.78)'; ctx.font = '24px "Songti SC", serif';
    ctx.fillText('把整座冬天，收进掌心。', cw / 2, 1190);
    ctx.fillStyle = 'rgba(240,207,136,0.75)'; ctx.font = '20px "Songti SC", serif';
    ctx.fillText('朝日胜往夕 × Antigravity', cw / 2, 1265);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `SnowGlobe_2026_${plaqueLive.textContent.replace(/\s+/g,'')}.png`;
    a.click();
    showToast('已定格并导出 1080×1350 明信片 PNG');
  });

  // ---------- 第 3 幕：4 盏暖窗 + 长按 1.1s 校准放飞孔明灯接力 ----------
  const lit = new Set();
  const blessingLine = document.getElementById('blessingLine');
  const litCount = document.getElementById('litCount');
  const lanC = document.getElementById('lanternCanvas');
  const lCtx = lanC.getContext('2d');
  function szLan() { lanC.width = window.innerWidth; lanC.height = window.innerHeight; }
  window.addEventListener('resize', szLan); szLan();
  const lanterns = [];
  function launchLantern(text) {
    lanterns.push({ x: lanC.width * (0.36 + Math.random() * 0.28), y: lanC.height * 0.60, vy: -1.45, text, a: 1 });
    if (actx) playSonarEcho();
  }
  function drawLanterns() {
    if (cur === 2) {
      lCtx.clearRect(0, 0, lanC.width, lanC.height);
      for (let i = lanterns.length - 1; i >= 0; i--) {
        const l = lanterns[i];
        l.y += l.vy; l.x += Math.sin(l.y * 0.025) * 0.6;
        if (l.y < lanC.height * 0.22) {
          spawnBurst(l.x, l.y, 44);
          lanterns.splice(i, 1); continue;
        }
        const g = lCtx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 34);
        g.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
        g.addColorStop(0.4, 'rgba(240, 180, 82, 0.55)');
        g.addColorStop(1, 'rgba(240, 180, 82, 0)');
        lCtx.fillStyle = g; lCtx.beginPath(); lCtx.arc(l.x, l.y, 34, 0, Math.PI * 2); lCtx.fill();
        if (l.text) {
          lCtx.fillStyle = 'rgba(255,244,216,0.92)'; lCtx.font = '14px "Songti SC", serif'; lCtx.textAlign = 'center';
          lCtx.fillText(l.text, l.x, l.y + 38);
        }
      }
    }
    requestAnimationFrame(drawLanterns);
  }
  requestAnimationFrame(drawLanterns);

  let blessCursor = 0;
  function showNextBlessing() {
    blessingLine.style.opacity = '0';
    setTimeout(() => {
      blessingLine.textContent = DATA.fortunes[blessCursor % DATA.fortunes.length];
      blessCursor++;
      blessingLine.style.opacity = '1';
    }, 180);
  }
  document.getElementById('moreBlessBtn')?.addEventListener('click', () => {
    showNextBlessing();
    if (actx) bell(SCALE[blessCursor % SCALE.length], 1.6, 0.048);
  });

  document.querySelectorAll('.lamp-spot').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.idx);
      lit.add(i); btn.classList.add('lit');
      litCount.textContent = String(lit.size);
      showNextBlessing();
      if (actx) bell(SCALE[i + 2], 1.8, 0.055);
      spawnBurst(btn.getBoundingClientRect().left + 22, btn.getBoundingClientRect().top + 22, 32);
    });
  });

  // 长按传灯蓄力
  const holdBtn = document.getElementById('holdLaunchBtn');
  const holdFill = document.getElementById('holdFill');
  const holdLbl = document.getElementById('holdLbl');
  const copyRelayBtn = document.getElementById('copyRelayBtn');
  let holdTimer = null, holdProg = 0, lastRelayMsg = '';
  function startHold() {
    clearInterval(holdTimer); holdProg = 0;
    holdTimer = setInterval(() => {
      holdProg += 6;
      holdFill.style.width = `${Math.min(100, holdProg)}%`;
      if (holdProg >= 100) {
        clearInterval(holdTimer);
        holdFill.style.width = '0%';
        const inp = document.getElementById('wishInput');
        lastRelayMsg = inp.value.trim() || '冬夜有暖气，归途有灯亮。';
        inp.value = '';
        launchLantern(lastRelayMsg);
        blessingLine.textContent = `已放飞第 ${curLeg} 站灯火，传给下一位吧。`;
        copyRelayBtn.style.display = 'inline-block';
        holdLbl.textContent = '已传灯';
        setTimeout(() => { holdLbl.textContent = '长按传灯'; }, 1800);
      }
    }, 55);
  }
  function stopHold() { clearInterval(holdTimer); if (holdProg < 100) holdFill.style.width = '0%'; }
  holdBtn.addEventListener('pointerdown', startHold);
  window.addEventListener('pointerup', stopHold);
  window.addEventListener('pointercancel', stopHold);

  copyRelayBtn.addEventListener('click', async () => {
    const u = new URL(window.location.href);
    u.searchParams.set('leg', String(curLeg));
    u.searchParams.set('msg', lastRelayMsg);
    try { await navigator.clipboard.writeText(u.toString()); } catch {}
    showToast(`已复制第 ${curLeg + 1} 站接力链接`);
  });

  // ---------- 第 4 幕：Blender 火漆启封 + 联合署名 + 2027 新年好运日签海报 ----------
  const ENV_FRAMES = 20;
  const envImgs = new Array(ENV_FRAMES);
  const envFrameEl = document.getElementById('envFrame');
  const envStage = document.getElementById('envStage');
  const envHint = document.getElementById('envHint');
  let envPreloaded = false, envPlayed = false;
  function preloadEnvFrames() {
    if (envPreloaded) return;
    envPreloaded = true;
    for (let i = 0; i < ENV_FRAMES; i++) { const im = new Image(); im.src = `./assets/env_open/e_${pad2(i)}.webp`; envImgs[i] = im; }
  }
  function playEnvOpenAnim() {
    if (envPlayed || !envFrameEl) return;
    envPlayed = true; if (envHint) envHint.style.opacity = '0'; preloadEnvFrames();
    let f = 0;
    const t = setInterval(() => {
      envFrameEl.src = envImgs[f]?.complete ? envImgs[f].src : `./assets/env_open/e_${pad2(f)}.webp`;
      f++; if (f >= ENV_FRAMES) clearInterval(t);
    }, 42);
  }

  if (toName) {
    document.getElementById('letterTitle').textContent = `寄给 ${toName} 的跨洋圣诞短函`;
    document.getElementById('letterMeta').textContent = 'ACT IV · 私密定制 · 2026.12.25';
  }
  const creditsBox = document.getElementById('creditsBox');
  creditsBox.innerHTML = DATA.credits.map(([n, r]) => `<div class="c-row"><b>${n}</b><span>${r}</span></div>`).join('');
  document.getElementById('creditsBtn').addEventListener('click', () => creditsBox.classList.toggle('open'));
  document.getElementById('wpBtn').addEventListener('click', () => document.getElementById('wpDrawer').classList.toggle('open'));

  let typing = null;
  function openLetter() {
    playEnvOpenAnim();
    if (actx) bell(659.25, 2.0, 0.055);
    document.getElementById('sealedState').style.display = 'none';
    document.getElementById('openedState').classList.add('show');
    const txt = toName ? DATA.privateTpl.replace('{name}', toName) : DATA.publicLetter;
    const prose = document.getElementById('letterProse');
    const sigRow = document.getElementById('sigRow');
    prose.textContent = ''; let k = 0;
    clearInterval(typing);
    typing = setInterval(() => {
      k++; prose.textContent = txt.slice(0, k);
      if (k % 8 === 0 && actx && playing) bell(659.25 + Math.random() * 120, 0.5, 0.015);
      if (k >= txt.length - 6) sigRow.classList.add('show');
      if (k >= txt.length) { clearInterval(typing); sigRow.classList.add('show'); }
    }, 26);
  }
  document.getElementById('openLetterBtn').addEventListener('click', openLetter);
  envStage?.addEventListener('click', openLetter);

  // 2027 新年好运日签抽签 + 导出海报 PNG
  const signModal = document.getElementById('signModal');
  let signIdx = Math.floor(Math.random() * DATA.signs.length);
  function showSign(next = false) {
    if (next) signIdx = (signIdx + 1) % DATA.signs.length;
    const [kw, q] = DATA.signs[signIdx];
    document.getElementById('signKeyword').textContent = kw;
    document.getElementById('signQuote').textContent = q;
    document.getElementById('signMeta').textContent = `签号 #0${signIdx + 1} · 第 ${curLeg} 站 · 朝日胜往夕 × Antigravity`;
    signModal.classList.add('open');
    if (actx) playSonarEcho();
  }
  document.getElementById('drawSignBtn').addEventListener('click', () => showSign(false));
  document.getElementById('redrawSign').addEventListener('click', () => showSign(true));
  document.getElementById('signClose').addEventListener('click', () => signModal.classList.remove('open'));
  signModal.addEventListener('click', e => { if (e.target === signModal) signModal.classList.remove('open'); });

  document.getElementById('saveSignPng').addEventListener('click', () => {
    const [kw, q] = DATA.signs[signIdx];
    const c = document.createElement('canvas'); c.width = 900; c.height = 1280;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 1280);
    bg.addColorStop(0, '#0a1224'); bg.addColorStop(1, '#04070e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 900, 1280);
    ctx.strokeStyle = 'rgba(240,207,136,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(46, 46, 808, 1188);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0cf88'; ctx.font = '26px "Songti SC", serif';
    ctx.fillText('2027 · 新年好运日签', 450, 180);
    ctx.strokeRect(310, 320, 280, 160);
    ctx.fillStyle = '#fff6e0'; ctx.font = '86px "Songti SC", serif';
    ctx.fillText(kw, 450, 430);
    ctx.font = '34px "Songti SC", serif'; ctx.fillStyle = 'rgba(250,243,228,0.94)';
    ctx.fillText(q, 450, 680);
    ctx.font = '22px "Songti SC", serif'; ctx.fillStyle = 'rgba(240,207,136,0.72)';
    ctx.fillText(`签号 #0${signIdx + 1} · 跨海接力第 ${curLeg} 站`, 450, 1080);
    ctx.fillText('朝日胜往夕 × Antigravity', 450, 1140);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png');
    a.download = `LuckySign_2027_${kw.replace(/\s+/g,'')}.png`; a.click();
    showToast('已导出 2027 好运日签 PNG');
  });

  const toastEl = document.getElementById('toast');
  function showToast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }
  // ---------- 专属真心话搜索框（只有搜自己名字才能看到） ----------
  const searchModal = document.getElementById('searchModal');
  const secretNameInput = document.getElementById('secretNameInput');
  const secretResult = document.getElementById('secretResult');
  let secretTimer = null;

  function openSearchModal(preset = '') {
    searchModal.classList.add('open');
    secretResult.innerHTML = '';
    if (preset) {
      secretNameInput.value = preset;
      lookupNote(preset);
    } else {
      secretNameInput.value = '';
      setTimeout(() => secretNameInput.focus(), 120);
    }
  }
  async function sha256Bytes(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return new Uint8Array(buf);
  }
  function toHex(bytes) {
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function decryptNote(keyName) {
    const norm = keyName.trim().toLowerCase();
    // 优先使用 WebCrypto AES-GCM 解密公开密文表
    if (window.FRIEND_NOTES_ENC && window.FRIEND_NOTES_SALT && window.crypto?.subtle) {
      const salt = window.FRIEND_NOTES_SALT;
      const idHash = toHex(await sha256Bytes(`${salt}:id:${norm}`)).slice(0, 24);
      const b64 = window.FRIEND_NOTES_ENC[idHash];
      if (!b64) return null;
      const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const iv = raw.slice(0, 12);
      const ct = raw.slice(12);
      const keyBytes = await sha256Bytes(`${salt}:key:${norm}`);
      const aesKey = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
      return new TextDecoder().decode(plain);
    }
    // 本地明文兜底
    const notes = window.FRIEND_NOTES || {};
    const hitKey = Object.keys(notes).find(k => k.trim().toLowerCase() === norm);
    return hitKey ? notes[hitKey] : null;
  }

  async function lookupNote(raw) {
    const key = raw.trim();
    clearInterval(secretTimer);
    if (!key) {
      secretResult.innerHTML = '<div class="sr-miss">先输入你的名字试试。</div>';
      return;
    }
    let msg = null;
    try { msg = await decryptNote(key); } catch { msg = null; }
    if (!msg) {
      secretResult.innerHTML = `<div class="sr-miss">“${key}” 没单独藏信，但这份跨洋的冬夜灯火也有你一份。<br/>圣诞快乐，今年辛苦了。</div>`;
      return;
    }
    secretResult.innerHTML = `<span class="sr-to">藏在雪夜里 · 只给 ${key}</span><span id="srTyped"></span>`;
    const srTyped = document.getElementById('srTyped');
    let idx = 0;
    if (actx) playSonarEcho();
    spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 46);
    secretTimer = setInterval(() => {
      idx++;
      srTyped.textContent = msg.slice(0, idx);
      if (idx % 7 === 0 && actx && playing) bell(659.25 + Math.random() * 140, 0.55, 0.018);
      if (idx >= msg.length) clearInterval(secretTimer);
    }, 30);
  }

  document.getElementById('openSearchBtn')?.addEventListener('click', () => openSearchModal(''));
  document.getElementById('openSearchBtn2')?.addEventListener('click', () => openSearchModal(''));
  document.getElementById('searchClose')?.addEventListener('click', () => {
    clearInterval(secretTimer);
    searchModal.classList.remove('open');
  });
  searchModal?.addEventListener('click', e => {
    if (e.target === searchModal) { clearInterval(secretTimer); searchModal.classList.remove('open'); }
  });
  document.getElementById('secretSearchForm')?.addEventListener('submit', e => {
    e.preventDefault();
    lookupNote(secretNameInput.value);
  });

  // 兼容 URL ?to=名字 直接打开该朋友的真心话
  document.getElementById('copyCaptionBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(DATA.caption); } catch {}
    showToast('已复制朋友圈配文');
  });
})();
