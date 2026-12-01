// The garden's rules: seeds, water, growth, weeds, weather, seasons and the
// day cycle. Nothing here touches the canvas or the DOM; the renderer reads
// this state and the input handler calls these actions.

import {
  CROPS, DAYS_PER_SEASON, DRY_GROWTH, GAME_DAYS, PLOT_COUNT, SEASON_BONUS,
  SEASONS, START_COINS, START_SEEDS, WATER_DECAY, WEED_CHANCE, WINTER_GROWTH,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_WEED = 8;
export const EVENT_DAY = 16;
export const EVENT_GAMEOVER = 32;
export const EVENT_DENIED = 64;

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

export function seasonIndexOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function seasonOf(day) {
  return SEASONS[seasonIndexOf(day)];
}

/** Sale price of a crop on this day: +50% in its favourite season. */
export function sellPrice(crop, day) {
  if (crop.season !== null && crop.season === seasonIndexOf(day)) {
    return Math.round(crop.sell * SEASON_BONUS);
  }
  return crop.sell;
}

/** Growth per day for a crop in a plot: water, season and winter all matter. */
export function growthRate(crop, plot, day) {
  let rate = 1 / crop.days;
  if (plot.water <= 0) rate *= DRY_GROWTH;
  if (crop.season !== null && crop.season === seasonIndexOf(day)) rate *= SEASON_BONUS;
  if (seasonIndexOf(day) === 3) rate *= WINTER_GROWTH;
  return rate;
}

/** Growth stage 0..4 of a plot: Benih, Kecambah, Tumbuh, Berbunga, Siap Panen. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.progress >= 1) return 4;
  return Math.min(3, Math.floor(plot.progress * 4));
}

export function isReady(plot) {
  return plot.crop !== null && plot.progress >= 1;
}

/** Roll one week's weather from the season's rain chance. */
function rollWeek(rng, seasonIndex) {
  const rainChance = SEASONS[seasonIndex].rain;
  const week = [];
  for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
    const r = rng.next();
    week.push(r < rainChance ? 'rain' : r < rainChance + 0.25 ? 'cloudy' : 'sunny');
  }
  return week;
}

export function createWorld(rng) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, progress: 0, water: 0, weed: false });
  }
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvested: { wortel: 0, stroberi: 0, tomat: 0, labu: 0 },
    earned: 0,
    totalHarvested: 0,
    plots,
    forecast: rollWeek(rng, 0),
    tool: 'water',
    selectedSeed: null,
    hoverPlot: -1,
    mouse: { x: 640, y: 360, inside: false },
    particles: [],
    floats: [],
    toasts: [],
    time: 0,
    nightT: 0,
    over: false,
    rng,
  };
  return state;
}

export function weatherToday(state) {
  return state.forecast[(state.day - 1) % DAYS_PER_SEASON];
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.coins < crop.seed) return false;
  state.coins -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  state.selectedSeed = cropId;
  state.tool = 'seed';
  return true;
}

export function plantAt(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  const crop = cropById(cropId);
  if (!plot || !crop || plot.crop) return false;
  if ((state.seeds[cropId] ?? 0) <= 0) return false;
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.water = 30;
  plot.weed = false;
  addFloat(state, plot, 'Ditanam!');
  burst(state, plot, crop.leaf, 10);
  return true;
}

export function waterAt(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return false;
  if (plot.water >= 100) return false;
  plot.water = 100;
  burst(state, plot, '#6db7e8', 14);
  return true;
}

export function harvestAt(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !isReady(plot)) return 0;
  const crop = cropById(plot.crop);
  const price = sellPrice(crop, state.day);
  state.coins += price;
  state.earned += price;
  state.totalHarvested += 1;
  state.harvested[plot.crop] = (state.harvested[plot.crop] ?? 0) + 1;
  addFloat(state, plot, `+${price} koin`);
  burst(state, plot, crop.fruit, 16);
  plot.crop = null;
  plot.progress = 0;
  plot.water = 0;
  plot.weed = false;
  return price;
}

export function pullWeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  addFloat(state, plot, 'Gulma dicabut');
  burst(state, plot, '#7a9b4d', 8);
  return true;
}

/** Apply the selected tool to a plot; returns an event bit. */
export function applyTool(state, plotIndex) {
  if (state.tool === 'seed') {
    if (!state.selectedSeed) return EVENT_DENIED;
    return plantAt(state, plotIndex, state.selectedSeed) ? EVENT_PLANTED : EVENT_DENIED;
  }
  if (state.tool === 'water') {
    return waterAt(state, plotIndex) ? EVENT_WATERED : EVENT_DENIED;
  }
  if (state.tool === 'harvest') {
    return harvestAt(state, plotIndex) > 0 ? EVENT_HARVESTED : EVENT_DENIED;
  }
  if (state.tool === 'weed') {
    return pullWeed(state, plotIndex) ? EVENT_WEED : EVENT_DENIED;
  }
  return EVENT_DENIED;
}

/**
 * End the day: rain waters everything, dry soil dries out, watered crops grow,
 * weeds sprout, and the calendar moves on. Returns a summary for the toast.
 */
export function endDay(state) {
  const today = weatherToday(state);
  const rained = today === 'rain';
  let grew = 0;
  let ready = 0;
  let weeds = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (rained) plot.water = 100;
    else plot.water = Math.max(0, plot.water - WATER_DECAY);
    if (!plot.weed) {
      const crop = cropById(plot.crop);
      const before = plot.progress;
      plot.progress = Math.min(1, plot.progress + growthRate(crop, plot, state.day));
      if (plot.progress > before) grew += 1;
    }
    if (isReady(plot)) ready += 1;
    if (!plot.weed && state.rng.chance(WEED_CHANCE)) {
      plot.weed = true;
      weeds += 1;
    }
  }
  const seasonBefore = seasonIndexOf(state.day);
  state.day += 1;
  if (state.day > GAME_DAYS) {
    state.over = true;
    return { rained, grew, ready, weeds, seasonChanged: false, gameOver: true };
  }
  if ((state.day - 1) % DAYS_PER_SEASON === 0) {
    state.forecast = rollWeek(state.rng, seasonIndexOf(state.day));
  }
  const seasonChanged = seasonIndexOf(state.day) !== seasonBefore;
  return { rained, grew, ready, weeds, seasonChanged, gameOver: false };
}

/** A short message shown under the top bar. */
export function toast(state, text) {
  state.toasts.push({ text, t: 0 });
  if (state.toasts.length > 3) state.toasts.shift();
}

/** Floating text over a plot, rising and fading. */
export function addFloat(state, plot, text) {
  state.floats.push({ plot, text, t: 0 });
  if (state.floats.length > 12) state.floats.shift();
}

/** A burst of coloured dots over a plot. */
export function burst(state, plot, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      plot,
      x: (state.rng.next() - 0.5) * 120,
      y: -state.rng.next() * 40,
      vx: (state.rng.next() - 0.5) * 60,
      vy: -state.rng.range(30, 90),
      t: 0,
      life: state.rng.range(0.5, 0.9),
      color,
      size: state.rng.range(2, 5),
    });
  }
  if (state.particles.length > 200) state.particles.splice(0, state.particles.length - 200);
}

/** Advance particles, floating texts and toasts by `dt` seconds. */
export function stepFx(state, dt) {
  for (const p of state.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.4);
  for (const t of state.toasts) t.t += dt;
  state.toasts = state.toasts.filter((t) => t.t < 4);
}
