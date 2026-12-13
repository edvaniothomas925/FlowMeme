'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Download,
  Film,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { SoundEffectItem, VideoSubtitle } from '@/types/flowmeme';
import {
  formatBytes,
  validateAudioOrVideoFile,
  validateImageFile,
} from '@/lib/canvas-math';
import {
  audioBufferToWavBlob,
  BUILTIN_SOUND_EFFECTS,
  previewSoundEffect,
  renderSoundEffectBuffer,
} from '@/lib/sound-engine';
import {
  getTemplateByIdOrSlug,
  renderPanelTemplateToDataUrl,
} from '@/lib/templates-data';
import { getSticker } from '@/lib/storage';
import {
  consumePendingVideoImage,
  stageImageForMeme,
} from '@/lib/studio-bridge';
import { trackStudioEvent } from '@/lib/analytics';
import {
  PostExportModal,
  type PostExportData,
} from '@/components/PostExportModal';

type VideoAspect = '1:1' | '9:16' | '16:9';
type VideoMotion = 'none' | 'zoom' | 'pulse';

const ASPECT_DIMS: Record<VideoAspect, { width: number; height: number; label: string }> = {
  '1:1': { width: 720, height: 720, label: 'Quadrado (1:1)' },
  '9:16': { width: 720, height: 1280, label: 'Vertical (9:16)' },
  '16:9': { width: 1280, height: 720, label: 'Horizontal (16:9)' },
};

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function pickSupportedVideoMime(): { mime: string; ext: 'mp4' | 'webm'; note: string } {
  if (typeof MediaRecorder === 'undefined') {
    return {
      mime: '',
      ext: 'webm',
      note: 'Este navegador não suporta gravação MediaRecorder.',
    };
  }
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm'; note: string }> = [
    {
      mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      ext: 'mp4',
      note: 'Exportação nativa em MP4 (H.264 + AAC).',
    },
    {
      mime: 'video/mp4',
      ext: 'mp4',
      note: 'Exportação nativa em MP4.',
    },
    {
      mime: 'video/webm;codecs=vp9,opus',
      ext: 'webm',
      note: 'O teu navegador exporta em WebM (VP9 + Opus), compatível com WhatsApp Web, YouTube e editores.',
    },
    {
      mime: 'video/webm;codecs=vp8,opus',
      ext: 'webm',
      note: 'Exportação em WebM (VP8 + Opus).',
    },
    {
      mime: 'video/webm',
      ext: 'webm',
      note: 'Exportação em WebM.',
    },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mime)) return c;
  }
  return {
    mime: 'video/webm',
    ext: 'webm',
    note: 'Exportação em WebM padrão do navegador.',
  };
}

