// The screenshot scenes behind ?shot=cover|plant|harvest|night. Each one plays
// the real rules forward from a fresh world for a fixed number of days, steered
// by a short scripted plan (buy, plant, water, harvest, end the day), so the
// frame is what a real game looks like and the same seed always gives the same
// frame. Staging grants seeds and coins up front so the scene can show a full
// garden; everything after that — growth, water, weeds, weather, prices —
// runs through the world's own functions.

import { plotRect } from './config.js';
import { buySeed, endDay, harvestAt, plantAt, pullWeed, waterAt } from './world.js';

function grant(state, coins, seeds) {
  state.coins = coins;
  state.seeds = { ...seeds };
}

function plantRow(state, crops) {
  crops.forEach((crop, i) => {
    if (crop) plantAt(state, i, crop);
  });
}

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) waterAt(state, i);
}

function harvestReady(state) {
  let count = 0;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop && state.plots[i].progress >= 1) {
      harvestAt(state, i);
      count += 1;
    }
  }
  return count;
}

function weedAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) pullWeed(state, i);
}

function setMouseOverPlot(state, index) {
  const rect = plotRect(index);
  state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, inside: true };
  state.hoverPlot = index;
}

/** The cover: a full garden on day 6, crops at every stage, the watering can in hand. */
function stageCover(state) {
  grant(state, 180, { wortel: 20, stroberi: 20, tomat: 20, labu: 20 });
  plantRow(state, ['wortel', 'stroberi', 'tomat', 'labu', 'wortel', 'stroberi', 'tomat', 'labu', 'wortel', 'stroberi', 'tomat', 'labu']);
  waterAll(state);
  endDay(state); // day 2
  waterAll(state);
  endDay(state); // day 3: wortel + stroberi ready
  harvestReady(state);
  plantRow(state, ['wortel', 'wortel', 'stroberi', 'stroberi', 'tomat', 'tomat', null, null, null, null, null, null]);
  waterAll(state);
  endDay(state); // day 4
  harvestReady(state);
  plantRow(state, [null, null, null, null, null, null, 'labu', 'labu', 'wortel', 'stroberi', null, null]);
  waterAll(state);
  endDay(state); // day 5
  harvestReady(state);
  plantRow(state, ['stroberi', 'tomat', null, null, null, null, null, null, null, null, 'wortel', 'tomat']);
  waterAll(state);
  weedAll(state);
  endDay(state); // day 6
  state.tool = 'water';
  state.selectedSeed = null;
  setMouseOverPlot(state, 5);
}

/** Planting: day 2, fresh sprouts, a seed packet in hand over an empty bed. */
function stagePlant(state) {
  grant(state, 34, { wortel: 6, stroberi: 4, tomat: 3, labu: 2 });
  plantRow(state, ['wortel', 'stroberi', null, null, 'tomat', null, null, null, 'wortel', null, null, null]);
  waterAll(state);
  endDay(state); // day 2
  state.tool = 'seed';
  state.selectedSeed = 'stroberi';
  setMouseOverPlot(state, 2);
}

/** Harvest: day 9 in summer, sun tomatoes ready, the basket in hand, coins high. */
function stageHarvest(state) {
  grant(state, 220, { wortel: 20, stroberi: 20, tomat: 20, labu: 20 });
  plantRow(state, ['tomat', 'tomat', 'stroberi', 'wortel', 'tomat', 'labu', 'stroberi', 'tomat', 'wortel', 'tomat', 'labu', 'stroberi']);
  waterAll(state);
  for (let day = 0; day < 6; day += 1) {
    endDay(state);
    harvestReady(state);
    plantRow(state, ['tomat', 'tomat', 'tomat', null, 'tomat', null, 'stroberi', 'tomat', null, 'tomat', null, 'stroberi']);
    waterAll(state);
  }
  // Day 7: fill the empty beds with fast summer crops, then let two days pass
  // so tomatoes (in season) and carrots are ready on day 9.
  plantRow(state, ['tomat', 'wortel', 'tomat', 'wortel', 'tomat', 'wortel', 'tomat', 'wortel', 'tomat', 'wortel', 'tomat', 'wortel']);
  waterAll(state);
  weedAll(state);
  endDay(state); // day 8
  endDay(state); // day 9
  state.tool = 'harvest';
  state.selectedSeed = null;
  const ready = state.plots.findIndex((p) => p.crop && p.progress >= 1);
  setMouseOverPlot(state, ready >= 0 ? ready : 0);
}

/** Night: the day ends over a grown garden, the moon out, the next day dawning. */
function stageNight(state) {
  grant(state, 260, { wortel: 20, stroberi: 20, tomat: 20, labu: 20 });
  plantRow(state, ['labu', 'tomat', 'stroberi', 'wortel', 'labu', 'tomat', 'stroberi', 'wortel', 'labu', 'tomat', 'stroberi', 'wortel']);
  waterAll(state);
  for (let day = 0; day < 12; day += 1) {
    endDay(state);
    harvestReady(state);
    plantRow(state, ['labu', 'tomat', 'stroberi', 'wortel', 'labu', 'tomat', 'stroberi', 'wortel', 'labu', 'tomat', 'stroberi', 'wortel']);
    waterAll(state);
  }
  weedAll(state);
  endDay(state); // day 14
  state.tool = 'water';
  state.selectedSeed = null;
  state.nightT = 0.7;
  setMouseOverPlot(state, 4);
}

/**
 * Set `state` to the named scene (cover, plant, harvest or night; any other name
 * is cover) and return the screen to draw over it.
 */
export function stageShot(name, state) {
  state.day = 1;
  if (name === 'plant') stagePlant(state);
  else if (name === 'harvest') stageHarvest(state);
  else if (name === 'night') stageNight(state);
  else stageCover(state);
  return { screen: 'play' };
}
