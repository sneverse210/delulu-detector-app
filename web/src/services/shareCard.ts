import { APP_COPY, GAME_CONFIG } from '../config/gameConfig';
import { clampScore, getBestRoast, getTitleForScore, type GameState } from '../logic/gameEngine';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

const COLORS = {
  black: '#000000',
  pink: '#fc036b',
  white: '#ffffff',
} as const;

const HEART_PIXELS: readonly string[] = [
  '.##..##.',
  '########',
  '########',
  '########',
  '.######.',
  '..####..',
  '...##...',
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) {
        return lines;
      }
      current = word;
    } else {
      lines.push(word.slice(0, 24));
      if (lines.length >= maxLines) {
        return lines;
      }
      current = '';
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines;
}

function drawPixelHeart(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  scale: number,
): void {
  HEART_PIXELS.forEach((row, rowIndex) => {
    for (let col = 0; col < row.length; col += 1) {
      if (row[col] === '#') {
        ctx.fillStyle = COLORS.pink;
        ctx.fillRect(startX + col * scale, startY + rowIndex * scale, scale, scale);
      }
    }
  });
}

export async function renderShareCardBlob(gameState: GameState): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const width = GAME_CONFIG.shareCardWidth;
  const height = GAME_CONFIG.shareCardHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.imageSmoothingEnabled = false;

  // Background
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(0, 0, width, height);

  // Outer frame with hard white offset shadow
  const pad = 36;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(pad + 8, pad + 8, cardW, cardH);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(pad, pad, cardW, cardH);
  ctx.strokeStyle = COLORS.pink;
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, cardW, cardH);

  // Header & pixel heart
  drawPixelHeart(ctx, width / 2 - 24, 68, 6);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.pink;
  ctx.font = '24px "Press Start 2P", monospace';
  ctx.fillText(APP_COPY.title, width / 2, 152);

  ctx.fillStyle = COLORS.white;
  ctx.font = '26px "VT323", monospace';
  ctx.fillText(APP_COPY.tagline, width / 2, 192);

  // Score & Tier Title
  const clamped = clampScore(gameState.score);
  const title = getTitleForScore(clamped);

  ctx.fillStyle = COLORS.pink;
  ctx.font = '56px "Press Start 2P", monospace';
  ctx.fillText(`${clamped}/${GAME_CONFIG.maxScore}`, width / 2, 286);

  ctx.fillStyle = COLORS.white;
  ctx.font = '18px "Press Start 2P", monospace';
  const titleLines = wrapCanvasText(ctx, title, cardW - 80, 2);
  titleLines.forEach((line, index) => {
    ctx.fillText(line, width / 2, 336 + index * 28);
  });

  // Segmented meter
  const meterX = pad + 40;
  const meterY = 398;
  const meterW = cardW - 80;
  const meterH = 42;
  ctx.strokeStyle = COLORS.white;
  ctx.lineWidth = 4;
  ctx.strokeRect(meterX, meterY, meterW, meterH);

  const segments = GAME_CONFIG.meterSegments;
  const filled = Math.round((clamped / GAME_CONFIG.maxScore) * segments);
  const innerPad = 6;
  const gap = 4;
  const segW = (meterW - innerPad * 2 - gap * (segments - 1)) / segments;
  for (let i = 0; i < segments; i += 1) {
    ctx.fillStyle = i < filled ? COLORS.pink : 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(
      meterX + innerPad + i * (segW + gap),
      meterY + innerPad,
      segW,
      meterH - innerPad * 2,
    );
  }

  // Best Roast Box (pink background, black text)
  const roastX = pad + 40;
  const roastY = 472;
  const roastW = cardW - 80;
  const roastH = 228;

  ctx.fillStyle = COLORS.white;
  ctx.fillRect(roastX + 6, roastY + 6, roastW, roastH);

  ctx.fillStyle = COLORS.pink;
  ctx.fillRect(roastX, roastY, roastW, roastH);
  ctx.strokeStyle = COLORS.white;
  ctx.lineWidth = 4;
  ctx.strokeRect(roastX, roastY, roastW, roastH);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.black;
  ctx.font = '14px "Press Start 2P", monospace';
  ctx.fillText('BEST ROAST', roastX + 24, roastY + 40);

  const bestRoast = getBestRoast(gameState.entries);
  const roastQuote = bestRoast ? `"${bestRoast.roast}"` : APP_COPY.safetyFallbackNote;
  ctx.font = '32px "VT323", monospace';
  const roastLines = wrapCanvasText(ctx, roastQuote, roastW - 48, 4);
  roastLines.forEach((line, index) => {
    ctx.fillText(line, roastX + 24, roastY + 86 + index * 34);
  });

  // Badges section
  const badgeY = 736;
  ctx.fillStyle = COLORS.pink;
  ctx.font = '12px "Press Start 2P", monospace';
  ctx.fillText(`BADGES UNLOCKED (${gameState.badges.length})`, roastX, badgeY);

  ctx.fillStyle = COLORS.white;
  ctx.font = '26px "VT323", monospace';
  const badgeSummary =
    gameState.badges.length > 0
      ? gameState.badges.map((badge) => `[${badge.title}]`).join('  ')
      : 'None this round';
  const badgeLines = wrapCanvasText(ctx, badgeSummary, roastW, 2);
  badgeLines.forEach((line, index) => {
    ctx.fillText(line, roastX, badgeY + 38 + index * 30);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '22px "VT323", monospace';
  ctx.fillText('delulu-detector • created on device', width / 2, height - 64);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to export share card PNG'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

function triggerPngDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}

export async function shareDiagnosisCard(gameState: GameState): Promise<ShareOutcome> {
  const blob = await renderShareCardBlob(gameState);
  const filename = 'delulu-diagnosis.png';
  const title = getTitleForScore(gameState.score);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'image/png' });
    const shareData: ShareData = {
      title: 'Delulu Detector',
      text: `My Delulu Score: ${clampScore(gameState.score)}/100 (${title})`,
      files: [file],
    };

    const canShareFiles =
      typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;

    if (canShareFiles) {
      try {
        await navigator.share(shareData);
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall through to PNG download if native share fails.
      }
    }
  }

  triggerPngDownload(blob, filename);
  return 'downloaded';
}
