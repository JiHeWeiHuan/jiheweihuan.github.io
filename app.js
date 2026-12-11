(() => {
  'use strict';

  /* ========================================================================
     1. Curated Blessings, Ornaments, Mascot Lines & Lucky Charms
     ======================================================================== */
  const BLESSINGS = [
    {
      id: 'g1',
      cat: 'gentle',
      tag: '温柔抱抱',
      text: '圣诞老人把粉色的晚霞、蓝色的晴空和纯白的初雪都装进了你的袜子里——愿你每天照镜子时，都能看到那个越来越喜欢、越来越发光的自己。',
      note: 'To: 可爱的你 · 记得多喝温水，注意保暖哦'
    },
    {
      id: 'g2',
      cat: 'gentle',
      tag: '温柔抱抱',
      text: '不管外面的冬天有多冷，这里永远有一盏粉蓝色的暖灯为你亮着。你不需要向任何人证明什么，你本身就已经足够珍贵、足够可爱了。',
      note: 'To: 独一无二的女孩 · 今晚也要做个甜甜的梦'
    },
    {
      id: 'g3',
      cat: 'gentle',
      tag: '温柔抱抱',
      text: '如果这一年偶尔觉得累了，就把烦恼交给雪团子抱抱吧！圣诞夜的魔法会悄悄收走所有委屈，只留下草莓味的好心情陪着你。',
      note: 'To: 辛苦了一整年的你 · 抱抱贴贴'
    },
    {
      id: 'g4',
      cat: 'gentle',
      tag: '温柔抱抱',
      text: '愿你身边总是围绕着理解你、疼爱你的朋友，每一声称呼、每一次并肩同行，都能让你真切地感受到被世界温柔接住的安心。',
      note: 'To: 值得被爱的你 · 圣诞快乐呀'
    },
    {
      id: 'gl1',
      cat: 'glow',
      tag: '变美闪耀',
      text: '叮咚！圣诞变美魔法已送达：愿你的皮肤像初雪一样软糯透亮，发丝带着甜甜的香气，每一天都比昨天更接近心目中最理想的模样！',
      note: 'To: 正在悄悄发光的小仙女 · 颜值 +10086'
    },
    {
      id: 'gl2',
      cat: 'glow',
      tag: '变美闪耀',
      text: '新的一年，愿你拥有穿所有喜欢的小裙子、涂温柔口红、自信走在阳光下的底气与自由，把每一天都过成属于自己的少女漫！',
      note: 'To: 自信闪耀的你 · 每一面都超好看'
    },
    {
      id: 'gl3',
      cat: 'glow',
      tag: '变美闪耀',
      text: '时间是站在你这边的温柔魔法师呀。慢慢来，不着急，每一次细小的改变都在认真累积，未来的你一定会惊艳到自己！',
      note: 'To: 耐心等待花开的你 · 越来越好'
    },
    {
      id: 'gl4',
      cat: 'glow',
      tag: '变美闪耀',
      text: '愿你的声音像圣诞八音盒一样清甜动听，笑起来的时候眼角弯弯像月牙，连路过的雪花都要忍不住停下来多看你两眼。',
      note: 'To: 笑起来超甜的你 · Merry Christmas'
    },
    {
      id: 'c1',
      cat: 'cozy',
      tag: '冬日暖意',
      text: '愿你的圣诞夜有热腾腾的草莓热可可、毛茸茸的珊瑚绒睡衣、刚晒过太阳般的被窝，还有一整晚不被打扰的安稳好眠。',
      note: 'To: 怕冷的小可爱 · 记得穿暖暖的袜子'
    },
    {
      id: 'c2',
      cat: 'cozy',
      tag: '冬日暖意',
      text: '窗外飘着粉蓝色的浪漫雪花，屋里亮着暖暖的小台灯。祝你今晚吃到的甜点都零卡路里，喝到的奶茶永远是刚刚好的半糖去冰。',
      note: 'To: 爱吃甜食的你 · 幸福感满满'
    },
    {
      id: 'c3',
      cat: 'cozy',
      tag: '冬日暖意',
      text: '把围巾绕两圈，把双手揣进软绵绵的兜里，圣诞节的街头灯火通明，而你就是这个冬天最让人心动的一抹粉蓝温柔。',
      note: 'To: 街头最可爱的风景 · 注意防风哦'
    },
    {
      id: 'd1',
      cat: 'daily',
      tag: '日常顺遂',
      text: '祝你按时吃药不忘记，体检指标统统漂亮稳稳当当！身体健健康康、元气满满，才是一切美好和变漂亮的最强后盾呀。',
      note: 'To: 认真照顾自己的你 · 平安喜乐'
    },
    {
      id: 'd2',
      cat: 'daily',
      tag: '日常顺遂',
      text: '愿你接下来的日子里，学业与工作一路绿灯，钱包鼓鼓可以买下所有心仪的化妆品和小裙子，烦恼统统清零！',
      note: 'To: 努力生活的你 · 好运常伴'
    },
    {
      id: 'd3',
      cat: 'daily',
      tag: '日常顺遂',
      text: '愿每一次出门都遇到和善的目光，每一次网购的快递都完美合身，每一次许下的小小愿望都能在不久的将来收到回响。',
      note: 'To: 幸运满格的你 · 万事胜意'
    }
  ];

  const ORNAMENT_NOTES = {
    star: '树顶星悄悄说：你本身就是最亮的那颗星星，不用怀疑自己哦！',
    bow: '粉色蝴蝶结挂饰：今天也是超级适合戴发卡和蝴蝶结的可爱日子～',
    pill: '糖果幸运星：叮！提醒小仙女记得按时吃糖果、多喝温水，健康第一！',
    heart: '草莓爱心挂饰：收下这份 100% 纯度的温柔抱抱，今天也要好好爱自己。',
    bell: '冰蓝铃铛：叮铃铃～坏情绪已经被清脆的铃声赶走啦，只留开心！',
    candy: '棉花糖雪球：软绵绵的祝福送给你，愿你今晚拥有像云朵一样的被窝！'
  };

  const MASCOT_LINES = [
    '贴贴！今天也要超开心哦～',
    '记得按时吃糖果和好好吃饭！',
    '哇，被你摸摸头啦，好暖和！',
    '你今天真的超级可爱呀！',
    '不开心的话就多捏捏我吧～',
    '圣诞快乐！给你比个大大爱心！'
  ];

  const LUCKY_CHARMS = [
    { rarity: 'SSR · 粉蓝限定签', title: '草莓牛奶好运券', desc: '今天喝到的第一口热饮会格外甜，照镜子的时候也会觉得自己可爱一百分！' },
    { rarity: 'SR · 温柔守护签', title: '无限贴贴安慰卡', desc: '无论什么时候觉得孤单，都可以凭此卡兑换来自雪团子的 999 次软绵绵拥抱。' },
    { rarity: 'SSR · 闪耀魔法签', title: '颜值暴击小镜子', desc: '接下来的七天里，你的气色会像刚敷完面膜一样水润透亮，随手自拍都超好看！' },
    { rarity: 'SR · 冬日暖暖签', title: '恒温小太阳围巾', desc: '赋予你整个冬天手脚暖呼呼、不被冷风吹感冒的温柔魔法。' },
    { rarity: 'SSR · 顺遂平安签', title: '指标漂亮通行证', desc: '保佑你按时作息、指标稳稳当当，所有检查一路绿灯，每天都元气满满！' }
  ];

  /* ========================================================================
     2. DOM References & App State
     ======================================================================== */
  const snowCanvas = document.getElementById('snow-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const snowCtx = snowCanvas.getContext('2d');
  const fxCtx = fxCanvas.getContext('2d');

  const blessingBody = document.getElementById('blessing-card-body');
  const blessingText = document.getElementById('blessing-text');
  const blessingNote = document.getElementById('blessing-note');
  const blessingTag = document.getElementById('blessing-category-tag');
  const nextBlessingBtn = document.getElementById('next-blessing-btn');
  const copyBlessingBtn = document.getElementById('copy-blessing-btn');
  const favBtn = document.getElementById('fav-btn');
  const hugBtn = document.getElementById('hug-btn');
  const hugCountEl = document.getElementById('hug-count');

  const snowToggleBtn = document.getElementById('snow-toggle-btn');
  const snowModeLabel = document.getElementById('snow-mode-label');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const musicModeLabel = document.getElementById('music-mode-label');
  const magicBurstBtn = document.getElementById('magic-burst-btn');
  const customToInput = document.getElementById('custom-to-input');
  const wishForm = document.getElementById('wish-form');
  const wishInput = document.getElementById('wish-input');
  const wishWallOpenBtn = document.getElementById('wish-wall-open-btn');
  const wishWallModal = document.getElementById('wish-wall-modal');
  const wishWallCloseBtn = document.getElementById('wish-wall-close-btn');
  const wishWallList = document.getElementById('wish-wall-list');
  const wishWallEmpty = document.getElementById('wish-wall-empty');
  const chatOpenBtn = document.getElementById('chat-open-btn');
  const chatModal = document.getElementById('chat-modal');
  const chatCloseBtn = document.getElementById('chat-close-btn');
  const chatNickInput = document.getElementById('chat-nick-input');
  const chatMessagesEl = document.getElementById('chat-messages');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const lightsToggleBtn = document.getElementById('lights-toggle-btn');
  const treeLights = document.getElementById('tree-lights');
  const ornamentTip = document.getElementById('ornament-tip');

  const mascotBtn = document.getElementById('mascot-btn');
  const mascotSpeech = document.getElementById('mascot-speech');

  const giftOpenBtn = document.getElementById('gift-open-btn');
  const giftModal = document.getElementById('gift-modal');
  const giftCloseBtn = document.getElementById('gift-close-btn');
  const giftRerollBtn = document.getElementById('gift-reroll-btn');
  const giftRarity = document.getElementById('gift-rarity');
  const giftTitle = document.getElementById('gift-modal-title');
  const giftDesc = document.getElementById('gift-modal-desc');

  const savedOpenBtn = document.getElementById('saved-open-btn');
  const savedModal = document.getElementById('saved-modal');
  const savedCloseBtn = document.getElementById('saved-close-btn');
  const savedList = document.getElementById('saved-list');
  const savedEmpty = document.getElementById('saved-empty');
  const savedCountEl = document.getElementById('saved-count');

  const toastEl = document.getElementById('toast');

  let currentCategory = 'all';
  let currentBlessing = BLESSINGS[0];
  let hugCount = 12;
  let savedIds = [];
  let toastTimer = null;

  try {
    const raw = localStorage.getItem('mtf_xmas_saved');
    if (raw) savedIds = JSON.parse(raw);
  } catch {
    savedIds = [];
  }

  /* ========================================================================
     3. Toast Helper
     ======================================================================== */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ========================================================================
     4. Dynamic Snowfall & Confetti Particle Engine
     ======================================================================== */
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvases() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [snowCanvas, fxCanvas].forEach((canvas) => {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  const SNOW_MODES = [
    { label: '飘雪', count: 72, speed: 1.0 },
    { label: '糖霜暴雪', count: 140, speed: 1.45 },
    { label: '微雪', count: 32, speed: 0.7 }
  ];
  let snowModeIdx = 0;

  const SNOW_COLORS = [
    'rgba(255, 255, 255, 0.92)',
    'rgba(255, 255, 255, 0.75)',
    'rgba(255, 199, 221, 0.85)',
    'rgba(169, 220, 255, 0.85)'
  ];

  const pointer = { x: -999, y: -999 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  function createFlake(randomY = false) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      r: 2 + Math.random() * 4.5,
      vy: 0.55 + Math.random() * 1.25,
      vx: (Math.random() - 0.5) * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.012 + Math.random() * 0.02,
      isCrystal: Math.random() < 0.24,
      color: SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)],
      rot: Math.random() * Math.PI
    };
  }

  let flakes = Array.from({ length: SNOW_MODES[0].count }, () => createFlake(true));

  function syncFlakeCount() {
    const target = SNOW_MODES[snowModeIdx].count;
    while (flakes.length < target) flakes.push(createFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function drawCrystal(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Confetti / Heart FX particles
  const fxParticles = [];
  const FX_COLORS = ['#FF8FB4', '#A9DCFF', '#FFFFFF', '#74E4EE', '#FFE66B', '#FF4D7A'];

  function spawnBurst(x, y, amount = 18) {
    for (let i = 0; i < amount; i++) {
      const angle = (Math.PI * 2 * i) / amount + (Math.random() - 0.5) * 0.4;
      const speed = 2.2 + Math.random() * 4.2;
      fxParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 4 + Math.random() * 4.5,
        color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        life: 1,
        decay: 0.018 + Math.random() * 0.014,
        isHeart: Math.random() < 0.45
      });
    }
  }

  function drawHeart(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.translate(x, y);
    ctx.beginPath();
    const s = size * 0.65;
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.8, -s * 1.5, 0, -s * 0.5);
    ctx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.6, -s * 0.2, 0, s);
    ctx.fill();
    ctx.restore();
  }

  function animateParticles() {
    snowCtx.clearRect(0, 0, width, height);
    const speedMul = SNOW_MODES[snowModeIdx].speed;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.swayPhase += f.swaySpeed;
      f.rot += 0.008;

      // Gentle cursor repel
      const dx = f.x - pointer.x;
      const dy = f.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 85) {
        f.x += (dx / dist) * 1.2;
      }

      f.x += f.vx + Math.sin(f.swayPhase) * 0.45;
      f.y += f.vy * speedMul;

      if (f.y > height + 14) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x > width + 14) f.x = -10;
      if (f.x < -14) f.x = width + 10;

      if (f.isCrystal) {
        drawCrystal(snowCtx, f.x, f.y, f.r + 1.2, f.rot, f.color);
      } else {
        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        snowCtx.fillStyle = f.color;
        snowCtx.fill();
      }
    }

    // FX Canvas
    fxCtx.clearRect(0, 0, width, height);
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.life -= p.decay;

      if (p.life <= 0) {
        fxParticles.splice(i, 1);
        continue;
      }

      if (p.isHeart) {
        drawHeart(fxCtx, p.x, p.y, p.size, p.color, p.life);
      } else {
        fxCtx.save();
        fxCtx.globalAlpha = p.life;
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    requestAnimationFrame(animateParticles);
  }
  requestAnimationFrame(animateParticles);

  snowToggleBtn.addEventListener('click', () => {
    snowModeIdx = (snowModeIdx + 1) % SNOW_MODES.length;
    snowModeLabel.textContent = SNOW_MODES[snowModeIdx].label;
    syncFlakeCount();
    showToast(`已切换为：${SNOW_MODES[snowModeIdx].label}`);
  });

  /* ========================================================================
     5. Web Audio API Cozy Christmas Music Box & Ornament Chimes
     ======================================================================== */
  let audioCtx = null;
  let isMusicPlaying = true;
  let melodyTimer = null;
  let noteStep = 0;

  // "We Wish You a Merry Christmas" gentle celesta notes (Hz, durationBeats)
  const MELODY = [
    [392.0, 1], [523.25, 1], [523.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
    [440.0, 1], [440.0, 1], [440.0, 1],
    [587.33, 1], [587.33, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 0.5],
    [493.88, 1], [392.0, 1], [392.0, 1],
    [659.25, 1], [659.25, 0.5], [698.46, 0.5], [659.25, 0.5], [587.33, 0.5],
    [523.25, 1], [440.0, 1], [392.0, 0.5], [392.0, 0.5],
    [440.0, 1], [587.33, 1], [493.88, 1], [523.25, 2]
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playChime(freq, duration = 0.5, volume = 0.08) {
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function stepMelody() {
    if (!isMusicPlaying) return;
    if (audioCtx && audioCtx.state === 'running') {
      const [freq, beats] = MELODY[noteStep % MELODY.length];
      playChime(freq, beats * 0.48, 0.075);
      noteStep++;
      melodyTimer = setTimeout(stepMelody, beats * 380);
    } else {
      melodyTimer = setTimeout(stepMelody, 400);
    }
  }

  // Try starting music box immediately; if browser blocks autoplay, unlock on first user gesture
  ensureAudio();
  stepMelody();
  const unlockAudioOnFirstGesture = () => {
    ensureAudio();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    window.removeEventListener('pointerdown', unlockAudioOnFirstGesture);
    window.removeEventListener('keydown', unlockAudioOnFirstGesture);
  };
  window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true });
  window.addEventListener('keydown', unlockAudioOnFirstGesture, { once: true });

  musicToggleBtn.addEventListener('click', () => {
    isMusicPlaying = !isMusicPlaying;
    musicToggleBtn.classList.toggle('is-active', isMusicPlaying);
    musicModeLabel.textContent = isMusicPlaying ? '播放中' : '八音盒';
    if (isMusicPlaying) {
      noteStep = 0;
      stepMelody();
      showToast('圣诞八音盒已开启');
    } else {
      clearTimeout(melodyTimer);
      showToast('八音盒已暂停');
    }
  });

  /* ========================================================================
     6. Blessing Switcher, Favorites & Copy
     ======================================================================== */
  function updateFavUI() {
    const isFav = savedIds.includes(currentBlessing.id);
    favBtn.classList.toggle('is-faved', isFav);
    savedCountEl.textContent = String(savedIds.length);
  }

  function renderBlessing(next) {
    blessingBody.classList.add('is-swapping');
    setTimeout(() => {
      currentBlessing = next;
      blessingTag.textContent = next.tag;
      blessingText.textContent = next.text;
      blessingNote.textContent = next.note;
      updateFavUI();
      blessingBody.classList.remove('is-swapping');
    }, 180);
  }

  function pickRandomBlessing() {
    const pool = currentCategory === 'all'
      ? BLESSINGS
      : BLESSINGS.filter((b) => b.cat === currentCategory);
    const candidates = pool.filter((b) => b.id !== currentBlessing.id);
    const list = candidates.length > 0 ? candidates : pool;
    const chosen = list[Math.floor(Math.random() * list.length)];
    renderBlessing(chosen);
  }

  nextBlessingBtn.addEventListener('click', (e) => {
    const rect = nextBlessingBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
    playChime(659.25, 0.35, 0.05);
    pickRandomBlessing();
  });

  document.querySelectorAll('.cat-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.cat-chip').forEach((c) => {
        c.classList.remove('active');
        c.setAttribute('aria-selected', 'false');
      });
      chip.classList.add('active');
      chip.setAttribute('aria-selected', 'true');
      currentCategory = chip.dataset.cat;
      pickRandomBlessing();
    });
  });

  copyBlessingBtn.addEventListener('click', async () => {
    const payload = `${currentBlessing.text}\n—— ${currentBlessing.note}`;
    try {
      await navigator.clipboard.writeText(payload);
      showToast('已复制这句温柔祝福！');
    } catch {
      showToast('复制成功（请手动 Ctrl+C 如需）');
    }
  });

  // Cross-user & cross-session Hug Counter via CounterAPI (with localStorage fallback)
  const HUG_API_BASE = 'https://api.counterapi.dev/v1/mtf-pastel-xmas-2026/hugs';
  try {
    const localHug = parseInt(localStorage.getItem('mtf_xmas_hugs') || '12', 10);
    if (!Number.isNaN(localHug)) {
      hugCount = localHug;
      hugCountEl.textContent = String(hugCount);
    }
  } catch {
    // ignore
  }

  fetch(HUG_API_BASE)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && typeof data.count === 'number') {
        hugCount = data.count;
        hugCountEl.textContent = String(hugCount);
      }
    })
    .catch(() => {
      // offline fallback already shown
    });

  hugBtn.addEventListener('click', () => {
    hugCount += 1;
    hugCountEl.textContent = String(hugCount);
    try {
      localStorage.setItem('mtf_xmas_hugs', String(hugCount));
    } catch {
      // ignore
    }
    const rect = hugBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top, 14);
    playChime(783.99, 0.3, 0.05);

    fetch(`${HUG_API_BASE}/up`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.count === 'number') {
          hugCount = data.count;
          hugCountEl.textContent = String(hugCount);
        }
      })
      .catch(() => {
        // keep optimistic count
      });
  });

  // Custom Recipient ("To: ...")
  function formatBlessingNote(rawNote) {
    const customName = customToInput.value.trim();
    if (!customName) return rawNote;
    return rawNote.replace(/^To:\s*[^·]+/, `To: ${customName} `);
  }

  customToInput.addEventListener('input', () => {
    blessingNote.textContent = formatBlessingNote(currentBlessing.note);
  });

  // Magic Fireworks Button
  magicBurstBtn.addEventListener('click', () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => playChime(freq, 0.45, 0.06), i * 85);
    });
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        spawnBurst(width * (0.2 + Math.random() * 0.6), height * (0.2 + Math.random() * 0.4), 22);
      }, i * 140);
    }
    showToast('粉蓝圣诞魔法已释放！');
  });

  // Supabase Community Wish Wall
  const SUPABASE_URL = 'https://scmiolttxdilpsmyksnz.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_0ECTEhPDbyMqwE2PaN-fgg_0uszOfKP';

  async function submitWishToSupabase(content) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/wishes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ content })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function loadWishWall() {
    wishWallList.innerHTML = '';
    wishWallEmpty.hidden = true;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/wishes?select=id,content,created_at&order=created_at.desc&limit=50`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
          }
        }
      );
      if (!res.ok) throw new Error('fetch failed');
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        wishWallEmpty.hidden = false;
        return;
      }
      rows.forEach((row) => {
        const li = document.createElement('li');
        li.className = 'saved-item';
        const span = document.createElement('span');
        span.textContent = row.content;
        const time = document.createElement('span');
        time.className = 'wish-wall-meta';
        const d = new Date(row.created_at);
        time.textContent = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        li.appendChild(span);
        li.appendChild(time);
        wishWallList.appendChild(li);
      });
    } catch {
      wishWallEmpty.textContent = '星愿墙加载失败，请确认已在 Supabase 执行建表 SQL 哦！';
      wishWallEmpty.hidden = false;
    }
  }

  wishWallOpenBtn.addEventListener('click', () => {
    wishWallModal.hidden = false;
    loadWishWall();
  });

  wishWallCloseBtn.addEventListener('click', () => {
    wishWallModal.hidden = true;
  });

  wishWallModal.addEventListener('click', (e) => {
    if (e.target === wishWallModal) wishWallModal.hidden = true;
  });

  // ========================================================================
  // Real-time Public Chat (Supabase Realtime + REST)
  // ========================================================================
  const DEFAULT_NICKS = ['草莓雪团', '蓝莓糖果', '粉蓝小星星', '棉花糖兔', '樱花布丁'];
  let myNick = DEFAULT_NICKS[Math.floor(Math.random() * DEFAULT_NICKS.length)];
  try {
    const savedNick = localStorage.getItem('mtf_xmas_nick');
    if (savedNick) myNick = savedNick;
  } catch {
    // ignore
  }
  chatNickInput.value = myNick;
  chatNickInput.addEventListener('input', () => {
    myNick = chatNickInput.value.trim() || '匿名小可爱';
    try {
      localStorage.setItem('mtf_xmas_nick', myNick);
    } catch {
      // ignore
    }
  });

  const sbClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
  let chatSubscribed = false;
  const renderedMsgIds = new Set();

  function appendChatMessage(msg) {
    if (!msg || (msg.id && renderedMsgIds.has(msg.id))) return;
    if (msg.id) renderedMsgIds.add(msg.id);

    const li = document.createElement('li');
    li.className = 'chat-msg' + (msg.nickname === myNick ? ' is-mine' : '');

    const head = document.createElement('div');
    head.className = 'chat-msg-head';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = msg.nickname || '匿名小可爱';
    const timeSpan = document.createElement('span');
    timeSpan.className = 'chat-msg-time';
    const d = msg.created_at ? new Date(msg.created_at) : new Date();
    timeSpan.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    head.appendChild(nameSpan);
    head.appendChild(timeSpan);

    const body = document.createElement('div');
    body.className = 'chat-msg-body';
    body.textContent = msg.content;

    li.appendChild(head);
    li.appendChild(body);
    chatMessagesEl.appendChild(li);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  async function loadChatMessages() {
    if (!sbClient) return;
    const { data, error } = await sbClient
      .from('chat_messages')
      .select('id,nickname,content,created_at')
      .order('created_at', { ascending: true })
      .limit(50);

    if (error) {
      chatMessagesEl.innerHTML = '<li class="saved-empty">聊天室暂未就绪，请先在 Supabase 执行 chat_messages 建表 SQL 哦！</li>';
      return;
    }
    chatMessagesEl.innerHTML = '';
    renderedMsgIds.clear();
    if (!data || data.length === 0) {
      chatMessagesEl.innerHTML = '<li class="saved-empty">还没有人说话，快来发第一条圣诞问候吧～</li>';
      return;
    }
    data.forEach(appendChatMessage);
  }

  function ensureChatRealtime() {
    if (!sbClient || chatSubscribed) return;
    chatSubscribed = true;
    sbClient
      .channel('public:chat_messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const emptyTip = chatMessagesEl.querySelector('.saved-empty');
          if (emptyTip) emptyTip.remove();
          appendChatMessage(payload.new);
        }
      )
      .subscribe();
  }

  chatOpenBtn.addEventListener('click', () => {
    chatModal.hidden = false;
    loadChatMessages();
    ensureChatRealtime();
  });

  chatCloseBtn.addEventListener('click', () => {
    chatModal.hidden = true;
  });

  chatModal.addEventListener('click', (e) => {
    if (e.target === chatModal) chatModal.hidden = true;
  });

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = chatInput.value.trim();
    if (!content || !sbClient) return;
    chatInput.value = '';
    const { error } = await sbClient
      .from('chat_messages')
      .insert([{ nickname: myNick, content }]);
    if (error) {
      showToast('发送失败，请确认已在 Supabase 建好 chat_messages 表');
    } else {
      playChime(783.99, 0.25, 0.04);
    }
  });

  // Floating Wish Lantern
  wishForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = wishInput.value.trim();
    if (!text) return;
    const lantern = document.createElement('div');
    lantern.className = 'floating-wish-lantern';
    lantern.textContent = `★ ${text}`;
    lantern.style.left = `${20 + Math.random() * 60}%`;
    lantern.style.bottom = '80px';
    document.body.appendChild(lantern);
    playChime(880, 0.5, 0.06);
    spawnBurst(width / 2, height - 100, 18);
    wishInput.value = '';
    setTimeout(() => lantern.remove(), 4300);

    const saved = await submitWishToSupabase(text);
    showToast(saved ? '星愿已飞向夜空，并收入全网星愿墙！' : '星愿已飞向夜空（暂未连接到星愿墙）');
  });

  function saveFavoritesToStorage() {
    try {
      localStorage.setItem('mtf_xmas_saved', JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }

  favBtn.addEventListener('click', () => {
    const idx = savedIds.indexOf(currentBlessing.id);
    if (idx === -1) {
      savedIds.push(currentBlessing.id);
      const rect = favBtn.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);
      showToast('已收入心愿口袋！');
    } else {
      savedIds.splice(idx, 1);
      showToast('已从心愿口袋移除');
    }
    saveFavoritesToStorage();
    updateFavUI();
  });

  /* ========================================================================
     7. Interactive Tree, Mascot, Gift Modal & Saved Modal
     ======================================================================== */
  lightsToggleBtn.addEventListener('click', () => {
    const isOn = treeLights.classList.toggle('tree-lights-on');
    treeLights.classList.toggle('tree-lights-off', !isOn);
    lightsToggleBtn.classList.toggle('active', isOn);
    lightsToggleBtn.textContent = isOn ? '星光已点亮' : '星光已休息';
  });

  const ORNAMENT_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  document.querySelectorAll('.ornament').forEach((el, index) => {
    const triggerOrnament = () => {
      el.classList.remove('is-bouncing');
      void el.offsetWidth;
      el.classList.add('is-bouncing');
      const key = el.dataset.ornament;
      ornamentTip.textContent = ORNAMENT_NOTES[key] || '圣诞快乐呀！';
      playChime(ORNAMENT_FREQS[index % ORNAMENT_FREQS.length], 0.45, 0.07);
      const rect = el.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
    };
    el.addEventListener('click', triggerOrnament);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerOrnament();
      }
    });
  });

  let mascotIdx = 0;
  mascotBtn.addEventListener('click', () => {
    mascotBtn.classList.remove('is-squished');
    void mascotBtn.offsetWidth;
    mascotBtn.classList.add('is-squished');
    mascotIdx = (mascotIdx + 1) % MASCOT_LINES.length;
    mascotSpeech.textContent = MASCOT_LINES[mascotIdx];
    playChime(880, 0.25, 0.05);
    const rect = mascotBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + 36, 14);
  });

  function drawRandomCharm() {
    const charm = LUCKY_CHARMS[Math.floor(Math.random() * LUCKY_CHARMS.length)];
    giftRarity.textContent = charm.rarity;
    giftTitle.textContent = charm.title;
    giftDesc.textContent = charm.desc;
  }

  giftOpenBtn.addEventListener('click', () => {
    drawRandomCharm();
    giftModal.hidden = false;
    playChime(783.99, 0.5, 0.07);
    spawnBurst(width / 2, height / 2, 24);
  });

  giftRerollBtn.addEventListener('click', () => {
    drawRandomCharm();
    playChime(987.77, 0.4, 0.06);
    spawnBurst(width / 2, height / 2, 16);
  });

  giftCloseBtn.addEventListener('click', () => {
    giftModal.hidden = true;
  });

  giftModal.addEventListener('click', (e) => {
    if (e.target === giftModal) giftModal.hidden = true;
  });

  function renderSavedModal() {
    savedList.innerHTML = '';
    const items = savedIds
      .map((id) => BLESSINGS.find((b) => b.id === id))
      .filter(Boolean);

    savedEmpty.hidden = items.length > 0;
    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'saved-item';
      const span = document.createElement('span');
      span.textContent = item.text;
      const rmBtn = document.createElement('button');
      rmBtn.className = 'saved-remove-btn';
      rmBtn.type = 'button';
      rmBtn.textContent = '移除';
      rmBtn.addEventListener('click', () => {
        savedIds = savedIds.filter((id) => id !== item.id);
        saveFavoritesToStorage();
        updateFavUI();
        renderSavedModal();
      });
      li.appendChild(span);
      li.appendChild(rmBtn);
      savedList.appendChild(li);
    });
  }

  savedOpenBtn.addEventListener('click', () => {
    renderSavedModal();
    savedModal.hidden = false;
  });

  savedCloseBtn.addEventListener('click', () => {
    savedModal.hidden = true;
  });

  savedModal.addEventListener('click', (e) => {
    if (e.target === savedModal) savedModal.hidden = true;
  });

  // Init
  updateFavUI();
})();
