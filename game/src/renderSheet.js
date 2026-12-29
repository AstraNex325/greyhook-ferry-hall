// Drawing the ferry hall and the sheet: arched windows, tide gauge,
// hanging lamps, dockers' bench, then the ice itself with its lines,
// house and stones. Bright and readable throughout — pale ice, warm
// hall wood, amber against teal.

import { PALETTE, SHEET, TEAMS, clamp } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawText(ctx, text, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawSans(ctx, text, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px 'Segoe UI', Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// The hall around the ice. Drawn first, every frame.
export function drawFerryHall(ctx, game) {
  const { width, height } = { width: 1280, height: 720 };
  // Warm plaster wall.
  ctx.fillStyle = PALETTE.hallWall;
  ctx.fillRect(0, 0, width, height);
  // Wooden floorboards below and above the sheet.
  ctx.fillStyle = '#e8cf9f';
  ctx.fillRect(0, 548, width, height - 548);
  ctx.fillRect(0, 64, width, 112);
  ctx.strokeStyle = 'rgba(146, 96, 44, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 548);
    ctx.lineTo(x - 18, height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x - 10, 176);
    ctx.stroke();
  }
  drawArchedWindows(ctx, game);
  drawHangingLamps(ctx);
  drawTideGauge(ctx, game);
  drawDockersBench(ctx, game);
  drawFerrySign(ctx);
}

function drawArchedWindows(ctx, game) {
  // Five arched ferry-terminal windows along the top wall. Fog presses
  // against the glass as the tide rises.
  const fog = game && game.ice ? game.ice.tideFog : 0.15;
  for (let i = 0; i < 5; i += 1) {
    const x = 120 + i * 185;
    const y = 76;
    const w = 104;
    const h = 88;
    ctx.fillStyle = PALETTE.hallWoodDark;
    roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 46);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#bfe3f2');
    grad.addColorStop(1, '#e8f6fb');
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, w, h, 42);
    ctx.fill();
    // Harbour water and a moored ferry silhouette outside.
    ctx.fillStyle = 'rgba(47, 111, 178, 0.55)';
    ctx.fillRect(x + 6, y + h - 24, w - 12, 18);
    ctx.fillStyle = 'rgba(33, 48, 58, 0.65)';
    ctx.fillRect(x + 22, y + h - 40, 58, 14);
    ctx.fillRect(x + 40, y + h - 52, 24, 12);
    // Fog on the glass.
    ctx.fillStyle = `rgba(255,255,255,${0.12 + fog * 0.55})`;
    roundRect(ctx, x, y, w, h, 42);
    ctx.fill();
    // Mullions.
    ctx.strokeStyle = PALETTE.hallWoodDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 4);
    ctx.lineTo(x + w / 2, y + h - 4);
    ctx.moveTo(x + 6, y + h / 2);
    ctx.lineTo(x + w - 6, y + h / 2);
    ctx.stroke();
  }
}

function drawHangingLamps(ctx) {
  for (let i = 0; i < 6; i += 1) {
    const x = 110 + i * 205;
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, 92);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, 104, 2, x, 104, 44);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, 104, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(x - 20, 104);
    ctx.lineTo(x + 20, 104);
    ctx.lineTo(x + 9, 88);
    ctx.lineTo(x - 9, 88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(x, 106, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTideGauge(ctx, game) {
  // Brass tide gauge by the ferry doors, bottom left. The needle is
  // the tide fog value: the pressure system made visible on the wall.
  const x = 56;
  const y = 586;
  const fog = game && game.ice ? game.ice.tideFog : 0.15;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, 196, 108, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawSans(ctx, 'TIDE GAUGE', x + 14, y + 20, 15, PALETTE.hallWoodDark);
  // Gauge arc.
  const cx = x + 52;
  const cy = y + 78;
  ctx.strokeStyle = '#9db8c4';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = fog > 0.55 ? PALETTE.warning : '#2f6fb2';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, Math.PI, Math.PI + fog * Math.PI);
  ctx.stroke();
  const angle = Math.PI + fog * Math.PI;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * 30, cy + Math.sin(angle) * 30);
  ctx.stroke();
  drawSans(ctx, fog > 0.55 ? 'FOG IN' : fog > 0.35 ? 'TIDE RISING' : 'LOW TIDE', x + 104, y + 52, 16, fog > 0.55 ? PALETTE.warning : PALETTE.ink);
  drawSans(ctx, 'fog softens ice', x + 104, y + 76, 15, PALETTE.mutedInk, 'left', '400');
}

