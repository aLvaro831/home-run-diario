# Home Run Diario

- `publicar/index.html`: el juego completo. Es lo único que se sube a Netlify (arrastra la carpeta `publicar`).
- `fuente/`: lo necesario para modificarlo. No se publica.

## Cambiar preguntas y respuestas

Cada categoría es un archivo de `fuente/banco/`. Formato de cada pregunta:

```
@O Título de la pregunta          (O = objetiva, C = creativa, OP = objetiva de personas: acepta el apellido solo)
comunes separadas por comas
raras
épicas
legendarias
la imposible (siempre una sola)
```

Puedes poner las respuestas que quieras en cada línea, con un mínimo de 50 por pregunta. Otras formas de decir una respuesta van con barra: `República Checa/Chequia`. Ninguna respuesta puede llevar coma ni barra.

Después, desde `fuente/`:

```
node generar-banco.js
node construir.js
```

El primero junta las repetidas, valida y no escribe nada si hay errores. Con `node generar-banco.js detalle` enseña lo que ha juntado.

Una vez publicado, no cambies el orden ni el número de preguntas. Tampoco borres ni edites `fuente/indices.json`: guarda la posición de cada respuesta, y por esa posición se apunta lo que ha descubierto cada jugador. Añadir, quitar o cambiar de rareza respuestas es seguro.

## Que entienda más formas de decir lo mismo

`fuente/sinonimos.txt` tiene un grupo por línea:

- `= nadar, natación` significan lo mismo en todas las preguntas.
- `~ beber, emborracharse | champán, cerveza` son parecidos y solo valen en las preguntas creativas. Lo que va detrás de la barra no se confunde entre sí.

Los verbos conjugados, plurales, tildes y erratas los resuelve `fuente/entiende.js`.

## Sonido y escena 3D

- `fuente/sonido.js`: los efectos, creados al vuelo con Web Audio.
- `fuente/escena/`: `jugador.js` (cuerpos y movimientos), `mundo.js` (estadio, aparcamiento, ciudad, mar y Luna) y `estadio.js` (cámara, cámara lenta, fuego y caídas). Arriba de `estadio.js`, `LENTO` es la velocidad del golpe por rareza y `FUEGO` los colores.

three.js y las letras Barlow van incluidas dentro del `index.html`. Si borras `node_modules`, ejecuta `npm install` en `fuente/` antes de construir.

## Ideas pendientes

- Aspectos para la pelota. Los retos de la semana ya dan «pelotas firmadas» (`E.pelotas`), que servirían para desbloquearlos.

## Antes de publicar

Rellena `CONFIG` al principio del script de `fuente/plantilla.html` (titular y contacto del aviso de privacidad; AdSense si lo usas) y vuelve a ejecutar `node construir.js`.
