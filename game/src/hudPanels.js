// HUD panels: score and hammer across the top, shot call, ice panel,
// sweeper stamina, scoreboard by ends and the shot recorder down the
// right-hand side, plus title, help, ice-care and match-end overlays.

import { ICE_CARE_CHOICES, PALETTE, SHOT_CALLS, TEAMS, clamp } from './config.js';
import { drawSans, drawText, roundRect } from './renderSheet.js';

const PANEL_X = 990;
const PANEL_W = 274;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,250,240,0.96)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, value, color, label, valueText) {
  drawSans(ctx, label, x, y, 15, PALETTE.ink);
  const barX = x + 92;
  const barW = w - 92 - 44;
  ctx.fillStyle = '#e7ddc8';
  roundRect(ctx, barX, y - 8, barW, 16, 7);
  ctx.fill();
  ctx.fillStyle = color;
  const fill = clamp(value, 0, 1) * barW;
  if (fill > 3) {
    roundRect(ctx, barX, y - 8, fill, 16, 7);
    ctx.fill();
  }
  drawSans(ctx, valueText, x + w - 2, y, 15, PALETTE.mutedInk, 'right');
}

function stonePips(ctx, x, y, remaining, total, teamId) {
  for (let i = 0; i < total; i += 1) {
    const cx = x + i * 26;
    ctx.beginPath();
    ctx.arc(cx, y, 10, 0, Math.PI * 2);
    if (i < remaining) {
      ctx.fillStyle = TEAMS[teamId].stone;
      ctx.fill();
      ctx.strokeStyle = TEAMS[teamId].stoneDark;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// Top bar: END, HAMMER, SCORE and stones remaining — always visible, so every
// screenshot proves the end, the hammer and the score at a glance.
export function drawTopHud(ctx, game) {
  const match = game.match;
  ctx.fillStyle = '#134e4a';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 64, 1280, 4);
  drawText(ctx, 'GREYHOOK FERRY HALL', 22, 32, 25, '#fde68a');
  drawSans(ctx, `END ${match.end}/${match.endsTotal}`, 356, 32, 24, '#ffffff');
  // Hammer indicator with a little hammer glyph.
  const hammerTeam = TEAMS[match.hammer];
  ctx.fillStyle = hammerTeam.stone;
  roundRect(ctx, 500, 12, 238, 40, 9);
  ctx.fill();
  drawSans(ctx, match.hammerLabel(), 619, 33, 19, '#ffffff', 'center');
  drawSans(
    ctx,
    `SCORE  DOCK ${match.scores.dockers} — ${match.scores.harbour} HARB`,
    752,
    32,
    19,
    '#ffffff',
  );
  // Stones remaining pips for both teams.
  stonePips(ctx, 1112, 20, match.stonesRemaining('dockers'), match.stonesPerTeam, 'dockers');
  stonePips(ctx, 1112, 46, match.stonesRemaining('harbour'), match.stonesPerTeam, 'harbour');
  drawSans(ctx, 'amber', 1096, 20, 14, '#fde68a', 'right');
  drawSans(ctx, 'teal', 1096, 46, 14, '#99f6e4', 'right');
}

export function drawShotCallPanel(ctx, game, y) {
  panel(ctx, PANEL_X, y, PANEL_W, 118);
  drawSans(ctx, 'SHOT CALL  (keys 1–4)', PANEL_X + 14, y + 20, 16, PALETTE.hallWoodDark);
  SHOT_CALLS.forEach((call, index) => {
    const rowY = y + 45 + index * 19;
    const selected = game.shotCall === call.id;
    if (selected) {
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, PANEL_X + 8, rowY - 10, PANEL_W - 16, 21, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawSans(ctx, `${call.key}  ${call.label}`, PANEL_X + 16, rowY, 16, selected ? PALETTE.ink : PALETTE.mutedInk);
    drawSans(ctx, `${call.weightBand[0]}–${call.weightBand[1]}%`, PANEL_X + PANEL_W - 16, rowY, 15, PALETTE.mutedInk, 'right');
  });
  return y + 118;
}

export function drawIcePanel(ctx, game, y) {
  const ice = game.ice;
  panel(ctx, PANEL_X, y, PANEL_W, 132);
  drawSans(ctx, 'ICE — TIDE & FOG', PANEL_X + 14, y + 20, 16, PALETTE.hallWoodDark);
  bar(ctx, PANEL_X + 14, y + 43, PANEL_W - 28, ice.pebble, '#38bdf8', 'Pebble', `${Math.round(ice.pebble * 100)}%`);
  bar(ctx, PANEL_X + 14, y + 67, PANEL_W - 28, ice.frost, '#93c5fd', 'Frost', `${Math.round(ice.frost * 100)}%`);
  bar(ctx, PANEL_X + 14, y + 91, PANEL_W - 28, ice.tideFog, ice.tideFog > 0.55 ? PALETTE.warning : '#64748b', 'Tide fog', `${Math.round(ice.tideFog * 100)}%`);
  drawSans(ctx, `Sheet: ${ice.sheetDescription()}`, PANEL_X + 14, y + 116, 15, PALETTE.ink);
  return y + 132;
}

export function drawStaminaPanel(ctx, game, y) {
  const crew = game.crew;
  panel(ctx, PANEL_X, y, PANEL_W, 92);
  drawSans(ctx, 'SWEEPERS — hold S / mouse', PANEL_X + 14, y + 20, 16, PALETTE.hallWoodDark);
  crew.sweepers.forEach((sweeper, index) => {
    const rowY = y + 45 + index * 26;
    const color = sweeper.stamina > 0.45 ? PALETTE.good : sweeper.stamina > 0.22 ? PALETTE.amber : PALETTE.warning;
    bar(ctx, PANEL_X + 14, rowY, PANEL_W - 28, sweeper.stamina, color, sweeper.name, `${Math.round(sweeper.stamina * 100)}%`);
  });
  return y + 92;
}

export function drawScoreboard(ctx, game, y) {
  const match = game.match;
  panel(ctx, PANEL_X, y, PANEL_W, 96);
  drawSans(ctx, 'SCOREBOARD BY ENDS', PANEL_X + 14, y + 20, 16, PALETTE.hallWoodDark);
  const colX = (endIndex) => PANEL_X + 106 + endIndex * 23;
  for (let end = 1; end <= match.endsTotal; end += 1) {
    drawSans(ctx, `${end}`, colX(end - 1), y + 42, 15, PALETTE.mutedInk, 'center');
  }
  drawSans(ctx, 'TOT', PANEL_X + PANEL_W - 24, y + 42, 15, PALETTE.mutedInk, 'center');
  const rows = [
    ['dockers', y + 64],
    ['harbour', y + 85],
  ];
  for (const [teamId, rowY] of rows) {
    ctx.fillStyle = TEAMS[teamId].stone;
    ctx.beginPath();
    ctx.arc(PANEL_X + 24, rowY, 8, 0, Math.PI * 2);
    ctx.fill();
    drawSans(ctx, TEAMS[teamId].shortName, PANEL_X + 38, rowY, 15, PALETTE.ink);
    for (let end = 0; end < match.endsTotal; end += 1) {
      const entry = match.endScores[end];
      const text = entry ? `${entry[teamId]}` : '·';
      const isCurrent = end === match.end - 1 && !entry;
      drawSans(ctx, text, colX(end), rowY, 16, isCurrent ? PALETTE.warning : PALETTE.ink, 'center');
    }
    drawSans(ctx, `${match.scores[teamId]}`, PANEL_X + PANEL_W - 24, rowY, 17, PALETTE.ink, 'center');
  }
  return y + 96;
}

export function drawRecorderPanel(ctx, game, y) {
  const height = 720 - y - 12;
  panel(ctx, PANEL_X, y, PANEL_W, height);
  drawSans(ctx, 'SHOT RECORDER', PANEL_X + 14, y + 20, 16, PALETTE.hallWoodDark);
  const lines = game.recorder.recent(5);
  lines.forEach((entry, index) => {
    const rowY = y + 47 + index * 23;
    if (rowY > y + height - 12) return;
    const dotColor = entry.teamId ? TEAMS[entry.teamId].stone : '#cbd5e1';
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(PANEL_X + 20, rowY, 6, 0, Math.PI * 2);
    ctx.fill();
    const text = entry.text.length > 30 ? `${entry.text.slice(0, 29)}…` : entry.text;
    drawSans(ctx, text, PANEL_X + 34, rowY, 14.5, PALETTE.ink, 'left', '500');
  });
  return y + height;
}

export function drawSidePanels(ctx, game) {
  let y = 76;
  y = drawShotCallPanel(ctx, game, y) + 8;
  y = drawIcePanel(ctx, game, y) + 8;
  y = drawStaminaPanel(ctx, game, y) + 8;
  y = drawScoreboard(ctx, game, y) + 8;
  drawRecorderPanel(ctx, game, y);
}

// Message line under the sheet: whose turn, what Vale called, results.
export function drawMessageBar(ctx, game) {
  if (!game.message) return;
  ctx.fillStyle = 'rgba(19, 78, 74, 0.94)';
  roundRect(ctx, 276, 560, 690, 40, 10);
  ctx.fill();
  drawSans(ctx, game.message, 621, 581, 18, '#ffffff', 'center');
}

export function drawWarningBanner(ctx, game) {
  const warning = game.warning || (game.ice ? game.ice.tideFogWarning() : '');
  if (!warning) return;
  ctx.fillStyle = 'rgba(185, 28, 28, 0.95)';
  roundRect(ctx, 300, 122, 640, 40, 10);
  ctx.fill();
  drawSans(ctx, `! ${warning}`, 620, 143, 20, '#ffffff', 'center');
}

// Title banner for the cover / title state. The sheet, house and
// stones stay visible underneath.
export function drawTitleBanner(ctx, game) {
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
  roundRect(ctx, 120, 82, 840, 118, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hallWoodDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawText(ctx, 'GREYHOOK FERRY HALL', 540, 122, 48, '#134e4a', 'center');
  drawSans(
    ctx,
    'Skip the night-shift dockers — tide fog softens the ice, throw weight before the sheet goes slow.',
    540,
    162,
    15.5,
    PALETTE.ink,
    'center',
    '500',
  );
  if (game.phase === 'title') {
    drawSans(ctx, 'Click or press Enter to start · H for help', 540, 188, 16, PALETTE.hallWoodDark, 'center');
  }
}

export function drawIceCareCards(ctx, game) {
  drawSans(ctx, 'BETWEEN ENDS — CHOOSE ICE CARE  (keys 1 / 2 / 3)', 509, 566, 19, PALETTE.ink, 'center');
  ICE_CARE_CHOICES.forEach((choice, index) => {
    const x = 66 + index * 300;
    const y = 586;
    const w = 284;
    const h = 112;
    ctx.fillStyle = 'rgba(255,250,240,0.97)';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = index === 0 ? PALETTE.amber : index === 1 ? '#38bdf8' : PALETTE.teal;
    ctx.lineWidth = 4;
    ctx.stroke();
    drawSans(ctx, `${choice.key}  ${choice.label}`, x + 18, y + 26, 21, PALETTE.ink);
    drawSans(ctx, choice.blurb, x + 18, y + 56, 15.5, PALETTE.mutedInk, 'left', '500');
    drawSans(ctx, choice.blurb2, x + 18, y + 80, 15.5, PALETTE.mutedInk, 'left', '500');
  });
  if (game.lastEndSummary) {
    drawSans(ctx, game.lastEndSummary, 509, 540, 16, PALETTE.hallWoodDark, 'center');
  }
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(33,48,58,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 96, 700, 528);
  drawText(ctx, 'HOW TO SKIP AT GREYHOOK', 640, 138, 34, '#134e4a', 'center');
  const lines = [
    'You skip the amber dockers against Harbourmaster Vale (teal).',
    '6 ends · 4 stones each per end · hammer to whoever did not score.',
    '',
    'Mouse — aim. The red dashed arc predicts the curl.',
    'Keys 1–4 — shot call: Draw / Guard / Takeout / Freeze.',
    'Q / E (or A / D) — curl handle: in-turn / out-turn.',
    'Hold Space or mouse — charge weight. Release to deliver.',
    'Hold S or mouse while your stone slides — Mags & Tobin sweep.',
    'Sweeping runs the stone farther and holds it straighter,',
    'but drains their stamina. Watch the bars on the right.',
    '',
    'The tide is the opponent too: harbour fog softens the pebble',
    'and lays frost, so the sheet slows and curl grows every end.',
    'Between ends choose ice care: scrape, re-pebble, or rest.',
    '',
    'Hog line: stop short of the far hog line untouched and the',
    'stone is removed. Past the back line or out the side: gone.',
    'P pause · R restart · M mute · H close help',
  ];
  lines.forEach((line, index) => {
    drawSans(ctx, line, 640, 182 + index * 25, 17, PALETTE.ink, 'center', '500');
  });
}

export function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(33,48,58,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 180, 680, 320);
  drawText(ctx, 'FULL TIME AT THE FERRY HALL', 640, 232, 36, '#134e4a', 'center');
  drawSans(ctx, game.match.winnerLabel(), 640, 288, 24, PALETTE.ink, 'center');
  drawSans(
    ctx,
    `Final score — DOCKERS ${game.match.scores.dockers} · ${game.match.scores.harbour} HARBOUR`,
    640,
    334,
    21,
    PALETTE.mutedInk,
    'center',
  );
  drawSans(ctx, 'The tide takes the sheet back until tomorrow night.', 640, 380, 17, PALETTE.mutedInk, 'center', '500');
  drawSans(ctx, 'Press R or click to play another match', 640, 440, 19, PALETTE.hallWoodDark, 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(33,48,58,0.4)';
  ctx.fillRect(0, 0, 1280, 720);
  drawText(ctx, 'PAUSED', 640, 340, 54, '#ffffff', 'center');
  drawSans(ctx, 'Press P to resume', 640, 392, 20, '#ffffff', 'center');
}

export function drawTurnPrompt(ctx, game) {
  if (game.phase !== 'aim') return;
  const handleWord = game.handle >= 0 ? 'IN-TURN (curls down)' : 'OUT-TURN (curls up)';
  ctx.fillStyle = 'rgba(255,250,240,0.94)';
  roundRect(ctx, 300, 122, 640, 40, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawSans(
    ctx,
    `Your stone — aim with mouse · ${handleWord} · hold Space for weight`,
    620,
    143,
    17,
    PALETTE.ink,
    'center',
  );
}