function drawDockersBench(ctx, game) {
  // Benches with watching dockers and ferry passengers, bottom centre.
  const morale = game && game.ice ? game.ice.crowdMorale : 0.7;
  const benchY = 622;
  ctx.fillStyle = PALETTE.hallWood;
  roundRect(ctx, 300, benchY + 34, 560, 16, 6);
  ctx.fill();
  roundRect(ctx, 300, benchY + 66, 560, 14, 6);
  ctx.fill();
  const coats = ['#b45309', '#0f766e', '#2f6fb2', '#a16207', '#7c4a21', '#115e59', '#92400e', '#365f7d', '#b45309', '#0f766e', '#7c4a21', '#2f6fb2'];
  for (let i = 0; i < 12; i += 1) {
    const x = 330 + i * 45;
    const bob = morale > 0.6 && i % 3 === 0 ? -3 : 0;
    // Coat.
    ctx.fillStyle = coats[i];
    roundRect(ctx, x - 13, benchY + bob, 26, 40, 9);
    ctx.fill();
    // Head with flat cap or headscarf.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(x, benchY - 10 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 ? '#334155' : '#92400e';
    ctx.beginPath();
    ctx.arc(x, benchY - 14 + bob, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 12, benchY - 15 + bob, 24, 4);
  }
  drawSans(ctx, 'dockers & ferry passengers', 580, benchY + 84, 15, PALETTE.mutedInk, 'center', '400');
}

function drawFerrySign(ctx) {
  ctx.fillStyle = '#134e4a';
  roundRect(ctx, 1036, 84, 208, 58, 8);
  ctx.fill();
  drawText(ctx, 'GREYHOOK', 1140, 104, 22, '#fde68a', 'center');
  drawSans(ctx, 'FERRY TERMINAL · EST. 1911', 1140, 128, 13, '#ccfbf1', 'center', '600');
}

// The ice sheet itself.
export function drawSheet(ctx, game) {
  const s = SHEET;
  // Wooden surround / boards.
  ctx.fillStyle = PALETTE.hallWoodDark;
  roundRect(ctx, s.left - 14, s.top - 14, s.right - s.left + 28, s.bottom - s.top + 28, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.hallWood;
  roundRect(ctx, s.left - 8, s.top - 8, s.right - s.left + 16, s.bottom - s.top + 16, 10);
  ctx.fill();
  // Ice.
  const grad = ctx.createLinearGradient(s.left, s.top, s.right, s.bottom);
  grad.addColorStop(0, '#f2fafd');
  grad.addColorStop(0.55, PALETTE.ice);
  grad.addColorStop(1, PALETTE.iceShade);
  ctx.fillStyle = grad;
  ctx.fillRect(s.left, s.top, s.right - s.left, s.bottom - s.top);
  drawPebbleTexture(ctx, game);
  drawSheetLines(ctx);
  drawHouse(ctx);
  drawHack(ctx);
}

function drawPebbleTexture(ctx, game) {
  // Deterministic speckle so the ice has grain without flickering.
  // Frost whitens and thickens the speckle as it grows.
  const frost = game && game.ice ? game.ice.frost : 0.1;
  ctx.fillStyle = `rgba(255,255,255,${0.35 + frost * 0.45})`;
  let seed = 987654321;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = 260 + Math.floor(frost * 260);
  for (let i = 0; i < count; i += 1) {
    const x = SHEET.left + rand() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rand() * (SHEET.bottom - SHEET.top);
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Skate and brush scuffs along the centre.
  ctx.strokeStyle = 'rgba(127, 179, 200, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = SHEET.centreY - 66 + i * 22;
    ctx.beginPath();
    ctx.moveTo(SHEET.left + 40, y);
    ctx.bezierCurveTo(380, y - 12, 640, y + 12, SHEET.right - 60, y - 6);
    ctx.stroke();
  }
}

function drawSheetLines(ctx) {
  const s = SHEET;
  // Sidelines.
  ctx.strokeStyle = PALETTE.iceLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(s.left + 2, s.top + 2, s.right - s.left - 4, s.bottom - s.top - 4);
  // Centre line.
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.left, s.centreY);
  ctx.lineTo(s.right, s.centreY);
  ctx.stroke();
  // Hog lines (red) and tee / back lines (blue).
  const vertical = (x, color, width, label) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, s.top);
    ctx.lineTo(x, s.bottom);
    ctx.stroke();
    if (label) drawSans(ctx, label, x, s.top - 24, 14, color, 'center');
  };
  vertical(s.nearHogX, PALETTE.hogLine, 7, 'HOG');
  vertical(s.farHogX, PALETTE.hogLine, 7, 'HOG LINE');
  vertical(s.teeLineX, 'rgba(37,99,235,0.65)', 3, 'TEE');
  vertical(s.backLineX, 'rgba(37,99,235,0.8)', 4, 'BACK');
  // Hack marks.
  drawSans(ctx, 'HACK', s.hackX, s.top - 24, 14, PALETTE.mutedInk, 'center');
}

