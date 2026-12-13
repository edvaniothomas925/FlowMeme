import type { SoundEffectItem } from '../types/flowmeme';

export const BUILTIN_SOUND_EFFECTS: SoundEffectItem[] = [
  {
    id: 'sfx-badumtss',
    name: 'Ba-Dum-Tss (Piada)',
    category: 'Humor',
    durationSec: 1.4,
    description: 'Clássico remate de bateria após uma piada.',
    presetKey: 'badumtss',
  },
  {
    id: 'sfx-horn',
    name: 'Buzina de Rua',
    category: 'Angola',
    durationSec: 1.1,
    description: 'Buzina dupla vibrante estilo trânsito da Baixa.',
    presetKey: 'horn',
  },
  {
    id: 'sfx-dramatic',
    name: 'Suspense Dramático',
    category: 'Reacções',
    durationSec: 2.0,
    description: 'Acorde grave tenso para momentos inesperados.',
    presetKey: 'dramatic',
  },
  {
    id: 'sfx-victory',
    name: 'Vitória / Kumbu Caiu',
    category: 'Negócios',
    durationSec: 1.6,
    description: 'Arpejo alegre para celebrar metas e pagamentos.',
    presetKey: 'victory',
  },
  {
    id: 'sfx-fail',
    name: 'Erro / Falhou',
    category: 'Humor',
    durationSec: 1.8,
    description: 'Notas descendentes cómicas para quando corre mal.',
    presetKey: 'fail',
  },
  {
    id: 'sfx-applause',
    name: 'Palmas Sintéticas',
    category: 'Reacções',
    durationSec: 2.2,
    description: 'Onda rítmica de aplausos leves.',
    presetKey: 'applause',
  },
  {
    id: 'sfx-groove',
    name: 'Batida Afro-Groove',
    category: 'Angola',
    durationSec: 3.2,
    description: 'Loop percussivo energético original para fundo de vídeo.',
    presetKey: 'groove',
  },
  {
    id: 'sfx-whoosh',
    name: 'Transição Whoosh',
    category: 'Tecnologia',
    durationSec: 0.9,
    description: 'Efeito de entrada rápida para legendas e cortes.',
    presetKey: 'whoosh',
  },
];

/**
 * Synthesizes an original, copyright-free AudioBuffer using OfflineAudioContext
 * so every sound effect works 100% offline and can be mixed into video exports.
 */
export async function renderSoundEffectBuffer(
  presetKey: SoundEffectItem['presetKey'],
  sampleRate = 44100
): Promise<AudioBuffer> {
  const item = BUILTIN_SOUND_EFFECTS.find((s) => s.presetKey === presetKey);
  const duration = item?.durationSec ?? 1.5;
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  const ctx = new OfflineCtx(1, Math.ceil(sampleRate * duration), sampleRate);

  const playTone = (
    freqStart: number,
    freqEnd: number,
    start: number,
    len: number,
    type: OscillatorType = 'sine',
    gainVal = 0.45
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + len);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(gainVal, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + len);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + len + 0.02);
  };

  const playNoise = (start: number, len: number, filterFreq: number, gainVal = 0.25) => {
    const bufferSize = Math.floor(sampleRate * len);
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + len);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
  };

  switch (presetKey) {
    case 'badumtss': {
      playTone(130, 55, 0.02, 0.16, 'triangle', 0.6);
      playTone(160, 70, 0.24, 0.16, 'triangle', 0.6);
      playNoise(0.46, 0.85, 5500, 0.35);
      break;
    }
    case 'horn': {
      playTone(392, 392, 0.02, 0.22, 'sawtooth', 0.28);
      playTone(493.88, 493.88, 0.02, 0.22, 'sawtooth', 0.22);
      playTone(392, 392, 0.34, 0.55, 'sawtooth', 0.3);
      playTone(493.88, 493.88, 0.34, 0.55, 'sawtooth', 0.24);
      break;
    }
    case 'dramatic': {
      playTone(110, 98, 0.02, 1.85, 'sawtooth', 0.28);
      playTone(164.81, 146.83, 0.02, 1.85, 'triangle', 0.25);
      playTone(55, 48, 0.02, 1.9, 'sine', 0.5);
      break;
    }
    case 'victory': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(n, n, 0.04 + idx * 0.12, 0.45, 'triangle', 0.32);
      });
      break;
    }
    case 'fail': {
      playTone(311.13, 293.66, 0.02, 0.35, 'sawtooth', 0.25);
      playTone(277.18, 261.63, 0.4, 0.35, 'sawtooth', 0.25);
      playTone(246.94, 185, 0.78, 0.9, 'sawtooth', 0.28);
      break;
    }
    case 'applause': {
      for (let i = 0; i < 16; i++) {
        playNoise(0.03 + i * 0.11, 0.14, 2400 + (i % 3) * 700, 0.22);
      }
      break;
    }
    case 'groove': {
      const beat = 0.2;
      for (let step = 0; step < 15; step++) {
        const t = 0.02 + step * beat;
        if (step % 4 === 0 || step % 4 === 2) {
          playTone(115, 42, t, 0.16, 'sine', 0.65);
        }
        if (step % 2 === 1) {
          playNoise(t, 0.07, 4200, 0.22);
        }
        if (step === 3 || step === 7 || step === 11 || step === 14) {
          playTone(330, 260, t, 0.12, 'triangle', 0.28);
        }
      }
      break;
    }
    case 'whoosh': {
      playNoise(0.02, 0.75, 1600, 0.38);
      playTone(180, 720, 0.02, 0.35, 'sine', 0.18);
      break;
    }
  }

  return ctx.startRendering();
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, length - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length - 44, true);

  let offset = 44;
  const chan = buffer.getChannelData(0);
  for (let i = 0; i < buffer.length; i++) {
    const sample = Math.max(-1, Math.min(1, chan[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([out], { type: 'audio/wav' });
}

export async function previewSoundEffect(
  presetKey: SoundEffectItem['presetKey']
): Promise<void> {
  const buffer = await renderSoundEffectBuffer(presetKey);
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  src.onended = () => {
    ctx.close().catch(() => undefined);
  };
}
