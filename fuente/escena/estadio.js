// Escena 3D de Home Run Diario: lanzamiento, golpeo a cámara lenta, vuelo con cámara de seguimiento, fuego y caída.
import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, PointLight, FogExp2, Color, Vector3, Quaternion, Group, Mesh, Points, InstancedMesh, Object3D, BufferGeometry, BufferAttribute, SphereGeometry, RingGeometry, CircleGeometry, TorusGeometry, PlaneGeometry, LatheGeometry, Vector2, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Sprite, SpriteMaterial, CatmullRomCurve3, ACESFilmicToneMapping, PCFSoftShadowMap, AdditiveBlending, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, DoubleSide, DynamicDrawUsage } from 'three';
import { crearJugador, colocar, swing, lanza, enGuardia, agachado, crearBate, camiseta, mat } from './jugador.js';
import { crearMundo, LUNA, RLUNA, COSTA, lienzo, textura } from './mundo.js';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), lim = (v, a, b) => Math.max(a, Math.min(b, v)), mez = (a, b, t) => a + (b - a) * t;
const paso = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, al = (a, b) => a + Math.random() * (b - a);
const Y = V(0, 1, 0), RB = .037;
const LENTO = [.085, .07, .06, .05, .036], CRUCERO = [40, 74, 112, 158], APICE = [.15, .21, .19, .2], TAM = [.15, .19, .24, .3, .34];
const FUEGO = [null, // rampa de color por rareza: núcleo, medio, borde
  [[1, .66, .22], [1, .3, .04], [.5, .05, 0]], [[1, .72, .26], [1, .34, .04], [.7, .08, .01]], [[1, .86, .42], [1, .46, .06], [.95, .16, .01]], [[.45, .75, 1], [.12, .28, 1], [.42, .06, 1]]];
const FESTEJO = [[1, .8, .27], [1, .38, .32], [.35, .68, 1], [.74, .54, 1], [.39, .84, .51], [1, 1, 1]];

