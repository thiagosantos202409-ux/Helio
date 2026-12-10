import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 60;

export interface VideoTelemetrySlot {
  slotIndex: number;
  title: string;
  seasonName: string;
  dateLabel: string;
  localCivilTimeFormatted: string;
  solarAltitudeDeg: number;
}

export interface VideoTelemetrySnapshot {
  mode?: 'single' | 'comparison4';
  centerUtcTimeFormatted?: string;
  utcFullFormatted?: string;
  cameraLabel?: string;
  photoBadgeLabel?: string;
  includeOverlay?: boolean;
  localCivilTimeFormatted: string;
  dateLabel: string;
  solarAltitudeDeg: number;
  seasonName?: string;
  slots?: VideoTelemetrySlot[];
  locationLabel?: string;
}

export interface VideoRecorderController {
  stop: () => Promise<void>;
  getStats: () => {
    framesEncoded: number;
    format: 'mp4' | 'webm';
    resolution: string;
    fps: number;
  };
}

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
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getSeasonStyle(seasonName: string): { emoji: string; color: string; border: string } {
  if (seasonName.includes('Verão')) {
    return { emoji: '☀️', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.85)' };
  }
  if (seasonName.includes('Primavera')) {
    return { emoji: '🌱', color: '#10b981', border: 'rgba(16, 185, 129, 0.85)' };
  }
  if (seasonName.includes('Outono')) {
    return { emoji: '🍂', color: '#f97316', border: 'rgba(249, 115, 22, 0.85)' };
  }
  if (seasonName.includes('Inverno')) {
    return { emoji: '❄️', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.85)' };
  }
  return { emoji: '⚖️', color: '#c084fc', border: 'rgba(192, 132, 252, 0.85)' };
}

