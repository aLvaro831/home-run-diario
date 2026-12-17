// Normalización compartida: el generador la usa para validar y se incrusta tal cual en el juego.
const PREFIJOS = new Set(['rio','monte','isla','islas','mar','lago','ciudad','pico','volcan','desierto','queso','salsa','cabo','golfo','estadio','museo','parque','sierra','the','don','doña','dr','dra','capitan','rey','reina','emperador','batalla','guerra','imperio','super','tarta','zumo','sopa','danza','baile','mineral','hueso','constelacion','cerveza','vino','provincia','libro','pelicula']);
const VACIAS = new Set(['el','la','los','las','un','una','unos','unas','de','del','y','al','the','of','and','en','con','para','por','se','lo']);
function normalizar(t) {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' y ').replace(/\+/g, ' plus ').replace(/#/g, ' sharp ')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(el|la|los|las|un|una|unos|unas) (?=.)/, '');
}
function singular(p) {
  if (p.length < 4) return p;
  if (p.endsWith('ces')) return p.slice(0, -3) + 'z';
  if (p.endsWith('es') && !/[aeiou]/.test(p[p.length - 3])) return p.slice(0, -2);
  if (p.endsWith('s')) return p.slice(0, -1);
  return p;
}
// Las formas en -e (chicle/chicles, coche/coches) se igualan quitando la e final.
function raiz(t) {
  return normalizar(t).split(' ').filter(p => !VACIAS.has(p)).map(p => { const s = singular(p); return s.length > 4 && s.endsWith('e') ? s.slice(0, -1) : s; }).join('');
}
function sinPrefijo(t) {
  const p = normalizar(t).split(' ');
  let i = 0;
  if (p.length > 1 && PREFIJOS.has(p[0])) { i = 1; while (i < p.length - 1 && VACIAS.has(p[i])) i++; }
  return i ? p.slice(i).join(' ') : '';
}
if (typeof module !== 'undefined') module.exports = { normalizar, raiz, sinPrefijo, singular };
