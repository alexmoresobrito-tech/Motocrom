import type { MotoCard, MotoRarity } from '../types/moto';
import {
  formatPower,
  formatTopSpeed,
  loadPreferences,
  type UnitSystem,
} from './preferences';

const RARITY_PALETTE: Record<
  MotoRarity,
  { start: string; mid: string; end: string; text: string; bg: string }
> = {
  Común: {
    start: '#94A3B8',
    mid: '#64748B',
    end: '#475569',
    text: '#CBD5E1',
    bg: '#12131A',
  },
  Rara: {
    start: '#38BDF8',
    mid: '#2563EB',
    end: '#4F46E5',
    text: '#38BDF8',
    bg: '#0F1420',
  },
  Épica: {
    start: '#E879F9',
    mid: '#9333EA',
    end: '#7C3AED',
    text: '#C084FC',
    bg: '#151022',
  },
  Legendaria: {
    start: '#FDE047',
    mid: '#F59E0B',
    end: '#EA580C',
    text: '#FDE047',
    bg: '#18140B',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la foto de la moto.'));
    img.src = src;
  });
}

export async function renderMotoCardPng(
  card: MotoCard,
  unitSystem: UnitSystem = loadPreferences().unitSystem
): Promise<Blob> {
  const width = 1080;
  const height = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo de imagen.');
  }

  const palette = RARITY_PALETTE[card.rarity] ?? RARITY_PALETTE.Común;

  // Outer canvas background
  ctx.fillStyle = '#09090D';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(
    width / 2,
    height * 0.38,
    80,
    width / 2,
    height * 0.45,
    620
  );
  glow.addColorStop(0, `${palette.start}38`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Card Outer Frame
  const pad = 64;
  const cardX = pad;
  const cardY = 72;
  const cardW = width - pad * 2;
  const cardH = height - 180;
  const borderWidth = 10;

  const frameGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  frameGrad.addColorStop(0, palette.start);
  frameGrad.addColorStop(0.5, palette.mid);
  frameGrad.addColorStop(1, palette.end);

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.fillStyle = frameGrad;
  ctx.fill();

  // Inner Card Surface
  const innerX = cardX + borderWidth;
  const innerY = cardY + borderWidth;
  const innerW = cardW - borderWidth * 2;
  const innerH = cardH - borderWidth * 2;

  drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 38);
  ctx.fillStyle = palette.bg;
  ctx.fill();

  // Clip inside card
  ctx.save();
  drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 38);
  ctx.clip();

  // Top Header Strip
  const headerH = 92;
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.fillRect(innerX, innerY, innerW, headerH);

  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, innerY + headerH);
  ctx.lineTo(innerX + innerW, innerY + headerH);
  ctx.stroke();

  const serialText = `#${String(card.serialNumber).padStart(3, '0')}`;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`${serialText}  ·  ${card.category}`, innerX + 38, innerY + headerH / 2);

  ctx.fillStyle = palette.text;
  ctx.font = '800 30px "Outfit", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(card.rarity.toUpperCase(), innerX + innerW - 38, innerY + headerH / 2);

  // Photo Area
  const photoY = innerY + headerH;
  const photoH = 770;
  try {
    const img = await loadImage(card.imageDataUrl);
    const imgRatio = img.width / img.height;
    const boxRatio = innerW / photoH;

    let drawW = innerW;
    let drawH = photoH;
    let offsetX = innerX;
    let offsetY = photoY;

    if (imgRatio > boxRatio) {
      drawH = photoH;
      drawW = photoH * imgRatio;
      offsetX = innerX - (drawW - innerW) / 2;
    } else {
      drawW = innerW;
      drawH = innerW / imgRatio;
      offsetY = photoY - (drawH - photoH) / 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, photoY, innerW, photoH);
    ctx.clip();
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  } catch {
    ctx.fillStyle = '#14141F';
    ctx.fillRect(innerX, photoY, innerW, photoH);
  }

  // Photo Scrim Gradient
  const scrim = ctx.createLinearGradient(0, photoY + photoH - 260, 0, photoY + photoH);
  scrim.addColorStop(0, 'rgba(9,9,13,0)');
  scrim.addColorStop(0.55, 'rgba(9,9,13,0.65)');
  scrim.addColorStop(1, palette.bg);
  ctx.fillStyle = scrim;
  ctx.fillRect(innerX, photoY + photoH - 260, innerW, 260);

  // Brand + Year + Model over scrim
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${card.brand}  ·  ${card.year}`, innerX + 38, photoY + photoH - 102);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px "Outfit", sans-serif';
  const maxTitleWidth = innerW - 76;
  let modelTitle = card.model;
  while (ctx.measureText(modelTitle).width > maxTitleWidth && modelTitle.length > 4) {
    modelTitle = `${modelTitle.slice(0, -2)}…`;
  }
  ctx.fillText(modelTitle, innerX + 38, photoY + photoH - 44);

  // Bottom Stats Section
  const statsY = photoY + photoH;
  const statsH = innerH - headerH - photoH;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(innerX, statsY, innerW, statsH);

  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(innerX, statsY);
  ctx.lineTo(innerX + innerW, statsY);
  ctx.stroke();

  const colW = innerW / 3;
  const stats = [
    {
      label: 'CILINDRADA',
      value: card.displacementCc > 0 ? `${card.displacementCc} cc` : 'Eléctrica',
      color: '#FFFFFF',
    },
    {
      label: 'POTENCIA',
      value: formatPower(card.horsepowerHp, unitSystem),
      color: '#FF4D6A',
    },
    {
      label: 'VEL. MÁX',
      value: formatTopSpeed(card.topSpeedKmh, unitSystem),
      color: '#C084FC',
    },
  ];

  stats.forEach((stat, idx) => {
    const cx = innerX + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.moveTo(innerX + colW * idx, statsY + 34);
      ctx.lineTo(innerX + colW * idx, statsY + 146);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(stat.label, cx, statsY + 62);

    ctx.fillStyle = stat.color;
    ctx.font = '700 36px "JetBrains Mono", monospace';
    ctx.fillText(stat.value, cx, statsY + 114);
  });

  // Extra Engine / Weight Row inside card bottom
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(innerX + 36, statsY + 172);
  ctx.lineTo(innerX + innerW - 36, statsY + 172);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  const specLine = `${card.engineConfig}  ·  ${card.weightKg} kg  ·  ${card.estimatedPriceEur}`;
  ctx.fillText(specLine, innerX + innerW / 2, statsY + 230);

  ctx.restore();

  // Footer Watermark outside card frame
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '700 30px "Outfit", sans-serif';
  ctx.fillText('MotoCromo  ·  Colecciona Motos Reales', width / 2, height - 48);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen PNG.'));
      },
      'image/png',
      0.95
    );
  });
}

export async function shareMotoCard(
  card: MotoCard,
  unitSystem: UnitSystem = loadPreferences().unitSystem
): Promise<'shared' | 'downloaded'> {
  const blob = await renderMotoCardPng(card, unitSystem);
  const safeSlug = `${card.brand}-${card.model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `motocromo-${safeSlug || 'cromo'}.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  const shareData: ShareData = {
    title: `MotoCromo: ${card.brand} ${card.model}`,
    text: `¡Mira mi cromo ${card.rarity} de la ${card.brand} ${card.model} (${formatPower(card.horsepowerHp, unitSystem)}) en MotoCromo!`,
    files: [file],
  };

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share(shareData);
      return 'shared';
    } catch (err: unknown) {
      // If user explicitly cancelled the native share sheet, rethrow with marker or handle gracefully
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      // Fall through to PNG download if share fails
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
