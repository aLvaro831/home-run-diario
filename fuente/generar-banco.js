// Lee banco/*.txt, valida y escribe banco.json. Uso: node generar-banco.js [detalle]
// indices.json guarda la posición fija de cada respuesta: el progreso de los jugadores se apunta por posición,
// así que solo se añade al final. Una respuesta retirada deja su hueco (null). No lo borres ni lo ordenes.
const fs = require('fs'), path = require('path'), D = f => path.join(__dirname, f);
const { normalizar, raiz } = require('./norm.js');
const CATS = [['01-geografia','Geografía y países',42],['02-historia','Historia',35],['03-deportes','Deportes',42],['04-ciencia','Ciencia y naturaleza',35],['05-cine','Cine y televisión',28],['06-musica','Música',25],['07-videojuegos','Videojuegos y tecnología',25],['08-gastronomia','Gastronomía',25],['09-literatura','Literatura y arte',21],['10-cultura','Cultura general',35],['11-animales','Animales',21],['12-sociedad','Sociedad y curiosidades',16]];
const MIN = 50; // listas cerradas (países de Asia...) no dan para más
const errores = [], avisos = [], banco = [], textos = new Set(); let unidas = 0;
const indices = fs.existsSync(D('indices.json')) ? JSON.parse(fs.readFileSync(D('indices.json'), 'utf8')) : {};
for (const [f, cat, n] of CATS) {
  const bloques = fs.readFileSync(D('banco/' + f + '.txt'), 'utf8').replace(/\r/g, '').split(/^@/m).slice(1);
  if (bloques.length !== n) errores.push(`${f}: ${bloques.length} preguntas, deben ser ${n}`);
  for (const b of bloques) {
    const ls = b.split('\n').map(s => s.trim()).filter(Boolean), [, marca, pregunta] = ls[0].match(/^([OCP]+) (.*)$/);
    const id = banco.length + 1, et = `[${f.slice(0, 2)}] ${pregunta}`, personas = marca.includes('P'), k = normalizar(pregunta);
    if (textos.has(k)) errores.push(et + ': pregunta repetida'); textos.add(k);
    if (ls.length !== 6) errores.push(`${et}: ${ls.length - 1} líneas`);
    const todas = ls.slice(1).flatMap((l, nivel) => l.split(',').map(s => s.trim()).filter(Boolean).map(s => { const v = s.split('/').map(x => x.trim()).filter(Boolean); return { nivel, respuesta: v[0], variantes: v.slice(1) }; }));
    const items = [], nombre = new Map(), tronco = new Map();
    for (const it of todas) { // la misma respuesta escrita dos veces (plural, artículo, alias) se junta en la más fácil
      const a = normalizar(it.respuesta), r = raiz(it.respuesta), d = nombre.get(a) || (!personas && r && tronco.get(r));
      if (!a) { errores.push(`${et}: vacía «${it.respuesta}»`); continue; }
      if (d) { unidas++; d.variantes.push(it.respuesta, ...it.variantes); if (it.nivel === 4) { d.nivel = 4; } else if (d.nivel !== it.nivel) avisos.push(`${et}: «${it.respuesta}» (${it.nivel}) se une a «${d.respuesta}» (${d.nivel})`); continue; }
      items.push(it); nombre.set(a, it); if (r) tronco.set(r, it);
    }
    for (const it of items) it.variantes = it.variantes.filter(v => { const kv = normalizar(v), d = nombre.get(kv); if (!kv || d === it) return false; if (d) { avisos.push(`${et}: la variante «${v}» de «${it.respuesta}» ya es «${d.respuesta}»`); return false; } nombre.set(kv, it); return true; });
    if (personas) { // se acepta el apellido solo, si no es ambiguo
      const suf = new Map();
      for (const it of items) { const p = it.respuesta.split(' '); for (let i = 1; i < p.length; i++) { const s = p.slice(i).join(' '), ks = normalizar(s); if (ks.length < 3 || /^(de|del|i|ii|iii|iv|v|vi|vii|viii|ix|x|xiv|jr)( |$)/.test(ks)) continue; suf.set(ks, suf.has(ks) && suf.get(ks).it !== it ? { it: null } : { it, s }); } }
      for (const [ks, { it, s }] of suf) if (it && !nombre.has(ks)) { it.variantes.push(s); nombre.set(ks, it); }
    }
    const c = [0, 1, 2, 3, 4].map(v => items.filter(x => x.nivel === v).length);
    if (c[4] !== 1) errores.push(`${et}: ${c[4]} imposibles`);
    if (c.slice(0, 4).some(x => x < 3) || items.length < MIN) errores.push(`${et}: pocas respuestas ${c.join('/')}`);
    const orden = indices[id] || (indices[id] = []), pos = new Map(orden.map((x, i) => [x, i]));
    const respuestas = orden.map(() => null), niveles = orden.map(() => '0');
    const pon = (it, i) => { respuestas[i] = [it.respuesta, ...it.variantes]; niveles[i] = String(it.nivel); };
    const nuevas = [];
    for (const it of items) { let i = pos.get(normalizar(it.respuesta)); if (i === undefined || respuestas[i]) i = it.variantes.map(v => pos.get(normalizar(v))).find(j => j !== undefined && !respuestas[j]); if (i === undefined) nuevas.push(it); else pon(it, i); }
    for (const it of nuevas) { orden.push(normalizar(it.respuesta)); pon(it, orden.length - 1); }
    banco.push({ id, categoria: cat, tipo: personas ? 'personas' : marca.includes('C') ? 'creativa' : 'objetiva', pregunta, respuestas, niveles: niveles.join('') });
  }
}
if (process.argv[2]) console.log(avisos.join('\n'));
console.log('avisos', avisos.length, 'unidas', unidas); console.log('ERRORES', errores.join('\n') || 'ninguno');
const cu = [0, 1, 2, 3, 4].map(v => banco.reduce((s, p) => s + p.respuestas.filter((r, i) => r && +p.niveles[i] === v).length, 0));
console.log({ preguntas: banco.length, respuestas: cu.reduce((a, b) => a + b), porNivel: cu.join('/'), minimo: Math.min(...banco.map(p => p.respuestas.filter(Boolean).length)), huecos: banco.reduce((s, p) => s + p.respuestas.filter(r => !r).length, 0) });
if (!errores.length) { fs.writeFileSync(D('indices.json'), JSON.stringify(indices)); fs.writeFileSync(D('banco.json'), JSON.stringify(banco)); console.log('banco.json', (fs.statSync(D('banco.json')).size / 1024).toFixed(0), 'KB'); }
process.exitCode = errores.length ? 1 : 0;