export function compositeFrame(
  ctx: CanvasRenderingContext2D,
  webglCanvas: HTMLCanvasElement,
  telemetry: VideoTelemetrySnapshot
) {
  // Fill 16:9 black canvas
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  // Draw WebGL 3D scene covering 1920x1080 (preserving 16:9 fit)
  const srcW = webglCanvas.width || VIDEO_WIDTH;
  const srcH = webglCanvas.height || VIDEO_HEIGHT;
  const srcAspect = srcW / srcH;
  const dstAspect = VIDEO_WIDTH / VIDEO_HEIGHT;

  let drawW = VIDEO_WIDTH;
  let drawH = VIDEO_HEIGHT;
  let drawX = 0;
  let drawY = 0;

  if (Math.abs(srcAspect - dstAspect) > 0.01) {
    if (srcAspect > dstAspect) {
      drawW = VIDEO_WIDTH;
      drawH = Math.round(VIDEO_WIDTH / srcAspect);
      drawY = Math.round((VIDEO_HEIGHT - drawH) / 2);
    } else {
      drawH = VIDEO_HEIGHT;
      drawW = Math.round(VIDEO_HEIGHT * srcAspect);
      drawX = Math.round((VIDEO_WIDTH - drawW) / 2);
    }
  }

  ctx.drawImage(webglCanvas, drawX, drawY, drawW, drawH);

  if (telemetry.includeOverlay === false) {
    return;
  }

  // Check if comparison 4-slot mode is active (48% escala cada + Relógio 10% no meio)
  if (telemetry.mode === 'comparison4' && telemetry.slots && telemetry.slots.length === 4) {
    const qW = Math.round(VIDEO_WIDTH * 0.48);
    const qH = Math.round(VIDEO_HEIGHT * 0.48);
    const padX = Math.max(2, Math.floor((VIDEO_WIDTH - 2 * qW) * 0.2));
    const padY = Math.max(2, Math.floor((VIDEO_HEIGHT - 2 * qH) * 0.2));

    const quadCoords = [
      { x: padX, y: padY, w: qW, h: qH },
      { x: VIDEO_WIDTH - padX - qW, y: padY, w: qW, h: qH },
      { x: padX, y: VIDEO_HEIGHT - padY - qH, w: qW, h: qH },
      { x: VIDEO_WIDTH - padX - qW, y: VIDEO_HEIGHT - padY - qH, w: qW, h: qH },
    ];

    for (let i = 0; i < 4; i++) {
      const slot = telemetry.slots[i];
      const q = quadCoords[i];
      const style = getSeasonStyle(slot.seasonName);

      // Moldura fina ao redor de cada vídeo de 48%
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(q.x, q.y, q.w, q.h);
      ctx.restore();

      // Canto Superior Esquerdo: Estação do Ano em vigor no momento
      ctx.save();
      const seasonBadgeX = q.x + 16;
      const seasonBadgeY = q.y + 16;
      const seasonBadgeW = Math.min(q.w - 32, 410);
      const seasonBadgeH = 42;

      drawRoundedRect(ctx, seasonBadgeX, seasonBadgeY, seasonBadgeW, seasonBadgeH, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = style.border;
      ctx.stroke();

      ctx.font = 'bold 17px ui-monospace, monospace';
      ctx.fillStyle = style.color;
      ctx.fillText(`${style.emoji} ESTAÇÃO: ${slot.seasonName.toUpperCase()}`, seasonBadgeX + 14, seasonBadgeY + 27);

      if (slot.title) {
        ctx.font = '600 12px sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(slot.title, seasonBadgeX + 255, seasonBadgeY + 26);
      }
      ctx.restore();

      // Em Baixo de Cada Vídeo: Hora Civil Local
      ctx.save();
      const bottomBarX = q.x + 16;
      const bottomBarY = q.y + q.h - 54;
      const bottomBarW = q.w - 32;
      const bottomBarH = 40;

      drawRoundedRect(ctx, bottomBarX, bottomBarY, bottomBarW, bottomBarH, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.stroke();

      ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Hora Civil Local:', bottomBarX + 14, bottomBarY + 25);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(slot.localCivilTimeFormatted, bottomBarX + 168, bottomBarY + 25);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Data:', bottomBarX + 315, bottomBarY + 25);
      ctx.fillStyle = '#34d399';
      ctx.fillText(slot.dateLabel, bottomBarX + 368, bottomBarY + 25);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Sol:', bottomBarX + 520, bottomBarY + 25);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`${slot.solarAltitudeDeg.toFixed(1)}°`, bottomBarX + 562, bottomBarY + 25);

      ctx.restore();
    }

    // Relógio Central no Meio (10% da Escala Total: 192×108 em 1920×1080) com Hora em XX:XX:XX
    const centerW = Math.round(VIDEO_WIDTH * 0.10); // 192px
    const centerH = Math.round(VIDEO_HEIGHT * 0.10); // 108px
    const centerX = Math.round((VIDEO_WIDTH - centerW) / 2);
    const centerY = Math.round((VIDEO_HEIGHT - centerH) / 2);

    ctx.save();
    drawRoundedRect(ctx, centerX, centerY, centerW, centerH, 16);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.96)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.92)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('HORA UTC+0', VIDEO_WIDTH / 2, centerY + Math.round(centerH * 0.28));

    ctx.font = '900 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      telemetry.centerUtcTimeFormatted || telemetry.localCivilTimeFormatted,
      VIDEO_WIDTH / 2,
      centerY + Math.round(centerH * 0.65)
    );
    ctx.restore();
  } else {
    // Single mode: Broadcast telemetry layout
    const seasonStyle = getSeasonStyle(telemetry.seasonName || 'Verão');

    // Canto Superior Esquerdo: Estação do Ano em vigor no momento
    ctx.save();
    const sBadgeX = 36;
    const sBadgeY = 36;
    const sBadgeW = 440;
    const sBadgeH = 50;

    drawRoundedRect(ctx, sBadgeX, sBadgeY, sBadgeW, sBadgeH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = seasonStyle.border;
    ctx.stroke();

    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillStyle = seasonStyle.color;
    ctx.fillText(`${seasonStyle.emoji} ESTAÇÃO EM VIGOR: ${(telemetry.seasonName || 'Astronômica').toUpperCase()}`, sBadgeX + 20, sBadgeY + 32);
    ctx.restore();

    // Optional Photo Header Card (Top-Right): Photo Seq, UTC+0 & Camera Position
    if (telemetry.photoBadgeLabel || telemetry.utcFullFormatted || telemetry.cameraLabel) {
      ctx.save();
      const pBoxW = 600;
      const pBoxH = telemetry.cameraLabel ? 76 : 50;
      const pBoxX = VIDEO_WIDTH - 36 - pBoxW;
      const pBoxY = 36;

      drawRoundedRect(ctx, pBoxX, pBoxY, pBoxW, pBoxH, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.stroke();

      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.fillStyle = '#38bdf8';
      const line1 = [
        telemetry.photoBadgeLabel || '📷 FOTO',
        telemetry.utcFullFormatted ? `UTC+0 ${telemetry.utcFullFormatted}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      ctx.fillText(line1, pBoxX + 18, pBoxY + 30);

      if (telemetry.cameraLabel) {
        ctx.font = '600 15px sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`🎥 Câmera: ${telemetry.cameraLabel}`, pBoxX + 18, pBoxY + 58);
      }
      ctx.restore();
    }

    // Em Baixo: Hora Civil Local, Data e Altitude Solar
    ctx.save();
    const bBarX = 36;
    const bBarY = VIDEO_HEIGHT - 86;
    const bBarW = VIDEO_WIDTH - 72;
    const bBarH = 52;

    drawRoundedRect(ctx, bBarX, bBarY, bBarW, bBarH, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
    ctx.stroke();

    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Hora Civil Local:', bBarX + 24, bBarY + 33);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(telemetry.localCivilTimeFormatted, bBarX + 215, bBarY + 33);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Data:', bBarX + 410, bBarY + 33);
    ctx.fillStyle = '#34d399';
    ctx.fillText(telemetry.dateLabel, bBarX + 475, bBarY + 33);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Altitude Solar:', bBarX + 680, bBarY + 33);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`${telemetry.solarAltitudeDeg.toFixed(2)}°`, bBarX + 850, bBarY + 33);

    if (telemetry.locationLabel) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(telemetry.locationLabel, bBarX + 1050, bBarY + 33);
    }
    ctx.restore();
  }
}

interface SupportedCodecChoice {
  webCodecsString: string;
  muxerCodec: 'avc' | 'vp9' | 'av1';
}

async function detectSupportedMp4Codec(): Promise<SupportedCodecChoice | null> {
  if (typeof VideoEncoder === 'undefined') return null;

  const candidates: SupportedCodecChoice[] = [
    { webCodecsString: 'avc1.64002a', muxerCodec: 'avc' }, // H.264 High L4.2 (1080p60)
    { webCodecsString: 'avc1.4d002a', muxerCodec: 'avc' }, // H.264 Main L4.2 (1080p60)
    { webCodecsString: 'avc1.42002a', muxerCodec: 'avc' }, // H.264 Baseline L4.2 (1080p60)
    { webCodecsString: 'avc1.640028', muxerCodec: 'avc' }, // H.264 High L4.0
    { webCodecsString: 'avc1.42E028', muxerCodec: 'avc' }, // H.264 Constrained Baseline L4.0
    { webCodecsString: 'vp09.00.41.08', muxerCodec: 'vp9' }, // VP9 L4.1
    { webCodecsString: 'av01.0.08M.08', muxerCodec: 'av1' }, // AV1 L4.0
  ];

  for (const c of candidates) {
    try {
      const res = await VideoEncoder.isConfigSupported({
        codec: c.webCodecsString,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        bitrate: 14_000_000,
        framerate: VIDEO_FPS,
      });
      if (res.supported) {
        return c;
      }
    } catch {
      // Ignore unsupported candidate
    }
  }
  return null;
}

function triggerFileDownload(blob: Blob, ext: 'mp4' | 'webm') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `westminster_solar_1080p_60fps_${Date.now()}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function startFullHd60FpsMp4Recording(
  getWebglCanvas: () => HTMLCanvasElement | null,
  getTelemetry: () => VideoTelemetrySnapshot,
  onEndedUnexpectedly?: () => void
): Promise<VideoRecorderController> {
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = VIDEO_WIDTH;
  compositeCanvas.height = VIDEO_HEIGHT;
  const ctx = compositeCanvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas 1080p para gravação.');
  }

  const codecChoice = await detectSupportedMp4Codec();
  const frameIntervalMs = 1000 / VIDEO_FPS;
  const frameDurationUs = Math.round(1_000_000 / VIDEO_FPS);

  if (codecChoice) {
    let isStopped = false;
    let frameIndex = 0;
    let timerId: number | null = null;
    let rafId = 0;

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: codecChoice.muxerCodec,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        frameRate: VIDEO_FPS,
      },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        console.error('VideoEncoder error:', err);
        if (!isStopped) {
          isStopped = true;
          onEndedUnexpectedly?.();
        }
      },
    });

    encoder.configure({
      codec: codecChoice.webCodecsString,
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
      bitrate: 14_000_000,
      framerate: VIDEO_FPS,
      latencyMode: 'quality',
    });

    let lastStepMs = performance.now();

    const captureTick = () => {
      if (isStopped) return;
      const webgl = getWebglCanvas();
      if (webgl && encoder.state === 'configured' && encoder.encodeQueueSize < 8) {
        compositeFrame(ctx, webgl, getTelemetry());
        const timestampUs = frameIndex * frameDurationUs;
        const frame = new VideoFrame(compositeCanvas, {
          timestamp: timestampUs,
          duration: frameDurationUs,
        });
        try {
          encoder.encode(frame, { keyFrame: frameIndex % 120 === 0 });
          frameIndex++;
        } finally {
          frame.close();
        }
      }
    };

    // Pace strictly at 60 FPS using requestAnimationFrame + catch-up / limiter
    const loop = (now: number) => {
      if (isStopped) return;
      if (now - lastStepMs >= frameIntervalMs - 1.5) {
        lastStepMs = now;
        captureTick();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    // Backup interval in case tab throttling occurs during capture
    timerId = window.setInterval(() => {
      if (isStopped) return;
      const now = performance.now();
      if (now - lastStepMs >= frameIntervalMs * 1.5) {
        lastStepMs = now;
        captureTick();
      }
    }, Math.round(frameIntervalMs));

    const stop = async () => {
      if (isStopped) return;
      isStopped = true;
      cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearInterval(timerId);
      try {
        if (encoder.state === 'configured') {
          await encoder.flush();
          encoder.close();
        }
      } catch (err) {
        console.warn('Encoder flush warning:', err);
      }
      muxer.finalize();
      const { buffer } = target;
      const mp4Blob = new Blob([buffer], { type: 'video/mp4' });
      triggerFileDownload(mp4Blob, 'mp4');
    };

    return {
      stop,
      getStats: () => ({
        framesEncoded: frameIndex,
        format: 'mp4',
        resolution: '1920x1080',
        fps: VIDEO_FPS,
      }),
    };
  }

  // Fallback: MediaRecorder at 60 FPS on 1920x1080 composite canvas
  let isStopped = false;
  let frameIndex = 0;
  let rafId = 0;

  const mimeCandidates = [
    'video/mp4;codecs=avc1.64002a',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const chosenMime =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm';
  const ext: 'mp4' | 'webm' = chosenMime.startsWith('video/mp4') ? 'mp4' : 'webm';

  const drawLoop = () => {
    if (isStopped) return;
    const webgl = getWebglCanvas();
    if (webgl) {
      compositeFrame(ctx, webgl, getTelemetry());
      frameIndex++;
    }
    rafId = requestAnimationFrame(drawLoop);
  };
  rafId = requestAnimationFrame(drawLoop);

  const stream = compositeCanvas.captureStream(VIDEO_FPS);
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 14_000_000,
  });
  const chunks: Blob[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const stopPromise = new Promise<void>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: chosenMime });
      triggerFileDownload(blob, ext);
      resolve();
    };
  });

  recorder.start(500);

  return {
    stop: async () => {
      if (isStopped) return;
      isStopped = true;
      cancelAnimationFrame(rafId);
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      await stopPromise;
    },
    getStats: () => ({
      framesEncoded: frameIndex,
      format: ext,
      resolution: '1920x1080',
      fps: VIDEO_FPS,
    }),
  };
}
