let ctx: CanvasRenderingContext2D | null | undefined;

function toRgba(color: string): [number, number, number, number] {
  if (ctx === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) return [0, 0, 0, 1];

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000000'; // an invalid color keeps this value
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);

  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

/** CSS color → #RRGGBB. input[type=color] has no alpha, so it is composited over `background`. */
export function cssColorToHex(color: string, background = '#ffffff'): string {
  const [r, g, b, a] = toRgba(color);
  const [br, bg, bb] = toRgba(background);

  return '#' + [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a)].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
