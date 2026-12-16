"use strict";

const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
const mediaURL = filename => './media/' + filename;
const useIcon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let chinese = (() => { try { return localStorage.getItem('owac-language') === 'zh'; } catch { return false; } })();
const t = (en, zh) => chinese ? zh : en;
const pressed = (el, v) => el.setAttribute('aria-pressed', String(v));
const label = (el, text) => { el.setAttribute('aria-label', text); el.title = text; };
const select = (buttons, chosen) => buttons.forEach(b => pressed(b, b === chosen));
const time = s => { const n = Math.floor(s || 0); return [Math.floor(n / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':'); };

// Navigation & adaptive darkroom/light-table masthead
const header = $('#masthead');
const nav = $('#navigation');
const menu = $('#menu');
const coverSection = $('#cover');
const sections = $$('main > section');
const navSections = sections.filter(s => s.id !== 'cover');
const setMenu = open => { header.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
menu.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
function setActiveSection() {
  header.classList.toggle('scrolled', scrollY > 16);
  const coverH = coverSection ? coverSection.offsetHeight : 0;
  const overCover = Boolean(coverSection && coverH > 0 && scrollY < coverH * .65);
  header.classList.toggle('over-cover', overCover);
  const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const activeNav = bottom
    ? navSections.at(-1)
    : (navSections.filter(s => s.getBoundingClientRect().top < innerHeight * .36).at(-1) ?? navSections[0]);
  if (activeNav) for (const a of $$('a', nav)) {
    if (a.hash === '#' + activeNav.id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  const mid = (header.offsetHeight || 56) / 2;
  const underHeader = sections.find(s => {
    const r = s.getBoundingClientRect();
    return r.top <= mid && r.bottom > mid;
  }) ?? (overCover ? coverSection : activeNav);
  header.classList.toggle('is-dark', Boolean(underHeader?.classList.contains('dark-zone')));
}
addEventListener('scroll', setActiveSection, { passive: true });
addEventListener('resize', setActiveSection);
addEventListener('hashchange', () => { setActiveSection(); requestAnimationFrame(setActiveSection); });

// Modals & playback arbitration
const film = $('#film');
const lightbox = $('#clip-lightbox');
const anyModalOpen = () => film.open || lightbox.open;

// Full-featured video player (#comparison, #reel, #lightbox-player)
class Player {
  constructor(id) {
    const box = this.box = $(id);
    box.append($('#controls').content.cloneNode(true));
    const video = this.video = $('video', box);
    video.muted = true;
    this.seek = $('.progress', box);
    this.speed = $('.speed', box);
    this.expand = $('.fullscreen', box);
    this.toggle = $('.transport', box);
    this.rate = 1;
    this.active = false;
    this.blocked = false;
    this.pendingSeek = null;
    this.wantsPlayback = !reduced.matches;
    this.toggle.onclick = () => { if (this.blocked) return; this.wantsPlayback = video.paused; this.updatePlayback(); };
    $('.center-play', box).onclick = this.toggle.onclick;
    if (!$('#reveal', box)) video.onclick = this.toggle.onclick;
    video.addEventListener('play', () => this.controls());
    video.addEventListener('pause', () => this.controls());
    video.addEventListener('ended', () => { this.wantsPlayback = false; this.controls(); });
    video.addEventListener('error', () => { $('.error', box).hidden = false; });
    video.onloadedmetadata = () => {
      video.playbackRate = this.rate;
      this.seek.max = video.duration;
      $('.duration', box).textContent = time(video.duration);
      if (this.pendingSeek !== null) {
        const target = Math.min(video.duration || this.pendingSeek, Math.max(0, this.pendingSeek));
        this.pendingSeek = null;
        video.currentTime = target;
      }
      this.sync();
    };
    video.ontimeupdate = () => this.sync();
    this.seek.oninput = () => { if (video.readyState) { video.currentTime = Number(this.seek.value); this.sync(); } };
    this.speed.onclick = () => {
      const rates = [.5, 1, 1.5, 2];
      this.rate = rates[(rates.indexOf(this.rate) + 1) % rates.length];
      this.speed.textContent = this.rate + '×';
      video.playbackRate = this.rate;
    };
    this.expand.onclick = async () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (box.requestFullscreen) { try { await box.requestFullscreen(); return; } catch { /* fallback */ } }
      box.classList.toggle('big');
      this.controls();
    };
    box.addEventListener('fullscreenchange', () => this.controls());
    if (id !== '#reel' && id !== '#lightbox-player') {
      new IntersectionObserver(([e]) => { this.active = e.intersectionRatio >= .22; this.updatePlayback(); },
        { threshold: [0, .22] }).observe(box);
    }
  }
  load(name, block = false) {
    this.video.pause();
    this.source = name + '.mp4';
    this.video.poster = mediaURL(name + '.webp');
    this.video.removeAttribute('src');
    this.video.load();
    this.blocked = block;
    this.pendingSeek = null;
    this.box.classList.toggle('blocked', block);
    this.box.classList.remove('playing');
    $('.error', this.box).hidden = true;
    this.seek.value = 0;
    this.seek.style.setProperty('--pos', '0%');
    $$('.time, .duration', this.box).forEach(el => el.textContent = '00:00');
    this.controls();
    this.updatePlayback();
  }
  unblock() {
    this.blocked = false;
    this.box.classList.remove('blocked');
    this.wantsPlayback = true;
    this.updatePlayback();
    this.toggle.focus({ preventScroll: true });
  }
  updatePlayback() {
    const modalMatches = this.box.id === 'reel'
      ? film.open
      : (this.box.id === 'lightbox-player' ? lightbox.open : !anyModalOpen());
    const allowed = this.active && !this.blocked && !document.hidden && modalMatches;
    if (allowed && this.source && !this.video.hasAttribute('src')) {
      this.video.preload = 'metadata';
      this.video.src = mediaURL(this.source);
    }
    if (allowed && this.wantsPlayback && this.source) this.video.play().catch(() => this.controls());
    else this.video.pause();
  }
  sync() {
    const c = this.video.currentTime;
    this.seek.value = c;
    this.seek.style.setProperty('--pos', (c / Math.max(.01, this.seek.max) * 100) + '%');
    $('.time', this.box).textContent = time(c);
    this.onTick?.(c);
  }
  controls() {
    const full = this.box === document.fullscreenElement || this.box.classList.contains('big');
    this.box.classList.toggle('playing', !this.video.paused);
    this.toggle.innerHTML = useIcon(this.video.paused ? 'play' : 'pause');
    this.expand.innerHTML = useIcon(full ? 'collapse' : 'expand');
    label(this.toggle, this.video.paused ? t('Play', '播放') : t('Pause', '暂停'));
    label(this.expand, full ? t('Exit full screen', '退出全屏') : t('Full screen', '全屏'));
    label($('.center-play', this.box), t('Play', '播放'));
    label(this.speed, t('Playback speed', '播放速度'));
    label(this.seek, t('Playback position', '播放进度'));
  }
}

const comparison = new Player('#comparison');
const reel = new Player('#reel');
const lightboxPlayer = new Player('#lightbox-player');
const players = [comparison, reel, lightboxPlayer];

const filmCaption = $('#film .caption');
const lightboxCaption = $('#clip-lightbox .caption');
const lightboxEnhance = $('#lightbox-enhance');
const lightboxWarning = $('#lightbox-warning');

const lighting = {
  switching: ['switch', 'Lights on/off', '开关灯'],
  moving_light: ['moving', 'Moving lamp', '移动光源'],
  normal: ['sun', 'Normal', '常光'],
  dark: ['moon', 'Very dim', '很暗'],
  flashing: ['flash', 'Strobe', '强闪光'],
};
const taskNames = {
  fruit: ['Fruit into basket', '把水果放进篮子'],
  bowl: ['Stack three bowls', '叠三个碗'],
  pouring: ['Pour corn onto plate', '把玉米粒倒进盘子'],
};
const shortTaskNames = {
  fruit: ['Fruit', '放水果'],
  bowl: ['Bowls', '叠碗'],
  pouring: ['Pouring', '倒玉米粒'],
};
const heroItems = [
  { type: 'clip', clip: 'fruit_switching' },
  { type: 'clip', clip: 'fruit_moving_light' },
  { type: 'clip', clip: 'bowl_dark' },
  { type: 'clip', clip: 'pouring_flashing' },
  { type: 'split', scene: 'fruit', clip: 'vision-fruit' },
  { type: 'split', scene: 'pouring', clip: 'vision-pouring' },
];
const tasks = {
  fruit: ['switching', 'moving_light', 'flashing'],
  bowl: ['normal', 'dark', 'flashing'],
  pouring: ['normal', 'dark', 'flashing'],
};
const splitClip = clip => { const i = clip.indexOf('_'); return [clip.slice(0, i), clip.slice(i + 1)]; };
const lightName = mode => useIcon(lighting[mode][0]) + t(lighting[mode][1], lighting[mode][2]);
const clipTitle = clip => { const [task, mode] = splitClip(clip); return t(taskNames[task][0], taskNames[task][1]) + ' · ' + lightName(mode); };

// Unified live video & split-wipe tiles (#hero-grid 3x2 + #demo-matrix 3x3)
const liveTiles = [];
const tileByCard = new WeakMap();
let activeLightboxTile = null;

// Full-bleed cinema opener (#cover) 3x3 mosaic background controller
const coverVideos = $$('#cover-mosaic video');
const coverToggle = $('#cover-toggle');
let coverVisible = false;
let coverWantsPlayback = !reduced.matches;
function syncCoverControl() {
  if (!coverToggle || !coverVideos.length) return;
  const playing = coverVideos.some(v => !v.paused);
  coverToggle.innerHTML = useIcon(playing ? 'pause' : 'play');
  label(coverToggle, playing ? t('Pause background wall', '暂停背景视频墙') : t('Play background wall', '播放背景视频墙'));
}
function updateCoverPlayback() {
  if (!coverVideos.length) return;
  const allowed = coverVisible && !document.hidden && !anyModalOpen();
  for (const v of coverVideos) {
    if (allowed && coverWantsPlayback && !v.hasAttribute('src') && v.dataset.src) {
      v.preload = 'metadata';
      v.src = v.dataset.src;
    }
    if (allowed && coverWantsPlayback) {
      v.play().catch(syncCoverControl);
    } else {
      v.pause();
    }
  }
  syncCoverControl();
}
if (coverSection && coverVideos.length) {
  for (const v of coverVideos) {
    v.muted = true;
    v.addEventListener('play', syncCoverControl);
    v.addEventListener('pause', syncCoverControl);
  }
  if (coverToggle) {
    coverToggle.onclick = () => {
      const playing = coverVideos.some(v => !v.paused);
      if (playing) {
        coverWantsPlayback = false;
      } else {
        coverVisible = true;
        coverWantsPlayback = true;
      }
      updateCoverPlayback();
    };
  }
  new IntersectionObserver(([e]) => {
    coverVisible = e.intersectionRatio >= .15;
    updateCoverPlayback();
  }, { threshold: [0, .15] }).observe(coverSection);
}

function syncAllPlayback() {
  updateCoverPlayback();
  players.forEach(p => p.updatePlayback());
  liveTiles.forEach(tile => tile.updatePlayback());
}
document.addEventListener('visibilitychange', syncAllPlayback);

const tileObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const tile = tileByCard.get(entry.target);
    if (!tile) continue;
    tile.visible = entry.intersectionRatio >= .18;
    tile.updatePlayback();
  }
}, { threshold: [0, .18] });

