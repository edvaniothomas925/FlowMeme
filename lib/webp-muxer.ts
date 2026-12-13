/**
 * Pure TypeScript RIFF Animated WebP Muxer
 * Combines single-frame WebP blobs (with VP8, VP8L, or ALPH+VP8 chunks)
 * into a compliant Animated WebP container (VP8X + ANIM + ANMF frames).
 */

export interface WebPFrameInput {
  webpBytes: Uint8Array;
  durationMs: number;
}

function readFourCC(buf: Uint8Array, offset: number): string {
  return String.fromCharCode(
    buf[offset],
    buf[offset + 1],
    buf[offset + 2],
    buf[offset + 3]
  );
}

function readUInt32LE(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] |
      (buf[offset + 1] << 8) |
      (buf[offset + 2] << 16) |
      (buf[offset + 3] << 24)) >>>
    0
  );
}

function writeUInt32LE(buf: Uint8Array, offset: number, val: number) {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
  buf[offset + 3] = (val >>> 24) & 0xff;
}

function writeUInt24LE(buf: Uint8Array, offset: number, val: number) {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
}

function writeFourCC(buf: Uint8Array, offset: number, fourcc: string) {
  for (let i = 0; i < 4; i++) {
    buf[offset + i] = fourcc.charCodeAt(i);
  }
}

export interface ExtractedWebPPayload {
  payloadChunks: Uint8Array[];
  hasAlpha: boolean;
}

export function extractWebPFrameChunks(webpBytes: Uint8Array): ExtractedWebPPayload {
  if (
    webpBytes.length < 12 ||
    readFourCC(webpBytes, 0) !== 'RIFF' ||
    readFourCC(webpBytes, 8) !== 'WEBP'
  ) {
    throw new Error('Dados WebP inválidos ao processar frame.');
  }

  const chunks: Uint8Array[] = [];
  let hasAlpha = false;
  let offset = 12;

  while (offset + 8 <= webpBytes.length) {
    const fourcc = readFourCC(webpBytes, offset);
    const size = readUInt32LE(webpBytes, offset + 4);
    const paddedSize = size + (size % 2);
    const chunkEnd = Math.min(webpBytes.length, offset + 8 + paddedSize);

    if (fourcc === 'VP8 ' || fourcc === 'VP8L' || fourcc === 'ALPH') {
      if (fourcc === 'ALPH' || fourcc === 'VP8L') {
        hasAlpha = true;
      }
      chunks.push(webpBytes.slice(offset, chunkEnd));
    }

    offset += 8 + paddedSize;
  }

  if (chunks.length === 0) {
    throw new Error('Frame WebP sem dados VP8/VP8L.');
  }

  return { payloadChunks: chunks, hasAlpha };
}

export function muxAnimatedWebP(
  frames: WebPFrameInput[],
  width: number,
  height: number,
  loopCount = 0
): Uint8Array {
  if (frames.length === 0) {
    throw new Error('É necessário pelo menos um frame para gerar WebP animado.');
  }

  const parsedFrames = frames.map((f) => ({
    ...extractWebPFrameChunks(f.webpBytes),
    durationMs: Math.max(10, Math.round(f.durationMs)),
  }));

  const anyAlpha = parsedFrames.some((f) => f.hasAlpha);

  // VP8X chunk (18 bytes total: 8 header + 10 payload)
  const vp8x = new Uint8Array(18);
  writeFourCC(vp8x, 0, 'VP8X');
  writeUInt32LE(vp8x, 4, 10);
  // Flags: bit 4 (0x10) = Alpha, bit 1 (0x02) = Animation
  vp8x[8] = 0x02 | (anyAlpha ? 0x10 : 0x00);
  writeUInt24LE(vp8x, 12, width - 1);
  writeUInt24LE(vp8x, 15, height - 1);

  // ANIM chunk (14 bytes total: 8 header + 6 payload)
  const anim = new Uint8Array(14);
  writeFourCC(anim, 0, 'ANIM');
  writeUInt32LE(anim, 4, 6);
  // Background color BGRA (transparent)
  anim[8] = 0;
  anim[9] = 0;
  anim[10] = 0;
  anim[11] = 0;
  // Loop count (0 = infinite)
  anim[12] = loopCount & 0xff;
  anim[13] = (loopCount >>> 8) & 0xff;

  // ANMF chunks
  const anmfChunks: Uint8Array[] = [];
  for (const frame of parsedFrames) {
    const payloadLen = frame.payloadChunks.reduce((acc, c) => acc + c.length, 0);
    const anmfPayloadSize = 16 + payloadLen;
    const totalLen = 8 + anmfPayloadSize + (anmfPayloadSize % 2);
    const anmf = new Uint8Array(totalLen);

    writeFourCC(anmf, 0, 'ANMF');
    writeUInt32LE(anmf, 4, anmfPayloadSize);
    // X=0, Y=0
    writeUInt24LE(anmf, 8, 0);
    writeUInt24LE(anmf, 11, 0);
    // Width-1, Height-1
    writeUInt24LE(anmf, 14, width - 1);
    writeUInt24LE(anmf, 17, height - 1);
    // Duration ms
    writeUInt24LE(anmf, 20, frame.durationMs);
    // Flags: disposal = 1 (dispose to background) | blending = 1 (do not blend, overwrite)
    anmf[23] = 0x03;

    let pos = 24;
    for (const chunk of frame.payloadChunks) {
      anmf.set(chunk, pos);
      pos += chunk.length;
    }

    anmfChunks.push(anmf);
  }

  const bodyLen =
    4 + // 'WEBP'
    vp8x.length +
    anim.length +
    anmfChunks.reduce((acc, c) => acc + c.length, 0);

  const out = new Uint8Array(8 + bodyLen);
  writeFourCC(out, 0, 'RIFF');
  writeUInt32LE(out, 4, bodyLen);
  writeFourCC(out, 8, 'WEBP');

  let cursor = 12;
  out.set(vp8x, cursor);
  cursor += vp8x.length;
  out.set(anim, cursor);
  cursor += anim.length;
  for (const anmf of anmfChunks) {
    out.set(anmf, cursor);
    cursor += anmf.length;
  }

  return out;
}