export function crearEstadio({ canvas, enJuego, perfil, Son, bombillas, calma }) {
  const rd = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  rd.toneMapping = ACESFilmicToneMapping; rd.toneMappingExposure = 1.12; rd.shadowMap.enabled = true; rd.shadowMap.type = PCFSoftShadowMap;
  const es = new Scene(), cam = new PerspectiveCamera(50, 1, .08, 9000); es.fog = new FogExp2('#0f1d2e', .00062);
  const M = crearMundo(); es.add(M.mundo, M.cielo, M.luna, M.tierra);
  const hemi = new HemisphereLight('#b8cdea', '#54452f', 1.15), foco = new DirectionalLight('#fff3dc', 2.7), contra = new DirectionalLight('#8fb7ff', 1.25);
  foco.castShadow = true; foco.shadow.mapSize.set(2048, 2048); Object.assign(foco.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 90 }); foco.shadow.bias = -.0004; foco.shadow.normalBias = .02; contra.position.set(-40, 34, -50);
  es.add(hemi, foco, foco.target, contra);

  /* ---- jugadores ---- */
  const tinta = new MeshStandardMaterial({ color: '#d5392c', roughness: .75 }), rival = mat('#24405c', .8), telaL = mat('#f3eddd', .85), telaV = mat('#8e9aa6', .85);
  const matTela = new MeshStandardMaterial({ roughness: .85 }), matRival = new MeshStandardMaterial({ roughness: .85, map: camiseta('#8e9aa6', '#16293d', '27', false) });
  const bat = crearJugador({ tela: matTela, liso: telaL, tinta, casco: true, guantillas: true, detalle: true, piel: '#c98f68' });
  bat.poloCodo = [V(.2, -1, -.35), V(-.9, -.35, -.5)]; bat.raiz.position.set(-1.02, 0, -.12); bat.raiz.rotation.y = Math.PI / 2; es.add(bat.raiz);
  const bate = crearBate(); bat.raiz.add(bate);
  const R = (x, z, o) => { const j = crearJugador({ tela: matRival, liso: telaV, tinta: rival, pantalon: mat('#b7bec4', .9), ...o }); j.raiz.position.set(x, 0, z); j.raiz.rotation.y = Math.atan2(-x, -z); j.x0 = x; j.z0 = z; j.f0 = Math.abs(x * 1.3 + z); es.add(j.raiz); return j; };
  const cat = R(.05, 1.5, { receptor: true, guante: true, detalle: true, piel: '#8d5a3b' }); cat.raiz.rotation.y = Math.PI;
  const lan = R(0, -18.5, { cara: true, guante: true, piel: '#e0ac84', pelo: '#5a3a1c' }); lan.raiz.rotation.y = 0; lan.raiz.position.y = .25;
  const inter = [[17.5, -23], [8.5, -37], [-8.5, -37], [-17.5, -23]].map(([x, z], i) => R(x, z, { guante: true, sombra: false, piel: ['#c98f68', '#8d5a3b', '#e0ac84', '#c98f68'][i] }));

  /* ---- pelota ---- */
  const tb = textura(lienzo(512, 256, (g, w, h) => {
    g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(120,90,60,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let i = 0; i < 520; i++) { const t = i / 520 * 4 * Math.PI, a = Math.PI / 2 - (Math.PI / 2 - .42) * Math.cos(t), b = t / 2 + .42 * Math.sin(2 * t), x = ((b / (2 * Math.PI)) % 1 + 1) % 1 * w, y = a / Math.PI * h; g.fillStyle = '#b9b0a0'; g.fillRect(x - .8, y - .8, 1.6, 1.6); if (i % 5 === 0) { g.strokeStyle = '#c8281e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 7 / Math.max(.3, Math.sin(a)), y - 5); g.lineTo(x, y); g.lineTo(x + 7 / Math.max(.3, Math.sin(a)), y - 5); g.stroke(); } }
  }));
  const bola = new Group(), piel = new Mesh(new SphereGeometry(1, 28, 20), new MeshStandardMaterial({ map: tb, roughness: .6, emissive: '#554b3c', emissiveMap: tb, emissiveIntensity: .6 })); piel.castShadow = true; bola.add(piel); es.add(bola);
  const sombraB = new Mesh(new CircleGeometry(1, 20), new MeshBasicMaterial({ color: '#000', transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); sombraB.rotation.x = -Math.PI / 2; es.add(sombraB);
  const luz = new PointLight('#ff8a30', 0, 60, 1.6); es.add(luz);
  const brillo = textura(lienzo(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.2, 'rgba(255,255,255,.5)'); q.addColorStop(.5, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  const halo = new Sprite(new SpriteMaterial({ map: brillo, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })); es.add(halo);
  const estrella = new Sprite(new SpriteMaterial({ map: textura(lienzo(256, 256, g => { g.translate(128, 128); for (let i = 0; i < 14; i++) { g.rotate(Math.PI * 2 / 14 + (i % 3) * .04); const l = i % 2 ? 70 : 124, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -7); g.lineTo(l, 0); g.lineTo(0, 7); g.fill(); } })), blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); es.add(estrella); estrella.visible = false;

  /* Llama envolvente: lágrima con ruido que fluye hacia atrás */
  const uF = { uT: { value: 0 }, uA: { value: V(1, 1, 1) }, uB: { value: V(1, .4, .1) }, uC: { value: V(.6, .1, 0) }, uK: { value: 0 } };
  const perf = []; for (let i = 0; i <= 24; i++) { const u = i / 24; perf.push(new Vector2(Math.max(.001, (u < .22 ? Math.sqrt(1 - (1 - u / .22) ** 2) : (1 - (u - .22) / .78) ** .8)), -1 + u * 6.5)); }
  const matLlama = new ShaderMaterial({ uniforms: uF, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: `varying vec2 u; varying vec3 n,v; uniform float uT; void main(){ u=uv; vec3 p=position; float l=clamp((p.y+1.)/6.5,0.,1.); p.x+=sin(p.y*1.6-uT*19.)*l*.34; p.z+=cos(p.y*1.9-uT*16.)*l*.34; vec4 q=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `varying vec2 u; varying vec3 n,v; uniform float uT,uK; uniform vec3 uA,uB,uC; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ float a=u.x*6.2832; vec2 p=vec2(cos(a),sin(a))*1.6; float l=u.y; float f=r(vec2(p.x+p.y*.7+3.,l*5.-uT*7.))*.55+r(vec2(p.y*2.-p.x+9.,l*11.-uT*12.))*.3+r(vec2(p.x*4.+p.y*3.,l*24.-uT*20.))*.15; float b=pow(abs(dot(normalize(n),normalize(v))),1.3); float d=smoothstep(l*.95-.1,l*.95+.28,f)*b; vec3 c=mix(uC,uB,smoothstep(.05,.5,d*(1.15-l))); c=mix(c,uA,smoothstep(.45,.95,d*(1.2-l*1.4))); gl_FragColor=vec4(c*d*uK*1.5,1.); }` });
  const llama = new Group(); for (const [a, b] of [[1, 1], [1.45, .8], [.78, 1.3]]) { const m = new Mesh(new LatheGeometry(perf, 24), matLlama); m.scale.set(a, b, a); m.rotation.y = a * 5; llama.add(m); } es.add(llama);

  /* ---- partículas: un único lote; opaca 0 = luz que suma, 1 = humo o materia ---- */
  const NP = 3600, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), ps = new Float32Array(NP * 3), vivas = []; // ps: tamaño, giro, opacidad del fondo
  const gp = new BufferGeometry(); [['position', pp, 3], ['col', pc, 4], ['dat', ps, 3]].forEach(([n, a, k]) => gp.setAttribute(n, new BufferAttribute(a, k).setUsage(DynamicDrawUsage)));
  const humoT = textura(lienzo(128, 128, g => { for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, d = Math.random() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 10 + Math.random() * 20, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }));
  const puntos = new Points(gp, new ShaderMaterial({ uniforms: { t: { value: humoT }, uEsc: M.uEsc }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 col; attribute vec3 dat; varying vec4 c; varying vec2 g; varying float o; uniform float uEsc; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); c=col; c.a*=smoothstep(.25,1.1,-p.z); g=vec2(cos(dat.y),sin(dat.y)); o=dat.z; gl_Position=projectionMatrix*p; gl_PointSize=clamp(dat.x*uEsc/max(.1,-p.z),1.2,380.); }',
    fragmentShader: 'uniform sampler2D t; varying vec4 c; varying vec2 g; varying float o; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; q=mat2(g.x,-g.y,g.y,g.x)*q+.5; float a=o<-.5?smoothstep(1.,.2,r):texture2D(t,q).a*smoothstep(1.,.6,r); a*=c.a; gl_FragColor=vec4(c.rgb*a,a*max(o,0.)); }' }));
  puntos.frustumCulled = false; puntos.renderOrder = 5; es.add(puntos);
  // p: posición, v: velocidad, d: vida, s0/s1: tamaño, c: color o rampa, a: alfa, o: opacidad (-1 = chispa redonda), g: gravedad, r: roce
  function pon(p) { if (vivas.length >= NP) return; p.t = 0; p.g = p.g || 0; p.r = p.r || 0; p.a = p.a ?? 1; p.o = p.o ?? 0; p.gi = Math.random() * 6.28; p.vg = al(-2, 2); vivas.push(p); }
  const esfera = k => { const a = Math.random() * 6.2832, z = al(-1, 1), q = Math.sqrt(1 - z * z); return V(Math.cos(a) * q * k, z * k, Math.sin(a) * q * k); };
  function moverParticulas(d) {
    let n = 0;
    for (let i = 0; i < vivas.length; i++) {
      const p = vivas[i]; p.t += d; if (p.t >= p.d) continue; vivas[n] = p;
      const k = Math.exp(-p.r * d); p.v.multiplyScalar(k); p.v.y -= p.g * d; p.p.addScaledVector(p.v, d); if (p.piso !== undefined && p.p.y < p.piso) { p.p.y = p.piso; p.v.y *= -.35; p.v.x *= .6; p.v.z *= .6; }
      const u = p.t / p.d, j = n * 3, q = n * 4; pp[j] = p.p.x; pp[j + 1] = p.p.y; pp[j + 2] = p.p.z; ps[j] = mez(p.s0, p.s1, Math.sqrt(u)); ps[j + 1] = p.gi + p.vg * p.t; ps[j + 2] = p.o;
      let c = p.c; if (Array.isArray(c[0])) { const x = u * (c.length - 1), a = Math.floor(x), b = Math.min(a + 1, c.length - 1), w = x - a; pc[q] = mez(c[a][0], c[b][0], w); pc[q + 1] = mez(c[a][1], c[b][1], w); pc[q + 2] = mez(c[a][2], c[b][2], w); } else { pc[q] = c[0]; pc[q + 1] = c[1]; pc[q + 2] = c[2]; }
      pc[q + 3] = p.a * Math.min(1, u * 12) * (1 - u) ** (p.o > .5 ? 1.2 : .8); n++;
    }
    vivas.length = n; gp.setDrawRange(0, n); for (const k of ['position', 'col', 'dat']) { const a = gp.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  const fuegos = (p, c, n = 90, f = 26, s = .9) => { for (let i = 0; i < n; i++) pon({ p: p.clone(), v: esfera(f * al(.8, 1.05)), d: al(1, 1.9), s0: s, s1: s * .4, c: [[1, 1, .9], c, c], g: 6, r: 1.1, o: -1 }); pon({ p: p.clone(), v: V(), d: .35, s0: f * .9, s1: f * 1.5, c, a: .6, o: -1 }); };

  const anillos = [0, 1, 2].map(() => { const m = new Mesh(new RingGeometry(.86, 1, 64), new MeshBasicMaterial({ color: '#fff', transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false })); m.visible = false; es.add(m); return m; });
  let nAni = 0; function onda(p, q, c, vel, d, real) { const m = anillos[nAni++ % 3]; m.position.copy(p); m.quaternion.copy(q); m.material.color.setRGB(...c); m.visible = true; m.o = { t: 0, vel, d, real }; }
  const acostado = new Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);

  // marcas de impacto, cascotes y cristales
  const marca = new Mesh(new CircleGeometry(1, 40), new MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, map: textura(lienzo(256, 256, g => { const q = g.createRadialGradient(128, 128, 10, 128, 128, 126); q.addColorStop(0, 'rgba(4,3,2,.95)'); q.addColorStop(.35, 'rgba(14,9,6,.85)'); q.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(0,0,0,.8)'; for (let i = 0; i < 15; i++) { let a = i / 15 * 6.28, r = 20, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); while (r < 118) { r += 14; a += al(-.16, .16); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); } })) })); marca.rotation.x = -Math.PI / 2; marca.visible = false; es.add(marca);
  const NT = 260, trozos = new InstancedMesh(new SphereGeometry(1, 4, 3), new MeshStandardMaterial({ roughness: .9, flatShading: true }), NT), cris = new InstancedMesh(new PlaneGeometry(1, 1.5, 1, 1), new MeshStandardMaterial({ color: '#cfeaff', emissive: '#5f86a0', roughness: .05, metalness: .3, side: DoubleSide, transparent: true, opacity: .85 }), NT); for (const m of [trozos, cris]) { m.frustumCulled = false; m.count = 0; m.lista = []; es.add(m); } trozos.castShadow = true;
  const oj = new Object3D(); function moverTrozos(m, d) { m.lista.forEach((q, i) => { q.v.y -= q.g * d; q.p.addScaledVector(q.v, d); if (q.p.y < q.piso) { q.p.y = q.piso; q.v.multiplyScalar(.45); q.v.y = Math.abs(q.v.y) * .4; q.w *= .5; } q.a += q.w * d; oj.position.copy(q.p); oj.rotation.set(q.a, q.a * 1.3, q.a * .7); oj.scale.setScalar(q.s); oj.updateMatrix(); m.setMatrixAt(i, oj.matrix); }); m.count = m.lista.length; if (m.count) m.instanceMatrix.needsUpdate = true; }
  const cesped = (() => { const g = new BufferGeometry(), p = []; for (let i = 0; i < 3; i++) { const a = i * 2.1, x = Math.cos(a) * .02, z = Math.sin(a) * .02; p.push(x - .006, 0, z, x + .006, 0, z, x * 2.4, .075, z * 2.4); } g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); const m = new InstancedMesh(g, new MeshStandardMaterial({ color: '#5fae4e', emissive: '#1f5a22', side: DoubleSide, roughness: .9 }), 9000); m.visible = false; m.frustumCulled = false; m.receiveShadow = true; es.add(m); return m; })();
  function plantar(c) { for (let i = 0; i < 9000; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 11; oj.position.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); oj.rotation.set(0, a * 9, 0); oj.scale.setScalar(al(.6, 1.2)); oj.updateMatrix(); cesped.setMatrixAt(i, oj.matrix); } cesped.instanceMatrix.needsUpdate = true; cesped.visible = true; }
  // cráter lunar y nubes
  const crater = new Group(); { const tg = new TorusGeometry(10, 3.2, 12, 60), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const a = Math.atan2(tp.getY(i), tp.getX(i)), k = 1 + Math.sin(a * 5) * .05 + Math.sin(a * 11 + 1) * .04 + Math.sin(a * 23) * .025; tp.setXYZ(i, tp.getX(i) * k, tp.getY(i) * k, tp.getZ(i) * .62 * (1 + Math.sin(a * 7 + 2) * .22 + Math.sin(a * 17) * .12)); } tg.computeVertexNormals(); const b = new Mesh(tg, new MeshStandardMaterial({ color: '#a29e92', roughness: 1, flatShading: true })); const f = new Mesh(new CircleGeometry(8.6, 40), new MeshBasicMaterial({ color: '#2b2a35' })); f.position.z = .6; const n = new Mesh(new CircleGeometry(8.4, 40), new MeshBasicMaterial({ color: '#2d4dff', map: brillo, transparent: true, blending: AdditiveBlending })); n.position.z = .8; const hl = new Sprite(new SpriteMaterial({ map: brillo, color: '#2a3cff', blending: AdditiveBlending, depthWrite: false, transparent: true, depthTest: false, opacity: .45 })); hl.scale.setScalar(42); hl.position.z = 4; crater.add(hl); crater.add(b, f, n); crater.nucleo = n; crater.visible = false; es.add(crater); }
  const ruta = new CatmullRomCurve3([V(0, 1, -.5), V(0, 25.5, -156), V(6, 190, -430), V(60, 520, -1150), LUNA.clone().add(V(0, 0, 0).subVectors(V(60, 520, -1150), LUNA).normalize().multiplyScalar(RLUNA))], false, 'centripetal'), largo = ruta.getLength();
  const nubes = new Group(); { const tx = textura(lienzo(256, 256, g => { for (let i = 0; i < 46; i++) { const x = 60 + Math.random() * 136, y = 100 + Math.random() * 56, r = 18 + Math.random() * 44, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(206,220,238,.3)'); q.addColorStop(1, 'rgba(206,220,238,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } })); for (let i = 0; i < 46; i++) { const p = ruta.getPointAt(al(.1, .34)), s = new Sprite(new SpriteMaterial({ map: tx, transparent: true, opacity: al(.5, .95), depthWrite: false, fog: false })); const a = Math.random() * 6.28, r = al(14, 120); s.position.set(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * .6, p.z + al(-30, 30)); s.scale.setScalar(al(70, 170)); nubes.add(s); } } nubes.visible = false; es.add(nubes);

  /* ---- estado ---- */
  let W = 1, H = 1, t = 0, calidad = 1, J = null, euforia = .15, temblor = 0, fl = 0, color = '', calor = 0;
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:1'; document.body.append(flash);
  const camP = V(1, 2, 5), camO = V(0, 1, -10), vA = V(), vB = V(), vC = V(), vD = V(), qA = new Quaternion(), pos = V(), antPos = V(), vel = V(0, 0, -1), dirB = V(0, 0, 1);

  function medir() {
    const vv = window.visualViewport; W = innerWidth; H = enJuego() && vv ? Math.round(vv.height) : Math.max(innerHeight, document.documentElement.clientHeight);
    rd.setPixelRatio(Math.min(devicePixelRatio || 1, W < 800 ? 2 : 1.5) * calidad); rd.setSize(W, H, false); canvas.style.height = H + 'px'; cam.aspect = W / H;
  }
  function rotulo(...l) { const c = document.createElement('canvas'); bombillas(c, l, { fondo: '', cols: 48 }); const g = M.cvM.getContext('2d'); g.fillStyle = '#071813'; g.fillRect(0, 0, 1024, 480); const q = Math.min(980 / c.width, 420 / c.height); g.drawImage(c, (1024 - c.width * q) / 2, (480 - c.height * q) / 2, c.width * q, c.height * q); M.tM.needsUpdate = true; }
  function uniforme() { if (perfil().color === color) return; color = perfil().color; tinta.color.set(color); bat.matCasco.color.set(color); if (matTela.map) matTela.map.dispose(); matTela.map = camiseta('#f5f0e2', color, '1', true); matTela.needsUpdate = true; }

  /* ---- un bateo ---- */
  const CONT = V(.06, .98, -.36);
  function batear(r, dist, ev = {}) {
    limpia(); const ang = r === 0 ? al(.05, .3) * (Math.random() < .5 ? -1 : 1) : r === 1 ? al(.17, .3) * (Math.random() < .5 ? -1 : 1) : al(-5, 5) / dist;
    let cae = V(Math.sin(ang) * dist, 0, -Math.cos(ang) * dist);
    if (r === 1) cae.z = -170 - Math.round((-170 - cae.z) / 17.5) * 17.5; // carril libre entre filas de coches
    if (r === 3) cae.y = -1.6;
    J = { r, dist, ev, s: -1.35, real: 0, cae, hecho: {}, fin: false };
    if (r < 4) { vA.subVectors(cae, CONT).setY(0); J.d = vA.length(); J.dir = vA.clone().normalize(); J.alto = J.d * APICE[r]; J.T = tiempo(x => avance(x, CRUCERO[r], 1), J.d); }
    else { J.dir = V(0, 0, -1); J.T = tiempo(x => avance(x, 900, 4), largo); nubes.visible = true; }
    J.lado = (cae.x > 0 ? 1 : -1) * (r === 4 ? .6 : 1);
    if (r === 0) plantar(cae);
    if (r === 4) Son.carga();
  }
  const integ = x => x >= 1 ? x - .5 : x * x * x - x * x * x * x / 2;
  const avance = (s, vc, ac) => 44 * s + (vc - 44) * ac * integ(s / ac); // arranca a 44 m/s y acelera hasta la velocidad de crucero
  function tiempo(f, d) { let a = 0, b = 30; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; f(m) < d ? a = m : b = m; } return b; }
  const SUELTA = -.46;
  function posBola(s, out) {
    if (s < SUELTA) return lan.mano ? out.copy(lan.mano) : out.set(0, 1.9, -17.2);
    if (s < 0) { const u = (s - SUELTA) / -SUELTA; out.copy(lan.suelta || V(0, 1.97, -17.1)).lerp(CONT, u); out.y += Math.sin(u * Math.PI) * .12; return out; }
    if (J.r === 4) return ruta.getPointAt(lim(avance(s, 900, 4) / largo, 0, 1), out);
    if (s <= J.T) { const D = avance(s, CRUCERO[J.r], 1), f = lim(D / J.d, 0, 1); out.copy(CONT).addScaledVector(J.dir, D); out.y = mez(CONT.y, J.cae.y + TAM[J.r], f) + 4 * J.alto * f * (1 - f); return out; }
    // tras caer: botes sobre césped o asfalto; en la avenida y el mar se queda en el sitio
    const q = s - J.T; out.copy(J.cae); out.y += TAM[J.r];
    if (J.r === 0) { let a = 0, h = 2.3, d = .72, x = 0, v = 11; for (let i = 0; i < 4; i++) { if (q < a + d) { const u = (q - a) / d; out.y += 4 * h * u * (1 - u); return out.addScaledVector(J.dir, x + v * (q - a)); } x += v * d; a += d; d *= .62; h *= .36; v *= .62; } return out.addScaledVector(J.dir, x + v * .5 * (1 - Math.exp(-(q - a) * 2))); }
    if (J.r === 1) { const u = q / 1.15; if (u < 1) { out.y += 4 * 4.4 * u * (1 - u); return out.addScaledVector(J.dir, 5.5 * u); } const w = Math.min(1, (q - 1.15) / .5); out.y += 4 * .8 * w * (1 - w); return out.addScaledVector(J.dir, 5.5 + 1.6 * w); }
    if (J.r === 3) out.y -= q * 3 + .5;
    return out;
  }
  function ritmo(s, r) { // cámara lenta alrededor del contacto
    const L = LENTO[r]; if (s < -.2) return 1; if (s < -.065) return Math.exp(mez(0, Math.log(L), paso(-.2, -.065, s)));
    if (s < .042) return L; if (s < .27) return Math.exp(mez(Math.log(L), 0, paso(.042, .27, s))); return 1;
  }

  function contacto() {
    const r = J.r, c = FUEGO[r] || [[1, .95, .8], [.9, .8, .6], [.6, .5, .4]]; Son.bate(r); euforia = .4 + r * .18; temblor = .12 + r * .1; fl = calma.matches ? 0 : [0, .12, .22, .4, 1][r];
    estrella.position.copy(CONT); estrella.visible = true; estrella.material.color.setRGB(...c[0]); estrella.t = 0; estrella.k = .7 + r * .42;
    for (let i = 0; i < 22 + r * 46; i++) { const v = esfera(1); v.z = -Math.abs(v.z) - .3; v.multiplyScalar(al(2, 9 + r * 3.5)); pon({ p: CONT.clone().add(esfera(.03)), v, d: al(.12, .4 + r * .06), s0: al(.012, .03), s1: .006, c: [c[0], c[1], c[2]], g: 9, r: 2, o: -1 }); }
    for (let i = 0; i < 16; i++) pon({ p: CONT.clone(), v: esfera(al(.3, 2.2)), d: al(.15, .5), s0: .05, s1: .34, c: [.8, .72, .6], a: .2, o: .8, r: 4 }); // polvo del cuero
    if (r) for (let i = 0; i < r * 22; i++) pon({ p: CONT.clone().add(esfera(.05)), v: esfera(al(.5, 3 + r)).add(V(0, .6, -3)), d: al(.15, .5), s0: .1, s1: .3 + r * .09, c, a: .75, r: 3 });
    if (r > 1) onda(CONT, qA.setFromUnitVectors(V(0, 0, 1), V(0, .4, -1).normalize()), c[1], r === 4 ? 16 : 11, .09, false);
  }
  function impacto() {
    const r = J.r, p = J.cae, c = FUEGO[r]; temblor = calma.matches ? 0 : [.12, .35, .9, 1, 1.2][r]; Son.cae(r); euforia = .5 + r * .15;
    const tierra = (n, col, f, s) => { for (let i = 0; i < n; i++) { const v = esfera(al(.3, 1) * f); v.y = Math.abs(v.y) * 1.3; pon({ p: p.clone().add(V(0, .1, 0)), v, d: al(.6, 1.6), s0: s * .5, s1: s * 2.2, c: col, a: .4, o: .9, g: 2, r: 1.6 }); } };
    const casco = (n, f, s, col) => { trozos.material.color.set(col); for (let i = 0; i < n; i++) { const v = esfera(al(.4, 1) * f); v.y = Math.abs(v.y) * 1.5 + 2; trozos.lista.push({ p: p.clone().add(V(0, .2, 0)), v, g: 15, piso: p.y + .05, a: 0, w: al(-12, 12), s: al(.3, 1) * s }); } };
    if (r === 0) { tierra(22, [.45, .34, .2], 2.4, .5); for (let i = 0; i < 40; i++) { const v = esfera(al(1, 4)); v.y = Math.abs(v.y); pon({ p: p.clone().add(V(0, .05, 0)), v, d: al(.4, .9), s0: .05, s1: .04, c: [.25, .5, .16], o: 1, g: 9, piso: .02 }); } }
    if (r === 1) { marca.visible = true; marca.position.set(p.x, .0, p.z); marca.scale.setScalar(1.7); tierra(30, [.3, .3, .31], 4, .8); casco(26, 5, .1, '#4b5056'); explota(p, 46, 6, .8, c); onda(p.clone().setY(.15), acostado, c[1], 13, .6); }
    if (r === 2) { marca.visible = true; marca.position.set(p.x, .0, p.z); marca.scale.setScalar(6.5); tierra(70, [.22, .2, .2], 10, 2.4); casco(130, 13, .34, '#4b5056'); explota(p, 190, 13, 2.2, c); onda(p.clone().setY(.2), acostado, c[1], 34, .8); onda(p.clone().setY(.4), acostado, c[0], 20, .7); fl = calma.matches ? 0 : .35; }
    if (r === 3) { // al mar: columna de agua y vapor
      for (let i = 0; i < 620; i++) { const a = Math.random() * 6.28, h = Math.random() ** 1.6, v = V(Math.cos(a) * al(1, 9) * (1.1 - h * .6), al(8, 36) * (.35 + h), Math.sin(a) * al(1, 9) * (1.1 - h * .6)); pon({ p: V(p.x + al(-1.5, 1.5), p.y, p.z + al(-1.5, 1.5)), v, d: al(1.2, 2.9), s0: al(.3, .9), s1: al(1.2, 3), c: [.72, .86, .95], a: .4, o: .6, g: 15, r: .25 }); }
      for (let i = 0; i < 110; i++) { const v = esfera(al(2, 9)); v.y = Math.abs(v.y) + 3; pon({ p: p.clone(), v, d: al(1.5, 3.4), s0: 2, s1: al(7, 13), c: [.75, .78, .82], a: .2, o: .7, r: .8 }); }
      explota(p, 70, 14, 2.4, c); for (const v of [26, 17, 10]) onda(p.clone().setY(-1.2), acostado, [.7, .85, 1], v, 1.6); fl = calma.matches ? 0 : .45;
    }
    if (r >= 2) for (let i = 0; i < (r === 3 ? 9 : 6); i++) setTimeout(() => { if (J && J.cayo) { const q = p.clone().addScaledVector(J.dir, al(40, 90)).add(V(al(-45, 45), al(26, 55), 0)); fuegos(q, FESTEJO[i % 6], 110, 20, 1.5); Son.cohete(0); } }, 350 + i * 230);
  }
  function explota(p, n, f, s, c) { const r3 = J && J.r === 3; for (let i = 0; i < n; i++) { const v = esfera(al(.2, 1) * f); v.y = Math.abs(v.y) * 1.25; pon({ p: p.clone().add(V(0, s * .2, 0)), v, d: al(.4, 1.25), s0: s * .7, s1: s * 2.4, c: [c[0], c[1], c[2], [.08, .05, .04]], a: r3 ? .16 : .42, r: 2.4, g: -1.5 }); if (i % 2) pon({ p: p.clone(), v: esfera(al(.6, 1.6) * f).setY(al(2, f * 1.6)), d: al(.5, 1.6), s0: .12 + s * .05, s1: .04, c: [c[0], c[1], c[2]], g: 12, o: -1, piso: p.y + .05 }); } }
  function cristales() { M.pant.visible = false; temblor = calma.matches ? 0 : .7; Son.cristal(); for (let i = 0; i < 240; i++) cris.lista.push({ p: V(al(-22, 22), al(15.5, 35.5), -155.5), v: V(al(-16, 16), al(-4, 16), al(-46, 16)), g: 14, piso: .1, a: al(0, 6), w: al(-14, 14), s: al(.5, 2.2) }); fuegos(V(0, 25.5, -156), [.35, .55, 1], 160, 30, 1.4); }
  function lunazo() {
    const n = vA.subVectors(J.cae, LUNA).normalize(); J.n = n.clone(); J.tan = V().crossVectors(n, V(1, 0, 0)).normalize(); Son.cae(4); fl = calma.matches ? .25 : 1; temblor = calma.matches ? 0 : 1.2;
    M.mundo.visible = nubes.visible = false; crater.visible = true; crater.position.copy(J.cae).addScaledVector(n, -.6); crater.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    M.tierra.visible = true; M.tierra.quaternion.setFromUnitVectors(V(0, 0, 1), J.tan); M.tierra.position.copy(J.cae).addScaledVector(J.tan, -1750).addScaledVector(n, 330); hemi.intensity = .25; foco.intensity = 1.9; M.luna.material.emissiveIntensity = .12;
    const c = FUEGO[4]; for (let i = 0; i < 420; i++) { const v = esfera(al(5, 26)); const q = v.dot(n); if (q < 0) v.addScaledVector(n, -2 * q); v.addScaledVector(n, al(0, 14)); const pol = i % 3; pon({ p: J.cae.clone(), v, d: al(1.2, 3.6), s0: pol ? 2 : 3, s1: pol ? 7 : 5, c: pol ? [.75, .73, .68] : c, a: pol ? .32 : .8, o: pol ? .8 : 0, r: .7 }); }
    onda(J.cae.clone().addScaledVector(n, 1.5), crater.quaternion, [.5, .6, 1], 40, 1.6); onda(J.cae.clone().addScaledVector(n, 2.5), crater.quaternion, [1, 1, 1], 24, 1.6);
  }

  function limpia() {
    J = null; Son.para(); vivas.length = 0; trozos.lista = []; cris.lista = []; marca.visible = cesped.visible = crater.visible = nubes.visible = estrella.visible = M.tierra.visible = false; M.mundo.visible = M.pant.visible = true; anillos.forEach(a => a.visible = false);
    hemi.intensity = 1.15; foco.intensity = 2.7; M.luna.material.emissiveIntensity = .75; cam.up.copy(Y); luz.intensity = 0; calor = 0; corte = true;
  }
  function acabar() { if (!J || J.fin) return; J.fin = true; const f = J.ev.fin; if (f) f(); }
  let corte = true;

  /* ---- simulación ---- */
  function simular(dt) {
    t += dt; M.uPub.t.value = M.uMar.t.value = uF.uT.value = t; uniforme();
    euforia = mez(euforia, .15, dt * .35); M.uPub.e.value = euforia; temblor = Math.max(0, temblor - dt * 1.5); fl = Math.max(0, fl - dt * 1.7);
    let d = dt;
    if (J) {
      const s0 = J.s; J.real += dt; d = dt * ritmo(J.s, J.r);
      if (s0 < -.2 && s0 + d > -.2) d = -.2 - s0 + .0001; J.s += d; const una = (k, c, f) => { if (c && !J.hecho[k]) { J.hecho[k] = 1; f(); } };
      una('viento', J.s > -.2, () => Son.lento(J.r)); una('golpe', J.s >= 0, contacto);
      if (J.r === 4) una('cristal', avance(Math.max(0, J.s), 900, 4) >= 150, cristales);
      una('cae', J.s >= J.T, () => { J.cayo = J.real; if (J.r === 4) { J.cae = ruta.getPointAt(1); lunazo(); } else impacto(); if (J.ev.cae) J.ev.cae(); });
      if (J.cayo && J.real - J.cayo > [2.5, 2.7, 3.3, 3.8, 6][J.r]) acabar();
      if (J.ev.metros && J.s > 0) J.ev.metros(J.r === 4 ? Math.min(1, J.s / J.T) ** 2 * J.dist : J.s >= J.T ? J.dist : Math.min(1, avance(J.s, CRUCERO[J.r], 1) / J.d) * J.dist);
    }
    personajes(dt, d); pelota(d, dt); moverParticulas(d); moverTrozos(trozos, d); moverTrozos(cris, d);
    for (const a of anillos) if (a.visible) { const o = a.o; o.t += d; a.scale.setScalar(.05 + o.vel * o.t); a.material.opacity = (1 - o.t / o.d) * .75; if (o.t > o.d) a.visible = false; }
    if (estrella.visible) { estrella.t += dt; const u = estrella.t / .42; estrella.scale.setScalar(estrella.k * (.5 + Math.sqrt(u))); estrella.material.opacity = 1 - u; estrella.material.rotation = .3 + u * .2; if (u >= 1) estrella.visible = false; }
    if (J && J.cayo && J.r === 4 && Math.random() < dt * 4) { const p = J.cae.clone().addScaledVector(J.n, al(14, 42)).addScaledVector(J.tan, al(-70, -20)).add(vA.crossVectors(J.n, J.tan).multiplyScalar(al(-46, 46))); fuegos(p, FESTEJO[Math.floor(Math.random() * 6)], 90, 17, 1.3); Son.cohete(0); }
    camara(dt);
  }
  let reposo = 0;
  function personajes(dt, d) {
    reposo += dt; const s = J ? J.s : -1.3; let p = swing(s);
    if (!J || s < -.7) { const k = J ? paso(-.75, -1.2, s) : 1, w = Math.sin(reposo * 2.1), w2 = Math.sin(reposo * 3.3); p = p.slice(); p[1] += w * .012 * k; p[26] += w * .016 * k; p[25] += w2 * .012 * k; p[28] += w2 * .12 * k; p[30] += Math.cos(reposo * 3.3) * .1 * k; p[13 + 4] += Math.max(0, Math.sin(reposo * 1.1)) * .12 * k; }
    const m = vA.set(p[25], p[26], p[27]), di = vB.set(p[28], p[29], p[30]).normalize(), dm = di.clone();
    const cabo = m.clone().addScaledVector(di, -.07); bate.position.copy(cabo).addScaledVector(di, -.05); bate.quaternion.setFromUnitVectors(Y, dm);
    p[7] = cabo.x; p[8] = cabo.y; p[9] = cabo.z; const m2 = cabo.clone().addScaledVector(dm, .095); p[10] = m2.x; p[11] = m2.y; p[12] = m2.z; colocar(bat, p, dm);
    if (J && J.s > 0 && J.s < .02) bate.rotateZ(Math.sin(J.s * 900) * .012); // vibración del impacto
    // bate en llamas
    const r = J ? J.r : 0; if (J && r >= 3 && J.s < .12) { const q = r === 4 ? 1 : .5; bat.raiz.updateMatrixWorld(); for (let i = 0; i < 7 * q; i++) { const h = V(0, al(.4, .88), 0); bate.localToWorld(h); pon({ p: h.add(esfera(.035)), v: V(al(-.2, .2), al(.5, 1.5), al(-.2, .2)).divideScalar(Math.max(.12, ritmo(J.s, r))), d: al(.25, .55) * Math.max(.12, ritmo(J.s, r)), s0: .13, s1: .24, c: FUEGO[r], a: .6 * q }); } }
    // lanzador
    const tl = s - SUELTA; colocar(lan, J ? lanza(tl) : lanza(-1.2)); lan.raiz.updateMatrixWorld(); lan.mano = lan.brazos[1].mano.getWorldPosition(lan.mano || V()); if (J && tl < 0) lan.suelta = lan.mano.clone();
    const lejos = J && J.s > .5 && J.r > 0; inter.forEach((j, i) => { j.raiz.visible = !lejos; if (!lejos) colocar(j, enGuardia(t + i)); }); cat.raiz.visible = bat.raiz.visible = lan.raiz.visible = !(J && J.s > 1.2);
    if (cat.raiz.visible) colocar(cat, agachado(t));
  }
  function pelota(d, dt) {
    bola.visible = !!J && !(J.cayo && J.r > 2); llama.visible = halo.visible = false; sombraB.visible = false; if (!J) { luz.intensity = 0; return; }
    const r = J.r, s = J.s; antPos.copy(pos); posBola(s, pos);
    if (s > SUELTA + .01 && d > 0) { vA.subVectors(pos, antPos).divideScalar(d); if (vA.lengthSq() > .01 && vA.length() < 3000) vel.copy(vA); }
    const k = s < 0 ? 0 : paso(.008, .3, s), tam = mez(RB * 1.12, TAM[r] * (r === 4 ? mez(1, 5, paso(1.5, 4, s)) : 1), k); J.tam = tam;
    bola.position.copy(pos); const ap = s >= 0 && s < .011 ? Math.sin(s / .011 * Math.PI) * .36 : 0; bola.scale.set(tam * (1 + ap * .4), tam * (1 + ap * .4), tam * (1 - ap)); // se aplasta contra el bate
    piel.rotation.x += (s < 0 ? 30 : J.cayo ? 6 * Math.exp(-(s - J.T)) : 16) * d; piel.rotation.z += 5 * d * (J.cayo ? 0 : 1);
    const piso = r === 3 && pos.z < COSTA ? -1.5 : .02; if (r < 4 && pos.y < 30) { sombraB.visible = !(J.cayo && r > 1); sombraB.position.set(pos.x, piso, pos.z); sombraB.scale.setScalar(tam * (1 + pos.y * .08)); sombraB.material.opacity = .5 * (1 - pos.y / 30); }
    const c = FUEGO[r], vivo = s > 0 && !J.cayo; calor = mez(calor, vivo && r ? 1 : 0, Math.min(1, d * (J.cayo ? 5 : 14)));
    if (!c) { if (vivo && s > .02 && Math.random() < .9) pon({ p: pos.clone(), v: V(), d: .5, s0: tam * .9, s1: tam * 2.2, c: [.85, .9, 1], a: .1, o: .5 }); return; }
    const dir = vB.copy(vel).normalize(), pot = [0, .75, 1.15, 1.7, 2.1][r];
    if (calor > .02) {
      dirB.copy(dir).negate(); llama.visible = halo.visible = !J.cayo; llama.position.copy(pos); llama.quaternion.setFromUnitVectors(Y, dirB); const g = tam * (1.1 + r * .22); llama.scale.set(g, g * (.36 + r * .24) * (s < .3 ? mez(.5, 1, paso(0, .3, s)) : 1), g);
      uF.uA.value.set(...c[0]); uF.uB.value.set(...c[1]); uF.uC.value.set(...c[2]); uF.uK.value = calor * (.2 + r * .035);
      halo.position.copy(pos); halo.scale.setScalar(tam * (7 + r * 3) * (1 + Math.sin(t * 31) * .05)); halo.material.color.setRGB(...c[1]); halo.material.opacity = calor * (.12 + r * .05);
      luz.position.copy(pos).addScaledVector(dirB, s < .2 ? .3 : 3); luz.position.y += s < .2 ? .25 : 2.2; luz.color.setRGB(...c[1]); luz.intensity = calor * (s < .2 ? 3 + r * 4 : 40 + r * 90) * (1 + Math.sin(t * 40) * .12); luz.distance = 30 + r * 20;
      // llamas que se desprenden: se mueven casi a la velocidad de la bola para formar una cola compacta
      if (vivo) { const esc = tam / .2, rit = Math.max(ritmo(s, r), .05), n = [0, 2, 5, 9, 11][r] * dt * 60 * calidad; for (let i = 0; i < n; i++) { const at = al(4, 12 + r * 7) * esc, v = vel.clone().addScaledVector(dir, -Math.min(at, vel.length())).add(esfera(al(.1, .7) * esc * pot)); pon({ p: pos.clone().addScaledVector(d > 0 ? vel : dir, -Math.random() * d).add(esfera(tam * .8)), v, d: al(.2, .38 + r * .14), s0: tam * al(1.5, 2.4) * (.8 + r * .12), s1: tam * al(1.2, 2.8) * pot, c: r === 4 ? [c[0], c[1], c[2], c[2]] : [c[0], c[1], c[2], [.12, .03, .01]], a: [0, .2, .32, .34, .15][r] }); }
        if (r > 1) for (let i = 0; i < (r - 1) * 1.6 * dt * 60; i++) pon({ p: pos.clone(), v: vel.clone().multiplyScalar(al(.8, .97)).add(esfera(al(1, 5) * esc)), d: al(.4, 1.1), s0: tam * .22, s1: tam * .05, c: [c[0], c[1], c[2]], o: -1, g: 4 }); // pavesas
        if (r < 4 && r > 0 && rit > .5) for (let i = 0; i < r * .8; i++) pon({ p: pos.clone().addScaledVector(vel, -Math.random() * d).addScaledVector(dir, -tam * 6), v: esfera(.6), d: al(.8, 1.6 + r * .4), s0: tam * 2, s1: tam * al(6, 10), c: [.16, .14, .14], a: .17, o: .9 }); }
    } else luz.intensity = 0;
    if (J.cayo && J.real - J.cayo < 3 && r < 3) { luz.position.copy(J.cae).setY(1.2 + r); luz.color.setRGB(...c[1]); luz.intensity = Math.exp(-(J.real - J.cayo) * 1.4) * (20 + r * 90); if (Math.random() < dt * 60) { const q = J.cae.clone().add(V(al(-1, 1) * r, .1, al(-1, 1) * r)); if (r === 1 && Math.random() < .5) q.copy(pos); pon({ p: q, v: V(0, al(1, 2.6 + r), 0), d: al(.4, .9), s0: .5 * r, s1: .2, c, a: .55 }); pon({ p: q.clone(), v: V(al(-.4, .4), al(1, 3), al(-.4, .4)), d: al(1.2, 2.4), s0: .6 * r, s1: 2.2 * r, c: [.14, .13, .13], a: .22, o: .9 }); } }
    if (J.cayo && r === 4) { luz.position.copy(J.cae).addScaledVector(J.n, 7); luz.color.setRGB(.2, .35, 1); luz.intensity = 700; luz.distance = 160; crater.nucleo.material.color.setRGB(.5 + Math.sin(t * 7) * .15, .8, 2.4); if (Math.random() < dt * 50) { const a = al(0, 6.28), q = J.cae.clone().addScaledVector(J.tan, Math.cos(a) * al(0, 7)).add(vA.crossVectors(J.n, J.tan).multiplyScalar(Math.sin(a) * al(0, 7))); pon({ p: q, v: J.n.clone().multiplyScalar(al(4, 13)), d: al(.8, 2), s0: al(2, 4), s1: .6, c: FUEGO[4], a: .4 }); }; }
    if (J.cayo && r === 1 && Math.floor(t * 4) % 2 && Math.random() < dt * 40) for (const x of [-3, 2.9, 5.8]) for (const z of [4.2, -4.2]) pon({ p: V(J.cae.x + x, .75, J.cae.z + z), v: V(), d: .16, s0: 1, s1: 1.4, c: [1, .55, .1], a: .8, o: -1 }); // alarmas de los coches
  }

  /* ---- cámara ---- */
  const cP = V(), cO = V();
  function camara(dt) {
    const ver = W / H, vert = ver < 1, s = J ? J.s : -9; let fov = vert ? 52 : 42;
    const juego = enJuego(); // reposo: detrás del plato, con el bateador, el lanzador y el marcador a la vista
    if (vert) { cP.set(.12 + Math.sin(t * .23) * .1, 1.95, 6.1); cO.set(-.85, juego ? 1.5 : 1.15, -6); } else { cP.set(.62 + Math.sin(t * .23) * .12, 1.72, 4.3); cO.set(-.1, 1.55, -6); }
    if (J) {
      const r = J.r, u = paso(-1.25, -.32, s), g = paso(-.2, .1, s); // plano lateral del golpeo
      vA.set(vert ? 3.0 : 2.45, mez(1.15, .86, g), mez(-.35, -1.25, g)); vB.set(vert ? -.42 : -.5, mez(1.08, 1.12, g), mez(-.2, -.34, g)); cP.lerp(vA, u); cO.lerp(vB, u); fov = mez(fov, vert ? 46 : 37, u);
      const w = paso(.005, .12, s), wl = paso(.002, .06, s);
      if (w > 0 || wl > 0) {
        if (r < 4) {
          const f = lim(avance(Math.max(s, 0), CRUCERO[r], 1) / J.d, 0, 1), k = paso(.12, .9, s), dist = mez(2.3, 6.4 + r * 1.3, k), baj = paso(.45, .95, f), giro = mez(.5, .3 + Math.sin(f * 3) * .28, k) * J.lado;
          vC.copy(J.dir).applyAxisAngle(Y, giro); vA.copy(pos).addScaledVector(vC, -dist); vA.y = pos.y + mez(.35, 1.1 + baj * 2.6, k);
          const tras = J.cayo ? J.real - J.cayo : 0, lej = [7.5, 10, 21, 27][r], fin = paso(lej * 1.5, 0, J.d * (1 - f)); // encuadre de la caída, con órbita lenta
          vC.copy(J.dir).applyAxisAngle(Y, (.42 + tras * .09) * J.lado); vD.copy(J.cae).addScaledVector(vC, -lej - tras * .5); vD.y = [1.5, 2.7, 6, 7.5][r] + tras * .25; vA.lerp(vD, fin); if (r === 0 && tras) vA.addScaledVector(J.dir, 9 * (1 - Math.exp(-tras * .9))); vA.y = Math.max(vA.y, 1.1);
          vB.copy(pos).addScaledVector(J.dir, k * 1.5); vD.copy(J.cae); vD.y += [.5, 1, 3.2, 6][r]; if (r === 0) vD.lerp(pos, .9); vB.lerp(vD, J.cayo ? 1 : fin * .5); if (J.cayo) { const m = Math.min(1, tras * 3); J.mira = J.mira || vB.clone(); J.mira.lerp(vB, m * Math.min(1, dt * 9)); vB.copy(J.mira); } else J.mira = vB.clone();
        } else if (!J.cayo) { // persecución hasta la Luna
          const k = paso(.12, .9, s), tam = J.tam || .3, f = s / J.T; vC.copy(vel).normalize(); vD.crossVectors(vC, Y).normalize(); vA.copy(pos).addScaledVector(vC, -mez(3, 9, k) * Math.max(1, tam / .34 * .8)).addScaledVector(vD, mez(1.2, 1.5 + Math.sin(s * 1.1) * 1.6, k) * Math.max(1, tam / .6)).addScaledVector(Y, mez(.3, 1.7, k) * Math.max(1, tam / .5)); vA.y = Math.max(vA.y, 1); vB.copy(pos).addScaledVector(vC, 6 * k).lerp(LUNA, paso(.55, .8, f) * .02); fov += paso(.3, .6, f) * 8;
        } else { const q = J.real - J.cayo, a = -.25 + q * .07; vC.crossVectors(J.n, J.tan); vA.copy(J.cae).addScaledVector(J.tan, Math.cos(a) * (44 + q * 2)).addScaledVector(vC, Math.sin(a) * 44).addScaledVector(J.n, 17 + q); vB.copy(J.cae).addScaledVector(J.n, 10); cam.up.copy(J.n); }
        cP.lerp(vA, w); cO.lerp(vB, Math.max(w, wl));
      }
      M.uAlt.value = r === 4 ? (J.cayo ? 1 : paso(120, 700, pos.y)) : 0;
    } else M.uAlt.value = 0;
    const sigue = corte && !J ? 1 : J ? Math.min(1, dt * 60) : Math.min(1, dt * 2.5); corte = false;
    if (J) { camP.copy(cP); camO.copy(cO); } else { camP.lerp(cP, sigue); camO.lerp(cO, sigue); }
    cam.position.copy(camP); if (temblor > 0 && !calma.matches) { const e = temblor * (J && s > .4 ? Math.min(2.2, camP.distanceTo(camO) * .035) : .05); cam.position.add(vA.set(al(-e, e), al(-e, e), al(-e, e))); }
    cam.lookAt(camO); cam.fov = fov; cam.near = J && s > .6 ? (pos.y > 200 ? 2 : .4) : .08; cam.updateProjectionMatrix(); M.uEsc.value = H * rd.getPixelRatio() / (2 * Math.tan(fov * Math.PI / 360)); M.cielo.position.copy(cam.position);
    // la luz con sombras acompaña a lo que se ve
    const c = J && s > .5 ? (J.cayo || J.s > J.T * .8 ? J.cae : pos) : vA.set(-.3, 0, -.5), an = J && s > .5 ? 14 : 4.2; foco.target.position.set(c.x, 0, c.z); foco.position.set(c.x + 13, 30, c.z + 14); if (J && J.cayo && J.r === 4) { foco.target.position.copy(J.cae); foco.position.copy(J.cae).addScaledVector(J.n, 14).addScaledVector(J.tan, 40); }
    const sc = foco.shadow.camera; if (sc.right !== an) { sc.left = sc.bottom = -an; sc.right = sc.top = an; sc.updateProjectionMatrix(); }
  }
  function dibujar() { flash.style.opacity = Math.min(1, fl); rd.render(es, cam); }

  /* ---- bucle con calidad adaptable ---- */
  let ant = 0, lentos = 0, cuadros = 0, manual = false;
  function bucle(ms) {
    requestAnimationFrame(bucle); if (manual) return; const bruto = (ms - ant) / 1000 || 0;
    if (!J && (bruto < .03 || scrollY > H)) return; ant = ms; // en reposo basta con 30 imágenes por segundo
    if (J && bruto < .25) { cuadros++; if (bruto > .03) lentos++; if (cuadros > 60) { if (lentos > 30 && calidad > .5) { calidad = Math.max(.5, calidad - .25); if (calidad < .7) { rd.shadowMap.enabled = false; es.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); } medir(); } cuadros = lentos = 0; } }
    simular(Math.min(.05, bruto)); dibujar();
  }
  return {
    medir, batear, rotulo, limpia, saltar: acabar,
    arranca() { medir(); simular(.01); const ocultos = []; es.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true; } }); rd.compile(es, cam); ocultos.forEach(o => o.visible = false); requestAnimationFrame(bucle); },
    prueba: { // solo para pruebas: tira de fotogramas
      tira(r, dist, n, desde, hasta, w = 200, h = 360, cols = 6) { manual = true; const c = document.createElement('canvas'); c.width = w * cols; c.height = Math.ceil(n / cols) * h; const g = c.getContext('2d'); const pr = rd.getPixelRatio(); rd.setPixelRatio(1); W = w * 2; H = h * 2; rd.setSize(W, H, false); cam.aspect = w / h; let fin = 0; if (r >= 0) batear(r, dist, { fin: () => fin = J.real }); let T = 0; for (let i = 0; i < n; i++) { const m = mez(desde, hasta, i / Math.max(1, n - 1)); while (T < m) { simular(1 / 60); T += 1 / 60; } dibujar(); g.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h, w, h); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(`${m.toFixed(2)} s${J ? ' · ' + J.s.toFixed(3) : ''}`, (i % cols) * w + 4, Math.floor(i / cols) * h + 14); } rd.setPixelRatio(pr); return [c, fin, J && J.T]; },
      sigue() { manual = false; limpia(); medir(); }, info: () => ({ calidad, llamadas: rd.info.render.calls, triangulos: rd.info.render.triangles, particulas: vivas.length })
    }
  };
}