class LiveTile {
  constructor(clip, context) {
    const [task, mode] = splitClip(clip);
    this.clip = clip;
    this.task = task;
    this.mode = mode;
    this.context = context;
    this.isFlashing = mode === 'flashing';
    this.isDark = mode === 'dark';
    this.visible = false;
    this.blocked = this.isFlashing;
    this.enhanced = false;
    this.wantsPlayback = !this.isFlashing && !reduced.matches;

    const card = this.card = document.createElement('article');
    card.className = 'clip-card' + (this.blocked ? ' is-blocked' : '');
    card.dataset.clip = clip;
    card.dataset.mode = mode;
    card.dataset.context = context;

    card.innerHTML =
      '<div class="clip-frame">' +
        '<video muted playsinline' + (this.isFlashing ? '' : ' loop') + ' preload="none" poster="' + mediaURL(clip + '.webp') + '"></video>' +
        '<div class="tile-progress" aria-hidden="true"><span></span></div>' +
        (this.isFlashing
          ? '<div class="strobe-gate">' +
              useIcon('flash') +
              '<span class="strobe-title"></span>' +
              '<button type="button" class="button warn-btn strobe-play">' + useIcon('play') + '<span></span></button>' +
            '</div>'
          : '') +
        '<p class="tile-error" hidden></p>' +
      '</div>' +
      '<div class="clip-bar">' +
        '<div class="clip-label">' +
          useIcon(lighting[mode][0]) +
          '<span class="clip-mode"></span>' +
          '<span class="clip-sub">' + (context === 'demo' ? '00:00' : '') + '</span>' +
        '</div>' +
        '<div class="clip-tools">' +
          (this.isDark
            ? '<button type="button" class="tile-enhance" aria-pressed="false">' + useIcon('watch') + '<span></span></button>'
            : '') +
          '<button type="button" class="tile-toggle">' + useIcon('play') + '</button>' +
          '<button type="button" class="tile-expand">' + useIcon('expand') + '</button>' +
        '</div>' +
      '</div>';

    this.video = $('video', card);
    this.video.muted = true;
    this.video.loop = !this.isFlashing;
    this.progressFill = $('.tile-progress span', card);
    this.strobeGate = $('.strobe-gate', card);
    this.strobeTitle = $('.strobe-title', card);
    this.strobePlay = $('.strobe-play', card);
    this.errorEl = $('.tile-error', card);
    this.modeEl = $('.clip-mode', card);
    this.subEl = $('.clip-sub', card);
    this.enhanceBtn = $('.tile-enhance', card);
    this.toggleBtn = $('.tile-toggle', card);
    this.expandBtn = $('.tile-expand', card);

    const togglePlay = () => {
      if (this.blocked) {
        this.unlock(true);
        return;
      }
      if (this.video.paused) {
        if (this.video.ended) this.video.currentTime = 0;
        this.visible = true;
        this.wantsPlayback = true;
      } else {
        this.wantsPlayback = false;
      }
      this.updatePlayback();
    };

    this.toggleBtn.onclick = togglePlay;
    this.video.onclick = togglePlay;
    if (this.strobePlay) this.strobePlay.onclick = () => this.unlock(true);
    if (this.enhanceBtn) this.enhanceBtn.onclick = () => this.setEnhanced(!this.enhanced);
    this.expandBtn.onclick = () => openLightbox(this);

    this.video.addEventListener('play', () => this.syncControls());
    this.video.addEventListener('pause', () => this.syncControls());
    this.video.addEventListener('ended', () => {
      this.wantsPlayback = false;
      this.syncControls();
    });
    this.video.addEventListener('error', () => { this.errorEl.hidden = false; });
    this.video.addEventListener('loadedmetadata', () => this.syncProgress());
    this.video.addEventListener('timeupdate', () => this.syncProgress());

    tileByCard.set(card, this);
    liveTiles.push(this);
    tileObserver.observe(card);
    this.localize();
  }
  unlock(playNow = true) {
    this.blocked = false;
    this.card.classList.remove('is-blocked');
    if (this.strobeGate) this.strobeGate.hidden = true;
    if (playNow) {
      this.visible = true;
      this.wantsPlayback = true;
      this.updatePlayback();
      this.toggleBtn.focus({ preventScroll: true });
    } else {
      this.syncControls();
    }
  }
  setEnhanced(on) {
    this.enhanced = Boolean(on);
    this.video.classList.toggle('enhanced', this.enhanced);
    this.card.classList.toggle('is-enhanced', this.enhanced);
    if (this.enhanceBtn) pressed(this.enhanceBtn, this.enhanced);
  }
  updatePlayback() {
    const allowed = this.visible && !this.blocked && !document.hidden && !anyModalOpen();
    if (allowed && !this.video.hasAttribute('src')) {
      this.errorEl.hidden = true;
      this.video.preload = 'metadata';
      this.video.src = mediaURL(this.clip + '.mp4');
    }
    if (allowed && this.wantsPlayback) {
      this.video.play().catch(() => this.syncControls());
    } else {
      this.video.pause();
    }
  }
  syncProgress() {
    const c = this.video.currentTime || 0;
    const d = this.video.duration || 0;
    this.progressFill.style.width = d > 0 ? Math.min(100, (c / d) * 100) + '%' : '0%';
    if (this.context === 'demo') this.subEl.textContent = time(c);
  }
  syncControls() {
    const playing = !this.video.paused;
    this.card.classList.toggle('is-playing', playing);
    this.toggleBtn.innerHTML = useIcon(playing ? 'pause' : 'play');
    label(this.toggleBtn, playing ? t('Pause', '暂停') : t('Play', '播放'));
  }
  localize() {
    const taskEn = taskNames[this.task][0];
    const taskZh = taskNames[this.task][1];
    const modeEn = lighting[this.mode][1];
    const modeZh = lighting[this.mode][2];
    this.video.setAttribute('aria-label', t(taskEn + ' · ' + modeEn, taskZh + ' · ' + modeZh));
    this.modeEl.textContent = t(modeEn, modeZh);
    if (this.context === 'hero') {
      this.subEl.textContent = t(shortTaskNames[this.task][0], shortTaskNames[this.task][1]);
    }
    if (this.strobeTitle) this.strobeTitle.textContent = t('Flashing light', '强闪光');
    if (this.strobePlay) $('span', this.strobePlay).textContent = t('Click to play', '点击播放');
    this.errorEl.textContent = t('Couldn’t load clip.', '视频加载失败。');
    if (this.enhanceBtn) {
      $('span', this.enhanceBtn).textContent = t('Brighten', '提亮');
      label(this.enhanceBtn, t('Brighten for viewing', '提亮给人看'));
    }
    label(this.expandBtn, t('Expand clip', '放大播放'));
    this.syncControls();
  }
}

