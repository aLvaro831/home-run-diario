// Compara lo que escribe el jugador con las respuestas de una pregunta. Se incrusta tal cual en el juego, después de norm.js.
// Orden: igual -> misma raíz -> suena igual -> título incompleto -> mismo significado (sinonimos.txt) -> errata.
const LIGERAS = new Set('a al ante como cuando que quien este esta ese esa esto eso me te se nos os mi mis tu tus su sus muy mucho mucha muchos muchas mas algo alguien alguno alguna es son ser estar estoy esta estan hay haber hacer hago hace hacen haciendo hecho tener tengo tiene tienen teniendo ir voy va van yendo irse irme poner ponerse ponerme pongo pone dar dando doy da darse quedarse quedarme volverse todo toda todos todas cosa cosa cosas tipo cada otro otra otros otras sobre hasta desde entre ya tan bien uno dos persona personas tienes tenemos teneis eres somos sois he ha has han hemos habia habian irnos iros vamos vas fui fue estamos estais haces hacemos pones ponen ponerte ponernos das dan quiero quiere quieren puedo puede'.split(' '));
const NO_VERBO = new Set('pedo pedos paja pajas casa nada llama cama vela mesa rio vino pera pila pelo mano cara carta puerta cuenta copa corona cosa rama rana rosa silla manga capa taza marca bala ala sala mora lana lata mina pata bota gorra barra dedo lado luna mono nube oro palo pato pico pie plato polo punto queso rata rayo red rey ropa saco seta sol suelo techo tela tarta tigre toro torre tren vaca vaso zorro carro cubo cuero cuerda huevo hueso lengua leche pollo burro banco barco baco aro arena ave boda bolso caja calle cabo caso cera cero clase cola corte coro corto cola hora hoja isla jarra jefe juez lago lazo libro lima lobo loro madre moto muro obra ola ojo olla padre papa papel pared parte paso pena perro piso poste primo pulpo regla sopa sombra tabla talla tema tierra tiza traje trapo uva viento vida'.split(' '));
function infinitivos(p) { // infinitivos de los que puede venir una palabra: nadando, nado, natación no (va en sinonimos.txt)
  const s = new Set(), m = p.match(/^(.*[aei]r)(me|te|se|nos|os|lo|la|le|los|las|les|selo|sela|melo|mela|telo|tela)$/); if (m) s.add(m[1]);
  if (/[aei]r$/.test(p) && p.length > 3) s.add(p);
  const g = p.replace(/(ndo)(me|te|se|lo|la|le|los|las|les|nos)$/, '$1'); let x;
  if ((x = g.match(/^(.+)ando$/))) s.add(x[1] + 'ar'); if ((x = g.match(/^(.+?)(iendo|yendo)$/))) { s.add(x[1] + 'er'); s.add(x[1] + 'ir'); }
  if (s.size || NO_VERBO.has(p) || p.length < 4) return s;
  if ((x = p.match(/^(.{2,})(acion|amiento|ador|adora|ado|ada|amos|aba|aban|aste|aron)$/))) s.add(x[1] + 'ar');
  if ((x = p.match(/^(.{2,})(icion|imiento|edor|edora|ido|ida|emos|imos|ia|ian|iste|ieron)$/))) { s.add(x[1] + 'er'); s.add(x[1] + 'ir'); }
  if ((x = p.match(/^(.{3,}?)(o|a|e|an|en|as|es)$/))) for (const t of ['ar', 'er', 'ir']) s.add(x[1] + t);
  if ((x = p.match(/^(.+?)(ie|ue)([^aeiou]{1,2})(o|a|e|an|en|as|es)$/))) for (const t of ['ar', 'er', 'ir']) s.add(x[1] + (x[2] === 'ie' ? 'e' : 'o') + x[3] + t); // duermo, pienso
  return s;
}
const fono = t => t.replace(/ /g, '').replace(/ch/g, '1').replace(/h/g, '').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'G').replace(/c(?=[ei])/g, 's').replace(/g(?=[ei])/g, 'j').replace(/z/g, 's').replace(/c/g, 'k').replace(/G/g, 'g').replace(/x/g, 's').replace(/w/g, 'u').replace(/y$/g, 'i').replace(/(.)\1+/g, '$1');
const ROMANOS = Object.fromEntries('i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi xvii xviii xix xx'.split(' ').map((r, i) => [i + 1, r]));
const cifras = t => t.split(' ').filter(p => /\d/.test(p) || /^[ivx]+$/.test(p)).sort().join(' ');
function distancia(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let dos = [], ant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const f = [i];
    for (let j = 1; j <= b.length; j++) {
      f[j] = Math.min(ant[j] + 1, f[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) f[j] = Math.min(f[j], dos[j - 2] + 1);
    }
    dos = ant; ant = f;
  }
  return ant[b.length];
}
function crearEntendedor(texto, vocabulario) {
  // sinonimos.txt: «= a, b» significan lo mismo en cualquier pregunta; «~ a, b | c, d» son afines y solo valen en las creativas (c y d no se confunden entre sí)
  const claves = new Map(), voc = vocabulario || new Set();
  const trozos = t => { const p = normalizar(t).split(' ').filter(Boolean).map(x => x === 'sin' || x === 'nunca' ? 'no' : x); const q = p.filter(x => !VACIAS.has(x) && !LIGERAS.has(x)); return q.some(x => x !== 'no') ? q : p.filter(x => !VACIAS.has(x)); };
  const base = p => { const i = infinitivos(p); return /(ar|er|ir)(me|te|se|nos|lo|la|le|los|las)$|ndo(me|te|se|lo|la)?$/.test(p) && i.size ? [...i][0] : p.length > 4 && singular(p).endsWith('e') ? singular(p).slice(0, -1) : singular(p); };
  texto.split('\n').forEach((l, g) => {
    const m = l.match(/^([=~])\s*(.+)$/); if (!m) return; const [izq, der = ''] = m[2].split('|');
    [izq, der].forEach((lado, d) => lado.split(',').map(s => s.trim()).filter(Boolean).forEach(s => { const k = trozos(s).map(base).join(' '); if (!k) return; if (!claves.has(k)) claves.set(k, []); claves.get(k).push([g, d, m[1] === '=']); }));
  });
  function unidades(t) { // corta el texto en ideas: las frases del diccionario cuentan como una sola
    const p = trozos(t), b = p.map(base), u = []; let no = false;
    for (let i = 0; i < p.length;) {
      let n = Math.min(4, p.length - i), hecho = false;
      for (; n > 1; n--) { const k = b.slice(i, i + n).join(' '); if (claves.has(k)) { u.push({ k, p: k, inf: new Set(), g: claves.get(k) }); i += n; hecho = true; break; } }
      if (hecho) continue;
      if (p[i] === 'no') { no = true; i++; continue; }
      const inf = infinitivos(p[i]); let g = claves.get(b[i]) || []; if (!g.length) for (const v of inf) if (claves.has(v)) g = g.concat(claves.get(v));
      u.push({ k: b[i], p: p[i], inf, g }); i++;
    }
    return { u, no };
  }
  function parecido(a, b, creativa) {
    if (a.k === b.k || a.inf.has(b.k) || b.inf.has(a.k)) return 1;
    if (a.inf.size && b.inf.size) for (const x of a.inf) if (x.length > 5 && b.inf.has(x)) return .92; // cancelen / cancelado
    let m = 0; for (const [g, d, f] of a.g) for (const [h, e] of b.g) if (g === h) m = Math.max(m, f ? .95 : creativa && !(d && e) ? .75 : 0);
    if (m) return m;
    if (a.k.length >= 6 && a.k[0] === b.k[0] && !/\d/.test(a.k + b.k) && a.k.slice(0, -1) !== b.k.slice(0, -1) && !voc.has(a.p) && distancia(a.k, b.k, 1) <= 1) return .9;
    return 0;
  }
  function crearIndice(p, respuestas) {
    const exacto = new Map(), raices = new Map(), cortos = new Map(), sonido = new Map(), textos = [], ideas = [], df = new Map();
    const pon = (m, k, i) => { if (k) m.set(k, m.has(k) && m.get(k) !== i ? -1 : i); };
    respuestas.forEach((r, i) => {
      if (!r) return; const vistas = new Set();
      for (const t of [r.respuesta, ...r.variantes]) {
        const k = normalizar(t); if (!exacto.has(k)) exacto.set(k, i); textos.push([k, i]);
        pon(raices, raiz(t), i); pon(raices, k.replace(/ /g, ''), i); pon(cortos, sinPrefijo(t), i); pon(sonido, fono(singular(k)), i);
        if (p.tipo !== 'personas') { const x = unidades(t); ideas.push([x, i, r.nivel, cifras(k)]); x.u.forEach(y => vistas.add(y.k)); }
      }
      for (const k of vistas) df.set(k, (df.get(k) || 0) + 1);
    });
    return { exacto, raices, cortos, sonido, textos, ideas, df, creativa: p.tipo === 'creativa', animales: /animal|mam[ií]fer/i.test(p.pregunta) };
  }
  function porSentido(ind, texto) {
    const q = unidades(texto), w = y => 1 / (1 + Math.log(ind.df.get(y.k) || 1)), cif = cifras(normalizar(texto)), cr = ind.creativa; if (!q.u.length) return -1;
    let mejor = [0];
    for (const [a, i, nivel, suyas] of ind.ideas) {
      if (a.no !== q.no || !a.u.length) continue;
      if ((cif || !cr) && cif !== suyas) continue;
      let sq = 0, tq = 0, sa = 0, ta = 0, cal = 0, cabeza = false;
      for (const y of q.u) { let m = 0; for (const z of a.u) m = Math.max(m, parecido(y, z, cr)); tq += w(y); if (m) { sq += w(y); cal += m * w(y); if (y === q.u[0] && m > .9) cabeza = true; } }
      if (!sq) continue;
      for (const z of a.u) { let m = 0; for (const y of q.u) m = Math.max(m, parecido(y, z, cr)); ta += w(z); if (m) sa += w(z); }
      const cq = sq / tq, ca = sa / ta;
      if (!(cr ? (cq > .99 && ca >= .5) || (ca > .99 && (cq >= .45 || (cabeza && nivel < 2 && q.u.length < 4))) || (cq >= .66 && ca >= .66) : (cq > .99 && ca >= .66) || (ca > .99 && cq >= .66))) continue;
      if (nivel > 2 && (cq < .6 || ca < .8)) continue; // las más raras hay que decirlas de verdad, no rozarlas
      const n = cal / tq * .6 + cq * .2 + ca * .2; // a igualdad de sentido gana la respuesta más común
      if (n > mejor[0] + .02 || (n > mejor[0] - .02 && nivel < mejor[2])) mejor = [n, i, nivel];
    }
    return mejor[0] ? mejor[1] : -1;
  }
  function buscar(ind, texto) { // devuelve la posición de la respuesta o -1
    const k = normalizar(texto); if (!k) return -1;
    const ok = v => v !== undefined && v >= 0;
    let v = ind.exacto.get(k); if (ok(v)) return v;
    v = ind.raices.get(raiz(texto)); if (ok(v)) return v;
    v = ind.raices.get(k.replace(/ /g, '')); if (ok(v)) return v;
    const s = sinPrefijo(texto); if (s) { v = ind.exacto.get(s); if (ok(v)) return v; }
    v = ind.cortos.get(k); if (ok(v)) return v;
    if (k.length < 3) return -1;
    const ro = k.replace(/\b\d+$/, x => ROMANOS[x] || x); if (ro !== k) { v = ind.exacto.get(ro); if (ok(v)) return v; } // felipe 2
    if (ind.animales && /^[a-z]+a$/.test(k)) for (const m of [k.slice(0, -1), k.slice(0, -1) + 'o']) { v = ind.exacto.get(m); if (ok(v)) return v; } // leona, perra
    const cif = cifras(k), f = fono(singular(k)); v = f.length > 2 ? ind.sonido.get(f) : -1; if (ok(v) && !cif) return v;
    const letras = t => t.replace(/ /g, '').length;
    if (k.length >= 4 && !/\d/.test(k)) { const c = new Set(); for (const [t, i] of ind.textos) if ((' ' + t + ' ').includes(' ' + k + ' ') && letras(k) >= letras(t) / 2) c.add(i); if (c.size === 1) return [...c][0]; } // título incompleto
    v = porSentido(ind, texto); if (v >= 0) return v;
    if (k.length < 5 || k.split(' ').every(p => voc.has(p) || VACIAS.has(p))) return -1; // palabras bien escritas: no es una errata
    const max = f.length >= 12 ? 3 : f.length >= 8 ? 2 : 1; let mejor = 9, quien = -1;
    for (const [t, i] of ind.textos) { if (cif !== cifras(t) || t.length < 4) continue; const g = fono(singular(t)); if (g[0] !== f[0]) continue; const d = distancia(f, g, max); if (d > max || d / g.length > .26) continue; if (d < mejor) { mejor = d; quien = i; } else if (d === mejor && i !== quien) quien = -2; }
    return quien >= 0 ? quien : -1;
  }
  return { crearIndice, buscar, unidades };
}
if (typeof module !== 'undefined') module.exports = { crearEntendedor, distancia, fono, infinitivos };
