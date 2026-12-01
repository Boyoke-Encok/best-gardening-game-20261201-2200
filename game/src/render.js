// Every pixel of Taman Embun is drawn here with plain canvas 2D calls: the sky,
// the beds, each crop at each growth stage, the gardener with her watering can,
// the shop, the season calendar, the toolbar and the title and results screens.

import {
  AGAIN_BUTTON, BEDS, CALENDAR, CROPS, DAYS_PER_SEASON, END_DAY_BUTTON, FIELD,
  FONT, GAME_DAYS, GARDEN, HELP_BUTTON, PALETTE, PLOTS_PER_BED, SEASONS,
  SHOP, SOUND_BUTTON, STAGES, START_BUTTON, TARGET_COINS, TOOLBAR, TOOLS,
  plotRect, shopCardRect, toolButtonRect,
} from './config.js';
import { cropById, isReady, plotStage, seasonIndexOf, seasonOf, sellPrice, weatherToday } from './world.js';
import { hit } from './input.js';

const TWO_PI = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TWO_PI);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
  ctx.fill();
  ctx.restore();
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 34 * s, 16 * s);
  ellipse(ctx, x - 24 * s, y + 6 * s, 22 * s, 12 * s);
  ellipse(ctx, x + 26 * s, y + 6 * s, 24 * s, 13 * s);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(state, view) {
    const season = seasonOf(state.day);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, season.skyTop);
    g.addColorStop(0.7, season.skyBottom);
    g.addColorStop(1, '#f3e9c8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const t = state.time;
    // Sun in the garden sky, low in winter, high in summer.
    const sunY = 96 + seasonIndexOf(state.day) * 8;
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, 1150, sunY, 30, 30);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ellipse(ctx, 1150, sunY, 46, 46);
    // Drifting clouds, placed by a fixed formula of time so a shot is stable.
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + t * (8 + i * 3)) % 1500) - 110;
      cloud(ctx, cx, 84 + i * 26, 0.8 + (i % 2) * 0.25, 'rgba(255,255,255,0.85)');
    }
    // Rain streaks while it rains.
    if (weatherToday(state) === 'rain' && view.screen === 'play') {
      ctx.strokeStyle = 'rgba(120, 160, 220, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 60; i += 1) {
        const rx = (i * 53 + t * 420) % 1300 - 10;
        const ry = (i * 97 + t * 640) % 740 - 10;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 16);
        ctx.stroke();
      }
    }
  }

  function drawPlant(plot, rect, state) {
    const crop = cropById(plot.crop);
    if (!crop) return;
    const stage = plotStage(plot);
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 26;
    const sway = Math.sin(state.time * 1.6 + rect.x * 0.05) * (stage >= 3 ? 2 : 1);
    const ready = stage === 4;
    if (ready) {
      ctx.fillStyle = 'rgba(255, 215, 80, 0.22)';
      ellipse(ctx, cx, base - 30, 38, 30);
    }
    if (stage === 0) {
      ctx.fillStyle = '#e8dcc0';
      for (let i = -1; i <= 1; i += 1) ellipse(ctx, cx + i * 16, base - 4, 4, 3);
      return;
    }
    if (stage === 1) {
      leaf(ctx, cx - 4, base, 18, -2.4 + sway * 0.02, crop.leaf);
      leaf(ctx, cx + 4, base, 18, -0.7 + sway * 0.02, crop.leaf);
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx, base - 8, 3, 6);
      return;
    }
    const size = stage === 2 ? 0.7 : 1;
    if (crop.id === 'wortel') {
      for (let i = -2; i <= 2; i += 1) {
        leaf(ctx, cx + i * 7, base, 34 * size, -1.57 + i * 0.32 + sway * 0.02, i % 2 ? '#4c9440' : crop.leaf);
      }
      if (stage >= 3) {
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i += 1) ellipse(ctx, cx - 14 + i * 14, base - 26 * size, 3.5, 3.5);
      }
      if (ready) {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx - 16, base - 6, 9, 7);
        ctx.fillStyle = crop.fruit2;
        ellipse(ctx, cx + 14, base - 6, 9, 7);
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx, base - 4, 9, 7);
      }
    } else if (crop.id === 'stroberi') {
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx, base - 14 * size, 34 * size, 16 * size);
      ellipse(ctx, cx - 20, base - 8 * size, 16 * size, 10 * size);
      ellipse(ctx, cx + 20, base - 8 * size, 16 * size, 10 * size);
      if (stage >= 3) {
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i += 1) ellipse(ctx, cx - 22 + i * 15, base - 26 * size, 3, 3);
      }
      if (ready) {
        for (let i = -1; i <= 1; i += 1) {
          ctx.fillStyle = crop.fruit;
          ellipse(ctx, cx + i * 20, base - 6 - Math.abs(i) * 4, 7, 9);
          ctx.fillStyle = '#ffd7e2';
          ellipse(ctx, cx + i * 20 - 2, base - 9 - Math.abs(i) * 4, 1.5, 1.5);
        }
      }
    } else if (crop.id === 'tomat') {
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx, base - 26 * size, 30 * size, 26 * size);
      ellipse(ctx, cx - 22, base - 14 * size, 18 * size, 14 * size);
      ellipse(ctx, cx + 22, base - 14 * size, 18 * size, 14 * size);
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(cx - 2, base - 46 * size, 4, 46 * size);
      if (stage >= 3) {
        ctx.fillStyle = '#ffe066';
        for (let i = 0; i < 4; i += 1) ellipse(ctx, cx - 20 + i * 13, base - 34 * size, 3.5, 3.5);
      }
      if (ready) {
        for (let i = -1; i <= 1; i += 1) {
          ctx.fillStyle = i === 0 ? crop.fruit2 : crop.fruit;
          ellipse(ctx, cx + i * 20, base - 16 - Math.abs(i) * 8, 10, 10);
        }
      }
    } else if (crop.id === 'labu') {
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, cx - 26, base - 10 * size, 22 * size, 12 * size);
      ellipse(ctx, cx + 26, base - 10 * size, 22 * size, 12 * size);
      ellipse(ctx, cx, base - 18 * size, 26 * size, 14 * size);
      if (stage >= 3) {
        ctx.fillStyle = '#ffe066';
        ellipse(ctx, cx - 12, base - 32 * size, 5, 5);
        ellipse(ctx, cx + 14, base - 28 * size, 5, 5);
      }
      if (ready) {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx, base - 12, 26, 20);
        ctx.fillStyle = crop.fruit2;
        ellipse(ctx, cx - 8, base - 16, 8, 5);
        ctx.fillStyle = '#c96a12';
        ctx.fillRect(cx - 2, base - 34, 4, 8);
      }
    }
  }

  function drawPlot(plot, index, state, view) {
    const rect = plotRect(index);
    const hovered = state.hoverPlot === index && view.screen === 'play';
    // Bed soil.
    ctx.fillStyle = PALETTE.soil;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.soilLight;
    rr(ctx, rect.x + 6, rect.y + 6, rect.w - 12, rect.h - 12, 9);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(84, 55, 31, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const fy = rect.y + (rect.h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, fy);
      ctx.lineTo(rect.x + rect.w - 10, fy);
      ctx.stroke();
    }
    drawPlant(plot, rect, state);
    if (plot.weed) {
      ctx.strokeStyle = '#4a6b2a';
      ctx.lineWidth = 3;
      const wx = rect.x + rect.w - 30;
      const wy = rect.y + rect.h - 16;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(wx + i * 9, wy);
        ctx.quadraticCurveTo(wx + i * 9 + 4, wy - 18, wx + i * 9 + 8, wy - 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#c0392b';
      ellipse(ctx, rect.x + rect.w - 18, rect.y + 18, 11, 11);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', rect.x + rect.w - 18, rect.y + 18);
    }
    // Water meter under the soil.
    if (plot.crop) {
      const barW = rect.w - 24;
      const bx = rect.x + 12;
      const by = rect.y + rect.h - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, bx, by, barW, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = plot.water > 50 ? '#4da3e8' : plot.water > 0 ? '#e8a91c' : '#c0392b';
      rr(ctx, bx, by, Math.max(7, (barW * plot.water) / 100), 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.font = '11px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const stageName = STAGES[plotStage(plot)];
      ctx.fillText(stageName, rect.x + 12, rect.y + 18);
      if (isReady(plot)) {
        const bounce = Math.sin(state.time * 5 + index) * 3;
        ctx.fillStyle = '#8a5a00';
        rr(ctx, rect.x + rect.w / 2 - 34, rect.y - 16 + bounce, 68, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 11px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('PANEN!', rect.x + rect.w / 2, rect.y - 2 + bounce);
      }
    }
    if (hovered) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 13);
      ctx.stroke();
    }
  }

  function drawGardener(state, view) {
    const gx = 268;
    const gy = 606;
    const watering = state.tool === 'water' && view.screen === 'play';
    // Shadow and body: a gardener in a straw hat, green apron, watering can in hand.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ellipse(ctx, gx, gy + 2, 26, 6);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(gx - 3, gy - 34, 6, 34);
    ctx.fillStyle = '#4c9a4c';
    rr(ctx, gx - 13, gy - 34, 26, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ellipse(ctx, gx, gy - 42, 11, 11);
    ctx.fillStyle = '#e8c33a';
    ellipse(ctx, gx, gy - 50, 17, 5);
    ctx.fillStyle = '#e8c33a';
    rr(ctx, gx - 8, gy - 56, 16, 8, 4);
    ctx.fill();
    // Watering can in her right hand, tilted while watering.
    ctx.save();
    ctx.translate(gx + 20, gy - 22);
    ctx.rotate(watering ? -0.5 : -0.12);
    ctx.fillStyle = '#5b8dc9';
    rr(ctx, -6, -8, 22, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#4a7ab0';
    ctx.fillRect(14, -4, 12, 4);
    ctx.fillStyle = '#7fb3e0';
    ellipse(ctx, 28, -2, 4, 3);
    ctx.restore();
    // Droplets from the can while watering.
    if (watering && state.mouse.inside) {
      ctx.fillStyle = 'rgba(109, 183, 232, 0.85)';
      for (let i = 0; i < 5; i += 1) {
        const dy = ((state.time * 260 + i * 22) % 90);
        ellipse(ctx, gx + 46 + i * 3, gy - 18 + dy, 2.5, 4);
      }
    }
    // A basket of the day's harvest beside her.
    ctx.fillStyle = '#8a6242';
    rr(ctx, gx + 66, gy - 12, 34, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#e8442e';
    ellipse(ctx, gx + 76, gy - 14, 6, 6);
    ctx.fillStyle = '#e5386b';
    ellipse(ctx, gx + 86, gy - 14, 6, 6);
    ctx.fillStyle = '#e8833a';
    ellipse(ctx, gx + 96, gy - 14, 6, 6);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 12);
    ctx.stroke();
  }

  function sectionTitle(text, x, y) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }

  function drawTopbar(state, view) {
    ctx.fillStyle = PALETTE.topbar;
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = PALETTE.topbarInk;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌱 TAMAN EMBUN', 16, 29);
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`🪙 ${state.coins}`, 268, 29);
    const season = seasonOf(state.day);
    ctx.fillStyle = PALETTE.topbarInk;
    ctx.font = '17px ' + FONT;
    ctx.textAlign = 'center';
    const weather = weatherToday(state);
    const weatherIcon = weather === 'rain' ? '☂ Hujan' : weather === 'cloudy' ? '☁ Berawan' : '☀ Cerah';
    ctx.fillText(`Hari ${state.day}/${GAME_DAYS} · ${season.name} · ${weatherIcon}`, 640, 29);
    ctx.fillStyle = PALETTE.topbarInk;
    ctx.font = '14px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`Target ${TARGET_COINS} 🪙`, 960, 24);
    // Target progress bar.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(ctx, 860, 38, 100, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    rr(ctx, 860, 38, Math.min(100, (100 * state.coins) / TARGET_COINS), 6, 3);
    ctx.fill();
    // Help, sound and end-day buttons.
    for (const [rect, label] of [[HELP_BUTTON, '?'], [SOUND_BUTTON, view.muted ? '🔇' : '🔊']]) {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
      ctx.fill();
      ctx.fillStyle = PALETTE.topbarInk;
      ctx.font = 'bold 18px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    }
    ctx.fillStyle = '#e8a91c';
    rr(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 10);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('🌙 Akhiri Hari (Spasi)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 21);
  }

  function drawShop(state) {
    panel(SHOP.x, SHOP.y, SHOP.w, SHOP.h);
    sectionTitle('TOKO BENIH', SHOP.x + 12, SHOP.y + 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Klik: beli 1 + pilih benih', SHOP.x + 12, SHOP.y + 42);
    CROPS.forEach((crop, i) => {
      const rect = shopCardRect(i);
      const owned = state.seeds[crop.id] ?? 0;
      const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
      const afford = state.coins >= crop.seed;
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8a91c' : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, rect.x + 18, rect.y + 20, 9, 9);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, rect.x + 32, rect.y + 18);
      ctx.fillStyle = afford ? PALETTE.ink : PALETTE.danger;
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(`🪙 ${crop.seed}`, rect.x + 32, rect.y + 38);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '12px ' + FONT;
      ctx.fillText(`${crop.days} hari · jual ${sellPrice(crop, state.day)}`, rect.x + 12, rect.y + 58);
      ctx.fillText(crop.note, rect.x + 12, rect.y + 74);
      ctx.fillStyle = '#4c9a4c';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(`×${owned}`, rect.x + rect.w - 10, rect.y + 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.fillText(`[${i + 1}]`, rect.x + rect.w - 10, rect.y + 38);
    });
    // Harvest inventory below the shop.
    const hy = SHOP.y + 44 + CROPS.length * 92 + 8;
    sectionTitle('PANEN', SHOP.x + 12, hy + 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`Total panen: ${state.totalHarvested} · Hasil: ${state.earned} 🪙`, SHOP.x + 12, hy + 36);
    CROPS.forEach((crop, i) => {
      const y = hy + 56 + i * 24;
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, SHOP.x + 20, y - 4, 6, 6);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '13px ' + FONT;
      ctx.fillText(crop.name, SHOP.x + 32, y);
      ctx.textAlign = 'right';
      ctx.fillText(`×${state.harvested[crop.id] ?? 0}`, SHOP.x + SHOP.w - 14, y);
      ctx.textAlign = 'left';
    });
  }

  function drawCalendar(state) {
    panel(CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h);
    sectionTitle('KALENDER MUSIM', CALENDAR.x + 12, CALENDAR.y + 28);
    const season = seasonOf(state.day);
    const dayInSeason = ((state.day - 1) % DAYS_PER_SEASON) + 1;
    ctx.fillStyle = season.color;
    rr(ctx, CALENDAR.x + 12, CALENDAR.y + 40, CALENDAR.w - 24, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(season.name, CALENDAR.x + CALENDAR.w / 2, CALENDAR.y + 62);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '13px ' + FONT;
    ctx.fillText(`Hari ${dayInSeason} dari ${DAYS_PER_SEASON} · Tahun Hari ${state.day}`, CALENDAR.x + CALENDAR.w / 2, CALENDAR.y + 96);
    // The week's seven days: number, weather, today ringed in gold.
    const weekStart = state.day - dayInSeason + 1;
    const cellW = (CALENDAR.w - 24) / 7;
    for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
      const cx = CALENDAR.x + 12 + i * cellW;
      const cy = CALENDAR.y + 108;
      const isToday = weekStart + i === state.day;
      ctx.fillStyle = isToday ? '#fff3c4' : '#ffffff';
      rr(ctx, cx + 1, cy, cellW - 2, 62, 6);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#e8a91c' : PALETTE.panelEdge;
      ctx.lineWidth = isToday ? 2.5 : 1;
      rr(ctx, cx + 1, cy, cellW - 2, 62, 6);
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(String(weekStart + i), cx + cellW / 2, cy + 16);
      const w = state.forecast[i];
      ctx.font = '15px ' + FONT;
      ctx.fillText(w === 'rain' ? '☂' : w === 'cloudy' ? '☁' : '☀', cx + cellW / 2, cy + 38);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '9px ' + FONT;
      ctx.fillText(['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'][i], cx + cellW / 2, cy + 54);
    }
    // Season progress: four season chips across the year.
    sectionTitle('TAHUN', CALENDAR.x + 12, CALENDAR.y + 206);
    const chipW = (CALENDAR.w - 24) / 4;
    SEASONS.forEach((s, i) => {
      const cx = CALENDAR.x + 12 + i * chipW;
      const current = i === seasonIndexOf(state.day);
      const passed = i < seasonIndexOf(state.day);
      ctx.fillStyle = current ? s.color : passed ? '#d9c49a' : '#efe6cf';
      rr(ctx, cx + 2, CALENDAR.y + 216, chipW - 4, 30, 7);
      ctx.fill();
      ctx.fillStyle = current || passed ? '#ffffff' : PALETTE.muted;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(s.short, cx + chipW / 2, CALENDAR.y + 235);
    });
    // The season's bonus, the real choice of the game.
    const bonusCrop = CROPS.find((c) => c.season === seasonIndexOf(state.day));
    ctx.fillStyle = '#eef6df';
    rr(ctx, CALENDAR.x + 12, CALENDAR.y + 258, CALENDAR.w - 24, 92, 9);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Bonus musim ini:', CALENDAR.x + 20, CALENDAR.y + 278);
    ctx.font = '12px ' + FONT;
    const lines = bonusCrop
      ? [`${bonusCrop.name} tumbuh 50%`, 'lebih cepat dan harga', `jualnya +50% (${sellPrice(bonusCrop, state.day)} 🪙).`]
      : seasonIndexOf(state.day) === 3
        ? ['Musim Dingin: semua', 'tanaman tumbuh lebih', 'lambat. Panen yang', 'tersisa sebelum salju!']
        : ['Semua tanaman tumbuh', 'normal musim ini.'];
    lines.forEach((line, i) => ctx.fillText(line, CALENDAR.x + 20, CALENDAR.y + 296 + i * 16));
    // A hint about the choice the player faces.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    const hint = [
      'Tanam sekarang untuk',
      'panen cepat, atau tunggu',
      'musim favorit demi',
      'harga lebih tinggi?',
    ];
    hint.forEach((line, i) => ctx.fillText(line, CALENDAR.x + 12, CALENDAR.y + 380 + i * 16));
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 12px ' + FONT;
    ctx.fillText('Kontrol:', CALENDAR.x + 12, CALENDAR.y + 462);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ['1-4 pilih benih', 'W siram · H panen', 'X cabut gulma', 'Spasi akhiri hari', 'P jeda · M suara'].forEach((line, i) => {
      ctx.fillText(line, CALENDAR.x + 12, CALENDAR.y + 480 + i * 16);
    });
  }

  function drawToolbar(state) {
    panel(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h);
    const tools = [TOOLS.water, TOOLS.harvest, TOOLS.weed];
    tools.forEach((tool, i) => {
      const rect = toolButtonRect(i);
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? '#4c9a4c' : '#ffffff';
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = active ? '#2f5d34' : PALETTE.panelEdge;
      ctx.lineWidth = active ? 2.5 : 1.5;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.stroke();
      ctx.fillStyle = active ? '#ffffff' : PALETTE.ink;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      const icon = tool.id === 'water' ? '💧' : tool.id === 'harvest' ? '🧺' : '🌿';
      ctx.fillText(`${icon} ${tool.name}`, rect.x + rect.w / 2, rect.y + 28);
      ctx.fillStyle = active ? '#dff3c0' : PALETTE.muted;
      ctx.font = '12px ' + FONT;
      ctx.fillText(`tombol ${tool.key}`, rect.x + rect.w / 2, rect.y + 48);
    });
    // What the current tool does, and what the hovered plot holds.
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '14px ' + FONT;
    ctx.textAlign = 'left';
    let hint = '';
    if (state.tool === 'seed' && state.selectedSeed) hint = `Menanam ${cropById(state.selectedSeed).name} — klik bedeng kosong.`;
    else if (state.tool === 'water') hint = 'Siram: klik tanaman — air penuh membuat tumbuh tiap hari.';
    else if (state.tool === 'harvest') hint = 'Panen: klik tanaman berlabel PANEN! untuk menjualnya.';
    else if (state.tool === 'weed') hint = 'Cabut gulma: klik gulma (!) — gulma menghentikan pertumbuhan.';
    ctx.fillText(hint, TOOLBAR.x + 12 + 3 * 168 + 8, TOOLBAR.y + 30);
    if (state.hoverPlot >= 0) {
      const plot = state.plots[state.hoverPlot];
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '13px ' + FONT;
      let info = 'Bedeng kosong — tanam benih di sini.';
      if (plot.crop) {
        const crop = cropById(plot.crop);
        info = `${crop.name} · ${STAGES[plotStage(plot)]} · air ${Math.round(plot.water)}%${plot.weed ? ' · ADA GULMA!' : ''} · jual ${sellPrice(crop, state.day)} 🪙`;
      }
      ctx.fillText(info, TOOLBAR.x + 12 + 3 * 168 + 8, TOOLBAR.y + 52);
    }
  }

  function drawCursorTool(state) {
    if (!state.mouse.inside) return;
    const { x, y } = state.mouse;
    ctx.save();
    ctx.translate(x, y);
    if (state.tool === 'water') {
      ctx.fillStyle = '#5b8dc9';
      rr(ctx, -14, -10, 26, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#4a7ab0';
      ctx.fillRect(10, -5, 14, 5);
      ctx.fillStyle = '#7fb3e0';
      ellipse(ctx, 26, -2, 5, 4);
    } else if (state.tool === 'harvest') {
      ctx.fillStyle = '#8a6242';
      rr(ctx, -14, -6, 28, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#e8442e';
      ellipse(ctx, -4, -8, 5, 5);
      ctx.fillStyle = '#e5386b';
      ellipse(ctx, 6, -8, 5, 5);
    } else if (state.tool === 'weed') {
      ctx.strokeStyle = '#4a6b2a';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 8);
        ctx.quadraticCurveTo(i * 8 + 3, -6, i * 8 + 6, -12);
        ctx.stroke();
      }
    } else if (state.tool === 'seed' && state.selectedSeed) {
      const crop = cropById(state.selectedSeed);
      ctx.fillStyle = '#fff3c4';
      rr(ctx, -12, -14, 24, 28, 4);
      ctx.fill();
      ctx.strokeStyle = crop.fruit;
      ctx.lineWidth = 2;
      rr(ctx, -12, -14, 24, 28, 4);
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, 0, 6, 6);
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const rect = plotRect(p.plot);
      const alpha = 1 - p.t / p.life;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ellipse(ctx, rect.x + rect.w / 2 + p.x, rect.y + rect.h - 30 + p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const f of state.floats) {
      const rect = plotRect(f.plot);
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      ctx.fillStyle = '#2f5d34';
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, rect.x + rect.w / 2, rect.y + 30 - f.t * 30);
    }
    ctx.globalAlpha = 1;
  }

  function drawToasts(state) {
    state.toasts.forEach((t, i) => {
      const alpha = t.t > 3 ? Math.max(0, 4 - t.t) : 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(47, 93, 52, 0.92)';
      const w = ctx.measureText(t.text).width + 32;
      rr(ctx, FIELD.width / 2 - w / 2, 64 + i * 34, w, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#fdf6e3';
      ctx.font = '14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(t.text, FIELD.width / 2, 64 + i * 34 + 19);
    });
    ctx.globalAlpha = 1;
  }

  function drawNight(state) {
    const a = state.nightT;
    if (a <= 0) return;
    ctx.fillStyle = `rgba(16, 24, 64, ${0.55 * a})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = `rgba(255, 241, 196, ${a})`;
    ellipse(ctx, FIELD.width / 2, 120, 30, 30);
    ctx.fillStyle = `rgba(255, 241, 196, ${0.25 * a})`;
    ellipse(ctx, FIELD.width / 2, 120, 44, 44);
    ctx.fillStyle = `rgba(253, 246, 227, ${a})`;
    ctx.font = 'bold 34px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.over ? 'Panen Raya Selesai!' : `Hari ${state.day}`, FIELD.width / 2, 330);
    ctx.font = '18px ' + FONT;
    ctx.fillText(state.over ? '' : seasonOf(state.day).name, FIELD.width / 2, 364);
  }

  function drawTitle(state, view) {
    ctx.fillStyle = 'rgba(24, 48, 28, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 54px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('🌱 TAMAN EMBUN', FIELD.width / 2, 150);
    ctx.font = '20px ' + FONT;
    ctx.fillText('Kebun kecilmu, dari benih sampai panen raya — empat musim, empat tanaman.', FIELD.width / 2, 190);
    const lines = [
      '🪙  Beli benih di Toko Benih, tanam di bedeng, siram dengan watering can.',
      '🌦  Hujan menyiram gratis. Tanaman haus tidak tumbuh — jaga airnya.',
      '🌿  Cabut gulma (!) sebelum ia menghentikan pertumbuhan.',
      '📅  Tiap tanaman punya musim favorit: harga jual +50% dan tumbuh lebih cepat.',
      '🎯  Target: kumpulkan 400 koin sebelum Hari 28 berakhir.',
    ];
    ctx.font = '17px ' + FONT;
    lines.forEach((line, i) => {
      ctx.textAlign = 'left';
      ctx.fillText(line, 330, 250 + i * 34);
    });
    ctx.textAlign = 'center';
    ctx.font = '15px ' + FONT;
    ctx.fillStyle = '#d9c49a';
    ctx.fillText('Mouse + keyboard · 1-4 benih · W siram · H panen · X gulma · Spasi akhiri hari', FIELD.width / 2, 440);
    ctx.fillStyle = '#4c9a4c';
    rr(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('Mulai Berkebun', START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + 36);
    if (view.best > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = '15px ' + FONT;
      ctx.fillText(`Rekor terbaik: ${view.best} koin`, FIELD.width / 2, START_BUTTON.y + 84);
    }
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(24, 48, 28, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(390, 130, 500, 430);
    sectionTitle('Cara Bermain', 420, 168);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'left';
    const lines = [
      '1. Klik benih di Toko Benih untuk membeli',
      '    dan memilihnya (atau tombol 1-4).',
      '2. Klik bedeng kosong untuk menanam.',
      '3. Pilih Siram (W), klik tanaman sampai',
      '    airnya penuh — tanaman hanya',
      '    tumbuh bila tanahnya basah.',
      '4. Panen (H) saat tanaman berlabel',
      '    PANEN! — hasilnya jadi koin.',
      '5. Cabut gulma (X) yang bertanda (!).',
      '6. Akhiri hari (Spasi) untuk menumbuhkan',
      '    tanaman, mengganti cuaca, dan',
      '    mengganti musim tiap 7 hari.',
      '',
      'Klik di mana saja atau tekan Esc untuk menutup.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 420, 196 + i * 24));
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(24, 48, 28, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 40px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Jeda', FIELD.width / 2, 340);
    ctx.font = '18px ' + FONT;
    ctx.fillText('Tekan P atau klik untuk melanjutkan.', FIELD.width / 2, 378);
  }

  function drawOver(state, view) {
    ctx.fillStyle = 'rgba(24, 48, 28, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 44px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('🌻 Panen Raya Selesai!', FIELD.width / 2, 150);
    const stars = state.coins >= TARGET_COINS ? 3 : state.coins >= 250 ? 2 : state.coins >= 120 ? 1 : 0;
    ctx.font = '40px ' + FONT;
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), FIELD.width / 2, 210);
    ctx.font = '20px ' + FONT;
    const rows = [
      `Koin akhir: ${state.coins} 🪙  (target ${TARGET_COINS})`,
      `Total panen: ${state.totalHarvested} tanaman`,
      `Hasil penjualan: ${state.earned} 🪙`,
      `Rekor terbaik: ${Math.max(view.best, state.coins)} 🪙`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, FIELD.width / 2, 260 + i * 34));
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = '#d9c49a';
    ctx.fillText(
      stars === 3 ? 'Kebun legendaris! Semua musim takluk.' : stars === 2 ? 'Panen bagus — musim depan pasti lebih raya.' : 'Kebun yang baik butuh musim lagi. Coba lagi!',
      FIELD.width / 2, 420,
    );
    ctx.fillStyle = '#4c9a4c';
    rr(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('Main Lagi', AGAIN_BUTTON.x + AGAIN_BUTTON.w / 2, AGAIN_BUTTON.y + 36);
  }

  /** Paint the whole game for the current screen. */
  function draw(state, view) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(state, view);
    // Grass strip behind the garden.
    ctx.fillStyle = seasonOf(state.day).grass;
    ctx.fillRect(GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(GARDEN.x, GARDEN.y, GARDEN.w, 4);
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state.plots[i], i, state, view);
    // The gardener stands in front of the lowest bed, watering can in hand.
    drawGardener(state, view);
    drawParticles(state);
    drawShop(state);
    drawCalendar(state);
    drawToolbar(state);
    drawTopbar(state, view);
    drawToasts(state);
    if (view.screen === 'play') drawCursorTool(state);
    drawNight(state);
    if (view.screen === 'title') drawTitle(state, view);
    else if (view.screen === 'paused') drawPaused();
    else if (view.screen === 'over') drawOver(state, view);
    if (view.help) drawHelp();
  }

  return { draw };
}
