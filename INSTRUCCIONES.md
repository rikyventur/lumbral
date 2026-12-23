# Cómo poner Lumbral en marcha

No hace falta saber programar ni pagar nada. Publicarlo lleva unos 10 minutos.

## Probarlo antes de publicar

Haz doble clic en `index.html`. En «En este dispositivo» puedes jugar contra bots o por turnos con más gente.

## Publicarlo en GitHub Pages

Necesitas una cuenta gratuita en <https://github.com>.

1. Entra en <https://github.com/new>.
2. En **Repository name** escribe `lumbral`. Marca **Public**: con la cuenta gratuita, Pages solo funciona en repositorios públicos.
3. Pulsa **Create repository**.
4. En la página que aparece, pulsa el enlace **uploading an existing file**.
5. Arrastra a esa página **todo el contenido** de esta carpeta, no la carpeta en sí. `index.html` tiene que quedar en el primer nivel. Si en la carpeta hay algún PDF, no lo subas.
6. Pulsa **Commit changes**.
7. Ve a **Settings › Pages**. En **Source** elige **Deploy from a branch**, en **Branch** elige `main` y `/ (root)`, y pulsa **Save**.
8. Espera un par de minutos y recarga. Arriba saldrá la dirección, parecida a `https://TU-USUARIO.github.io/lumbral/`.

Esa es la dirección que se comparte para jugar.

### Si prefieres usar git

```
git init -b main
git add .
git commit -m "Lumbral"
git remote add origin https://github.com/TU-USUARIO/lumbral.git
git push -u origin main
```

Después haz el paso 7.

## Jugar online

1. Una persona escribe su nombre y pulsa **Crear una sala**.
2. Pulsa **Copiar enlace** y lo manda a las demás. También sirve el código de 5 letras.
3. Cuando estén todas, pulsa **Empezar**. Los sitios libres se pueden llenar con bots.

Qué conviene saber:

- **La partida vive en el navegador de quien crea la sala.** Esa pestaña tiene que seguir abierta. Mejor que sea un ordenador y no un móvil que se bloquee.
- Si quien creó la sala recarga la página, la partida se recupera sola.
- Si se cae otra persona, puede volver con el mismo enlace y el mismo nombre. Mientras tanto, quien creó la sala puede pulsar **Que juegue un bot**.
- Quien crea la sala podría ver las cartas ocultas si supiera hurgar en el navegador. Entre amigos no importa, pero no sirve para torneos.

## Cambiar el diseño

1. Abre `disenador.html` con doble clic, o pulsa **Cambiar el aspecto** en la portada del juego.
2. Elige un punto de partida y cambia lo que quieras: título y presentación, colores, nombres y colores de las luces, letra, sitio de los costes, esquinas de las cartas y nombres de linajes, mentores y ancestros. La vista previa se actualiza sola.
3. **Probar en este navegador** guarda el diseño solo para ti. En la portada saldrá un aviso para quitarlo.
4. Cuando te guste, pulsa **Descargar diseno.js** y sustituye con él el archivo `js/diseno.js`. En GitHub: entra en la carpeta `js`, pulsa **Add file › Upload files**, arrastra el archivo y pulsa **Commit changes**.

A partir de ahí lo ve todo el mundo. Conviene guardar una copia del `diseno.js` anterior por si quieres volver.

## Cambiar otras cosas

Edita el archivo en GitHub (botón del lápiz) y pulsa **Commit changes**. La web se actualiza en un par de minutos.

| Quiero cambiar | Archivo |
| --- | --- |
| Los puntos para cerrar la partida | `js/config.js` |
| Colores, título, letra y nombres | `js/diseno.js`, con `disenador.html` |
| Cartas, costes y puntos, y requisitos de mentores y ancestros | `js/data.js` |
| Lo que hace cada mentor | `js/engine.js` |
| Dibujos | `js/art.js` |
| Tamaños y disposición | `css/style.css` |
| El texto de las reglas | `js/rules.js` |

En `js/data.js` hay una línea por familia, con una explicación del formato encima. Por ejemplo, `'II Caracoral oleaje+duna N2:V1C2M4*'` es una carta de fase II con bono añil, 2 puntos y campana que cuesta 1 malva, 2 coral y 4 musgo.

Si cambias datos o reglas y tienes [Node.js](https://nodejs.org) 22 o posterior, ejecuta `npm test` en la carpeta. Comprueba las reglas y juega 180 partidas completas entre bots.

## Si algo falla

**La web da error 404.** Espera unos minutos y comprueba que `index.html` está en el primer nivel del repositorio, no dentro de otra carpeta.

**Sigue saliendo la versión antigua.** Recarga con Ctrl + F5. Si el diseño no cambia, mira si la portada avisa de un diseño de prueba y quítalo.

**«No hay ninguna sala abierta con ese código».** Revisa el código y que quien creó la sala tenga la pestaña abierta.

**Una persona no consigue conectar.** Algunas redes de empresa, colegio o hotel bloquean las conexiones directas entre navegadores. Prueba con otra red, por ejemplo compartiendo datos del móvil.

**Nadie consigue crear salas.** El juego usa el servidor gratuito de PeerJS para que los navegadores se encuentren, y puede tener cortes. Suele bastar con esperar. Si quieres no depender de él, monta un [PeerServer](https://github.com/peers/peerjs-server) propio y pon su dirección en `js/config.js`.
