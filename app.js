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
      ["Gemini", "留住呼吸感，少写一句废话。"],
      ["BGM", "Song: \"Christmas\" by Ikson · ikson.com"]
    ]
  };

  // ---------- 工具函数 ----------
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIO = t => t * t * (3 - 2 * t);
  const pad2 = n => String(n).padStart(2, '0');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const body = document.body;
  const acts = Array.from(document.querySelectorAll('.act'));
  const wraps = acts.map(a => a.querySelector('.media-wrap'));
  const huds = acts.map(a => a.querySelector('.act-content'));
  const videos = acts.map(a => a.querySelector('video'));
  const railBtns = Array.from(document.querySelectorAll('#rail button'));
  const railProg = document.getElementById('railProg');
  const lightBridge = document.getElementById('lightBridge');
  const globeStage = document.getElementById('globeStage');
  const globeFrameEl = document.getElementById('globeFrame');
  const envStage = document.getElementById('envStage');
  const envFrameEl = document.getElementById('envFrame');
  const envHint = document.getElementById('envHint');

  const params = new URLSearchParams(window.location.search);
  const toName = (params.get('to') || '').trim().slice(0, 12);
  const prevLeg = parseInt(params.get('leg') || '0', 10) || 0;
  const prevMsg = (params.get('msg') || '').trim().slice(0, 24);
  const curLeg = prevLeg + 1;

  // ---------- 接力信息 ----------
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

  // ---------- 连续单镜状态机 (p ∈ [0, 1] · 5幕一镜到底) ----------
  const ANCHORS = [0.03, 0.27, 0.52, 0.77, 0.96];
  let p = ANCHORS[0];
  let pTarget = ANCHORS[0];
  let pVel = 0;
  let activeActIdx = 0;
  let mx = 0, my = 0; // 鼠标柔和视差
  let storm = 0, gStorm = 0.22;
  let globeShake = 0;

  function goToAct(idx) {
    const clamped = Math.max(0, Math.min(ANCHORS.length - 1, idx));
    pTarget = ANCHORS[clamped];
    if (clamped >= 1) preloadGlobeArc();
    if (clamped >= 3) preloadEnvFrames();
  }
  railBtns.forEach(b => b.addEventListener('click', () => goToAct(Number(b.dataset.goto))));
  document.querySelectorAll('[data-next]').forEach(el => el.addEventListener('click', () => goToAct(Number(el.dataset.next))));

  // 手势仲裁：在滑杆/弹窗/长按按钮或可滚信纸内不抢滚轮
  function shouldIgnoreScroll(target) {
    if (!body.classList.contains('entered')) return true;
    if (globeFocused) return true;
    if (document.querySelector('.sign-modal.open')) return true;
    if (target.closest?.('#tunerRange, #holdLaunchBtn, #chimeKeys, #focusChimeKeys, #frostCard, #treeStarSpot, #treeStage')) return true;
    const letter = target.closest?.('.act-letter');
    if (letter && letter.scrollHeight > letter.clientHeight + 2) return true;
    return false;
  }

  window.addEventListener('wheel', e => {
    if (globeFocused) {
      focusZoomTarget = clamp(focusZoomTarget - e.deltaY * 0.0014, 0.95, 2.2);
      if (focusZoomBtn) focusZoomBtn.textContent = focusZoomTarget > 1.25 ? '退回全景' : '拉近看树';
      return;
    }
    if (shouldIgnoreScroll(e.target)) return;
    pTarget = clamp(pTarget + e.deltaY * 0.00055);
  }, { passive: true });

  // 触控板 & 手机微信单指连续滑动 + 惯性
  let touchY = 0, touchX = 0, touchActive = false, touchLockAxis = null, touchVel = 0, touchLastTs = 0;
  window.addEventListener('touchstart', e => {
    if (shouldIgnoreScroll(e.target) || e.touches.length !== 1) return;
    touchActive = true; touchLockAxis = null;
    touchY = e.touches[0].clientY; touchX = e.touches[0].clientX;
    touchVel = 0; touchLastTs = performance.now();
  }, { passive: true });
  window.addEventListener('touchmove', e => {
    if (!touchActive || e.touches.length !== 1) return;
    const cy = e.touches[0].clientY, cx = e.touches[0].clientX;
    const dy = touchY - cy, dx = touchX - cx;
    if (!touchLockAxis && Math.abs(dy) + Math.abs(dx) > 6) {
      // 在水晶球区横拖优先旋球，纵滑仍然推进一镜到底
      const inGlobe = e.target.closest?.('#globeStage') && p > 0.19 && p < 0.35;
      touchLockAxis = (inGlobe && Math.abs(dx) >= Math.abs(dy)) ? 'x' : 'y';
    }
    if (touchLockAxis === 'y') {
      const now = performance.now();
      const dt = Math.max(8, now - touchLastTs);
      const dp = dy * 0.00125;
      pTarget = clamp(pTarget + dp);
      touchVel = dp / dt;
      touchLastTs = now;
    }
    touchY = cy; touchX = cx;
  }, { passive: true });
  window.addEventListener('touchend', () => {
    if (touchActive && touchLockAxis === 'y') {
      pTarget = clamp(pTarget + clamp(touchVel * 140, -0.14, 0.14));
    }
    touchActive = false; touchLockAxis = null;
  }, { passive: true });

  window.addEventListener('mousemove', e => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    my = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // ---------- 干净音频引擎：底乐 <audio> 无缝循环淡入淡出 + 八音盒纯手动清脆叮声 ----------
  // 放入 Ikson《Christmas》(https://ikson.com/track/39/christmas) 到 assets/bgm_christmas.mp3 后将 BGM_ENABLED 设为 true，
  // 并记得在联合署名里保留：Music by Ikson (https://ikson.com)
  const BGM_ENABLED = true;
  const BGM_SRC = './assets/bgm_christmas.mp3';
  const BGM_TARGET_VOL = 0.34;
  const bgmEl = document.getElementById('bgm');
  let bgmFadeRaf = null;
  if (BGM_ENABLED && bgmEl) {
    bgmEl.src = BGM_SRC;
    bgmEl.volume = 0;
  }
  function fadeBgm(toVol, ms = 1200, pauseAtEnd = false) {
    if (!BGM_ENABLED || !bgmEl || !bgmEl.src) return;
    cancelAnimationFrame(bgmFadeRaf);
    const from = bgmEl.volume;
    const t0 = performance.now();
    const stepFade = now => {
      const k = Math.min(1, (now - t0) / ms);
      bgmEl.volume = Math.max(0, Math.min(1, from + (toVol - from) * (k * k * (3 - 2 * k))));
      if (k < 1) {
        bgmFadeRaf = requestAnimationFrame(stepFade);
      } else if (pauseAtEnd && toVol <= 0.001) {
        bgmEl.pause();
      }
    };
    bgmFadeRaf = requestAnimationFrame(stepFade);
  }

  let actx = null, masterGain = null, delay = null, masterLp = null, playing = false;
  // 完整 8 音 C 大调（Do Re Mi Fa Sol La Si Do'，仅手动弹奏/互动时发出清脆叮声，不再自动乱播！）
  const SCALE = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];

  function ensureAudio() {
    if (actx) {
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    // 移动端 WebView 强制解锁音频通道
    try {
      const silent = actx.createBuffer(1, 1, actx.sampleRate);
      const src = actx.createBufferSource(); src.buffer = silent;
      src.connect(actx.destination); src.start(0);
    } catch {}
    masterGain = actx.createGain();
    masterGain.gain.value = 1.35;
    masterLp = actx.createBiquadFilter(); masterLp.type = 'lowpass'; masterLp.frequency.value = 4600;
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 16; comp.ratio.value = 4;
    comp.attack.value = 0.005; comp.release.value = 0.18;
    masterGain.connect(masterLp);
    masterLp.connect(comp);
    comp.connect(actx.destination);
    delay = actx.createDelay(1); delay.delayTime.value = 0.28;
    const fb = actx.createGain(); fb.gain.value = 0.24;
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800;
    delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(masterGain);
    return true;
  }
  // 任意首次触摸/点击都确保解锁音频（解决手机/桌面静音 bug）
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
    window.addEventListener(ev, () => { if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); }, { passive: true })
  );

  function bell(f, d = 2.4, v = 0.22, force = false) {
    if (!force && !playing && actx) return;
    if (!ensureAudio()) return;
    const t = actx.currentTime;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    // 真实金属水晶八音盒三谐波合成（基频 + 八度 + 十二度清脆叮声）
    const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(f, t);
    const o2 = actx.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2, t);
    const o3 = actx.createOscillator(); o3.type = 'sine'; o3.frequency.setValueAtTime(f * 3, t);
    const g2 = actx.createGain(); g2.gain.value = 0.26;
    const g3 = actx.createGain(); g3.gain.value = 0.09;
    o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
    g.connect(masterGain); g.connect(delay);
    o1.start(t); o2.start(t); o3.start(t);
    o1.stop(t + d + 0.05); o2.stop(t + d + 0.05); o3.stop(t + d + 0.05);
  }
  function playSonarEcho() {
    if (!ensureAudio()) return;
    bell(523.25, 2.8, 0.16);
    setTimeout(() => bell(659.25, 2.6, 0.14), 140);
    setTimeout(() => bell(783.99, 3.0, 0.16), 280);
    setTimeout(() => bell(1046.5, 3.2, 0.12), 520);
  }
  const audioBtn = document.getElementById('audioBtn');
  const audioLbl = document.getElementById('audioLbl');
  const focusPlayBtn = document.getElementById('focusPlayBtn');
  function setAudio(on) {
    if (!ensureAudio()) return;
    playing = on;
    audioBtn.classList.toggle('playing', on);
    if (BGM_ENABLED && bgmEl && bgmEl.src) {
      audioLbl.textContent = on ? '聆听中' : '已静音';
      if (focusPlayBtn) focusPlayBtn.textContent = on ? '暂停音乐' : '背景音乐';
      if (on) {
        bgmEl.play().then(() => fadeBgm(BGM_TARGET_VOL, 1600)).catch(() => {});
      } else {
        fadeBgm(0, 600, true);
      }
    } else {
      // 未置入 MP3 底乐前：彻底静音自动旋律，只保留手动清脆八音盒叮声
      audioLbl.textContent = on ? '音效开' : '已静音';
      if (focusPlayBtn) focusPlayBtn.textContent = on ? '音效已开' : '开启音效';
    }
  }
  audioBtn.addEventListener('click', () => setAudio(!playing));

  // ---------- 分阶段资产预热（避免穿镜闪烁，又不拖慢首屏） ----------
  const GLOBE_FRAMES = 25;
  const globeImgs = new Array(GLOBE_FRAMES);
  let globePreloaded = false;
  function preloadGlobeArc() {
    if (globePreloaded) return;
    globePreloaded = true;
    for (let i = 0; i < GLOBE_FRAMES; i++) {
      const im = new Image(); im.src = `./assets/globe_arc/g_${pad2(i)}.webp`; globeImgs[i] = im;
    }
  }
  const ENV_FRAMES = 20;
  const envImgs = new Array(ENV_FRAMES);
  let envPreloaded = false, envPlayed = false;
  function preloadEnvFrames() {
    if (envPreloaded) return;
    envPreloaded = true;
    for (let i = 0; i < ENV_FRAMES; i++) {
      const im = new Image(); im.src = `./assets/env_open/e_${pad2(i)}.webp`; envImgs[i] = im;
    }
  }

  document.getElementById('gate').addEventListener('click', () => {
    document.getElementById('gate').classList.add('gone');
    body.classList.add('entered');
    setAudio(true);
    bell(880, 2.8, 0.065);
    videos[0]?.play().catch(() => {});
    if ('requestIdleCallback' in window) requestIdleCallback(preloadGlobeArc, { timeout: 1200 });
    else setTimeout(preloadGlobeArc, 600);
  });

  // ---------- Canvas 尺寸统一管理 ----------
  const dust = document.getElementById('dust');
  const dctx = dust.getContext('2d');
  const arcC = document.getElementById('arcCanvas');
  const actx2 = arcC.getContext('2d');
  const gSnowC = document.getElementById('globeSnowCanvas');
  const gsCtx = gSnowC.getContext('2d');
  const lanC = document.getElementById('lanternCanvas');
  const lCtx = lanC.getContext('2d');
  let W = 0, H = 0, gsSize = 260, gsDpr = 1;
  function resizeAll() {
    const mob = window.innerWidth < 820;
    W = dust.width = arcC.width = lanC.width = window.innerWidth;
    H = dust.height = arcC.height = lanC.height = window.innerHeight;
    gsDpr = mob ? 1 : Math.min(2, window.devicePixelRatio || 1);
    gsSize = Math.max(180, Math.round(gSnowC.clientWidth || 280));
    gSnowC.width = gSnowC.height = Math.round(gsSize * gsDpr);
    gsCtx.setTransform(gsDpr, 0, 0, gsDpr, 0, 0);
  }
  window.addEventListener('resize', resizeAll);
  resizeAll();

  // 全局极细金色浮尘（手机端精简 16 颗，极速 60fps）
  const flakes = Array.from({ length: window.innerWidth < 820 ? 16 : 32 }, () => ({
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

  // ---------- 第 1 幕：航线风切变调谐（修正目标到实图双烟花灯塔 (47%, 36%)） ----------
  const tunerRange = document.getElementById('tunerRange');
  const driftDeg = document.getElementById('driftDeg');
  const signalPct = document.getElementById('signalPct');
  const tuneStatus = document.getElementById('tuneStatus');
  let tunedLocked = false;
  const ripples = [];

  tunerRange.addEventListener('input', () => {
    const val = Number(tunerRange.value);
    const diff = val - 66;
    const res = Math.max(0, Math.round((1 - Math.abs(diff) / 52) * 100));
    driftDeg.textContent = `${diff >= 0 ? '+' : ''}${Math.round(diff * 0.4)}°`;
    signalPct.textContent = `共鸣 ${res}%`;
    if (Math.abs(diff) <= 6 && !tunedLocked) {
      tunedLocked = true;
      tuneStatus.textContent = '航线已锁死 · 灯塔回响';
      document.getElementById('act1Sub').textContent = '已接通跨洋顺风走廊，继续向下轻滑穿过灯塔入球。';
      ripples.push({ r: 8, a: 0.95 }, { r: 30, a: 0.72 });
      spawnBurst(W * 0.47, H * 0.36, 48);
      playSonarEcho();
      showToast('航线锁死 · 收到对岸灯塔回响');
    } else if (Math.abs(diff) > 10 && tunedLocked) {
      tunedLocked = false;
      tuneStatus.textContent = '校准跨洋航向';
    }
  });

  // ---------- 第 2 幕：Blender 光追水晶球 + 340 雪暴 + 容错八音盒 + 1080×1350 明信片 ----------
  let gIdx = 12, gTarget = 12, gDragging = false, gUserDragged = false, gStartX = 0, gStartIdx = 12;
  let lastTickFrame = 12, combo = 0;

  function setGlobeIdx(idx) {
    const clamped = Math.max(0, Math.min(GLOBE_FRAMES - 1, Math.round(idx)));
    const nextSrc = globeImgs[clamped]?.complete ? globeImgs[clamped].src : `./assets/globe_arc/g_${pad2(clamped)}.webp`;
    if (!globeFrameEl.src.endsWith(`g_${pad2(clamped)}.webp`)) globeFrameEl.src = nextSrc;
  }

  const gFlakes = Array.from({ length: window.innerWidth < 820 ? 110 : 240 }, () => {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.43;
    const x = 0.5 + Math.cos(a) * r;
    const y = Math.min(0.75, 0.46 + Math.sin(a) * r * 0.78);
    const crystal = Math.random() < 0.28;
    return {
      x, y,
      vx: (Math.random() - 0.5) * 0.0012,
      vy: 0.0006 + Math.random() * 0.0014,
      r: crystal ? (1.8 + Math.random() * 2.1) : (0.7 + Math.random() * 1.4),
      gold: Math.random() < 0.42,
      crystal,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.025,
      phase: Math.random() * Math.PI * 2
    };
  });

  // 独享放大把玩八音盒开关 + 推近看树缩放（1× 全景 ↔ 1.75× 微距看树与雪花！）
  let globeFocused = false, focusZoom = 1, focusZoomTarget = 1;
  const focusZoomBtn = document.getElementById('focusZoomBtn');
  function setGlobeFocus(on) {
    globeFocused = on;
    body.classList.toggle('globe-focused', on);
    focusZoomTarget = on ? 1.0 : 1.0;
    if (focusZoomBtn) focusZoomBtn.textContent = '拉近看树';
    if (on) {
      if (Math.abs(p - ANCHORS[1]) > 0.08) goToAct(1);
      preloadGlobeArc();
      ensureAudio();
      playSonarEcho();
    }
    requestAnimationFrame(resizeAll);
    setTimeout(resizeAll, 140);
  }
  document.getElementById('focusGlobeBtn')?.addEventListener('click', () => setGlobeFocus(true));
  document.getElementById('closeFocusGlobe')?.addEventListener('click', () => setGlobeFocus(false));
  focusZoomBtn?.addEventListener('click', () => {
    focusZoomTarget = focusZoomTarget > 1.25 ? 1.0 : 1.75;
    focusZoomBtn.textContent = focusZoomTarget > 1.25 ? '退回全景' : '拉近看树';
    if (actx) bell(focusZoomTarget > 1.25 ? 587.33 : 440, 1.4, 0.14);
    showToast(focusZoomTarget > 1.25 ? '已拉近至树芯与雪花 · 滚轮可继续微调缩放' : '已退回水晶球全景');
  });
  globeStage.addEventListener('dblclick', () => {
    if (globeFocused) {
      focusZoomBtn?.click();
    } else if (p > 0.19 && p < 0.36) {
      setGlobeFocus(true);
    }
  });
  document.getElementById('focusShakeBtn')?.addEventListener('click', () => {
    storm = 1.0; gStorm = 1.0; globeShake = 1.0; playSonarEcho(); showToast('趁雪暴最美时点「定格明信片」');
  });
  focusPlayBtn?.addEventListener('click', () => setAudio(!playing));
  document.getElementById('focusFreezeBtn')?.addEventListener('click', () => document.getElementById('freezeBtn').click());

  function triggerChime(noteIdx) {
    ensureAudio();
    const n = ((noteIdx % 8) + 8) % 8;
    const freq = SCALE[n];
    bell(freq, 2.2, 0.24, true); // 手动弹奏永远清脆响亮！
    combo++;
    document.getElementById('comboNum').textContent = String(Math.min(8, combo));
    document.querySelectorAll(`button[data-note="${n}"]`).forEach(btn => {
      btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 260);
    });
    gStorm = Math.min(1.0, gStorm + 0.22);
    if (combo >= 8) {
      combo = 0;
      document.getElementById('comboNum').textContent = '0';
      playSonarEcho();
      spawnBurst(W * 0.50, H * 0.24, 56);
      spawnBurst(W * 0.30, H * 0.30, 46);
      spawnBurst(W * 0.70, H * 0.28, 46);
      showToast('八音满响 · 金色烟花为你绽放');
    }
  }
  document.querySelectorAll('#chimeKeys button, #focusChimeKeys button').forEach(b =>
    b.addEventListener('click', () => triggerChime(Number(b.dataset.note)))
  );
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape' && globeFocused) { setGlobeFocus(false); return; }
    if (!globeFocused && (e.key === 'ArrowDown' || e.key === 'PageDown')) { goToAct(activeActIdx + 1); return; }
    if (!globeFocused && (e.key === 'ArrowUp' || e.key === 'PageUp')) { goToAct(activeActIdx - 1); return; }
    if (!globeFocused && activeActIdx !== 1) return;
    const map = { a:0, s:1, d:2, f:3, g:4, h:5, j:6, k:7, '1':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6,'8':7 };
    if (e.key.toLowerCase() in map) triggerChime(map[e.key.toLowerCase()]);
  });

  globeStage.addEventListener('pointerdown', e => {
    if (e.target.id === 'plaqueLive' || e.target.closest?.('#treeStarSpot')) return;
    preloadGlobeArc(); gDragging = true; gUserDragged = true; gStartX = e.clientX; gStartIdx = gTarget;
    globeStage.setPointerCapture(e.pointerId);
  });
  globeStage.addEventListener('pointermove', e => {
    if (!gDragging) return;
    gTarget = Math.max(0, Math.min(GLOBE_FRAMES - 1, gStartIdx - (e.clientX - gStartX) / 11));
  });
  window.addEventListener('pointerup', () => { gDragging = false; });

  document.getElementById('shakeBtn').addEventListener('click', () => {
    storm = 1.0; gStorm = 1.0; globeShake = 1.0;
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

  document.getElementById('freezeBtn').addEventListener('click', async () => {
    const cw = 1080, ch = 1350;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d');
    const bgImg = new Image(); bgImg.src = './assets/s1_ocean_1080p.jpg';
    await new Promise(res => { bgImg.onload = res; bgImg.onerror = res; });
    if (bgImg.complete && bgImg.naturalWidth) {
      const sc = Math.max(cw / bgImg.naturalWidth, ch / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * sc, dh = bgImg.naturalHeight * sc;
      ctx.filter = 'blur(8px) brightness(0.45)';
      ctx.drawImage(bgImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      ctx.filter = 'none';
    } else { ctx.fillStyle = '#060c18'; ctx.fillRect(0, 0, cw, ch); }
    const gIm = new Image(); gIm.src = globeFrameEl.src;
    await new Promise(res => { gIm.onload = res; gIm.onerror = res; });
    ctx.drawImage(gIm, 90, 175, 900, 900);
    for (const f of gFlakes.slice(0, 180)) {
      const px = 90 + (0.28 + f.x * 0.44) * 900;
      const py = 175 + (0.252 + f.y * 0.44) * 900;
      ctx.beginPath(); ctx.arc(px, py, f.r * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = f.gold ? 'rgba(255,224,148,0.8)' : 'rgba(244,248,255,0.75)';
      ctx.fill();
    }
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
    const a = document.createElement('a'); a.href = c.toDataURL('image/png');
    a.download = `SnowGlobe_2026_${plaqueLive.textContent.replace(/\s+/g,'')}.png`; a.click();
    showToast('已定格并导出 1080×1350 明信片 PNG');
  });

  // ---------- 第 3 幕：4 盏暖窗 + 14 句朋友祝福 + 长按孔明灯接力 ----------
  const lit = new Set();
  const blessingLine = document.getElementById('blessingLine');
  const litCount = document.getElementById('litCount');
  const lanterns = [];
  function launchLantern(text) {
    lanterns.push({ x: lanC.width * (0.36 + Math.random() * 0.28), y: lanC.height * 0.60, vy: -1.45, text });
    if (actx) playSonarEcho();
  }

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
      const rc = btn.getBoundingClientRect();
      spawnBurst(rc.left + 22, rc.top + 22, 32);
    });
  });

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
        clearInterval(holdTimer); holdFill.style.width = '0%';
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

  // ---------- 第 4 幕：Blender 20 帧火漆启封 + 长信 + 2027 日签 ----------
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
    document.getElementById('letterMeta').textContent = 'ACT V · 私密定制 · 2026.12.25';
  }
  const creditsBox = document.getElementById('creditsBox');
  creditsBox.innerHTML = DATA.credits.map(([n, r]) => `<div class="c-row"><b>${n}</b><span>${r}</span></div>`).join('');
  document.getElementById('creditsBtn').addEventListener('click', () => creditsBox.classList.toggle('open'));
  document.getElementById('wpBtn').addEventListener('click', () => document.getElementById('wpDrawer').classList.toggle('open'));

  let typing = null;
  const eggBanner = document.getElementById('eggBanner');
  function openLetter() {
    playEnvOpenAnim();
    if (actx) bell(659.25, 2.0, 0.055);
    document.getElementById('sealedState').style.display = 'none';
    document.getElementById('openedState').classList.add('show');
    eggBanner?.classList.remove('show');
    const txt = toName ? DATA.privateTpl.replace('{name}', toName) : DATA.publicLetter;
    const prose = document.getElementById('letterProse');
    const sigRow = document.getElementById('sigRow');
    prose.textContent = ''; let k = 0;
    clearInterval(typing);
    typing = setInterval(() => {
      k++; prose.textContent = txt.slice(0, k);
      if (k % 8 === 0 && actx && playing) bell(659.25 + Math.random() * 120, 0.5, 0.015);
      if (k >= txt.length - 6) sigRow.classList.add('show');
      if (k >= txt.length) {
        clearInterval(typing);
        sigRow.classList.add('show');
        // 信读完 0.8 秒后悄悄亮出“等等，别划走”彩蛋条
        setTimeout(() => {
          eggBanner?.classList.add('show');
          if (actx) bell(880, 1.8, 0.032);
        }, 800);
      }
    }, 26);
  }
  document.getElementById('openLetterBtn').addEventListener('click', openLetter);
  envStage?.addEventListener('click', openLetter);

  const signModal = document.getElementById('signModal');
  let signIdx = Math.floor(Math.random() * DATA.signs.length);
  function showSign(next = false) {
    if (next) signIdx = (signIdx + 1) % DATA.signs.length;
    const [kw, q] = DATA.signs[signIdx];
    document.getElementById('signKeyword').textContent = kw;
    document.getElementById('signQuote').textContent = q;
    document.getElementById('signMeta').textContent = `签号 #${pad2(signIdx + 1)} · 第 ${curLeg} 站 · 朝日胜往夕 × Antigravity`;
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
    ctx.fillStyle = '#f0cf88'; ctx.font = '26px "Songti SC", serif'; ctx.fillText('2027 · 新年好运日签', 450, 180);
    ctx.strokeRect(310, 320, 280, 160);
    ctx.fillStyle = '#fff6e0'; ctx.font = '86px "Songti SC", serif'; ctx.fillText(kw, 450, 430);
    ctx.font = '32px "Songti SC", serif'; ctx.fillStyle = 'rgba(250,243,228,0.94)'; ctx.fillText(q, 450, 680);
    ctx.font = '22px "Songti SC", serif'; ctx.fillStyle = 'rgba(240,207,136,0.72)';
    ctx.fillText(`签号 #${pad2(signIdx + 1)} · 跨海接力第 ${curLeg} 站`, 450, 1080);
    ctx.fillText('朝日胜往夕 × Antigravity', 450, 1140);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png');
    a.download = `LuckySign_2027_${kw.replace(/\s+/g,'')}.png`; a.click();
    showToast('已导出 2027 好运日签 PNG');
  });

  // ---------- AES-GCM-256 加密真心话搜索框 ----------
  const searchModal = document.getElementById('searchModal');
  const secretNameInput = document.getElementById('secretNameInput');
  const secretResult = document.getElementById('secretResult');
  let secretTimer = null;

  async function sha256Bytes(str) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));
  }
  const toHex = bytes => Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  async function decryptNote(keyName) {
    const norm = keyName.trim().toLowerCase();
    if (window.FRIEND_NOTES_ENC && window.FRIEND_NOTES_SALT && window.crypto?.subtle) {
      const salt = window.FRIEND_NOTES_SALT;
      const idHash = toHex(await sha256Bytes(`${salt}:id:${norm}`)).slice(0, 24);
      const b64 = window.FRIEND_NOTES_ENC[idHash];
      if (!b64) return null;
      const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const keyBytes = await sha256Bytes(`${salt}:key:${norm}`);
      const aesKey = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, aesKey, raw.slice(12));
      return new TextDecoder().decode(plain);
    }
    const notes = window.FRIEND_NOTES || {};
    const hitKey = Object.keys(notes).find(k => k.trim().toLowerCase() === norm);
    return hitKey ? notes[hitKey] : null;
  }
  async function lookupNote(raw) {
    const key = raw.trim();
    clearInterval(secretTimer);
    if (!key) { secretResult.innerHTML = '<div class="sr-miss">先输入你的名字试试。</div>'; return; }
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
    spawnBurst(W * 0.5, H * 0.42, 46);
    secretTimer = setInterval(() => {
      idx++; srTyped.textContent = msg.slice(0, idx);
      if (idx % 7 === 0 && actx && playing) bell(659.25 + Math.random() * 140, 0.55, 0.018);
      if (idx >= msg.length) clearInterval(secretTimer);
    }, 30);
  }
  document.getElementById('openSearchBtn')?.addEventListener('click', () => {
    searchModal.classList.add('open'); secretResult.innerHTML = ''; secretNameInput.value = '';
    setTimeout(() => secretNameInput.focus(), 120);
  });
  document.getElementById('openSearchBtn2')?.addEventListener('click', () => {
    searchModal.classList.add('open'); secretResult.innerHTML = ''; secretNameInput.value = '';
    setTimeout(() => secretNameInput.focus(), 120);
  });
  eggBanner?.addEventListener('click', () => {
    if (actx) bell(783.99, 1.8, 0.05);
    searchModal.classList.add('open'); secretResult.innerHTML = ''; secretNameInput.value = '';
    setTimeout(() => secretNameInput.focus(), 120);
  });
  document.getElementById('searchClose')?.addEventListener('click', () => { clearInterval(secretTimer); searchModal.classList.remove('open'); });
  searchModal?.addEventListener('click', e => { if (e.target === searchModal) { clearInterval(secretTimer); searchModal.classList.remove('open'); } });
  document.getElementById('secretSearchForm')?.addEventListener('submit', e => { e.preventDefault(); lookupNote(secretNameInput.value); });

  // ---------- 双隐藏彩蛋系统（雪窗霜露刮刮卡 + 树顶星星长按心愿 + 2026 纪念证书） ----------
  const eggsFound = { frost: false, star: false };
  const eggProgressPill = document.getElementById('eggProgressPill');
  const eggProgressTxt = document.getElementById('eggProgressTxt');
  const certModal = document.getElementById('certModal');
  const sealFrost = document.getElementById('sealFrost');
  const sealStar = document.getElementById('sealStar');

  function updateEggUI() {
    const cnt = (eggsFound.frost ? 1 : 0) + (eggsFound.star ? 1 : 0);
    sealFrost?.classList.toggle('got', eggsFound.frost);
    sealStar?.classList.toggle('got', eggsFound.star);
    if (cnt > 0) {
      eggProgressPill?.classList.add('show');
      eggProgressPill?.classList.toggle('done', cnt === 2);
      if (eggProgressTxt) eggProgressTxt.textContent = cnt === 2 ? '已集齐 2/2 · 领纪念证书' : `秘密彩蛋 ${cnt} / 2`;
    }
  }
  function unlockEgg(key, label) {
    if (eggsFound[key]) return;
    eggsFound[key] = true;
    updateEggUI();
    ensureAudio();
    playSonarEcho();
    const cnt = (eggsFound.frost ? 1 : 0) + (eggsFound.star ? 1 : 0);
    if (cnt === 2) {
      showToast('已集齐 2/2 秘密彩蛋 · 可领取 2026 纪念证书');
    } else {
      showToast(`发现秘密彩蛋：${label}（1 / 2）`);
    }
  }
  eggProgressPill?.addEventListener('click', () => {
    document.getElementById('certMeta').textContent = `第 ${curLeg} 站 · 朝日胜往夕 × Antigravity`;
    certModal?.classList.add('open');
    if (actx) playSonarEcho();
  });
  document.getElementById('certClose')?.addEventListener('click', () => certModal?.classList.remove('open'));
  certModal?.addEventListener('click', e => { if (e.target === certModal) certModal.classList.remove('open'); });
  document.getElementById('saveCertPng')?.addEventListener('click', () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 1280;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 1280);
    bg.addColorStop(0, '#0c152b'); bg.addColorStop(1, '#04070f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 900, 1280);
    ctx.strokeStyle = 'rgba(240,207,136,0.52)'; ctx.lineWidth = 3; ctx.strokeRect(44, 44, 812, 1192);
    ctx.strokeStyle = 'rgba(240,207,136,0.22)'; ctx.lineWidth = 1; ctx.strokeRect(60, 60, 780, 1160);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0cf88'; ctx.font = '24px "Songti SC", serif';
    ctx.fillText('SECRET CERTIFICATE · 2026 圣诞双彩蛋认证', 450, 210);
    ctx.fillStyle = '#fff6de'; ctx.font = '74px "Songti SC", serif';
    ctx.fillText('跨 海 寻 光 人', 450, 390);
    ctx.fillStyle = '#f0cf88'; ctx.font = '32px "Songti SC", serif';
    ctx.fillText(`${eggsFound.frost ? '✦ 雪窗微光' : '○ 雪窗微光'}    ${eggsFound.star ? '★ 星顶心愿' : '○ 星顶心愿'}`, 450, 540);
    ctx.fillStyle = 'rgba(250,243,228,0.92)'; ctx.font = '28px "Songti SC", serif';
    ctx.fillText('你擦开了零点的冰霜，', 450, 700);
    ctx.fillText('又按亮了圣诞树顶那颗最难发现的星。', 450, 760);
    ctx.fillText('愿这一份小小的偏心，陪你安稳走过 2027。', 450, 820);
    ctx.fillStyle = 'rgba(240,207,136,0.76)'; ctx.font = '22px "Songti SC", serif';
    ctx.fillText(`第 ${curLeg} 站 · 2026.12.25`, 450, 1080);
    ctx.fillText('朝日胜往夕 × Antigravity', 450, 1138);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png');
    a.download = 'Christmas_2026_Secret_Certificate.png'; a.click();
    showToast('已保存 2026 秘密彩蛋纪念证书 PNG');
  });

  // 彩蛋 1：Act I 擦窗霜露刮刮卡
  const frostCard = document.getElementById('frostCard');
  const frostCanvas = document.getElementById('frostCanvas');
  if (frostCard && frostCanvas) {
    const fctx = frostCanvas.getContext('2d', { willReadFrequently: true });
    let fw = 212, fh = 74, fDown = false, fMoves = 0;
    function initFrost() {
      fw = frostCard.clientWidth || 212; fh = frostCard.clientHeight || 74;
      frostCanvas.width = fw; frostCanvas.height = fh;
      const g = fctx.createLinearGradient(0, 0, fw, fh);
      g.addColorStop(0, 'rgba(196, 212, 232, 0.98)');
      g.addColorStop(0.5, 'rgba(222, 232, 246, 0.99)');
      g.addColorStop(1, 'rgba(176, 198, 224, 0.98)');
      fctx.fillStyle = g; fctx.fillRect(0, 0, fw, fh);
      // 细微冰晶纹理
      for (let i = 0; i < 60; i++) {
        fctx.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.25})`;
        fctx.beginPath(); fctx.arc(Math.random() * fw, Math.random() * fh, 0.6 + Math.random() * 2.1, 0, Math.PI * 2); fctx.fill();
      }
    }
    initFrost();
    function wipeAt(e) {
      if (eggsFound.frost) return;
      const rc = frostCanvas.getBoundingClientRect();
      const x = e.clientX - rc.left, y = e.clientY - rc.top;
      fctx.save();
      fctx.globalCompositeOperation = 'destination-out';
      const rg = fctx.createRadialGradient(x, y, 2, x, y, 22);
      rg.addColorStop(0, 'rgba(0,0,0,1)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = rg;
      fctx.beginPath(); fctx.arc(x, y, 22, 0, Math.PI * 2); fctx.fill();
      fctx.restore();
      frostCard.classList.add('scratching');
      fMoves++;
      if (fMoves % 14 === 0) {
        const data = fctx.getImageData(0, 0, fw, fh).data;
        let cleared = 0, total = 0;
        for (let i = 3; i < data.length; i += 16) { total++; if (data[i] < 60) cleared++; }
        if (cleared / Math.max(1, total) > 0.36) {
          frostCard.classList.add('unlocked');
          spawnBurst(rc.left + fw * 0.5, rc.top + fh * 0.5, 42);
          unlockEgg('frost', '雪窗微光');
        }
      }
    }
    frostCanvas.addEventListener('pointerdown', e => {
      e.stopPropagation(); fDown = true; frostCanvas.setPointerCapture(e.pointerId); wipeAt(e);
    });
    frostCanvas.addEventListener('pointermove', e => { if (fDown) { e.stopPropagation(); wipeAt(e); } });
    window.addEventListener('pointerup', () => { fDown = false; });
    window.addEventListener('resize', () => { if (!eggsFound.frost) initFrost(); });
  }

  // 彩蛋 2：Act II 水晶球树顶星星长按光环
  const treeStarSpot = document.getElementById('treeStarSpot');
  const treeStarRing = document.getElementById('treeStarRing');
  if (treeStarSpot && treeStarRing) {
    const CIRC = 119.38;
    let starTimer = null, starProg = 0;
    function resetStar() {
      clearInterval(starTimer); starTimer = null;
      treeStarSpot.classList.remove('holding');
      if (!eggsFound.star) { starProg = 0; treeStarRing.style.strokeDashoffset = String(CIRC); }
    }
    treeStarSpot.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (eggsFound.star) {
        const rc = treeStarSpot.getBoundingClientRect();
        spawnBurst(rc.left + rc.width / 2, rc.top + rc.height / 2, 34);
        gStorm = 1.0; playSonarEcho();
        showToast('星顶心愿已点亮 · 祝你 2027 一切顺手');
        return;
      }
      ensureAudio();
      treeStarSpot.classList.add('holding');
      clearInterval(starTimer); starProg = 0;
      starTimer = setInterval(() => {
        starProg = Math.min(1, starProg + 0.045);
        treeStarRing.style.strokeDashoffset = String((CIRC * (1 - starProg)).toFixed(2));
        if (Math.abs(starProg - 0.25) < 0.03) bell(523.25, 0.9, 0.10);
        if (Math.abs(starProg - 0.60) < 0.03) bell(659.25, 0.9, 0.12);
        if (starProg >= 1) {
          clearInterval(starTimer); starTimer = null;
          treeStarSpot.classList.remove('holding');
          treeStarSpot.classList.add('unlocked');
          const rc = treeStarSpot.getBoundingClientRect();
          spawnBurst(rc.left + rc.width / 2, rc.top + rc.height / 2, 64);
          gStorm = 1.0; storm = 0.8;
          unlockEgg('star', '星顶心愿');
        }
      }, 42);
    });
    window.addEventListener('pointerup', resetStar);
    window.addEventListener('pointercancel', resetStar);
    treeStarSpot.addEventListener('pointerleave', resetStar);
  }

  const toastEl = document.getElementById('toast');
  function showToast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }
  window.XMAS_AUDIO = { bell, echo: playSonarEcho, toast: showToast };
  document.getElementById('copyCaptionBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(DATA.caption); } catch {}
    showToast('已复制朋友圈配文');
  });

  // ---------- 唯一主 rAF 循环：驱动一镜到底穿镜 + One Thread 金线 + 全部粒子层 ----------
  function gateVideo(idx, op) {
    const v = videos[idx];
    if (!v) return;
    if (op > 0.01 && !document.hidden) {
      if (v.paused) v.play().catch(() => {});
    } else {
      if (!v.paused) v.pause();
    }
  }
  function setActLayer(idx, op, hudOp, hudTy = 0) {
    const a = acts[idx], h = huds[idx];
    if (op <= 0.005) {
      a.style.opacity = '0'; a.style.visibility = 'hidden'; a.style.pointerEvents = 'none'; a.style.willChange = 'auto';
    } else {
      a.style.opacity = op.toFixed(3); a.style.visibility = 'visible';
      a.style.pointerEvents = hudOp > 0.55 ? 'auto' : 'none';
      a.style.willChange = (op < 0.995) ? 'transform, opacity' : 'auto';
    }
    if (h) {
      h.style.opacity = hudOp.toFixed(3);
      h.style.transform = hudTy ? `translate3d(0, ${hudTy.toFixed(1)}px, 0)` : '';
      h.style.pointerEvents = hudOp > 0.55 ? 'auto' : 'none';
    }
    gateVideo(idx, op);
  }

  // One Thread 连续金线锚点（随视口实时计算，无 shadowBlur 保 60fps）
  function drawOneThread(now) {
    const mobile = W < 820;
    const gx = mobile ? W * 0.50 : W * 0.72;
    const gy = mobile ? H * 0.34 : H * 0.48;
    const ex = mobile ? W * 0.50 : W * 0.72;
    const ey = mobile ? H * 0.16 : H * 0.72;
    const pts = [
      [0.84 * W, 0.84 * H],
      [0.47 * W, 0.36 * H],
      [gx, gy + 0.15 * H],
      [gx, gy],
      [0.33 * W, 0.57 * H],
      [0.43 * W, 0.62 * H],
      [ex, ey]
    ];
    // 采样折线为平滑曲线点列（60段）
    const samples = [];
    const totalSeg = pts.length - 1;
    const steps = 84;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const ft = u * totalSeg;
      const si = Math.min(totalSeg - 1, Math.floor(ft));
      const lt = ft - si;
      const p0 = pts[Math.max(0, si - 1)];
      const p1 = pts[si];
      const p2 = pts[si + 1];
      const p3 = pts[Math.min(totalSeg, si + 2)];
      const t2 = lt * lt, t3 = t2 * lt;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * lt + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * lt + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      samples.push([x, y, u]);
    }
    const maxIdx = Math.max(1, Math.floor(p * steps));
    const tailIdx = Math.max(0, maxIdx - 16);

    // 淡金轨迹底线（走过的路）
    dctx.beginPath();
    for (let i = 0; i <= maxIdx; i++) {
      const s = samples[i];
      if (i === 0) dctx.moveTo(s[0], s[1]); else dctx.lineTo(s[0], s[1]);
    }
    dctx.strokeStyle = 'rgba(240, 207, 136, 0.14)';
    dctx.lineWidth = 1.1; dctx.stroke();

    // 流动高亮尾迹（双 stroke 模拟柔辉，零 shadowBlur 开销）
    dctx.beginPath();
    for (let i = tailIdx; i <= maxIdx; i++) {
      const s = samples[i];
      if (i === tailIdx) dctx.moveTo(s[0], s[1]); else dctx.lineTo(s[0], s[1]);
    }
    dctx.strokeStyle = tunedLocked ? 'rgba(255, 224, 148, 0.28)' : 'rgba(240, 207, 136, 0.20)';
    dctx.lineWidth = 5; dctx.stroke();
    dctx.strokeStyle = 'rgba(255, 236, 186, 0.72)';
    dctx.lineWidth = 1.3; dctx.stroke();

    // 头部星芒
    const head = samples[maxIdx];
    const r = 6 + Math.min(8, Math.abs(pVel) * 90) + Math.sin(now * 0.004) * 1.2;
    const hg = dctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], r * 2.2);
    hg.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
    hg.addColorStop(0.35, 'rgba(240, 207, 136, 0.55)');
    hg.addColorStop(1, 'rgba(240, 207, 136, 0)');
    dctx.fillStyle = hg; dctx.beginPath(); dctx.arc(head[0], head[1], r * 2.2, 0, Math.PI * 2); dctx.fill();
  }

  let lastTs = performance.now(), maxP = 0, backHoldMs = 0, easterShown = false, act4HoldMs = 0, act4Nudged = false;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTs) * 0.001);
    lastTs = now;

    // 帧率无关阻尼推进 p
    const damp = reducedMotion ? 1 : 1 - Math.exp(-7.5 * dt);
    const prevP = p;
    p += (pTarget - p) * damp;
    pVel = p - prevP;
    if (p > maxP) maxP = p;

    // 声场随镜头位置平滑扫频（更明亮清脆，绝不闷响听不见！）
    if (masterLp && actx) {
      const freq = p < 0.35 ? lerp(4200, 6200, seg(p, 0, 0.35))
        : p < 0.70 ? lerp(6200, 3600, seg(p, 0.35, 0.70))
        : lerp(3600, 2600, seg(p, 0.70, 1.0));
      masterLp.frequency.setTargetAtTime(freq, actx.currentTime, 0.12);
    }

    // 隐藏彩蛋：走远后再回拉到开头停留 1.5 秒，浮现私房话
    if (body.classList.contains('entered') && maxP > 0.35 && p < 0.07 && Math.abs(pVel) < 0.002 && !easterShown) {
      backHoldMs += dt * 1000;
      if (backHoldMs >= 1500) {
        easterShown = true;
        document.getElementById('act1Sub').textContent = '回头看的人，都会多收到一句：明年见，一定平安。';
        if (actx) playSonarEcho();
        showToast('触发隐藏彩蛋 · 回头看的人');
      }
    } else if (p > 0.12) {
      backHoldMs = 0;
    }

    // 停留在第 4 幕 2.5s 若还没拆信，也温柔提醒别划走
    if (body.classList.contains('entered') && p > 0.90 && !act4Nudged && document.getElementById('sealedState')?.style.display !== 'none') {
      act4HoldMs += dt * 1000;
      if (act4HoldMs >= 2500) {
        act4Nudged = true;
        showToast('等等别划走，还有彩蛋 · 试试点「找你的话」');
      }
    }

    // 按需预热
    if (p > 0.10) preloadGlobeArc();
    if (p > 0.65) preloadEnvFrames();

    // 章节刻度与连续金轨（5 幕）
    railProg.style.transform = `scaleY(${p.toFixed(4)})`;
    activeActIdx = p < 0.18 ? 0 : p < 0.40 ? 1 : p < 0.66 ? 2 : p < 0.87 ? 3 : 4;
    railBtns.forEach((b, i) => b.classList.toggle('active', i === activeActIdx));
    body.classList.toggle('on-tree', activeActIdx === 2);

    // ---------- 5 幕精确穿镜关键帧 ----------
    const pxOff = reducedMotion ? 0 : -mx;
    const pyOff = reducedMotion ? 0 : -my;

    // Act I (0): 0.00-0.11 停驻, 0.11-0.23 穿双烟花灯塔入球
    let op1 = 1 - easeIO(seg(p, 0.16, 0.23));
    let sc1 = reducedMotion ? 1 : (lerp(1.00, 1.04, seg(p, 0, 0.11)) + easeIO(seg(p, 0.11, 0.23)) * 1.55);
    let ty1 = reducedMotion ? 0 : lerp(0, -6, easeIO(seg(p, 0.11, 0.23)));
    let h1 = 1 - easeIO(seg(p, 0.10, 0.16));
    setActLayer(0, op1, h1, lerp(0, -18, seg(p, 0.10, 0.16)));
    wraps[0].style.transformOrigin = '47% 38%';
    wraps[0].style.transform = `translate3d(${(pxOff * 12).toFixed(1)}px, ${(pyOff * 8).toFixed(1)}px, 0) translateY(${ty1.toFixed(2)}%) scale(${sc1.toFixed(3)})`;

    // Act II (1): 0.13-0.23 浮现, 0.23-0.34 停驻, 0.34-0.46 穿玻璃球心入星树
    let op2 = easeIO(seg(p, 0.13, 0.21)) * (1 - easeIO(seg(p, 0.35, 0.43)));
    let sc2 = reducedMotion ? 1 : (lerp(0.80, 1.00, easeIO(seg(p, 0.13, 0.24))) + easeIO(seg(p, 0.35, 0.46)) * 0.55);
    let h2 = easeIO(seg(p, 0.20, 0.25)) * (1 - easeIO(seg(p, 0.34, 0.39)));
    setActLayer(1, op2, h2, lerp(18, 0, seg(p, 0.20, 0.25)) - lerp(0, 16, seg(p, 0.34, 0.39)));
    wraps[1].style.transform = `translate3d(${(pxOff * 10).toFixed(1)}px, ${(pyOff * 7).toFixed(1)}px, 0) scale(${sc2.toFixed(3)})`;

    // Blender 水晶球独立穿镜运动
    const mobile = W < 820;
    const gIn = easeIO(seg(p, 0.15, 0.24));
    const gOut = easeIO(seg(p, 0.34, 0.46));
    const gCenterMove = easeIO(seg(p, 0.34, 0.40));
    focusZoom += (focusZoomTarget - focusZoom) * (reducedMotion ? 1 : 0.12);
    const gOp = globeFocused ? 1 : (gIn * (1 - easeIO(seg(p, 0.40, 0.46))));
    const gSc = globeFocused
      ? focusZoom
      : (reducedMotion ? 1 : (lerp(0.45, 1.0, gIn) + gOut * 3.0));
    globeShake *= 0.88;
    const shX = globeShake > 0.02 ? Math.sin(now * 0.06) * 14 * globeShake : 0;
    const shR = globeShake > 0.02 ? Math.sin(now * 0.05) * 3.5 * globeShake : 0;
    if (globeFocused) {
      const zPushY = lerp(0, mobile ? 22 : 34, clamp((focusZoom - 1) / 0.75));
      globeStage.style.opacity = '1';
      globeStage.style.right = 'auto';
      globeStage.style.left = '50%';
      globeStage.style.top = mobile ? '36%' : '39%';
      globeStage.style.width = mobile ? 'min(132vw, 540px)' : 'min(108vh, 880px)';
      globeStage.style.transform = `translate3d(calc(-50% + ${shX.toFixed(1)}px), calc(-50% + ${zPushY.toFixed(1)}px), 0) scale(${gSc.toFixed(3)}) rotate(${shR.toFixed(2)}deg)`;
      globeStage.style.pointerEvents = 'auto';
    } else {
      globeStage.style.left = '';
      globeStage.style.right = '';
      globeStage.style.top = '';
      globeStage.style.width = '';
      const moveToMidX = mobile ? 0 : -W * 0.22 * gCenterMove;
      const baseY = mobile ? 0 : -H * 0.36;
      globeStage.style.opacity = gOp.toFixed(3);
      globeStage.style.transform = mobile
        ? `translate3d(calc(-50% + ${shX.toFixed(1)}px), ${(baseY + (1 - gIn) * 36).toFixed(1)}px, 0) scale(${gSc.toFixed(3)}) rotate(${shR.toFixed(2)}deg)`
        : `translate3d(${(moveToMidX + shX).toFixed(1)}px, ${(baseY + (1 - gIn) * 36).toFixed(1)}px, 0) scale(${gSc.toFixed(3)}) rotate(${shR.toFixed(2)}deg)`;
      globeStage.style.pointerEvents = (p >= 0.19 && p <= 0.36) ? 'auto' : 'none';
    }
    if (!gUserDragged && p >= 0.15 && p <= 0.25) {
      gTarget = lerp(6, 12, seg(p, 0.15, 0.24));
    }

    // Act III (2) · 星树绘愿：桌面用圆形穿镜，手机端改纯 GPU 透明度渐入（杜绝 clip-path 掉帧！）
    let opTree = easeIO(seg(p, 0.36, 0.44)) * (1 - easeIO(seg(p, 0.62, 0.70)));
    let hTree = easeIO(seg(p, 0.43, 0.48)) * (1 - easeIO(seg(p, 0.61, 0.66)));
    setActLayer(2, opTree, hTree, lerp(16, 0, seg(p, 0.43, 0.48)));
    if (!reducedMotion && !mobile && p >= 0.36 && p < 0.46) {
      const rt = easeIO(seg(p, 0.36, 0.46));
      const cxp = lerp(72, 50, rt);
      const cyp = lerp(46, 50, rt);
      acts[2].style.clipPath = `circle(${lerp(5, 145, rt).toFixed(1)}% at ${cxp.toFixed(1)}% ${cyp.toFixed(1)}%)`;
    } else {
      acts[2].style.clipPath = 'none';
    }
    window.XMAS_TREE?.render?.(now, opTree);

    // Act IV (3) · 彼岸传灯：0.62-0.71 浮现，0.71-0.83 停驻，0.83-0.91 俯冲入窗
    let op3 = easeIO(seg(p, 0.62, 0.71)) * (1 - easeIO(seg(p, 0.85, 0.92)));
    let sc3 = reducedMotion ? 1 : (lerp(1.24, 1.00, easeIO(seg(p, 0.62, 0.74))) + easeIO(seg(p, 0.82, 0.92)) * 1.35);
    let ty3 = reducedMotion ? 0 : lerp(0, 8, easeIO(seg(p, 0.82, 0.92)));
    let h3 = easeIO(seg(p, 0.70, 0.75)) * (1 - easeIO(seg(p, 0.81, 0.85)));
    setActLayer(3, op3, h3, lerp(18, 0, seg(p, 0.70, 0.75)) - lerp(0, 14, seg(p, 0.81, 0.85)));
    wraps[3].style.transformOrigin = '43% 62%';
    wraps[3].style.transform = `translate3d(${(pxOff * 13).toFixed(1)}px, ${(pyOff * 8).toFixed(1)}px, 0) translateY(${ty3.toFixed(2)}%) scale(${sc3.toFixed(3)})`;

    // 琥珀窗光过曝桥（Portal 4→5）
    const bridgeT = Math.sin(seg(p, 0.82, 0.93) * Math.PI);
    lightBridge.style.opacity = reducedMotion ? '0' : (bridgeT * 0.30).toFixed(3);

    // Act V (4) · 见字如面：0.84-0.92 落定烛光书桌
    let op4 = easeIO(seg(p, 0.84, 0.91));
    let sc4 = reducedMotion ? 1 : (lerp(1.16, 1.00, easeIO(seg(p, 0.84, 0.93))) + seg(p, 0.93, 1.0) * 0.04);
    let ty4 = reducedMotion ? 0 : lerp(-5, 0, easeIO(seg(p, 0.84, 0.93)));
    let h4 = easeIO(seg(p, 0.89, 0.94));
    setActLayer(4, op4, h4, lerp(16, 0, seg(p, 0.89, 0.94)));
    wraps[4].style.transform = `translate3d(${(pxOff * 8).toFixed(1)}px, ${(pyOff * 6).toFixed(1)}px, 0) translateY(${ty4.toFixed(2)}%) scale(${sc4.toFixed(3)})`;

    const eIn = easeIO(seg(p, 0.86, 0.95));
    envStage.style.opacity = eIn.toFixed(3);
    envStage.style.transform = mobile
      ? `translateX(50%) translateY(${((1 - eIn) * 24).toFixed(1)}px) scale(${lerp(0.84, 1, eIn).toFixed(3)})`
      : `translateY(${((1 - eIn) * 32).toFixed(1)}px) scale(${lerp(0.76, 1, eIn).toFixed(3)})`;

    // ---------- 粒子 & Canvas 层同步重绘（按透明度门控省电） ----------
    // 1. 全局雪尘 + 星爆 + One Thread 金线
    storm *= 0.96;
    const boost = Math.min(2.6, Math.abs(pVel) * 110);
    dctx.clearRect(0, 0, W, H);
    // 手机端跳过高耗 84 段样条金线重绘，保持满帧 60fps！
    if (body.classList.contains('entered') && !mobile && !globeFocused && activeActIdx !== 2) drawOneThread(now);
    for (const f of flakes) {
      f.y += f.vy * (1 + storm * 3.8 + boost);
      f.x += f.vx + Math.sin(f.y * 0.015) * 0.25 + storm * 2.0;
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
      dctx.fillStyle = `rgba(248, 214, 130, ${b.life})`; dctx.fill();
    }

    // 2. Act I 跨洋光弧 & 声呐涟漪（锚点对齐实图双烟花 47%, 36%）
    if (op1 > 0.02) {
      actx2.clearRect(0, 0, W, H);
      const val = Number(tunerRange.value), target = 66, dist = Math.abs(val - target);
      const res = Math.max(0, 1 - dist / 52);
      const x0 = W * 0.14, y0 = H * 0.62, x2 = W * 0.47, y2 = H * 0.36;
      const cx = (x0 + x2) * 0.5, cy = H * 0.16 + (val - target) * 3.6;
      actx2.save();
      actx2.beginPath(); actx2.moveTo(x0, y0); actx2.quadraticCurveTo(cx, cy, x2, y2);
      actx2.strokeStyle = tunedLocked ? 'rgba(255,224,148,0.82)' : `rgba(240,207,136,${0.20 + res * 0.52})`;
      actx2.lineWidth = tunedLocked ? 2.4 : 1.5;
      actx2.setLineDash(tunedLocked ? [] : [6, 8]);
      actx2.stroke(); actx2.restore();
      actx2.beginPath(); actx2.arc(x2, y2, 4 + res * 5, 0, Math.PI * 2);
      actx2.fillStyle = `rgba(255,232,166,${0.4 + res * 0.6})`; actx2.fill();
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]; rp.r += 2.6; rp.a -= 0.015;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        actx2.beginPath(); actx2.arc(x2, y2, rp.r, 0, Math.PI * 2);
        actx2.strokeStyle = `rgba(248,214,134,${rp.a})`; actx2.lineWidth = 1.6; actx2.stroke();
      }
    }

    // 3. Act II Blender 水晶球惯性帧 + DPR2x 精致六瓣冰晶雪花与微尘
    gIdx += (gTarget - gIdx) * 0.18;
    const gf = Math.round(gIdx);
    if (op2 > 0.02 || gOp > 0.02) {
      if (Math.abs(gTarget - gIdx) > 0.04) setGlobeIdx(gf);
      if (gDragging && Math.abs(gf - lastTickFrame) >= 3) { lastTickFrame = gf; triggerChime(gf); }
      gStorm = Math.min(1.0, gStorm * 0.975 + Math.abs(pVel) * 5.0);
      gsCtx.clearRect(0, 0, gsSize, gsSize);
      gsCtx.save();
      // 裁剪在玻璃圆顶内，底部自然止于积雪坡面（绝不漏到底座木头上！）
      gsCtx.beginPath();
      gsCtx.rect(0, 0, gsSize, gsSize * 0.77);
      gsCtx.clip();
      gsCtx.beginPath();
      gsCtx.arc(gsSize * 0.5, gsSize * 0.495, gsSize * 0.47, 0, Math.PI * 2);
      gsCtx.clip();
      for (const f of gFlakes) {
        const dx = f.x - 0.5, dy = f.y - 0.5;
        if (gStorm > 0.05) { f.vx += -dy * 0.0042 * gStorm; f.vy += dx * 0.0024 * gStorm; }
        f.vx = f.vx * 0.965 + Math.sin(now * 0.0012 + f.phase) * 0.000045;
        f.vy = f.vy * 0.965 + 0.000068;
        f.x += f.vx; f.y += f.vy; f.rot += f.spin * (1 + gStorm * 2.4);
        if (f.y > 0.76 || Math.hypot(f.x - 0.5, f.y - 0.495) > 0.47) {
          const a = Math.random() * Math.PI * 2;
          f.y = 0.08 + Math.random() * 0.14;
          f.x = 0.24 + Math.random() * 0.52;
          f.vx = Math.cos(a) * 0.0006;
          f.vy = 0.0008 + Math.random() * 0.001;
        }
        const sx = f.x * gsSize, sy = f.y * gsSize;
        if (f.crystal) {
          // 精致六瓣冰晶雪花，推近看树时清晰动人！
          gsCtx.save();
          gsCtx.translate(sx, sy); gsCtx.rotate(f.rot);
          gsCtx.strokeStyle = f.gold ? 'rgba(255,232,168,0.88)' : 'rgba(244,249,255,0.86)';
          gsCtx.lineWidth = Math.max(0.75, f.r * 0.28);
          gsCtx.beginPath();
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI) / 3;
            const c = Math.cos(ang) * f.r, s = Math.sin(ang) * f.r;
            gsCtx.moveTo(-c, -s); gsCtx.lineTo(c, s);
          }
          gsCtx.stroke();
          gsCtx.fillStyle = f.gold ? 'rgba(255,244,210,0.92)' : 'rgba(255,255,255,0.90)';
          gsCtx.beginPath(); gsCtx.arc(0, 0, Math.max(0.6, f.r * 0.28), 0, Math.PI * 2); gsCtx.fill();
          gsCtx.restore();
        } else {
          gsCtx.beginPath(); gsCtx.arc(sx, sy, f.r, 0, Math.PI * 2);
          gsCtx.fillStyle = f.gold ? 'rgba(255,224,148,0.72)' : 'rgba(244,248,255,0.68)';
          gsCtx.fill();
        }
      }
      gsCtx.restore();
    }

    // 4. Act III 孔明灯
    if (op3 > 0.02 && lanterns.length > 0) {
      lCtx.clearRect(0, 0, W, H);
      for (let i = lanterns.length - 1; i >= 0; i--) {
        const l = lanterns[i]; l.y += l.vy; l.x += Math.sin(l.y * 0.025) * 0.6;
        if (l.y < H * 0.20) { spawnBurst(l.x, l.y, 44); lanterns.splice(i, 1); continue; }
        const g = lCtx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 34);
        g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(0.4, 'rgba(240,180,82,0.55)'); g.addColorStop(1, 'rgba(240,180,82,0)');
        lCtx.fillStyle = g; lCtx.beginPath(); lCtx.arc(l.x, l.y, 34, 0, Math.PI * 2); lCtx.fill();
        if (l.text) {
          lCtx.fillStyle = 'rgba(255,244,216,0.92)'; lCtx.font = '14px "Songti SC", serif'; lCtx.textAlign = 'center';
          lCtx.fillText(l.text, l.x, l.y + 38);
        }
      }
    } else if (op3 <= 0.02) {
      lCtx.clearRect(0, 0, W, H);
    }
  }
  requestAnimationFrame(tick);
})();
