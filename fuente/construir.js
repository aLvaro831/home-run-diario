// Genera ../publicar/index.html. Uso: npm install (solo la primera vez), node generar-banco.js && node construir.js
const fs = require('fs'), path = require('path'), D = f => path.join(__dirname, f);
const banco = JSON.parse(fs.readFileSync(D('banco.json'), 'utf8'));
const norm = fs.readFileSync(D('norm.js'), 'utf8').replace(/^if \(typeof module.*$/m, '').trim();
const entiende = fs.readFileSync(D('entiende.js'), 'utf8').replace(/^if \(typeof module.*$/m, '').trim();
const sinonimos = fs.readFileSync(D('sinonimos.txt'), 'utf8').replace(/\r/g, '').split('\n').filter(l => /^[=~]/.test(l)).join('\n');
const fuente = (f, n, p) => `@font-face{font-family:"${n}";font-weight:${p};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(D(`node_modules/@fontsource/${f}/files/${f}-latin-${p}-normal.woff2`)).toString('base64')}) format("woff2")}`;
const fuentes = '/* Barlow y Barlow Condensed, licencia SIL OFL 1.1 */\n' + [['barlow-condensed', 'Barlow Condensed', 600], ['barlow-condensed', 'Barlow Condensed', 700], ['barlow', 'Barlow', 400], ['barlow', 'Barlow', 600]].map(x => fuente(...x)).join('\n');
const json = '[\n' + banco.map(p => JSON.stringify(p)).join(',\n') + '\n]';
if (json.includes('</')) throw 'el banco contiene </';
const escena = require('esbuild').buildSync({ entryPoints: [D('escena/estadio.js')], bundle: true, minify: true, write: false, format: 'iife', globalName: 'EscenaHRD', target: 'es2020', legalComments: 'none' }).outputFiles[0].text;
if (/<\/script/i.test(escena)) throw 'la escena contiene </script';
const html = fs.readFileSync(D('plantilla.html'), 'utf8').replace('/*ESCENA*/', () => '/* Incluye three.js (licencia MIT, three.js authors) */\n' + escena).replace('/*SONIDO*/', () => fs.readFileSync(D('sonido.js'), 'utf8')).replace('/*FUENTES*/', () => fuentes).replace('/*ENTIENDE*/', () => entiende).replace('/*SINONIMOS*/', () => sinonimos).replace('/*BANCO*/', () => json).replace('/*NORM*/', () => norm);
fs.mkdirSync(D('../publicar'), { recursive: true }); fs.writeFileSync(D('../publicar/index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB, comprimido', (require('zlib').gzipSync(html).length / 1024).toFixed(0) + ' KB');
