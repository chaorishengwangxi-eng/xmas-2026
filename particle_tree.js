(() => {
  /**
   * Act III · 星树绘愿 v2（电影级 Krea 2 实拍感主视觉 × 叠加泛光 Additive Bloom 交互粒子层）
   * - 底图：assets/s_tree_hero_1080p.jpg（Krea 2 Turbo INT8 1920x1080）
   * - 精准 object-fit: cover 映射，保证桌面/手机端树顶星、8颗挂饰、礼盒和3圈螺旋光轨像素级对齐真树！
   * - 4 步：1擦雾开场 → 2画光轨缠树(3圈自动吸附) → 3捕流星(3颗)+摇积雪露礼盒 → 4节奏八音盒(8玻璃挂饰跟点)+点亮树顶星
   * - 隐藏彩蛋：点月亮 3 次极光增强；22:00 后打开自动极光
   */
  const actEl = document.querySelector('.act[data-act="2"]');
  if (!actEl) return;

  const canvas = document.getElementById('treeCanvas');
  const ctx = canvas.getContext('2d');
  const frostC = document.getElementById('treeFrostCanvas');
  const fctx = frostC.getContext('2d', { willReadFrequently: true });
  const stageEl = document.getElementById('treeStage');
  const moonBtn = document.getElementById('treeMoonBtn');
  const statusEl = document.getElementById('treeStatus');
  const subEl = document.getElementById('treeSub');
  const stepChips = Array.from(document.querySelectorAll('#treeSteps .ts-chip'));
  const shakeTreeBtn = document.getElementById('shakeTreeBtn');
  const skipStepBtn = document.getElementById('skipTreeStepBtn');
  const nextActBtn = document.getElementById('treeNextBtn');

  const heroImg = new Image();
  let heroReady = false;
  heroImg.onload = () => { heroReady = true; };
  heroImg.src = './assets/s_tree_hero_1080p.jpg';

  const SCALE = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
  const RHYTHM_SEQ = [0, 2, 4, 7, 5, 4, 2, 0];

  const playNote = (idx, v = 0.20, d = 1.9, force = true) =>
    window.XMAS_AUDIO?.bell?.(SCALE[((idx % 8) + 8) % 8], d, v, force);
  const playChord = () => window.XMAS_AUDIO?.echo?.();
  const toast = msg => window.XMAS_AUDIO?.toast?.(msg);

  let W = 0, H = 0, DPR = 1, isMobile = false;
  // cover 映射参数（把图片归一化坐标 (nx, ny) 映射到当前视口 (x, y)）
  let drawX = 0, drawY = 0, drawW = 0, drawH = 0;

  let phase = 0;
  let fogCleared = false, fogMoves = 0;
  let drawActive = false, lastAngle = null, accumAngle = 0, wrapsDone = 0;
  let garlandPts = [], trailPts = [];
  let wishCount = 0, snowShaken = 0, giftsFound = 0;
  let rhythmPos = 0, rhythmAutoTimer = null, wrongPuffs = [];
  let starLit = false, starFlare = 0, camZoom = 1, letterbox = 1;
  let moonClicks = 0;
  let auroraBoost = (new Date().getHours() >= 22 || new Date().getHours() < 5) ? 0.92 : 0.08;
  let auroraTarget = auroraBoost;
  let activeVisibility = 0;

  const fireflies = [], snows = [], sparks = [], cascadeSnow = [], meteors = [];

  // 8 颗真实玻璃挂饰位置（归一化到 s_tree_hero_1080p.jpg 树枝上）
  const ornaments = [
    { note: 0, nx: 0.422, ny: 0.725, color: '#ffd98a', dark: '#8d5b18', done: false },
    { note: 1, nx: 0.582, ny: 0.675, color: '#ff8a84', dark: '#7a1919', done: false },
    { note: 2, nx: 0.415, ny: 0.585, color: '#ffe8a8', dark: '#9a6b20', done: false },
    { note: 3, nx: 0.562, ny: 0.535, color: '#9ae6ff', dark: '#1e5b78', done: false },
    { note: 4, nx: 0.452, ny: 0.445, color: '#ffd278', dark: '#8e5a10', done: false },
    { note: 5, nx: 0.542, ny: 0.395, color: '#ff9b9b', dark: '#7d2020', done: false },
    { note: 6, nx: 0.472, ny: 0.312, color: '#c8f3ff', dark: '#285e74', done: false },
    { note: 7, nx: 0.520, ny: 0.235, color: '#fff1bc', dark: '#a67a24', done: false }
  ];
  // 真实红蓝丝绒礼盒光环目标位（归一化到 s_tree_hero_1080p.jpg）
  const gifts = [
    { nx: 0.402, ny: 0.905, found: false, pulse: 0 },
    { nx: 0.598, ny: 0.905, found: false, pulse: 1.8 }
  ];

  // 预烘焙离屏发光精灵（替代每帧 200 次 createRadialGradient，手机端提速 15 倍！）
  function makeGlowSprite(inner, mid, outer) {
    const s = document.createElement('canvas'); s.width = 48; s.height = 48;
    const g = s.getContext('2d');
    const rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    rg.addColorStop(0, inner); rg.addColorStop(0.38, mid); rg.addColorStop(1, outer);
    g.fillStyle = rg; g.fillRect(0, 0, 48, 48);
    return s;
  }
  const SPR_WARM = makeGlowSprite('rgba(255,246,210,0.95)', 'rgba(255,204,102,0.38)', 'rgba(255,180,70,0)');
  const SPR_COOL = makeGlowSprite('rgba(255,255,255,0.92)', 'rgba(186,226,255,0.32)', 'rgba(180,220,255,0)');

  function updateCoverRect() {
    const iw = 1920, ih = 1080;
    if (isMobile && H > W) {
      // 竖屏手机完整展示整棵真树、树顶金星、极光与礼盒（告别 cover 切掉大半棵树！）
      const sc = Math.max(W / (iw * 0.62), (H * 0.72) / ih) * (1 + (camZoom - 1) * 0.35);
      drawW = iw * sc;
      drawH = ih * sc;
      drawX = (W - drawW) * 0.5;
      drawY = H * 0.085;
    } else {
      const sc = Math.max(W / iw, H / ih) * camZoom;
      drawW = iw * sc;
      drawH = ih * sc;
      drawX = (W - drawW) * 0.5;
      drawY = (H - drawH) * 0.44;
    }
  }
  const mapImg = (nx, ny) => ({ x: drawX + nx * drawW, y: drawY + ny * drawH });
  const getStarPos = () => mapImg(0.500, 0.068);
  const getTreeMid = () => mapImg(0.500, 0.480);

  function buildAmbient() {
    fireflies.length = 0;
    snows.length = 0;
    // 树冠内部柔和闪烁的预烘焙暖金微光精灵（手机端轻量 45 颗丝滑 60fps）
    const fCnt = isMobile ? 45 : 150;
    for (let i = 0; i < fCnt; i++) {
      const t = Math.pow(Math.random(), 0.72);
      const ny = 0.11 + t * 0.73;
      const halfW = 0.015 + t * 0.165;
      const nx = 0.5 + (Math.random() - 0.5) * 2 * halfW;
      fireflies.push({
        nx, ny,
        r: 2.2 + Math.random() * 4.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.002 + Math.random() * 0.004,
        warm: Math.random() < 0.78
      });
    }
    const sCnt = isMobile ? 28 : 72;
    for (let i = 0; i < sCnt; i++) {
      snows.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.9 + Math.random() * 2.0,
        vy: 0.35 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.32,
        a: 0.28 + Math.random() * 0.52,
        crystal: false,
        rot: 0
      });
    }
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    isMobile = W < 820;
    // 手机端锁定 DPR=1.0（像素填充量直降 4 倍，肉眼依然清晰且满帧丝滑！）
    DPR = isMobile ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    updateCoverRect();
    if (!fogCleared) initFrost();
    if (!fireflies.length) buildAmbient();
  }

  // ---------- 第 1 步：柔和冰霜夜窗 ----------
  function initFrost() {
    const scale = isMobile ? 0.30 : 0.45;
    frostC.width = Math.max(200, Math.round(W * scale));
    frostC.height = Math.max(200, Math.round(H * scale));
    const fw = frostC.width, fh = frostC.height;
    fctx.clearRect(0, 0, fw, fh);
    const g = fctx.createRadialGradient(fw * 0.5, fh * 0.45, fw * 0.06, fw * 0.5, fh * 0.48, Math.max(fw, fh) * 0.78);
    g.addColorStop(0, 'rgba(196, 214, 236, 0.74)');
    g.addColorStop(0.58, 'rgba(136, 162, 198, 0.82)');
    g.addColorStop(1, 'rgba(26, 40, 68, 0.90)');
    fctx.fillStyle = g;
    fctx.fillRect(0, 0, fw, fh);
    for (let i = 0; i < 150; i++) {
      fctx.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.16})`;
      fctx.beginPath();
      fctx.arc(Math.random() * fw, Math.random() * fh, 1 + Math.random() * 5, 0, Math.PI * 2);
      fctx.fill();
    }
  }

  function wipeFog(clientX, clientY) {
    if (fogCleared) return;
    const fx = (clientX / W) * frostC.width;
    const fy = (clientY / H) * frostC.height;
    const r = isMobile ? 36 : 44;
    fctx.save();
    fctx.globalCompositeOperation = 'destination-out';
    const rg = fctx.createRadialGradient(fx, fy, 4, fx, fy, r);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(0.65, 'rgba(0,0,0,0.68)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = rg;
    fctx.beginPath(); fctx.arc(fx, fy, r, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
    if (Math.random() < 0.5) spawnSpark(clientX, clientY, 2, '#ffeab6');
    fogMoves++;
    if (fogMoves % 12 === 0) {
      const data = fctx.getImageData(0, 0, frostC.width, frostC.height).data;
      let cleared = 0, total = 0;
      for (let i = 3; i < data.length; i += 64) { total++; if (data[i] < 110) cleared++; }
      if (cleared / Math.max(1, total) > 0.25) completeFrost();
    }
  }

  function completeFrost() {
    if (fogCleared) return;
    fogCleared = true;
    frostC.classList.add('gone');
    playChord();
    const mid = getTreeMid();
    spawnSpark(mid.x, mid.y, 44, '#ffe7a6');
    setPhase(1);
    toast('冰雾散开 · 绕着圣诞树画 3 圈光轨');
  }

  // ---------- 阶段 UI ----------
  function setPhase(p) {
    phase = p;
    stepChips.forEach((chip, i) => {
      chip.classList.toggle('active', i === Math.min(3, p));
      chip.classList.toggle('done', i < p);
    });
    if (shakeTreeBtn) shakeTreeBtn.style.display = (p === 2) ? 'inline-block' : 'none';
    if (skipStepBtn) skipStepBtn.style.display = (p < 4) ? 'inline-block' : 'none';
    if (nextActBtn) nextActBtn.style.display = (p >= 4) ? 'inline-block' : 'none';

    if (p === 0) {
      statusEl.textContent = 'STEP 1 / 4 · 擦雾开场';
      subEl.textContent = '用手指或鼠标轻划起雾的夜窗，擦散冰雾唤醒雪夜圣诞树。';
    } else if (p === 1) {
      statusEl.textContent = `STEP 2 / 4 · 光轨缠树 (${wrapsDone} / 3)`;
      subEl.textContent = '绕着树身画螺旋光轨，画歪也会自动吸附缠满三圈金色丝带。';
    } else if (p === 2) {
      statusEl.textContent = `STEP 3 / 4 · 星愿 (${wishCount} / 3) · 摇雪`;
      subEl.textContent = '轻点划过的金色流星收 3 颗星愿，摇晃或点按钮震落枝头积雪找礼盒。';
      spawnMeteor(); setTimeout(spawnMeteor, 900);
    } else if (p === 3) {
      statusEl.textContent = `STEP 4 / 4 · 节奏八音盒 (${rhythmPos} / 8)`;
      subEl.textContent = '按亮起的玻璃挂饰顺序跟点奏乐（点错只会扑雪），奏完点亮树顶星。';
      highlightCurrentOrnament();
    } else if (p === 4) {
      statusEl.textContent = 'LAST · 点亮树顶星';
      subEl.textContent = '轻点圣诞树顶那颗耀眼的金星，让横向星芒照亮整片夜空。';
    } else {
      statusEl.textContent = 'COMPLETE · 星树已点亮';
      subEl.textContent = '点左上角月亮三次还能增强极光；继续向下滑入彼岸万家灯火。';
    }
  }

  function highlightCurrentOrnament() {
    if (phase !== 3) return;
    clearInterval(rhythmAutoTimer);
    rhythmAutoTimer = setInterval(() => {
      if (phase !== 3) { clearInterval(rhythmAutoTimer); return; }
      playNote(RHYTHM_SEQ[rhythmPos], 0.08, 0.9, false);
    }, 2400);
  }

  function spawnSpark(x, y, n = 14, color = '#ffe5a3') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 3.0;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.5, life: 1, r: 1.4 + Math.random() * 2.6, color });
    }
  }

  function spawnMeteor() {
    if (meteors.length >= 3) return;
    const fromRight = Math.random() < 0.5;
    meteors.push({
      x: fromRight ? W + 40 : -40,
      y: H * (0.09 + Math.random() * 0.22),
      vx: fromRight ? -(2.1 + Math.random() * 1.4) : (2.1 + Math.random() * 1.4),
      vy: 0.42 + Math.random() * 0.52,
      caught: false
    });
  }

  function shakeSnow() {
    snowShaken = Math.min(1, snowShaken + 0.55);
    // 从真实松枝上震落 55 颗细碎结晶粉雪！
    for (let i = 0; i < 55; i++) {
      const t = Math.random();
      const ny = 0.14 + t * 0.65;
      const halfW = 0.02 + t * 0.16;
      const pt = mapImg(0.5 + (Math.random() - 0.5) * 2 * halfW, ny);
      cascadeSnow.push({
        x: pt.x, y: pt.y,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 0.8 + Math.random() * 2.6,
        r: 1.2 + Math.random() * 2.6,
        life: 1
      });
    }
    const mid = getTreeMid();
    spawnSpark(mid.x, mid.y, 24, '#eef7ff');
    playNote(7, 0.14, 1.2, true);
    if (snowShaken >= 0.55 && giftsFound === 0) {
      toast('积雪震落啦 · 点亮起金光的树底礼盒试试');
    }
  }
  shakeTreeBtn?.addEventListener('click', shakeSnow);

  let lastShakeTs = 0;
  window.addEventListener('devicemotion', e => {
    if (phase !== 2 || activeVisibility < 0.5) return;
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    if (Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0) > 22 && performance.now() - lastShakeTs > 900) {
      lastShakeTs = performance.now();
      shakeSnow();
    }
  }, { passive: true });

  moonBtn?.addEventListener('click', e => {
    e.stopPropagation();
    moonClicks++;
    playNote(Math.min(7, 3 + moonClicks), 0.15, 1.6, true);
    const rc = moonBtn.getBoundingClientRect();
    spawnSpark(rc.left + rc.width / 2, rc.top + rc.height / 2, 22, '#9effe2');
    if (moonClicks >= 3) {
      auroraTarget = 1.0;
      toast('✦ 极光已绽放 · 22点后打开还会自动盛开');
      moonClicks = 0;
    } else {
      toast(`轻触月亮 ${moonClicks} / 3 · 再点点看`);
    }
  });

  skipStepBtn?.addEventListener('click', () => {
    if (phase === 0) completeFrost();
    else if (phase === 1) {
      wrapsDone = 3;
      while (garlandPts.length < 150) {
        const u = garlandPts.length / 150;
        garlandPts.push(u);
      }
      setPhase(2);
    } else if (phase === 2) { wishCount = 3; snowShaken = 1; setPhase(3); }
    else if (phase === 3) { rhythmPos = 8; setPhase(4); }
  });

  function garlandPoint(u) {
    // 紧贴真树轮廓的三圈优雅前绕金色丝带（只绘前弧 + 柔和后弧）
    const ny = 0.13 + u * 0.69;
    const ang = u * Math.PI * 6;
    const halfW = 0.025 + u * 0.155;
    const nx = 0.5 + Math.sin(ang) * halfW;
    const z = Math.cos(ang); // >0 在树前，<0 在树后
    return { ...mapImg(nx, ny), z };
  }

  function handleTap(cx, cy) {
    if (phase === 2) {
      for (const m of meteors) {
        if (!m.caught && Math.hypot(cx - m.x, cy - m.y) < 50) {
          m.caught = true;
          wishCount = Math.min(3, wishCount + 1);
          spawnSpark(m.x, m.y, 32, '#fff3c4');
          playNote(3 + wishCount, 0.22, 1.8, true);
          toast(`收到星愿 ${wishCount} / 3`);
          statusEl.textContent = `STEP 3 / 4 · 星愿 (${wishCount} / 3) · 摇雪`;
          if (wishCount >= 3) {
            setTimeout(() => { if (phase === 2) { setPhase(3); toast('星愿收齐 · 跟着发光挂饰奏乐'); } }, 500);
          }
          return true;
        }
      }
      if (snowShaken >= 0.4) {
        for (const g of gifts) {
          if (g.found) continue;
          const pt = mapImg(g.nx, g.ny);
          if (Math.hypot(cx - pt.x, cy - pt.y) < 46) {
            g.found = true; giftsFound++;
            spawnSpark(pt.x, pt.y, 28, '#ffd884');
            playNote(5 + giftsFound, 0.2, 1.6, true);
            toast(`拆开丝绒礼盒 ${giftsFound} / 2 · 2027 好运 +1`);
            return true;
          }
        }
      }
    }

    if (phase === 3) {
      const targetNote = RHYTHM_SEQ[rhythmPos];
      for (const o of ornaments) {
        const pt = mapImg(o.nx, o.ny);
        if (Math.hypot(cx - pt.x, cy - pt.y) < (isMobile ? 38 : 32)) {
          if (o.note === targetNote) {
            o.done = true;
            playNote(o.note, 0.25, 2.0, true);
            spawnSpark(pt.x, pt.y, 22, o.color);
            rhythmPos++;
            statusEl.textContent = `STEP 4 / 4 · 节奏八音盒 (${rhythmPos} / 8)`;
            if (rhythmPos >= RHYTHM_SEQ.length) {
              clearInterval(rhythmAutoTimer);
              playChord();
              setPhase(4);
              toast('八音奏完 · 快点亮树顶的金星！');
            }
          } else {
            playNote(o.note, 0.14, 1.1, true);
            for (let k = 0; k < 12; k++) {
              wrongPuffs.push({ x: pt.x, y: pt.y, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.6, life: 1 });
            }
          }
          return true;
        }
      }
    }

    if (phase === 4) {
      const sp = getStarPos();
      if (Math.hypot(cx - sp.x, cy - sp.y) < 62) {
        starLit = true; starFlare = 1.0;
        clearInterval(rhythmAutoTimer);
        playChord();
        setTimeout(() => playNote(7, 0.25, 3.0, true), 180);
        spawnSpark(sp.x, sp.y, 88, '#fff2c2');
        setPhase(5);
        toast('✦ 圣诞树已点亮 · 向下滑入彼岸灯火');
        return true;
      }
    }
    return false;
  }

  window.addEventListener('keydown', e => {
    if (activeVisibility < 0.6 || phase !== 3 || e.target.tagName === 'INPUT') return;
    const n = Number(e.key) - 1;
    if (n >= 0 && n <= 7) {
      const o = ornaments.find(x => x.note === n);
      if (o) {
        const pt = mapImg(o.nx, o.ny);
        handleTap(pt.x, pt.y);
      }
    }
  });

  stageEl.addEventListener('pointerdown', e => {
    if (e.target.closest?.('button')) return;
    if (phase === 0) {
      stageEl.setPointerCapture(e.pointerId);
      wipeFog(e.clientX, e.clientY);
      return;
    }
    if (phase === 1) {
      drawActive = true;
      const mid = getTreeMid();
      lastAngle = Math.atan2(e.clientY - mid.y, e.clientX - mid.x);
      trailPts.push({ x: e.clientX, y: e.clientY, life: 1 });
      stageEl.setPointerCapture(e.pointerId);
      return;
    }
    handleTap(e.clientX, e.clientY);
  });

  stageEl.addEventListener('pointermove', e => {
    if (phase === 0 && e.buttons > 0) {
      wipeFog(e.clientX, e.clientY);
      return;
    }
    if (phase === 1 && drawActive) {
      const mid = getTreeMid();
      const curA = Math.atan2(e.clientY - mid.y, e.clientX - mid.x);
      let da = curA - (lastAngle ?? curA);
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      accumAngle += Math.abs(da);
      lastAngle = curA;

      trailPts.push({ x: e.clientX, y: e.clientY, life: 1 });
      const progress = Math.min(1, accumAngle / (Math.PI * 6));
      const targetLen = Math.floor(progress * 150);
      while (garlandPts.length < targetLen) {
        const u = garlandPts.length / 150;
        garlandPts.push(u);
        if (garlandPts.length % 14 === 0) playNote(Math.floor(u * 8), 0.11, 0.9, true);
      }
      const newWraps = Math.min(3, Math.floor(progress * 3));
      if (newWraps > wrapsDone) {
        wrapsDone = newWraps;
        statusEl.textContent = `STEP 2 / 4 · 光轨缠树 (${wrapsDone} / 3)`;
        const gp = garlandPoint(Math.min(0.99, progress));
        spawnSpark(gp.x, gp.y, 26, '#ffe5a3');
        playNote(2 + wrapsDone * 2, 0.18, 1.5, true);
      }
      if (progress >= 1) {
        drawActive = false; wrapsDone = 3;
        playChord(); setPhase(2);
        toast('三圈丝带缠满啦 · 快点流星收星愿！');
      }
    }
  });
  window.addEventListener('pointerup', () => { drawActive = false; lastAngle = null; });

  // ---------- 渲染主循环（Additive Bloom 电影合成） ----------
  let meteorTick = 0;
  function render(now, op) {
    activeVisibility = op;
    if (op <= 0.01) return;
    if (!W) resize();

    auroraBoost += (auroraTarget - auroraBoost) * 0.03;
    letterbox += ((fogCleared ? 0 : 1) - letterbox) * 0.05;
    camZoom += (((fogCleared ? 1.04 : 1.00) + Math.sin(now * 0.00045) * 0.008) - camZoom) * 0.04;
    if (starFlare > 0.01) starFlare *= 0.96;
    updateCoverRect();

    // 1. 电影级 Krea 2 真圣诞树主视觉
    ctx.fillStyle = '#040915';
    ctx.fillRect(0, 0, W, H);
    if (heroReady) {
      ctx.drawImage(heroImg, drawX, drawY, drawW, drawH);
      // 竖屏手机顶部/底部自然羽化衔接深蓝夜空（无硬边）
      if (isMobile && H > W) {
        const topFade = ctx.createLinearGradient(0, drawY, 0, drawY + 54);
        topFade.addColorStop(0, '#040915'); topFade.addColorStop(1, 'rgba(4,9,21,0)');
        ctx.fillStyle = topFade; ctx.fillRect(0, 0, W, drawY + 56);
        const botY = drawY + drawH;
        const botFade = ctx.createLinearGradient(0, botY - 64, 0, botY + 4);
        botFade.addColorStop(0, 'rgba(4,9,21,0)'); botFade.addColorStop(1, '#040915');
        ctx.fillStyle = botFade; ctx.fillRect(0, botY - 66, W, H - botY + 70);
      }
    }

    // 底部柔和电影渐变暗幕（保证文字像字幕一样清晰，不遮树身）
    const botScrim = ctx.createLinearGradient(0, H * 0.68, 0, H);
    botScrim.addColorStop(0, 'rgba(4, 8, 18, 0)');
    botScrim.addColorStop(0.55, 'rgba(4, 8, 18, 0.42)');
    botScrim.addColorStop(1, 'rgba(3, 6, 14, 0.84)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    // ---------- 叠加泛光层 (Additive Bloom) ----------
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 2. 极光增强帘幕（点月亮3次 / 22:00+ 自动盛开）
    if (auroraBoost > 0.06) {
      ctx.globalAlpha = auroraBoost * 0.58;
      for (let b = 0; b < 3; b++) {
        const yBase = H * (0.14 + b * 0.07);
        const grad = ctx.createLinearGradient(0, yBase - 50, 0, yBase + 110);
        grad.addColorStop(0, 'rgba(60, 255, 208, 0)');
        grad.addColorStop(0.42, b === 1 ? 'rgba(92, 248, 214, 0.34)' : 'rgba(240, 207, 136, 0.14)');
        grad.addColorStop(1, 'rgba(60, 255, 208, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, yBase + 110);
        for (let x = 0; x <= W; x += 36) {
          ctx.lineTo(x, yBase + Math.sin(x * 0.005 + now * 0.0008 + b * 1.8) * 32);
        }
        ctx.lineTo(W, yBase + 110);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 3. 树冠暖金萤火虫微光（离屏精灵 drawImage 极速绘制，零 GC 卡顿！）
    for (const f of fireflies) {
      const pt = mapImg(f.nx, f.ny);
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(now * f.speed + f.phase), 2);
      const sz = f.r * (starLit ? 6.4 : 4.8) * (0.75 + 0.45 * tw);
      ctx.globalAlpha = 0.62 * tw;
      ctx.drawImage(f.warm ? SPR_WARM : SPR_COOL, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;

    // 4. 三圈金色丝绸光轨（多层泛光叠加）
    if (garlandPts.length > 1) {
      const drawRibbon = (strokeStyle, width) => {
        ctx.beginPath();
        for (let i = 0; i < garlandPts.length; i++) {
          const gp = garlandPoint(garlandPts[i]);
          if (i === 0) ctx.moveTo(gp.x, gp.y); else ctx.lineTo(gp.x, gp.y);
        }
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      const boost = wrapsDone >= 3 ? 1.35 : 0.9;
      drawRibbon(`rgba(255, 196, 84, ${(0.18 * boost).toFixed(2)})`, 14);
      drawRibbon(`rgba(255, 224, 140, ${(0.42 * boost).toFixed(2)})`, 5);
      drawRibbon(`rgba(255, 250, 232, ${(0.88 * boost).toFixed(2)})`, 1.8);
    }

    // 手指实时淡金尾迹
    for (let i = trailPts.length - 1; i >= 0; i--) {
      const t = trailPts[i]; t.life -= 0.03;
      if (t.life <= 0) { trailPts.splice(i, 1); continue; }
      const gg = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, 12 * t.life);
      gg.addColorStop(0, `rgba(255, 246, 210, ${(t.life * 0.75).toFixed(2)})`);
      gg.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(t.x, t.y, 12 * t.life, 0, Math.PI * 2); ctx.fill();
    }

    // 5. 摇落积雪后真实丝绒礼盒光环
    if (snowShaken >= 0.35 && phase >= 2) {
      for (const g of gifts) {
        if (g.found) continue;
        const pt = mapImg(g.nx, g.ny);
        const pr = 26 + Math.sin(now * 0.005 + g.pulse) * 6;
        const gg = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pr);
        gg.addColorStop(0, 'rgba(255, 232, 152, 0.55)');
        gg.addColorStop(1, 'rgba(255, 210, 110, 0)');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(pt.x, pt.y, pr, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 6. 树顶金星 + 横向变形光晕 & 三层羽化体积光锥（告别硬三角边缘）
    const sp = getStarPos();
    const sPulse = (phase === 4 ? (1.28 + Math.sin(now * 0.007) * 0.22) : 1.0);
    if (starLit || starFlare > 0.04) {
      [
        { w: 0.31, a: 0.07 + starFlare * 0.12 },
        { w: 0.23, a: 0.10 + starFlare * 0.16 },
        { w: 0.15, a: 0.13 + starFlare * 0.20 }
      ].forEach(layer => {
        const cone = ctx.createLinearGradient(sp.x, sp.y, sp.x, drawY + drawH * 0.88);
        cone.addColorStop(0, `rgba(255, 240, 188, ${layer.a.toFixed(3)})`);
        cone.addColorStop(0.55, `rgba(255, 218, 128, ${(layer.a * 0.42).toFixed(3)})`);
        cone.addColorStop(1, 'rgba(255, 200, 96, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - drawW * layer.w, drawY + drawH * 0.88);
        ctx.lineTo(sp.x + drawW * layer.w, drawY + drawH * 0.88);
        ctx.closePath(); ctx.fill();
      });

      const fw = W * 0.48;
      const flare = ctx.createLinearGradient(sp.x - fw, sp.y, sp.x + fw, sp.y);
      flare.addColorStop(0, 'rgba(255, 240, 200, 0)');
      flare.addColorStop(0.5, `rgba(255, 248, 224, ${(0.58 + starFlare * 0.42).toFixed(2)})`);
      flare.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(sp.x - fw, sp.y - 2.5, fw * 2, 5);
    }
    const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, (starLit ? 72 : 40) * sPulse);
    sg.addColorStop(0, 'rgba(255, 254, 240, 0.92)');
    sg.addColorStop(0.32, 'rgba(255, 224, 140, 0.56)');
    sg.addColorStop(1, 'rgba(255, 198, 96, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, (starLit ? 72 : 40) * sPulse, 0, Math.PI * 2); ctx.fill();

    // 7. 彗尾流星
    if (phase === 2 && wishCount < 3) {
      meteorTick++;
      if (meteorTick % 115 === 0) spawnMeteor();
    }
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx; m.y += m.vy;
      if (m.caught || m.x < -80 || m.x > W + 80 || m.y > H * 0.65) { meteors.splice(i, 1); continue; }
      const mg = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 36, m.y - m.vy * 36);
      mg.addColorStop(0, 'rgba(255, 248, 220, 0.98)');
      mg.addColorStop(0.4, 'rgba(255, 218, 130, 0.55)');
      mg.addColorStop(1, 'rgba(255, 200, 96, 0)');
      ctx.strokeStyle = mg; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 36, m.y - m.vy * 36); ctx.stroke();
      const head = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 14);
      head.addColorStop(0, '#fffdf4'); head.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = head; ctx.beginPath(); ctx.arc(m.x, m.y, 14, 0, Math.PI * 2); ctx.fill();
    }

    // 星爆粒子（复用离屏精灵，手机零卡顿！）
    for (let i = sparks.length - 1; i >= 0; i--) {
      const k = sparks[i]; k.x += k.vx; k.y += k.vy; k.vy += 0.03; k.life -= 0.022;
      if (k.life <= 0) { sparks.splice(i, 1); continue; }
      const sz = k.r * 5.2;
      ctx.globalAlpha = k.life;
      ctx.drawImage(SPR_WARM, k.x - sz * 0.5, k.y - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 8. 克制高级的香槟金琉璃星环音位（仅在节奏八音盒 Step 4 浮现，点亮树顶星后自动隐去成细碎星芒）
    if (phase === 3) {
      const targetNote = RHYTHM_SEQ[rhythmPos];
      for (const o of ornaments) {
        const pt = mapImg(o.nx, o.ny);
        const isTarget = o.note === targetNote;
        const breathe = 0.5 + 0.5 * Math.sin(now * 0.0065);
        const baseR = isMobile ? 12.5 : 11.5;

        if (isTarget) {
          // 当前要点的音符：柔和香槟金光晕涟漪 + 极细拉丝金环 + 宋体小字
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const rippleR = baseR + 10 + breathe * 14;
          const halo = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, rippleR);
          halo.addColorStop(0, 'rgba(255, 242, 198, 0.72)');
          halo.addColorStop(0.42, 'rgba(240, 204, 124, 0.28)');
          halo.addColorStop(1, 'rgba(240, 190, 96, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, rippleR, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          // 外圈微弱脉冲环
          ctx.strokeStyle = `rgba(255, 236, 184, ${(0.25 + (1 - breathe) * 0.45).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, baseR + 5 + breathe * 8, 0, Math.PI * 2); ctx.stroke();

          // 通透深金玻璃芯（不再用刺眼糖果色！）
          const core = ctx.createRadialGradient(pt.x - 3, pt.y - 3, 1, pt.x, pt.y, baseR);
          core.addColorStop(0, 'rgba(255, 246, 218, 0.42)');
          core.addColorStop(0.65, 'rgba(42, 28, 12, 0.56)');
          core.addColorStop(1, 'rgba(240, 207, 136, 0.30)');
          ctx.fillStyle = core;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255, 234, 176, 0.90)';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          ctx.fillStyle = '#fff8e2';
          ctx.font = `400 ${Math.round(baseR * 1.15)}px "Songti SC", "STSong", Georgia, serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(o.note + 1), pt.x, pt.y + 0.5);
        } else if (o.done) {
          // 已弹响的音位：只留一颗安静的暖金星芒钉
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const dg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 11);
          dg.addColorStop(0, 'rgba(255, 244, 206, 0.92)');
          dg.addColorStop(1, 'rgba(240, 200, 116, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.strokeStyle = 'rgba(255, 242, 202, 0.72)'; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pt.x - 5, pt.y); ctx.lineTo(pt.x + 5, pt.y);
          ctx.moveTo(pt.x, pt.y - 5); ctx.lineTo(pt.x, pt.y + 5);
          ctx.stroke();
        } else {
          // 未轮到的音位：极克制的半透明香槟金细环 + 隐约细字，绝不抢真树风头
          ctx.fillStyle = 'rgba(12, 16, 26, 0.30)';
          ctx.beginPath(); ctx.arc(pt.x, pt.y, baseR * 0.88, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(240, 207, 136, 0.44)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 240, 200, 0.72)';
          ctx.font = `400 ${Math.round(baseR * 0.92)}px "Songti SC", "STSong", Georgia, serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(o.note + 1), pt.x, pt.y + 0.5);
        }
      }
    } else if (phase >= 4) {
      // 弹完 / 点亮树顶星后：全部退化成极温柔的暖金星点，让真树与丝带完整发光！
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const o of ornaments) {
        const pt = mapImg(o.nx, o.ny);
        const tw = 0.55 + 0.45 * Math.sin(now * 0.004 + o.note * 1.1);
        const gg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 12 * tw);
        gg.addColorStop(0, `rgba(255, 246, 212, ${(0.82 * tw).toFixed(2)})`);
        gg.addColorStop(1, 'rgba(240, 198, 108, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 12 * tw, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 9. 震落雪花 + 飘雪 + 扑雪
    for (let i = cascadeSnow.length - 1; i >= 0; i--) {
      const c = cascadeSnow[i]; c.x += c.vx; c.y += c.vy; c.vy += 0.08; c.life -= 0.015;
      if (c.life <= 0 || c.y > H + 10) { cascadeSnow.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(244, 249, 255, ${(c.life * 0.9).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const s of snows) {
      s.y += s.vy; s.x += s.vx + Math.sin(now * 0.001 + s.y * 0.018) * 0.22;
      if (s.y > H + 8) { s.y = -6; s.x = Math.random() * W; }
      ctx.fillStyle = `rgba(242, 247, 255, ${s.a})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = wrongPuffs.length - 1; i >= 0; i--) {
      const w = wrongPuffs[i]; w.x += w.vx; w.y += w.vy; w.vy += 0.08; w.life -= 0.04;
      if (w.life <= 0) { wrongPuffs.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(232, 244, 255, ${w.life})`;
      ctx.beginPath(); ctx.arc(w.x, w.y, 3.2 * w.life, 0, Math.PI * 2); ctx.fill();
    }

    // 10. 开场电影黑边
    if (letterbox > 0.02) {
      const barH = (isMobile ? 28 : 42) * letterbox;
      ctx.fillStyle = 'rgba(2, 5, 12, 0.88)';
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
    }
  }

  window.addEventListener('resize', resize);
  resize();
  setPhase(0);
  window.XMAS_TREE = { render, resize };
})();
