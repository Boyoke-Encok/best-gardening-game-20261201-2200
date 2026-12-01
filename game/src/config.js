// Every tuning number, crop, season and colour for Taman Embun, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A season lasts this many days; the year has four seasons in order. */
export const DAYS_PER_SEASON = 7;
export const GAME_DAYS = 28;
export const TARGET_COINS = 400;

export const START_COINS = 40;
export const START_SEEDS = { wortel: 2, tomat: 1, labu: 0, stroberi: 1 };

/** Water a plot loses at the end of each dry day; watering refills it to 100. */
export const WATER_DECAY = 45;
/** Chance a planted plot grows a weed at the end of a day. */
export const WEED_CHANCE = 0.15;
/** Growth speed while unwatered, as a share of watered growth. */
export const DRY_GROWTH = 0.25;
/** Growth speed in winter, as a share of normal growth. */
export const WINTER_GROWTH = 0.6;
/** Growth and sale bonus for a crop in its favourite season. */
export const SEASON_BONUS = 1.5;

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', short: 'Semi', rain: 0.35, skyTop: '#9fd8ef', skyBottom: '#e3f4c8', grass: '#79c25e', leaf: '#5da244' },
  { id: 'panas', name: 'Musim Panas', short: 'Panas', rain: 0.15, skyTop: '#7ec8f2', skyBottom: '#ffe9a8', grass: '#8fce5a', leaf: '#4c8f3a' },
  { id: 'gugur', name: 'Musim Gugur', short: 'Gugur', rain: 0.3, skyTop: '#eec27f', skyBottom: '#f7e6c2', grass: '#a8b45a', leaf: '#c07a2e' },
  { id: 'dingin', name: 'Musim Dingin', short: 'Dingin', rain: 0.1, skyTop: '#c3d9ec', skyBottom: '#eef4f8', grass: '#9db98a', leaf: '#7d9b6d' },
];

export const WEATHERS = {
  sunny: { name: 'Cerah', icon: '☀' },
  cloudy: { name: 'Berawan', icon: '☁' },
  rain: { name: 'Hujan', icon: '☂' },
};

/**
 * The four crops. `days` is how many watered days a crop needs from seed to
 * harvest; `season` is the index into SEASONS it loves, or null for any season.
 */
export const CROPS = [
  { id: 'wortel', name: 'Wortel Pelangi', seed: 6, sell: 14, days: 2, season: null, leaf: '#58a447', fruit: '#e8833a', fruit2: '#b45fd0', note: 'Cepat · segala musim' },
  { id: 'stroberi', name: 'Stroberi Embun', seed: 12, sell: 32, days: 3, season: 0, leaf: '#3a8f3f', fruit: '#e5386b', fruit2: '#f27ba4', note: 'Suka Musim Semi' },
  { id: 'tomat', name: 'Tomat Matahari', seed: 10, sell: 26, days: 3, season: 1, leaf: '#3f9142', fruit: '#e8442e', fruit2: '#f2a03d', note: 'Suka Musim Panas' },
  { id: 'labu', name: 'Labu Bulan', seed: 14, sell: 38, days: 4, season: 2, leaf: '#2f7d32', fruit: '#f08c1e', fruit2: '#f7c948', note: 'Suka Musim Gugur' },
];

export const STAGES = ['Benih', 'Kecambah', 'Tumbuh', 'Berbunga', 'Siap Panen'];

export const TOOLS = {
  water: { id: 'water', name: 'Siram', key: 'W' },
  harvest: { id: 'harvest', name: 'Panen', key: 'H' },
  weed: { id: 'weed', name: 'Cabut Gulma', key: 'X' },
};

export const PALETTE = {
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilLight: '#8a6242',
  bedEdge: '#4c3a26',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3a2c1c',
  muted: '#7a6a52',
  gold: '#e8a91c',
  topbar: '#2f5d34',
  topbarInk: '#fdf6e3',
  button: '#4c9a4c',
  buttonInk: '#ffffff',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'taman-embun.best';

// ---- layout (shared by the renderer and the input handler) -----------------

export const TOPBAR = { x: 0, y: 0, w: 1280, h: 56 };
export const SHOP = { x: 8, y: 64, w: 188, h: 648 };
export const CALENDAR = { x: 1084, y: 64, w: 188, h: 648 };
export const GARDEN = { x: 204, y: 64, w: 872, h: 556 };
export const TOOLBAR = { x: 204, y: 628, w: 872, h: 84 };

/** One bed row per season of the garden: 3 beds, 4 plots each. */
export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

/** Plot rectangles, in logical pixels, bed by bed, left to right. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  const bedW = 840;
  const bedH = 148;
  const bedX = GARDEN.x + 16;
  const bedY = GARDEN.y + 16 + bed * (bedH + 18);
  const gap = 16;
  const plotW = (bedW - gap * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
  return { x: bedX + col * (plotW + gap), y: bedY, w: plotW, h: bedH, bed };
}

/** Shop card rectangles, one per crop, in the left panel. */
export function shopCardRect(index) {
  return { x: SHOP.x + 8, y: SHOP.y + 44 + index * 92, w: SHOP.w - 16, h: 84 };
}

/** Toolbar button rectangles, in the bottom bar. */
export function toolButtonRect(index) {
  return { x: TOOLBAR.x + 12 + index * 168, y: TOOLBAR.y + 10, w: 156, h: 64 };
}

/** Top-bar buttons: help, sound and end-the-day, at the right end. */
export const HELP_BUTTON = { x: 976, y: 8, w: 40, h: 40 };
export const SOUND_BUTTON = { x: 1024, y: 8, w: 40, h: 40 };
export const END_DAY_BUTTON = { x: 1072, y: 8, w: 192, h: 40 };

/** Title-screen and results-screen buttons, centred on the canvas. */
export const START_BUTTON = { x: 540, y: 520, w: 200, h: 56 };
export const AGAIN_BUTTON = { x: 540, y: 540, w: 200, h: 56 };
