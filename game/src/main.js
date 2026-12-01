// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and results. Ending a day plays a short
// night transition, then the world's endDay runs and the new day dawns.
//
// ?seed=N fixes the weather and weeds. ?shot=cover|plant|harvest|night (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, CROPS, END_DAY_BUTTON, GAME_DAYS, HELP_BUTTON, SOUND_BUTTON, STEP, TARGET_COINS, AGAIN_BUTTON, START_BUTTON, plotRect, shopCardRect, toolButtonRect } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { applyTool, buySeed, createWorld, endDay, EVENT_DENIED, EVENT_HARVESTED, EVENT_PLANTED, EVENT_WATERED, EVENT_WEED, seasonOf, stepFx, toast, weatherToday } from './world.js';
import { createInput, hit } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const view = { screen: 'title', best: readBest(), help: false, muted: false };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, state);
  view.screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(state, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let night = null;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.assign(state, fresh);
    state.tool = 'water';
    view.screen = 'play';
    view.help = false;
    night = null;
    announce('Berkebun dimulai. Beli benih, tanam, siram, dan panen sebelum Hari 28.');
  }

  function endGame() {
    view.screen = 'over';
    if (state.coins > view.best) {
      view.best = state.coins;
      saveBest(view.best);
    }
    if (state.coins >= TARGET_COINS) audio.win();
    announce(`Panen raya selesai. Koin ${state.coins}, total panen ${state.totalHarvested}.`);
  }

  function startNight() {
    if (night || view.screen !== 'play') return;
    night = { t: 0, applied: false };
    audio.dayEnd();
    audio.stopRain();
  }

  function applyNight(dt) {
    if (!night) return;
    night.t += dt / 1.1;
    if (night.t >= 0.5 && !night.applied) {
      night.applied = true;
      const summary = endDay(state);
      if (summary.gameOver) {
        state.nightT = 1;
        night = null;
        state.nightT = 0;
        endGame();
        return;
      }
      const parts = [];
      if (summary.rained) parts.push('Hujan menyiram semua bedeng');
      if (summary.grew > 0) parts.push(`${summary.grew} tanaman tumbuh`);
      if (summary.weeds > 0) parts.push(`${summary.weeds} gulma muncul (!)`);
      if (summary.seasonChanged) parts.push(`Musim berganti: ${seasonOf(state.day).name}`);
      toast(state, parts.length > 0 ? `Hari ${state.day} — ${parts.join(' · ')}` : `Hari ${state.day}`);
      announce(`Hari ${state.day}, ${seasonOf(state.day).name}.`);
    }
    state.nightT = night.t < 0.5 ? night.t * 2 : Math.max(0, (1 - night.t) * 2);
    if (night.t >= 1) {
      night = null;
      state.nightT = 0;
    }
  }

  function updateRainSound() {
    if (view.screen === 'play' && !night && weatherToday(state) === 'rain') audio.startRain();
    else audio.stopRain();
  }

  function handleClick(x, y) {
    audio.unlock();
    if (view.help) {
      view.help = false;
      return;
    }
    if (view.screen === 'title') {
      if (hit(START_BUTTON, x, y)) {
        audio.click();
        startGame();
      }
      return;
    }
    if (view.screen === 'over') {
      if (hit(AGAIN_BUTTON, x, y)) {
        audio.click();
        startGame();
      }
      return;
    }
    if (view.screen === 'paused') {
      view.screen = 'play';
      announce('Lanjut berkebun.');
      return;
    }
    if (hit(END_DAY_BUTTON, x, y)) {
      startNight();
      return;
    }
    if (hit(HELP_BUTTON, x, y)) {
      view.help = true;
      audio.click();
      return;
    }
    if (hit(SOUND_BUTTON, x, y)) {
      view.muted = audio.toggleMute();
      return;
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      if (hit(shopCardRect(i), x, y)) {
        const crop = CROPS[i];
        if (buySeed(state, crop.id)) {
          audio.buy();
          toast(state, `${crop.name} dibeli — klik bedeng kosong untuk menanam.`);
        } else {
          audio.error();
          toast(state, 'Koin tidak cukup untuk benih itu.');
        }
        return;
      }
    }
    const tools = ['water', 'harvest', 'weed'];
    for (let i = 0; i < tools.length; i += 1) {
      if (hit(toolButtonRect(i), x, y)) {
        state.tool = tools[i];
        state.selectedSeed = null;
        audio.click();
        return;
      }
    }
    for (let i = 0; i < state.plots.length; i += 1) {
      if (hit(plotRect(i), x, y)) {
        const events = applyTool(state, i);
        if (events & EVENT_PLANTED) audio.plant();
        else if (events & EVENT_WATERED) audio.water();
        else if (events & EVENT_HARVESTED) {
          audio.harvest();
          audio.coin();
        } else if (events & EVENT_WEED) audio.weed();
        else if (events & EVENT_DENIED) {
          audio.error();
          const plot = state.plots[i];
          if (state.tool === 'seed' && plot.crop) toast(state, 'Bedeng ini sudah ditanami.');
          else if (state.tool === 'seed') toast(state, 'Benih habis — beli lagi di Toko Benih.');
          else if (state.tool === 'harvest') toast(state, 'Belum siap panen — tunggu label PANEN!.');
          else if (state.tool === 'weed') toast(state, 'Tidak ada gulma di bedeng ini.');
          else if (state.tool === 'water' && !plot.crop) toast(state, 'Tidak ada tanaman untuk disiram.');
        }
        return;
      }
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      audio.unlock();
      if (key === 'Escape') {
        if (view.help) view.help = false;
        else {
          state.tool = 'water';
          state.selectedSeed = null;
        }
        continue;
      }
      if (key === 'm') {
        view.muted = audio.toggleMute();
        continue;
      }
      if (key === 'p' && (view.screen === 'play' || view.screen === 'paused')) {
        view.screen = view.screen === 'play' ? 'paused' : 'play';
        announce(view.screen === 'paused' ? 'Jeda.' : 'Lanjut berkebun.');
        continue;
      }
      if (key === ' ' || key === 'Enter') {
        if (view.help) view.help = false;
        else if (view.screen === 'title' || view.screen === 'over') startGame();
        else if (view.screen === 'paused') view.screen = 'play';
        else if (view.screen === 'play') startNight();
        continue;
      }
      if (view.screen !== 'play') continue;
      if (key >= '1' && key <= '4') {
        const crop = CROPS[Number(key) - 1];
        if ((state.seeds[crop.id] ?? 0) > 0) {
          state.tool = 'seed';
          state.selectedSeed = crop.id;
          audio.click();
        } else {
          audio.error();
          toast(state, `${crop.name} habis — beli dulu di Toko Benih.`);
        }
      } else if (key === 'w') {
        state.tool = 'water';
        state.selectedSeed = null;
        audio.click();
      } else if (key === 'h') {
        state.tool = 'harvest';
        state.selectedSeed = null;
        audio.click();
      } else if (key === 'x') {
        state.tool = 'weed';
        state.selectedSeed = null;
        audio.click();
      }
    }
  }

  function updateHover() {
    state.hoverPlot = -1;
    if (view.screen !== 'play' || !input.mouse.inside) return;
    for (let i = 0; i < state.plots.length; i += 1) {
      if (hit(plotRect(i), input.mouse.x, input.mouse.y)) {
        state.hoverPlot = i;
        break;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    for (const click of input.takeClicks()) handleClick(click.x, click.y);
    handleKeys();
    updateHover();
    state.mouse.x = input.mouse.x;
    state.mouse.y = input.mouse.y;
    state.mouse.inside = input.mouse.inside;
    if (view.screen === 'play') {
      state.time += dt;
      applyNight(dt);
      stepFx(state, dt);
    }
    updateRainSound();
    renderer.draw(state, view);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && view.screen === 'play') {
      view.screen = 'paused';
      announce('Jeda.');
    }
  });

  announce('Taman Embun. Tekan Spasi atau klik Mulai Berkebun.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
