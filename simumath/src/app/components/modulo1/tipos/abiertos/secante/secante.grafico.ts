import type { DibujarMetodo } from '../../../../../shared/models/metodo.model';

export const dibujarSecante: DibujarMetodo = (ctx, rect, contexto) => {
  const { aX, aY, iteraciones, pasoActual } = contexto;
  if (!iteraciones.length) return;
  const paso = Math.max(0, pasoActual);
  const fila = iteraciones[paso];
  if (!fila) return;

  const xPrev = Number(fila['xAnterior']);
  const xCur = Number(fila['xPrev']);
  if (!Number.isFinite(xPrev) || !Number.isFinite(xCur) || xPrev === xCur) return;

  const fPrev = Number(fila['fxAnterior']);
  const fCur = Number(fila['fxActual']);
  if (!Number.isFinite(fPrev) || !Number.isFinite(fCur)) return;

  const pendiente = (fCur - fPrev) / (xCur - xPrev);
  const xNext = Number(fila['x']);

  ctx.save();
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  const x0g = Math.min(xPrev, xCur);
  const x1g = Math.max(xPrev, xCur);
  const margen = (x1g - x0g) * 0.25 || 0.5;
  const sx0 = x0g - margen;
  const sx1 = x1g + margen;
  const sy0 = fPrev + pendiente * (sx0 - xPrev);
  const sy1 = fPrev + pendiente * (sx1 - xPrev);
  ctx.moveTo(aX(sx0), aY(sy0));
  ctx.lineTo(aX(sx1), aY(sy1));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(aX(xPrev), aY(fPrev), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(aX(xCur), aY(fCur), 4, 0, Math.PI * 2);
  ctx.fill();

  if (Number.isFinite(xNext)) {
    ctx.strokeStyle = 'rgba(14,165,233,0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(aX(xNext), rect.y + rect.alto);
    ctx.lineTo(aX(xNext), aY(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(aX(xNext), aY(0), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(11,36,71,0.85)';
    ctx.fillText(`xₙ₊₁ ≈ ${xNext.toFixed(4)}`, aX(xNext), aY(0) - 8);
  }
  ctx.restore();
};
