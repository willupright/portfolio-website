// Regions in the sheet prepared from IMG_7767/IMG_7768, retaining pencil textures.
const regions = {
  mountains: [17, 178, 417, 92], rock: [552, 128, 209, 222],
  stick: [909, 115, 379, 236], tree: [1419, 17, 287, 426],
  gobbler: [19, 466, 422, 391], run1: [558, 459, 251, 409],
  run2: [956, 470, 276, 398], duck: [1332, 546, 419, 251],
} as const;
export function paintSprite(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, name: keyof typeof regions, x: number, y: number, width: number, height: number) {
  const [sx, sy, sw, sh] = regions[name];
  ctx.drawImage(atlas, sx, sy, sw, sh, x, y, width, height);
}
