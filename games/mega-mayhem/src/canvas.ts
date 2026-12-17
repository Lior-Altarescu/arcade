export const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
export function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  f: string | CanvasGradient,
) {
  ctx.fillStyle = f;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
export function label(
  t: string | number,
  x: number,
  y: number,
  size: number,
  color = "white",
  align: CanvasTextAlign = "center",
  stroke = 4,
) {
  ctx.font = "1000 " + size + "px monospace";
  ctx.textAlign = align;
  ctx.strokeStyle = "#090a20";
  ctx.lineWidth = stroke;
  ctx.lineJoin = "round";
  if (stroke) ctx.strokeText(String(t), x, y);
  ctx.fillStyle = color;
  ctx.fillText(String(t), x, y);
}
export function glow(x: number, y: number, r: number, f: string) {
  let g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, f);
  g.addColorStop(1, f.slice(0, 7) + "00");
  rect(x - r, y - r, r * 2, r * 2, g);
}
