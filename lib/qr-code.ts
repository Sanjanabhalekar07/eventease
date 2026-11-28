const SIZE = 21;
const DATA_CODEWORDS = 19;
const ECC_CODEWORDS = 7;

function multiply(a: number, b: number) {
  let product = 0;
  while (b) {
    if (b & 1) product ^= a;
    a <<= 1;
    if (a & 0x100) a ^= 0x11d;
    b >>>= 1;
  }
  return product;
}

function errorCorrection(data: number[]) {
  let generator = [1];
  let root = 1;
  for (let i = 0; i < ECC_CODEWORDS; i++) {
    const next = Array(generator.length + 1).fill(0) as number[];
    generator.forEach((coefficient, index) => {
      next[index] ^= coefficient;
      next[index + 1] ^= multiply(coefficient, root);
    });
    generator = next;
    root = multiply(root, 2);
  }
  const remainder = Array(ECC_CODEWORDS).fill(0) as number[];
  for (const value of data) {
    const factor = value ^ remainder[0];
    remainder.shift();
    remainder.push(0);
    for (let i = 0; i < ECC_CODEWORDS; i++) remainder[i] ^= multiply(generator[i + 1], factor);
  }
  return remainder;
}

function formatBits() {
  const data = 1 << 3;
  let remainder = data << 10;
  while (remainder.toString(2).length - 1 >= 10) remainder ^= 0x537 << (remainder.toString(2).length - 1 - 10);
  return ((data << 10) | remainder) ^ 0x5412;
}

export function createBookingQr(value: string) {
  const payload = new TextEncoder().encode(value);
  if (payload.length > 17) throw new Error("Booking QR payload exceeds version 1 capacity.");

  const bits: number[] = [];
  const appendBits = (number: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((number >>> i) & 1);
  };
  appendBits(0b0100, 4);
  appendBits(payload.length, 8);
  for (const byte of payload) appendBits(byte, 8);
  for (let i = 0; i < Math.min(4, DATA_CODEWORDS * 8 - bits.length); i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
  for (let pad = 0; data.length < DATA_CODEWORDS; pad++) data.push(pad % 2 === 0 ? 0xec : 0x11);
  const codewords = [...data, ...errorCorrection(data)];

  const matrix = Array.from({ length: SIZE }, () => Array(SIZE).fill(false) as boolean[]);
  const reserved = Array.from({ length: SIZE }, () => Array(SIZE).fill(false) as boolean[]);
  const setFunction = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) { matrix[y][x] = dark; reserved[y][x] = true; }
  };
  const finder = (left: number, top: number) => {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const distance = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      setFunction(left + dx, top + dy, distance !== 2 && distance !== 4);
    }
  };
  finder(0, 0); finder(SIZE - 7, 0); finder(0, SIZE - 7);
  for (let i = 8; i < SIZE - 8; i++) { setFunction(i, 6, i % 2 === 0); setFunction(6, i, i % 2 === 0); }
  for (let i = 0; i < 9; i++) if (i !== 6) { setFunction(8, i, false); setFunction(i, 8, false); }
  for (let i = 0; i < 8; i++) { setFunction(SIZE - 1 - i, 8, false); setFunction(8, SIZE - 1 - i, false); }
  setFunction(8, SIZE - 8, true);

  let bitIndex = 0;
  let upward = true;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let vertical = 0; vertical < SIZE; vertical++) {
      const y = upward ? SIZE - 1 - vertical : vertical;
      for (let offset = 0; offset < 2; offset++) {
        const x = right - offset;
        if (reserved[y][x]) continue;
        const bit = bitIndex < codewords.length * 8 ? ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) : 0;
        bitIndex++;
        matrix[y][x] = Boolean(bit ^ ((x + y) % 2 === 0 ? 1 : 0));
      }
    }
    upward = !upward;
  }

  const format = formatBits();
  for (let i = 0; i <= 5; i++) matrix[i][8] = Boolean((format >>> i) & 1);
  matrix[7][8] = Boolean((format >>> 6) & 1);
  matrix[8][8] = Boolean((format >>> 7) & 1);
  matrix[8][7] = Boolean((format >>> 8) & 1);
  for (let i = 9; i < 15; i++) matrix[8][14 - i] = Boolean((format >>> i) & 1);
  for (let i = 0; i < 8; i++) matrix[8][SIZE - 1 - i] = Boolean((format >>> i) & 1);
  for (let i = 8; i < 15; i++) matrix[SIZE - 15 + i][8] = Boolean((format >>> i) & 1);
  matrix[SIZE - 8][8] = true;
  return matrix;
}