export function VideoStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sfxParam = searchParams.get('sfx');
  const templateParam = searchParams.get('template');
  const stickerParam = searchParams.get('sticker');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const videoElemRef = useRef<HTMLVideoElement | null>(null);
  const audioElemRef = useRef<HTMLAudioElement | null>(null);

  const visualInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const [aspect, setAspect] = useState<VideoAspect>('1:1');
  const [motion, setMotion] = useState<VideoMotion>('zoom');
  const [visualKind, setVisualKind] = useState<'image' | 'video'>('image');
  const [visualSrc, setVisualSrc] = useState<string>('/templates/shocked-office.jpg');
  const [bgColor, setBgColor] = useState('#0F172A');

  const [headlineText, setHeadlineText] = useState('QUANDO TOCA A MÚSICA');
  const [emojiBadge, setEmojiBadge] = useState('🔥');
  const [durationSec, setDurationSec] = useState(5);

  const [subtitles, setSubtitles] = useState<VideoSubtitle[]>([
    {
      id: 'sub-1',
      text: 'Expectativa de sexta-feira',
      startSec: 0.2,
      endSec: 2.5,
      position: 'bottom',
      color: '#FFFFFF',
      backgroundColor: '#0F172A',
    },
    {
      id: 'sub-2',
      text: 'Tudo resolvido com FlowMeme',
      startSec: 2.6,
      endSec: 4.8,
      position: 'bottom',
      color: '#FDE047',
      backgroundColor: '#EA580C',
    },
  ]);

  // Audio track state
  const [audioSrc, setAudioSrc] = useState<string>('');
  const [audioLabel, setAudioLabel] = useState<string>('Sem áudio seleccionado');
  const [audioVolume, setAudioVolume] = useState(100);
  const [audioTrimStart, setAudioTrimStart] = useState(0);
  const [audioTrimEnd, setAudioTrimEnd] = useState(5);

  // Microphone recording
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [micSeconds, setMicSeconds] = useState(0);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Playback & export
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [codecInfo, setCodecInfo] = useState<{
    mime: string;
    ext: 'mp4' | 'webm';
    note: string;
  }>({ mime: 'video/webm', ext: 'webm', note: '' });

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [postExportData, setPostExportData] = useState<PostExportData | null>(null);

  const dims = ASPECT_DIMS[aspect];

  useEffect(() => {
    queueMicrotask(() => {
      setCodecInfo(pickSupportedVideoMime());
    });
  }, []);

  useEffect(() => {
    const currentUrl = postExportData?.previewUrl;
    return () => {
      if (currentUrl && currentUrl.startsWith('blob:')) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [postExportData]);

  // Load pending image from Meme/Sticker studio, ?template=, or ?sticker=
  useEffect(() => {
    let active = true;
    const pending = consumePendingVideoImage();
    if (pending) {
      queueMicrotask(() => {
        if (!active) return;
        setVisualKind('image');
        setVisualSrc(pending);
        setHeadlineText('');
        setStatusMsg('Imagem importada para o criador de vídeo!');
      });
      return () => {
        active = false;
      };
    }

    if (templateParam) {
      const tpl = getTemplateByIdOrSlug(templateParam);
      if (tpl) {
        const src = tpl.imageUrl || renderPanelTemplateToDataUrl(tpl);
        const topLayer = tpl.defaultLayers[0];
        queueMicrotask(() => {
          if (!active) return;
          setVisualKind('image');
          setVisualSrc(src);
          if (topLayer && topLayer.type === 'text') {
            setHeadlineText(topLayer.text);
          } else {
            setHeadlineText(tpl.title);
          }
          setStatusMsg(`Modelo "${tpl.title}" carregado para vídeo!`);
        });
      }
      return () => {
        active = false;
      };
    }

    if (stickerParam) {
      getSticker(stickerParam)
        .then((stk) => {
          if (!active || !stk) return;
          setVisualKind('image');
          setVisualSrc(stk.dataUrl);
          setHeadlineText(stk.name);
          setStatusMsg(`Sticker "${stk.name}" carregado para vídeo!`);
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
    };
  }, [templateParam, stickerParam]);

  // Load sound effect from query param if sent from Biblioteca
  const selectBuiltinSound = useCallback(async (sfx: SoundEffectItem) => {
    setErrorMsg(null);
    try {
      const buf = await renderSoundEffectBuffer(sfx.presetKey);
      const wavBlob = audioBufferToWavBlob(buf);
      const url = URL.createObjectURL(wavBlob);
      setAudioSrc((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setAudioLabel(`Efeito: ${sfx.name}`);
      setAudioTrimStart(0);
      setAudioTrimEnd(Math.min(durationSec, Math.ceil(sfx.durationSec * 10) / 10));
      setStatusMsg(`Áudio "${sfx.name}" adicionado ao vídeo.`);
    } catch {
      setErrorMsg('Não foi possível sintetizar o efeito sonoro.');
    }
  }, [durationSec]);

  useEffect(() => {
    if (!sfxParam) return;
    const found = BUILTIN_SOUND_EFFECTS.find((s) => s.id === sfxParam);
    if (!found) return;
    let active = true;
    renderSoundEffectBuffer(found.presetKey)
      .then((buf) => {
        if (!active) return;
        const wavBlob = audioBufferToWavBlob(buf);
        const url = URL.createObjectURL(wavBlob);
        setAudioSrc((prev) => {
          if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
        setAudioLabel(`Efeito: ${found.name}`);
        setAudioTrimStart(0);
        setAudioTrimEnd(Math.min(5, Math.ceil(found.durationSec * 10) / 10));
        setStatusMsg(`Áudio "${found.name}" adicionado ao vídeo.`);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [sfxParam]);

  const drawVideoFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width: w, height: h } = dims;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      const progress = Math.min(1, Math.max(0, timeSec / Math.max(0.5, durationSec)));

      if (visualKind === 'video' && videoElemRef.current) {
        const vid = videoElemRef.current;
        if (vid.readyState >= 2 && vid.videoWidth > 0) {
          const s = Math.max(w / vid.videoWidth, h / vid.videoHeight);
          const dw = vid.videoWidth * s;
          const dh = vid.videoHeight * s;
          ctx.drawImage(vid, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }
      } else if (imageRef.current && imageRef.current.complete) {
        const img = imageRef.current;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        if (motion === 'zoom') {
          const z = 1 + progress * 0.12;
          ctx.scale(z, z);
        } else if (motion === 'pulse') {
          const z = 1 + 0.04 * Math.sin(timeSec * Math.PI * 3);
          ctx.scale(z, z);
        }
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }

      if (headlineText.trim()) {
        ctx.save();
        ctx.font = '900 42px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#000000';
        const maxHeadW = emojiBadge ? w - 180 : w - 64;
        const headX = emojiBadge ? w / 2 - 26 : w / 2;
        ctx.strokeText(headlineText.toUpperCase(), headX, 76, maxHeadW);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(headlineText.toUpperCase(), headX, 76, maxHeadW);
        ctx.restore();
      }

      if (emojiBadge) {
        ctx.font = '52px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(emojiBadge, w - 58, 76);
      }

      const activeSubs = subtitles.filter(
        (sub) => timeSec >= sub.startSec && timeSec <= sub.endSec
      );
      for (const sub of activeSubs) {
        ctx.save();
        ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const textWidth = Math.min(w - 80, ctx.measureText(sub.text).width + 44);
        const boxH = 58;
        const yPos =
          sub.position === 'top'
            ? 150
            : sub.position === 'middle'
            ? h / 2
            : h - 104;

        ctx.fillStyle = sub.backgroundColor;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.roundRect(w / 2 - textWidth / 2, yPos - boxH / 2, textWidth, boxH, 16);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = sub.color;
        ctx.fillText(sub.text, w / 2, yPos, w - 100);
        ctx.restore();
      }
    },
    [dims, bgColor, visualKind, motion, durationSec, headlineText, emojiBadge, subtitles]
  );

  // Load visual image/video
  useEffect(() => {
    if (!visualSrc) return;
    if (visualKind === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageRef.current = img;
        drawVideoFrame(0);
      };
      img.src = visualSrc;
    } else if (videoElemRef.current) {
      videoElemRef.current.src = visualSrc;
    }
  }, [visualSrc, visualKind, drawVideoFrame]);

  useEffect(() => {
    drawVideoFrame(currentTimeSec);
  }, [drawVideoFrame, currentTimeSec]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const startWall = performance.now() - currentTimeSec * 1000;

    if (visualKind === 'video' && videoElemRef.current) {
      videoElemRef.current.currentTime = currentTimeSec;
      videoElemRef.current.play().catch(() => undefined);
    }

    if (audioSrc && audioElemRef.current) {
      const aud = audioElemRef.current;
      aud.volume = Math.min(1, audioVolume / 100);
      aud.currentTime = Math.max(0, audioTrimStart + currentTimeSec);
      aud.play().catch(() => undefined);
    }

    const step = (now: number) => {
      const elapsed = (now - startWall) / 1000;
      if (elapsed >= durationSec) {
        setIsPlaying(false);
        setCurrentTimeSec(0);
        videoElemRef.current?.pause();
        audioElemRef.current?.pause();
        return;
      }
      if (audioSrc && audioElemRef.current && elapsed + audioTrimStart > audioTrimEnd) {
        audioElemRef.current.pause();
      }
      setCurrentTimeSec(elapsed);
      drawVideoFrame(elapsed);
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      videoElemRef.current?.pause();
      audioElemRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const handleVisualUpload = (file: File) => {
    setErrorMsg(null);
    if (file.type.startsWith('video/')) {
      const check = validateAudioOrVideoFile(file, 'video');
      if (!check.ok) {
        setErrorMsg(check.error || 'Vídeo inválido.');
        return;
      }
      const url = URL.createObjectURL(file);
      setVisualKind('video');
      setVisualSrc((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setStatusMsg('Vídeo carregado no estúdio!');
    } else {
      const check = validateImageFile(file);
      if (!check.ok) {
        setErrorMsg(check.error || 'Imagem inválida.');
        return;
      }
      const url = URL.createObjectURL(file);
      setVisualKind('image');
      setVisualSrc((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setStatusMsg('Imagem carregada no estúdio!');
    }
  };

  const handleAudioUpload = (file: File) => {
    setErrorMsg(null);
    const check = validateAudioOrVideoFile(file, 'audio');
    if (!check.ok) {
      setErrorMsg(check.error || 'Áudio inválido.');
      return;
    }
    const url = URL.createObjectURL(file);
    setAudioSrc((prev) => {
      if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setAudioLabel(file.name);
    setAudioTrimStart(0);
    setAudioTrimEnd(durationSec);
    setStatusMsg(`Áudio "${file.name}" importado!`);
  };

  const startMicRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Gravação por microfone não suportada neste navegador.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      micRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioSrc((prev) => {
          if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return url;
        });
        setAudioLabel('Gravação de Voz (Microfone)');
        setAudioTrimStart(0);
        setAudioTrimEnd(durationSec);
        stream.getTracks().forEach((t) => t.stop());
        setStatusMsg('Voz gravada e adicionada ao vídeo!');
      };

      recorder.start();
      setIsRecordingMic(true);
      setMicSeconds(0);
      micTimerRef.current = setInterval(() => {
        setMicSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg('Permissão de microfone negada ou microfone indisponível.');
    }
  };

  const stopMicRecording = () => {
    if (micTimerRef.current) clearInterval(micTimerRef.current);
    micRecorderRef.current?.stop();
    setIsRecordingMic(false);
  };

  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!codecInfo.mime) {
      setErrorMsg('O teu navegador não suporta exportação de vídeo MediaRecorder.');
      return;
    }

    setIsExporting(true);
    setExportProgress(0);
    setIsPlaying(false);
    setErrorMsg(null);

    try {
      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      let audioCtx: AudioContext | null = null;
      let bufferSource: AudioBufferSourceNode | null = null;

      if (audioSrc) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtx = new AudioCtx();
        const resp = await fetch(audioSrc);
        const arr = await resp.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(arr);

        const dest = audioCtx.createMediaStreamDestination();
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = audioVolume / 100;

        bufferSource = audioCtx.createBufferSource();
        bufferSource.buffer = decoded;
        bufferSource.connect(gainNode);
        gainNode.connect(dest);

        const trimLen = Math.max(0.2, Math.min(durationSec, audioTrimEnd - audioTrimStart));
        bufferSource.start(0, Math.min(decoded.duration - 0.1, audioTrimStart), trimLen);

        dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
      }

      const combinedStream = new MediaStream(tracks);
      const recordedChunks: Blob[] = [];
      const recorder = new MediaRecorder(combinedStream, {
        mimeType: codecInfo.mime,
        videoBitsPerSecond: 2_800_000,
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(recordedChunks, { type: codecInfo.mime }));
        };
      });

      recorder.start(200);
      if (visualKind === 'video' && videoElemRef.current) {
        videoElemRef.current.currentTime = 0;
        videoElemRef.current.play().catch(() => undefined);
      }

      const startWall = performance.now();
      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const elapsed = (now - startWall) / 1000;
          setExportProgress(Math.min(100, Math.round((elapsed / durationSec) * 100)));
          drawVideoFrame(Math.min(durationSec, elapsed));
          if (elapsed >= durationSec) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      videoElemRef.current?.pause();
      bufferSource?.stop();
      audioCtx?.close().catch(() => undefined);

      const finalBlob = await donePromise;
      const fileName = `flowmeme-video-${Date.now()}.${codecInfo.ext}`;
      triggerBlobDownload(finalBlob, fileName);

      trackStudioEvent({
        event: 'video_export',
        route: '/video',
        tool: 'video',
        format: codecInfo.ext,
      });

      const previewUrl = URL.createObjectURL(finalBlob);
      setPostExportData({
        kind: 'video',
        title: headlineText.trim() || 'Vídeo FlowMeme',
        fileName,
        mimeType: codecInfo.mime,
        sizeBytes: finalBlob.size,
        previewUrl,
        blob: finalBlob,
      });
      setStatusMsg(
        `Vídeo exportado em ${codecInfo.ext.toUpperCase()} (${formatBytes(finalBlob.size)}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao exportar vídeo com som.'
      );
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-5">
      <div>
        <p className="text-xs font-semibold text-orange-600 dark:text-orange-400">
          Conteúdo Multimédia · Vídeo com Som (distinto de stickers tradicionais)
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Criador de Vídeos Curtos com Áudio
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Combina imagens ou vídeos com voz gravada, efeitos sonoros originais e legendas cronometradas.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </div>
      )}

      {/* Hidden media elements for compositing */}
      <video ref={videoElemRef} muted loop playsInline className="hidden" />
      <audio ref={audioElemRef} src={audioSrc || undefined} className="hidden" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Controls */}
        <section className="order-2 lg:order-1 lg:col-span-5 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          {/* Format & Visual Source */}
          <div className="space-y-3">
            <span className="block text-xs font-bold text-slate-800 dark:text-white">
              1. Formato e Mídia Visual
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(ASPECT_DIMS) as VideoAspect[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAspect(key)}
                  className={`rounded-xl py-2 text-xs font-semibold ${
                    aspect === key
                      ? 'bg-orange-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ASPECT_DIMS[key].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                ref={visualInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/ogg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleVisualUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => visualInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-white hover:bg-orange-600 min-h-[42px]"
              >
                <Upload className="h-4 w-4" />
                <span>Imagem ou Vídeo</span>
              </button>

              <select
                aria-label="Movimento visual"
                value={motion}
                onChange={(e) => setMotion(e.target.value as VideoMotion)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                <option value="zoom">Zoom Suave</option>
                <option value="pulse">Pulsar Rítmico</option>
                <option value="none">Sem Movimento</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 items-center">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Título no topo
                </label>
                <input
                  type="text"
                  value={headlineText}
                  onChange={(e) => setHeadlineText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Emoji / Fundo
                </label>
                <div className="mt-1 flex gap-1">
                  <input
                    type="text"
                    value={emojiBadge}
                    onChange={(e) => setEmojiBadge(e.target.value)}
                    className="w-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-center text-sm"
                  />
                  <input
                    type="color"
                    aria-label="Cor de fundo do vídeo"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-8 w-full rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Audio Section */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                2. Áudio, Voz e Efeitos Sonoros
              </span>
              <span className="text-[11px] text-slate-500 truncate max-w-[170px]">
                {audioLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAudioUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
              >
                <Music className="h-4 w-4 text-orange-500" />
                <span>Importar Áudio</span>
              </button>

              {isRecordingMic ? (
                <button
                  type="button"
                  onClick={stopMicRecording}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white min-h-[40px]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span className="font-mono-tabular">Parar ({micSeconds}s)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startMicRecording}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
                >
                  <Mic className="h-4 w-4 text-orange-500" />
                  <span>Gravar Voz</span>
                </button>
              )}
            </div>

            {/* Built-in Original Sound Effects */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Biblioteca de sons originais (offline):
              </span>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {BUILTIN_SOUND_EFFECTS.map((sfx) => (
                  <div
                    key={sfx.id}
                    className="flex items-center justify-between gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-2.5 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => previewSoundEffect(sfx.presetKey)}
                      aria-label={`Ouvir ${sfx.name}`}
                      className="p-1 text-orange-600 hover:text-orange-700"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => selectBuiltinSound(sfx)}
                      className="flex-1 truncate text-left text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-orange-600"
                    >
                      {sfx.name}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs">
                  <label>Duração vídeo</label>
                  <span className="font-mono-tabular">{durationSec}s</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={20}
                  value={durationSec}
                  onChange={(e) => {
                    const d = Number(e.target.value);
                    setDurationSec(d);
                    setAudioTrimEnd((prev) => Math.min(d, Math.max(0.5, prev)));
                  }}
                  className="w-full accent-orange-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <label>Volume</label>
                  <span className="font-mono-tabular">{audioVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={150}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  className="w-full accent-orange-600"
                />
              </div>
            </div>

            {audioSrc && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px]">
                    <label>Início áudio</label>
                    <span className="font-mono-tabular">{audioTrimStart}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, durationSec - 0.5)}
                    step={0.2}
                    value={audioTrimStart}
                    onChange={(e) => setAudioTrimStart(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px]">
                    <label>Fim áudio</label>
                    <span className="font-mono-tabular">{audioTrimEnd}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={durationSec}
                    step={0.2}
                    value={audioTrimEnd}
                    onChange={(e) => setAudioTrimEnd(Number(e.target.value))}
                    className="w-full accent-orange-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Timed Subtitles */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                3. Legendas Cronometradas
              </span>
              <button
                type="button"
                onClick={() =>
                  setSubtitles((prev) => [
                    ...prev,
                    {
                      id: uid('sub'),
                      text: 'Nova legenda',
                      startSec: 0,
                      endSec: Math.min(2.5, durationSec),
                      position: 'bottom',
                      color: '#FFFFFF',
                      backgroundColor: '#0F172A',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-600"
              >
                <Plus className="h-3 w-3" />
                <span>Legenda</span>
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {subtitles.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={sub.text}
                      onChange={(e) =>
                        setSubtitles((prev) =>
                          prev.map((s) =>
                            s.id === sub.id ? { ...s, text: e.target.value } : s
                          )
                        )
                      }
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      aria-label="Remover legenda"
                      onClick={() =>
                        setSubtitles((prev) => prev.filter((s) => s.id !== sub.id))
                      }
                      className="p-1 text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <label className="flex items-center gap-1">
                      <span>De:</span>
                      <input
                        type="number"
                        min={0}
                        max={durationSec}
                        step={0.1}
                        value={sub.startSec}
                        onChange={(e) =>
                          setSubtitles((prev) =>
                            prev.map((s) =>
                              s.id === sub.id
                                ? { ...s, startSec: Number(e.target.value) }
                                : s
                            )
                          )
                        }
                        className="w-14 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-1 py-0.5 font-mono-tabular"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      <span>Até:</span>
                      <input
                        type="number"
                        min={0.1}
                        max={durationSec}
                        step={0.1}
                        value={sub.endSec}
                        onChange={(e) =>
                          setSubtitles((prev) =>
                            prev.map((s) =>
                              s.id === sub.id
                                ? { ...s, endSec: Number(e.target.value) }
                                : s
                            )
                          )
                        }
                        className="w-14 rounded border border-slate-200 dark:border-slate-700 bg-transparent px-1 py-0.5 font-mono-tabular"
                      />
                    </label>
                    <select
                      value={sub.position}
                      onChange={(e) =>
                        setSubtitles((prev) =>
                          prev.map((s) =>
                            s.id === sub.id
                              ? {
                                  ...s,
                                  position: e.target.value as VideoSubtitle['position'],
                                }
                              : s
                          )
                        )
                      }
                      className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1 py-0.5"
                    >
                      <option value="top">Topo</option>
                      <option value="middle">Meio</option>
                      <option value="bottom">Fundo</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Export Button */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
            {isExporting && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>A renderizar vídeo com som...</span>
                  <span className="font-mono-tabular">{exportProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-orange-600 transition-all"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportVideo}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs sm:text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50 min-h-[44px]"
            >
              <Download className="h-4 w-4" />
              <span>
                {isExporting
                  ? 'A gravar vídeo...'
                  : `Exportar Vídeo (${codecInfo.ext.toUpperCase()})`}
              </span>
            </button>

            {codecInfo.note && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {codecInfo.note}
              </p>
            )}
          </div>
        </section>

        {/* Preview Stage */}
        <section className="order-1 lg:order-2 lg:col-span-7 flex flex-col items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
          <div className="mb-3 flex w-full items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-slate-500">
              <Film className="h-4 w-4 text-orange-500" />
              {dims.width}×{dims.height} · {currentTimeSec.toFixed(1)}s /{' '}
              {durationSec.toFixed(1)}s
            </span>
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                } else {
                  setCurrentTimeSec(0);
                  setIsPlaying(true);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Pré-visualizar</span>
                </>
              )}
            </button>
          </div>

          <div className="flex w-full items-center justify-center rounded-2xl bg-slate-950 p-3 sm:p-5">
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              data-testid="video-studio-canvas"
              style={{
                maxHeight: '520px',
                maxWidth: '100%',
                width: 'auto',
                height: 'auto',
              }}
              className="rounded-xl shadow-lg"
            />
          </div>

          <div className="mt-3 w-full max-w-md">
            <input
              type="range"
              aria-label="Linha temporal do vídeo"
              min={0}
              max={durationSec}
              step={0.1}
              value={currentTimeSec}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentTimeSec(Number(e.target.value));
              }}
              className="w-full accent-orange-600"
            />
          </div>
        </section>
      </div>

      <PostExportModal
        data={postExportData}
        onClose={() => setPostExportData(null)}
        onDownloadAgain={() => {
          if (postExportData) {
            triggerBlobDownload(postExportData.blob, postExportData.fileName);
          }
        }}
        onCreateAnother={() => {
          setPostExportData(null);
          setCurrentTimeSec(0);
        }}
        onPrimaryCrossAction={() => {
          setPostExportData(null);
          try {
            const snap = canvasRef.current?.toDataURL('image/png') || '';
            if (snap && stageImageForMeme(snap)) {
              trackStudioEvent({
                event: 'studio_transition',
                route: '/video',
                tool: 'video',
                format: 'meme',
              });
              router.push('/editor?from=video');
            }
          } catch {
            router.push('/editor');
          }
        }}
        primaryCrossLabel="Criar meme com este quadro"
        onSecondaryCrossAction={() => {
          setPostExportData(null);
          router.push('/biblioteca');
        }}
        secondaryCrossLabel="Abrir biblioteca"
      />
    </div>
  );
}
