# Home Run Diario

Juego web que mezcla trivia y béisbol. Cada día hay una misión: cuanto más rara sea tu respuesta, más lejos sale la pelota.

**[Jugar ahora](https://alvaro831.github.io/home-run-diario/)**

![Pantalla de inicio del juego](capturas/inicio.png)

## Qué tiene

- 350 preguntas en 12 bloques temáticos, con respuestas de cinco rarezas: común, rara, épica, legendaria e imposible.
- Entiende erratas, plurales, verbos conjugados y sinónimos: «nadar» vale como «natación».
- Estadio en 3D con cámara lenta y efectos según la rareza del golpe.
- Sonidos generados en el momento con Web Audio, sin archivos de audio.
- Todo el juego cabe en un único archivo HTML.

**Tecnologías:** JavaScript, three.js, Web Audio, Node.js y esbuild.

## Jugar

Juega en [alvaro831.github.io/home-run-diario](https://alvaro831.github.io/home-run-diario/), o descarga `publicar/index.html` y ábrelo en el navegador.

## Modificarlo

```
cd fuente
npm install
node generar-banco.js
node construir.js
node servir.js
```

Después abre `http://127.0.0.1:8140`. El formato de las preguntas y el resto de detalles están en [LEEME.md](LEEME.md).