export function drawHouse(ctx) {
  const { houseX: x, houseY: y } = SHEET;
  const rings = [
    [SHEET.houseRadius, PALETTE.houseBlue],
    [SHEET.eightFootRadius, PALETTE.houseWhite],
    [SHEET.fourFootRadius, PALETTE.houseRed],
    [SHEET.buttonRadius, PALETTE.houseWhite],
  ];
  for (const [radius, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(33,48,58,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Tee line cross through the house, redrawn over the rings.
  ctx.strokeStyle = 'rgba(37,99,235,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - SHEET.houseRadius, y);
  ctx.lineTo(x + SHEET.houseRadius, y);
  ctx.moveTo(x, y - SHEET.houseRadius);
  ctx.lineTo(x, y + SHEET.houseRadius);
  ctx.stroke();
  drawSans(ctx, 'HOUSE', x, y + SHEET.houseRadius + 26, 15, PALETTE.mutedInk, 'center');
}

function drawHack(ctx) {
  const x = SHEET.hackX;
  const y = SHEET.centreY;
  ctx.fillStyle = '#475569';
  roundRect(ctx, x - 26, y - 30, 12, 60, 4);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  roundRect(ctx, x - 26, y - 30, 12, 12, 4);
  ctx.fill();
  roundRect(ctx, x - 26, y + 18, 12, 12, 4);
  ctx.fill();
}

// Pale swept streaks where Mags and Tobin have brushed.
export function drawBrushTrail(ctx, crew) {
  if (!crew) return;
  for (const mark of crew.brushTrail) {
    const fade = clamp(1 - mark.age / 26, 0, 1);
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.fillStyle = `rgba(255,255,255,${0.5 * mark.strength * fade})`;
    roundRect(ctx, -16, -7, 32, 14, 7);
    ctx.fill();
    ctx.strokeStyle = `rgba(125, 211, 252,${0.55 * mark.strength * fade})`;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-13, i * 3);
      ctx.lineTo(13, i * 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// One granite stone with its coloured handle. counting stones get a
// bright ring so the score can be read at a glance.
export function drawStone(ctx, stone, options = {}) {
  const team = TEAMS[stone.team];
  const r = stone.radius;
  // Shadow.
  ctx.fillStyle = 'rgba(33,48,58,0.25)';
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  // Granite body.
  const grad = ctx.createRadialGradient(stone.x - 5, stone.y - 6, 3, stone.x, stone.y, r + 2);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.65, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured top and handle.
  ctx.fillStyle = team.stone;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.stoneDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.stoneLight;
  ctx.beginPath();
  ctx.arc(stone.x - 3, stone.y - 4, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  const handleAngle = stone.spinAngle || 0;
  ctx.strokeStyle = team.stoneDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stone.x - Math.cos(handleAngle) * r * 0.5, stone.y - Math.sin(handleAngle) * r * 0.5);
  ctx.lineTo(stone.x + Math.cos(handleAngle) * r * 0.5, stone.y + Math.sin(handleAngle) * r * 0.5);
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (options.counting) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (options.active) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawStones(ctx, game) {
  const countingIds = new Set((game.countingStones || []).map((s) => s.id));
  for (const stone of game.stones) {
    if (!stone.inPlay) continue;
    drawStone(ctx, stone, {
      counting: countingIds.has(stone.id),
      active: game.activeStone === stone,
    });
  }
}

// The two sweepers themselves, brushes down ahead of a moving stone.
export function drawSweepers(ctx, game) {
  const stone = game.activeStone;
  if (!stone || !stone.moving || !game.crew || game.crew.sweepPower < 0.08) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;
  const names = ['Mags', 'Tobin'];
  for (let i = 0; i < 2; i += 1) {
    const side = i === 0 ? -1 : 1;
    const brushX = stone.x + dirX * 34 - dirY * side * 16;
    const brushY = stone.y + dirY * 34 + dirX * side * 16;
    const bodyX = brushX - dirX * 26 - dirY * side * 8;
    const bodyY = brushY - dirY * 26 + dirX * side * 8;
    // Brush head with bristles.
    ctx.save();
    ctx.translate(brushX, brushY);
    ctx.rotate(Math.atan2(dirY, dirX));
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, -6, -15, 12, 30, 4);
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    for (let b = -12; b <= 12; b += 4) {
      ctx.beginPath();
      ctx.moveTo(6, b);
      ctx.lineTo(13, b);
      ctx.stroke();
    }
    ctx.restore();
    // Handle to the sweeper.
    ctx.strokeStyle = PALETTE.hallWoodDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(brushX, brushY);
    ctx.lineTo(bodyX, bodyY);
    ctx.stroke();
    // Sweeper figure, top-down: coat, cap, name.
    ctx.fillStyle = i === 0 ? '#b45309' : '#92400e';
    ctx.beginPath();
    ctx.arc(bodyX, bodyY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(bodyX, bodyY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(bodyX, bodyY - 2, 7, Math.PI, Math.PI * 2);
    ctx.fill();
    drawSans(ctx, names[i], bodyX, bodyY - 24, 14, PALETTE.ink, 'center');
  }
}

// Aim line plus predicted curl arc, from the hack to the house.
export function drawAimPreview(ctx, game) {
  if (!game.previewPoints || game.previewPoints.length < 2) return;
  const points = game.previewPoints;
  // Straight aim line (where the stone starts out).
  const angle = game.aimAngle || 0;
  ctx.strokeStyle = 'rgba(33,48,58,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.moveTo(SHEET.hackX, SHEET.centreY);
  ctx.lineTo(SHEET.hackX + Math.cos(angle) * 640, SHEET.centreY + Math.sin(angle) * 640);
  ctx.stroke();
  ctx.setLineDash([]);
  // Predicted curl arc.
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Predicted rest marker.
  const rest = points[points.length - 1];
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rest.x, rest.y, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rest.x - 10, rest.y);
  ctx.lineTo(rest.x + 10, rest.y);
  ctx.moveTo(rest.x, rest.y - 10);
  ctx.lineTo(rest.x, rest.y + 10);
  ctx.stroke();
  drawSans(ctx, 'predicted rest', rest.x, rest.y - 30, 15, '#b91c1c', 'center');
}

// Power meter with the shot call's suggested weight band marked.
export function drawPowerMeter(ctx, game) {
  const x = 56;
  const y = 566;
  const w = 196;
  const h = 20;
  // (The tide gauge panel sits below-left; the meter rides above it
  // only while aiming, so move it beside the hack instead.)
  const meterX = 56;
  const meterY = 118;
  void x; void y; void w; void h;
  ctx.fillStyle = 'rgba(255,250,240,0.95)';
  roundRect(ctx, meterX - 8, meterY - 30, 232, 76, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawSans(ctx, `WEIGHT ${Math.round(game.power)}%`, meterX, meterY - 14, 16, PALETTE.ink);
  // Track.
  ctx.fillStyle = '#e2e8f0';
  roundRect(ctx, meterX, meterY, 216, 18, 8);
  ctx.fill();
  // Suggested band for the called shot.
  const band = game.shotCallBand || [38, 52];
  ctx.fillStyle = 'rgba(21, 128, 61, 0.45)';
  ctx.fillRect(meterX + (band[0] / 100) * 216, meterY, ((band[1] - band[0]) / 100) * 216, 18);
  // Fill.
  const grad = ctx.createLinearGradient(meterX, 0, meterX + 216, 0);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.55, '#f59e0b');
  grad.addColorStop(1, '#dc2626');
  ctx.fillStyle = grad;
  const fillW = (clamp(game.power, 0, 100) / 100) * 216;
  if (fillW > 4) {
    roundRect(ctx, meterX, meterY, fillW, 18, 8);
    ctx.fill();
  }
  drawSans(ctx, `call band ${band[0]}–${band[1]}%`, meterX, meterY + 34, 14, PALETTE.mutedInk);
}