function createClipCard(clip, context) {
  return new LiveTile(clip, context).card;
}

class HeroSplitTile {
  constructor(scene, clip) {
    this.scene = scene;
    this.clip = clip;
    this.visible = false;
    this.blocked = false;
    this.split = 50;
    this.wantsPlayback = !reduced.matches;

    const card = this.card = document.createElement('article');
    card.className = 'clip-card clip-split';
    card.dataset.clip = clip;
    card.dataset.scene = scene;
    card.dataset.context = 'hero';

    card.innerHTML =
      '<div class="clip-frame mini-split" style="--split: 50%">' +
        '<video muted playsinline loop preload="none" aria-hidden="true"></video>' +
        '<canvas width="640" height="360" role="img"></canvas>' +
        '<div class="mini-surface-labels" aria-hidden="true">' +
          '<span class="mini-lbl-left"></span>' +
          '<span class="mini-lbl-right"></span>' +
        '</div>' +
        '<div class="mini-divider" aria-hidden="true">' + useIcon('grip') + '</div>' +
        '<input type="range" class="mini-reveal" min="0" max="100" value="50" step="1">' +
        '<div class="tile-progress" aria-hidden="true"><span></span></div>' +
        '<p class="tile-error" hidden></p>' +
      '</div>' +
      '<div class="clip-bar">' +
        '<div class="clip-label">' +
          useIcon('watch') +
          '<span class="clip-mode"></span>' +
          '<span class="clip-sub"></span>' +
        '</div>' +
        '<div class="clip-tools">' +
          '<button type="button" class="tile-toggle">' + useIcon('play') + '</button>' +
          '<button type="button" class="tile-jump">' + useIcon('expand') + '</button>' +
        '</div>' +
      '</div>';

    this.frame = $('.clip-frame', card);
    this.video = $('video', card);
    this.video.muted = true;
    this.video.loop = true;
    this.canvas = $('canvas', card);
    this.ctx = this.canvas.getContext('2d');
    this.leftLabel = $('.mini-lbl-left', card);
    this.rightLabel = $('.mini-lbl-right', card);
    this.range = $('.mini-reveal', card);
    this.progressFill = $('.tile-progress span', card);
    this.errorEl = $('.tile-error', card);
    this.modeEl = $('.clip-mode', card);
    this.subEl = $('.clip-sub', card);
    this.toggleBtn = $('.tile-toggle', card);
    this.jumpBtn = $('.tile-jump', card);

    this.posterImg = new Image();
    this.posterImg.onload = () => { if (this.video.readyState < 2) this.paint(); };
    this.posterImg.src = mediaURL(clip + '.webp');

    if (this.video.requestVideoFrameCallback) {
      const draw = () => { this.paint(); this.video.requestVideoFrameCallback(draw); };
      this.video.requestVideoFrameCallback(draw);
    } else {
      this.video.addEventListener('play', () => {
        const loop = () => { this.paint(); if (!this.video.paused) requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      });
    }
    this.video.addEventListener('loadeddata', () => this.paint());
    this.video.addEventListener('seeked', () => this.paint());
    this.video.addEventListener('play', () => this.syncControls());
    this.video.addEventListener('pause', () => this.syncControls());
    this.video.addEventListener('error', () => { this.errorEl.hidden = false; });
    this.video.addEventListener('loadedmetadata', () => this.syncProgress());
    this.video.addEventListener('timeupdate', () => this.syncProgress());

    this.range.oninput = () => {
      this.split = Number(this.range.value);
      this.frame.style.setProperty('--split', this.split + '%');
      this.leftLabel.style.opacity = String(Math.min(1, Math.max(0, (this.split - 16) / 16)));
      this.rightLabel.style.opacity = String(Math.min(1, Math.max(0, (84 - this.split) / 16)));
      this.paint();
    };

    this.toggleBtn.onclick = () => {
      if (this.video.paused) {
        this.visible = true;
        this.wantsPlayback = true;
      } else {
        this.wantsPlayback = false;
      }
      this.updatePlayback();
    };
    this.jumpBtn.onclick = () => jumpToVision(this.scene);

    tileByCard.set(card, this);
    liveTiles.push(this);
    tileObserver.observe(card);
    this.localize();
    if (this.posterImg.complete && this.posterImg.naturalWidth >= 1280) this.paint();
  }
  paint() {
    const src = this.video.readyState >= 2
      ? this.video
      : (this.posterImg.complete && this.posterImg.naturalWidth >= 1280 ? this.posterImg : null);
    if (!src) return;
    const sx = Math.round((this.split / 100) * 640);
    const rw = 640 - sx;
    this.ctx.clearRect(0, 0, 640, 360);
    if (sx > 0) this.ctx.drawImage(src, 0, 88, sx, 360, 0, 0, sx, 360);
    if (rw > 0) this.ctx.drawImage(src, 640 + sx, 88, rw, 360, sx, 0, rw, 360);
  }
  updatePlayback() {
    const allowed = this.visible && !document.hidden && !anyModalOpen();
    if (allowed && !this.video.hasAttribute('src')) {
      this.errorEl.hidden = true;
      this.video.preload = 'metadata';
      this.video.src = mediaURL(this.clip + '.mp4');
    }
    if (allowed && this.wantsPlayback) {
      this.video.play().catch(() => this.syncControls());
    } else {
      this.video.pause();
    }
  }
  syncProgress() {
    const c = this.video.currentTime || 0;
    const d = this.video.duration || 0;
    this.progressFill.style.width = d > 0 ? Math.min(100, (c / d) * 100) + '%' : '0%';
  }
  syncControls() {
    const playing = !this.video.paused;
    this.card.classList.toggle('is-playing', playing);
    this.toggleBtn.innerHTML = useIcon(playing ? 'pause' : 'play');
    label(this.toggleBtn, playing ? t('Pause', '暂停') : t('Play', '播放'));
  }
  localize() {
    const taskShort = t(shortTaskNames[this.scene][0], shortTaskNames[this.scene][1]);
    const taskFull = t(taskNames[this.scene][0], taskNames[this.scene][1]);
    this.canvas.setAttribute('aria-label', t("Encoder's view · " + taskFull, '机器人眼中 · ' + taskFull));
    this.leftLabel.textContent = t('Camera', '相机');
    this.rightLabel.textContent = t('OWAC', '编码器');
    label(this.range, t('Camera vs encoder split: ' + taskFull, taskFull + ' 相机与编码器对比分隔'));
    this.modeEl.textContent = t("Encoder's view", '机器人眼中');
    this.subEl.textContent = taskShort;
    this.errorEl.textContent = t('Couldn’t load clip.', '视频加载失败。');
    label(this.jumpBtn, t("Inspect in Robot's view", '前往“机器人眼中”完整对比'));
    this.syncControls();
  }
}

function createSplitCard(scene, clip) {
  return new HeroSplitTile(scene, clip).card;
}

// Build #hero-grid (3x2) and #demo-matrix (3x3) ONCE so language toggle never interrupts live video
const heroGrid = $('#hero-grid');
heroGrid.replaceChildren(...heroItems.map(item =>
  item.type === 'split' ? createSplitCard(item.scene, item.clip) : createClipCard(item.clip, 'hero')
));

const demoMatrix = $('#demo-matrix');
demoMatrix.replaceChildren(...Object.entries(tasks).map(([task, modes]) => {
  const group = document.createElement('section');
  group.className = 'matrix-group';
  const head = document.createElement('div');
  head.className = 'matrix-row-head';
  const heading = document.createElement('h3');
  heading.dataset.zh = taskNames[task][1];
  heading.textContent = taskNames[task][0];
  const tag = document.createElement('span');
  tag.className = 'matrix-tag';
  tag.dataset.zh = '3 种光照 · 原速';
  tag.textContent = '3 lighting modes · 1×';
  head.append(heading, tag);
  const grid = document.createElement('div');
  grid.className = 'matrix-grid';
  grid.append(...modes.map(mode => createClipCard(task + '_' + mode, 'demo')));
  group.append(head, grid);
  return group;
}));

// Shared Darkroom Clip Lightbox (#clip-lightbox)
function openLightbox(tile) {
  activeLightboxTile = tile;
  const isDark = tile.isDark;
  const isFlashing = tile.isFlashing;
  const blocked = isFlashing && tile.blocked;
  lightboxCaption.innerHTML = clipTitle(tile.clip);
  lightboxEnhance.hidden = !isDark;
  lightboxPlayer.video.classList.toggle('enhanced', isDark && tile.enhanced);
  pressed(lightboxEnhance, isDark && tile.enhanced);
  lightboxWarning.hidden = !blocked;
  lightboxPlayer.video.loop = !isFlashing;
  lightbox.showModal();
  lightboxPlayer.active = true;
  lightboxPlayer.wantsPlayback = !blocked;
  lightboxPlayer.load(tile.clip, blocked);
  syncAllPlayback();
}
lightboxEnhance.onclick = () => {
  const next = lightboxPlayer.video.classList.toggle('enhanced');
  pressed(lightboxEnhance, next);
  if (activeLightboxTile?.isDark) activeLightboxTile.setEnhanced(next);
};
$('#lightbox-confirm').onclick = () => {
  lightboxWarning.hidden = true;
  lightboxPlayer.unblock();
  if (activeLightboxTile?.isFlashing) activeLightboxTile.unlock(false);
};
$('#lightbox-dismiss').onclick = () => lightbox.close();
lightbox.onclick = e => { if (e.target === lightbox) lightbox.close(); };
lightbox.onclose = () => {
  lightboxPlayer.active = false;
  lightboxPlayer.pendingSeek = null;
  lightboxPlayer.box.classList.remove('big');
  lightboxPlayer.video.pause();
  activeLightboxTile = null;
  syncAllPlayback();
};

// Split representation viewer (4:3 paired 1280x480 canvas contract)
const splitBox = $('.split');
const wipe = $('#reveal');
const splitReadout = $('#split-readout');
const paired = comparison.video;
const brush = $('canvas', splitBox).getContext('2d');
const cover = $('.paired-cover');
const visionWarning = $('#vision-warning');
let visionScene = 'fruit';
let visionLight = 'normal';
function paintFrame() {
  if (paired.readyState < 2) return;
  brush.drawImage(paired, 640, 0, 640, 480, 0, 0, 640, 480);
  cover.hidden = true;
}
if (paired.requestVideoFrameCallback) {
  const draw = () => { paintFrame(); paired.requestVideoFrameCallback(draw); };
  paired.requestVideoFrameCallback(draw);
} else {
  paired.addEventListener('play', function paint() { paintFrame(); if (!paired.paused) requestAnimationFrame(paint); });
}
paired.addEventListener('seeked', paintFrame);
paired.addEventListener('loadeddata', paintFrame);
wipe.oninput = () => {
  const v = Number(wipe.value);
  splitBox.style.setProperty('--split', v + '%');
  const tags = $$('#comparison .surface-labels span');
  if (tags.length >= 2) {
    tags[0].style.opacity = Math.min(1, Math.max(0, (v - 14) / 15));
    tags[1].style.opacity = Math.min(1, Math.max(0, (82 - v) / 15));
  }
  if (splitReadout) {
    splitReadout.textContent = t(
      v + '% RAW · ' + (100 - v) + '% OWAC',
      v + '% 相机 · ' + (100 - v) + '% 编码器'
    );
  }
};
function loadVision(requested) {
  const name = 'vision-' + visionScene + (visionLight === 'flash' ? '-flash' : '');
  const flash = visionLight === 'flash';
  visionWarning.hidden = !flash;
  paired.loop = !flash;
  cover.style.backgroundImage = 'url("' + mediaURL(name + '.webp') + '")';
  cover.hidden = false;
  brush.clearRect(0, 0, 640, 480);
  comparison.wantsPlayback = requested || !reduced.matches;
  comparison.load(name, flash);
}
const sceneButtons = $$('#scenes button');
sceneButtons.forEach(b => b.onclick = () => {
  if (visionScene === b.dataset.scene) return;
  select(sceneButtons, b); visionScene = b.dataset.scene; loadVision(true);
});
const vlightButtons = $$('#vision-lights button');
vlightButtons.forEach(b => b.onclick = () => {
  if (visionLight === b.dataset.vlight) return;
  select(vlightButtons, b); visionLight = b.dataset.vlight; loadVision(true);
});
$('#vision-confirm').onclick = () => { visionWarning.hidden = true; comparison.unblock(); };

function jumpToVision(scene) {
  const sceneBtn = sceneButtons.find(b => b.dataset.scene === scene);
  const normalBtn = vlightButtons.find(b => b.dataset.vlight === 'normal');
  const changed = visionScene !== scene || visionLight !== 'normal';
  if (sceneBtn) select(sceneButtons, sceneBtn);
  if (normalBtn) select(vlightButtons, normalBtn);
  visionScene = scene;
  visionLight = 'normal';
  if (changed) loadVision(true);
  $('#vision').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
}

// 30-second Film modal & chapter seeks
const cuts = ['fruit_switching', 'fruit_moving_light', 'bowl_normal', 'pouring_normal', 'pouring_dark'];
const chapters = $('.chapters');
function describeFilm() {
  chapters.replaceChildren(...cuts.map((clip, i) => {
    const [task, mode] = splitClip(clip);
    const b = document.createElement('button');
    const title = t(taskNames[task][0], taskNames[task][1]);
    const modeName = t(lighting[mode][1], lighting[mode][2]);
    b.innerHTML = '<span>' + time(i * 6) + '</span>' + title + '<small>' + modeName + '</small>';
    label(b, title + ' · ' + modeName);
    b.onclick = () => {
      const target = i * 6;
      if (reel.video.readyState >= 1) {
        reel.pendingSeek = null;
        reel.video.currentTime = target;
        reel.sync();
      } else {
        reel.pendingSeek = target;
        reel.onTick(target);
      }
      reel.wantsPlayback = true;
      reel.updatePlayback();
    };
    return b;
  }));
}
reel.onTick = clock => {
  const ch = Math.min(4, Math.floor(clock / 6));
  if (chapters.children[ch]?.hasAttribute('aria-current')) return;
  filmCaption.innerHTML = clipTitle(cuts[ch]);
  [...chapters.children].forEach((b, i) => i === ch ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
};
$$('[data-reel]').forEach(b => b.onclick = () => {
  film.showModal();
  reel.active = true;
  reel.wantsPlayback = true;
  [...chapters.children].forEach(c => c.removeAttribute('aria-current'));
  reel.onTick(0);
  reel.load('reel');
  syncAllPlayback();
});
$('#dismiss').onclick = () => film.close();
film.onclick = e => { if (e.target === film) film.close(); };
film.onclose = () => {
  reel.active = false;
  reel.pendingSeek = null;
  reel.box.classList.remove('big');
  reel.video.pause();
  syncAllPlayback();
};

// Shared keyboard shortcuts for #film and #clip-lightbox
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const full = $('.big');
    if (full) { e.preventDefault(); full.classList.remove('big'); players.forEach(p => p.controls()); }
    else if (header.classList.contains('open')) { setMenu(false); menu.focus(); }
  }
  const activePlayer = film.open ? reel : (lightbox.open ? lightboxPlayer : null);
  if (!activePlayer || e.target.matches('input, button:not(#dismiss):not(#lightbox-dismiss)')) return;
  if (e.code === 'Space') { e.preventDefault(); activePlayer.toggle.click(); }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (activePlayer.video.readyState >= 1) {
      const dur = activePlayer.video.duration || 30;
      activePlayer.video.currentTime = Math.min(dur, Math.max(0, activePlayer.video.currentTime + (e.code === 'ArrowLeft' ? -5 : 5)));
      activePlayer.sync();
    }
  }
});

