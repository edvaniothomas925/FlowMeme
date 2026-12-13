import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCanvasDimensions,
  createHistory,
  hitTestLayers,
  pushHistory,
  redoHistory,
  undoHistory,
  validateImageFile,
  validateRemoteImageUrl,
  validateStickerCompliance,
  wrapCanvasText,
} from './canvas-math';
import { muxAnimatedWebP } from './webp-muxer';
import type { MemeLayer } from '../types/flowmeme';

test('validateImageFile accepts valid PNG/JPG/WebP/GIF and rejects unsafe MIME or oversized files', () => {
  assert.equal(validateImageFile({ type: 'image/png', size: 1024 }).ok, true);
  assert.equal(validateImageFile({ type: 'image/webp', size: 50000 }).ok, true);
  assert.equal(validateImageFile({ type: 'image/svg+xml', size: 1024 }).ok, false);
  assert.equal(validateImageFile({ type: 'text/html', size: 500 }).ok, false);
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 30 * 1024 * 1024 }).ok, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 0 }).ok, false);
});

test('validateRemoteImageUrl restricts protocols to http and https', () => {
  assert.equal(validateRemoteImageUrl('https://example.com/meme.jpg').ok, true);
  assert.equal(validateRemoteImageUrl('javascript:alert(1)').ok, false);
  assert.equal(validateRemoteImageUrl('data:text/html,<script>').ok, false);
  assert.equal(validateRemoteImageUrl('').ok, false);
});

test('computeCanvasDimensions calculates aspect presets and bounds original size', () => {
  assert.deepEqual(computeCanvasDimensions('1:1'), { width: 1080, height: 1080 });
  assert.deepEqual(computeCanvasDimensions('9:16'), { width: 720, height: 1280 });
  assert.deepEqual(computeCanvasDimensions('16:9'), { width: 1280, height: 720 });
  assert.deepEqual(computeCanvasDimensions('original', 2560, 1280), {
    width: 1280,
    height: 640,
  });
});

test('hitTestLayers respects layer order, visibility, and rotation', () => {
  const layers: MemeLayer[] = [
    {
      id: 'bottom',
      type: 'text',
      x: 200,
      y: 200,
      width: 160,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      text: 'Base',
      fontFamily: 'Impact',
      fontSize: 40,
      fontWeight: '900',
      color: '#fff',
      strokeColor: '#000',
      strokeWidth: 4,
      shadowBlur: 0,
      align: 'center',
      uppercase: true,
    },
    {
      id: 'rotated',
      type: 'emoji',
      x: 500,
      y: 500,
      width: 200,
      height: 60,
      rotation: 90, // rotated 90 deg: tall vertically (200px tall, 60px wide)
      opacity: 1,
      visible: true,
      emoji: '😂',
      size: 60,
    },
    {
      id: 'hidden',
      type: 'emoji',
      x: 200,
      y: 200,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: false,
      emoji: '🔥',
      size: 60,
    },
    {
      id: 'sticker-overlay',
      type: 'image',
      src: 'data:image/png;base64,iVBORw0KGgo=',
      label: 'Sticker Teste',
      x: 820,
      y: 300,
      width: 180,
      height: 180,
      rotation: 0,
      opacity: 1,
      visible: true,
    },
  ];

  // Hidden layer is skipped, bottom layer is hit
  assert.equal(hitTestLayers(layers, 200, 200)?.id, 'bottom');
  // Rotated layer: point 80px below center is inside rotated 200px width
  assert.equal(hitTestLayers(layers, 500, 580)?.id, 'rotated');
  // Point 80px to the right of rotated center is outside rotated 60px height
  assert.equal(hitTestLayers(layers, 580, 500), null);
  // Sticker ImageLayer is selectable inside its bounding box
  assert.equal(hitTestLayers(layers, 860, 340)?.id, 'sticker-overlay');
});

test('wrapCanvasText wraps long phrases cleanly across lines', () => {
  const measure = (t: string) => t.length * 10;
  const lines = wrapCanvasText(measure, 'Quando o salario acaba no dia cinco', 150);
  assert.deepEqual(lines, ['Quando o', 'salario acaba', 'no dia cinco']);
});

test('undoHistory and redoHistory transition cleanly', () => {
  let h = createHistory(['a']);
  h = pushHistory(h, ['a', 'b']);
  h = pushHistory(h, ['a', 'b', 'c']);
  assert.deepEqual(h.present, ['a', 'b', 'c']);

  h = undoHistory(h);
  assert.deepEqual(h.present, ['a', 'b']);
  h = undoHistory(h);
  assert.deepEqual(h.present, ['a']);
  h = redoHistory(h);
  assert.deepEqual(h.present, ['a', 'b']);
});

test('validateStickerCompliance catches oversized and wrong-dimension stickers', () => {
  const okReport = validateStickerCompliance({
    width: 512,
    height: 512,
    animated: true,
    durationMs: 3000,
    sizeBytes: 240 * 1024,
  });
  assert.equal(okReport.validDimensions, true);
  assert.equal(okReport.validDuration, true);
  assert.equal(okReport.validFileSize, true);
  assert.equal(okReport.warnings.length, 0);

  const badReport = validateStickerCompliance({
    width: 600,
    height: 600,
    animated: true,
    durationMs: 12000,
    sizeBytes: 800 * 1024,
  });
  assert.equal(badReport.validDimensions, false);
  assert.equal(badReport.validDuration, false);
  assert.equal(badReport.validFileSize, false);
  assert.equal(badReport.warnings.length, 3);
});

test('muxAnimatedWebP builds valid RIFF WEBP header with VP8X, ANIM, and ANMF chunks', () => {
  // Construct minimal synthetic single-frame RIFF WEBP with VP8L chunk
  const makeSyntheticWebP = () => {
    const vp8lPayload = new Uint8Array([0x2f, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    const buf = new Uint8Array(12 + 8 + vp8lPayload.length);
    buf.set(Buffer.from('RIFF'), 0);
    buf.set([20, 0, 0, 0], 4);
    buf.set(Buffer.from('WEBP'), 8);
    buf.set(Buffer.from('VP8L'), 12);
    buf.set([vp8lPayload.length, 0, 0, 0], 16);
    buf.set(vp8lPayload, 20);
    return buf;
  };

  const out = muxAnimatedWebP(
    [
      { webpBytes: makeSyntheticWebP(), durationMs: 120 },
      { webpBytes: makeSyntheticWebP(), durationMs: 150 },
    ],
    512,
    512,
    0
  );

  const str = Buffer.from(out).toString('ascii');
  assert.equal(str.slice(0, 4), 'RIFF');
  assert.equal(str.slice(8, 12), 'WEBP');
  assert.equal(str.slice(12, 16), 'VP8X');
  assert.ok(str.includes('ANIM'));
  assert.equal(str.split('ANMF').length - 1, 2);
});
