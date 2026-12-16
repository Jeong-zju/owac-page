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

// Navigation
const header = $('#masthead');
const nav = $('#navigation');
const menu = $('#menu');
const sections = $$('main > section');
const setMenu = open => { header.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
menu.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
function setActiveSection() {
  header.classList.toggle('scrolled', scrollY > 16);
  const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const active = bottom ? sections.at(-1) : sections.filter(s => s.getBoundingClientRect().top < innerHeight * .36).at(-1);
  if (active) for (const a of $$('a', nav)) {
    if (a.hash === '#' + active.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll', setActiveSection, { passive: true });
addEventListener('resize', setActiveSection);

// Shared video player
const film = $('#film');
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
    if (id !== '#reel') {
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
    const allowed = this.active && !this.blocked && !document.hidden && (this.box.id === 'reel' ? film.open : !film.open);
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

const hero = new Player('#hero-player');
const comparison = new Player('#comparison');
const trial = new Player('#trial');
const reel = new Player('#reel');
const players = [hero, comparison, trial, reel];
document.addEventListener('visibilitychange', () => players.forEach(p => p.updatePlayback()));

const lighting = {
  switching: ['switch', 'Lights on/off', '开关灯'],
  moving_light: ['moving', 'Moving lamp', '移动光源'],
  normal: ['sun', 'Normal', '常光'],
  dark: ['moon', 'Very dim', '很暗'],
  flashing: ['flash', 'Strobe', '强闪光'],
};
const taskNames = { fruit: ['Fruit into basket', '把水果放进篮子'], bowl: ['Stack three bowls', '叠三个碗'], pouring: ['Pour corn onto plate', '把玉米粒倒进盘子'] };
const tasks = { fruit: ['switching', 'moving_light', 'flashing'], bowl: ['normal', 'dark', 'flashing'], pouring: ['normal', 'dark', 'flashing'] };
const split = clip => { const i = clip.indexOf('_'); return [clip.slice(0, i), clip.slice(i + 1)]; };
const lightName = mode => useIcon(lighting[mode][0]) + t(lighting[mode][1], lighting[mode][2]);
const clipTitle = clip => { const [task, mode] = split(clip); return t(taskNames[task][0], taskNames[task][1]) + ' · ' + lightName(mode); };

// Hero: real clip with light switcher
const heroButtons = $$('#hero-lights button');
const heroWarning = $('#hero-warning');
let heroClip = 'fruit_switching';
function loadHero(requested) {
  const flashing = heroClip.endsWith('flashing');
  $('.caption', hero.box).innerHTML = clipTitle(heroClip);
  heroWarning.hidden = !flashing;
  hero.video.loop = !flashing;
  hero.wantsPlayback = requested || !reduced.matches;
  hero.load(heroClip, flashing);
}
heroButtons.forEach(b => b.onclick = () => {
  if (heroClip === b.dataset.clip) return;
  select(heroButtons, b);
  heroClip = b.dataset.clip;
  loadHero(true);
});
$('#hero-confirm').onclick = () => { heroWarning.hidden = true; hero.unblock(); };

// Demo grid: all 9 clips
const grid = $('#demo-grid');
const trialWarning = $('#trial-warning');
const enhance = $('#enhance');
let trialClip = 'fruit_switching';
function buildGrid() {
  const nodes = [];
  for (const [task, modes] of Object.entries(tasks)) {
    const row = document.createElement('p');
    row.className = 'row-label';
    row.textContent = t(taskNames[task][0], taskNames[task][1]);
    nodes.push(row);
    for (const mode of modes) {
      const clip = task + '_' + mode;
      const b = document.createElement('button');
      b.className = 'tile';
      b.dataset.clip = clip;
      b.innerHTML = '<img src="' + mediaURL(clip + '.webp') + '" width="960" height="540" loading="lazy" alt=""><span>' + lightName(mode) + '</span>';
      label(b, t(taskNames[task][0], taskNames[task][1]) + ' · ' + t(lighting[mode][1], lighting[mode][2]));
      pressed(b, clip === trialClip);
      b.onclick = () => {
        if (clip === trialClip) return;
        trialClip = clip;
        $$('.tile', grid).forEach(x => pressed(x, x === b));
        loadTrial(true);
      };
      nodes.push(b);
    }
  }
  grid.replaceChildren(...nodes);
}
function loadTrial(requested) {
  const [, mode] = split(trialClip);
  $('.caption', trial.box).innerHTML = clipTitle(trialClip);
  trialWarning.hidden = mode !== 'flashing';
  trial.video.loop = trialWarning.hidden;
  enhance.hidden = mode !== 'dark';
  trial.video.classList.remove('enhanced');
  pressed(enhance, false);
  trial.wantsPlayback = requested || !reduced.matches;
  trial.load(trialClip, !trialWarning.hidden);
}
$('#confirm').onclick = () => { trialWarning.hidden = true; trial.unblock(); };
enhance.onclick = () => pressed(enhance, trial.video.classList.toggle('enhanced'));

// Split representation viewer
const splitBox = $('.split');
const wipe = $('#reveal');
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
  splitBox.style.setProperty('--split', wipe.value + '%');
  const tags = $$('.surface-labels span');
  tags[0].style.opacity = Math.min(1, Math.max(0, (wipe.value - 14) / 15));
  tags[1].style.opacity = Math.min(1, Math.max(0, (82 - wipe.value) / 15));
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

// Film
const cuts = ['fruit_switching', 'fruit_moving_light', 'bowl_normal', 'pouring_normal', 'pouring_dark'];
const chapters = $('.chapters');
function describeFilm() {
  chapters.replaceChildren(...cuts.map((clip, i) => {
    const [task, mode] = split(clip);
    const b = document.createElement('button');
    const title = t(taskNames[task][0], taskNames[task][1]);
    const modeName = t(lighting[mode][1], lighting[mode][2]);
    b.innerHTML = '<span>' + time(i * 6) + '</span>' + title + '<small>' + modeName + '</small>';
    label(b, title + ' · ' + modeName);
    b.onclick = () => { reel.video.currentTime = i * 6; reel.wantsPlayback = true; reel.updatePlayback(); };
    return b;
  }));
}
reel.onTick = clock => {
  const ch = Math.min(4, Math.floor(clock / 6));
  if (chapters.children[ch]?.hasAttribute('aria-current')) return;
  $('.caption', reel.box).innerHTML = clipTitle(cuts[ch]);
  [...chapters.children].forEach((b, i) => i === ch ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
};
$$('[data-reel]').forEach(b => b.onclick = () => {
  film.showModal();
  reel.active = true;
  reel.wantsPlayback = true;
  reel.onTick(0);
  reel.load('reel');
  [hero, comparison, trial].forEach(p => p.updatePlayback());
});
$('#dismiss').onclick = () => film.close();
film.onclick = e => { if (e.target === film) film.close(); };
film.onclose = () => { reel.active = false; reel.box.classList.remove('big'); players.forEach(p => p.updatePlayback()); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const full = $('.big');
    if (full) { e.preventDefault(); full.classList.remove('big'); players.forEach(p => p.controls()); }
    else if (header.classList.contains('open')) { setMenu(false); menu.focus(); }
  }
  if (!film.open || e.target.matches('input, button:not(#dismiss)')) return;
  if (e.code === 'Space') { e.preventDefault(); reel.toggle.click(); }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); reel.video.currentTime += e.code === 'ArrowLeft' ? -5 : 5; }
});

// Language
function translate() {
  document.documentElement.lang = t('en', 'zh-CN');
  document.title = t('OWAC — Robots that read raw sensor signals', 'OWAC — 让机器人直接读懂传感器原始信号');
  $$('[data-zh]').forEach(el => { el.dataset.en ??= el.textContent; el.textContent = t(el.dataset.en, el.dataset.zh); });
  $$('img[data-alt-zh]').forEach(img => { img.dataset.altEn ??= img.alt; img.alt = t(img.dataset.altEn, img.dataset.altZh); });
  pressed($('#en'), !chinese);
  pressed($('#zh'), chinese);
  label(menu, t('Navigation menu', '导航菜单'));
  label($('#dismiss'), t('Close film', '关闭短片'));
  label(wipe, t('Camera view width', '相机画面占比'));
  players.forEach(p => p.controls());
  $('.caption', hero.box).innerHTML = clipTitle(heroClip);
  $('.caption', trial.box).innerHTML = clipTitle(trialClip);
  buildGrid();
  describeFilm();
  wipe.oninput();
  if (film.open) { chapters.children[0]?.removeAttribute('aria-current'); reel.onTick(reel.video.currentTime); }
  setActiveSection();
}
for (const b of $$('.languages button')) b.onclick = () => {
  chinese = b.id === 'zh';
  try { localStorage.setItem('owac-language', b.id); } catch { /* private mode */ }
  translate();
};

translate();
loadHero(false);
loadTrial(false);
loadVision(false);