// Language (in-place tile localization preserves playback & unlocked strobe states)
function translate() {
  document.documentElement.lang = t('en', 'zh-CN');
  document.title = t(
    'OWAC — Optimizing RAW Representations for Robot Manipulation Across Lighting Conditions',
    'OWAC — 面向多变光照机械臂操作的原始信号表征优化'
  );
  $$('[data-zh]').forEach(el => { el.dataset.en ??= el.textContent; el.textContent = t(el.dataset.en, el.dataset.zh); });
  $$('img[data-alt-zh]').forEach(img => { img.dataset.altEn ??= img.alt; img.alt = t(img.dataset.altEn, img.dataset.altZh); });
  $$('[data-aria-zh]').forEach(el => { el.dataset.ariaEn ??= el.getAttribute('aria-label') || ''; el.setAttribute('aria-label', t(el.dataset.ariaEn, el.dataset.ariaZh)); });
  pressed($('#en'), !chinese);
  pressed($('#zh'), chinese);
  label(menu, t('Navigation menu', '导航菜单'));
  label($('#dismiss'), t('Close film', '关闭短片'));
  label($('#lightbox-dismiss'), t('Close video', '关闭视频'));
  label(wipe, t('Camera view width', '相机画面占比'));
  syncCoverControl();
  players.forEach(p => p.controls());
  liveTiles.forEach(tile => tile.localize());
  describeFilm();
  wipe.oninput();
  if (film.open) reel.onTick(reel.pendingSeek ?? reel.video.currentTime);
  if (lightbox.open && activeLightboxTile) lightboxCaption.innerHTML = clipTitle(activeLightboxTile.clip);
  setActiveSection();
}
for (const b of $$('.languages button')) b.onclick = () => {
  chinese = b.id === 'zh';
  try { localStorage.setItem('owac-language', b.id); } catch { /* private mode */ }
  translate();
};

translate();
loadVision(false);
