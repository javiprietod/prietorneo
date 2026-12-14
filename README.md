# Prietorneo · La Faisanera · 10 de enero de 2027

Web móvil para el torneo de golf en honor a Antonio Prieto. Resultados en directo y Stableford neto (100 % WHS). Cada jugador apunta su propio resultado y el de su "víctima" (marcado circular dentro de la partida).

- **Web:** https://prietorneo.web.app en Firebase Hosting (archivos estáticos, sin compilar).
- **Datos en directo:** Firebase Firestore. Sin configuración, la web funciona en **modo local**, que guarda todo solo en este navegador y sirve para probar.
- **Admin:** `…/#admin`, con la contraseña de `js/config.js`.

## Puesta en marcha

1. **Firebase**
   1. Entra en https://console.firebase.google.com → *Añadir proyecto* (Analytics no hace falta).
   2. *Compilación → Firestore Database → Crear base de datos*. Ubicación: `eur3` o `europe-west`. Modo producción.
   3. En la pestaña *Reglas*, pega el contenido de [`firestore.rules`](firestore.rules) y publica.
   4. *Configuración del proyecto → Tus apps → Web (</>)*. Registra la app y copia el objeto `firebaseConfig` en `FIREBASE_CONFIG` de [`js/config.js`](js/config.js).
2. **Contraseña de admin:** `printf 'tu-clave' | shasum -a 256` y pega el resultado en `ADMIN_PASSWORD_SHA256`. La de por defecto es `admin`.
3. **Dedicatoria:** cámbiala en `js/config.js` o desde el panel `#admin`.
4. **Publicar:** `npx firebase-tools login` (una vez) y `npx firebase-tools deploy --only hosting`. Un `git push` ya no publica la web; la dirección antigua de GitHub Pages solo redirige.
5. Al abrirla con Firebase configurado por primera vez, se crean solos los jugadores y las partidas por defecto. Ajústalos en `#admin`.

## Antes del torneo

- Revisa en `#admin` los jugadores, las barras (🟡 amarillas / 🔴 rojas), las partidas, el orden y las horas. El orden de cada partida define quién marca a quién: 1→2→3→4→1.
- Haz una prueba apuntando unos hoyos y luego usa *Borrar todos los resultados*.

## Reglas de juego implementadas

- Hándicap de juego = índice × slope/113 + (CR − par), redondeado, al 100 %.
  - Amarillas: CR 69,8 / slope 120.
  - Rojas: CR 71,2 / slope 128.
  - Par 71.
- Los golpes se reparten por el hándicap de cada hoyo (el club publica una sola columna para hombres y mujeres).
- Stableford: puntos = máx(0, par + golpes recibidos − golpes + 2). *Raya* = 0.
- Resultado oficial: el del marcador si lo hay; si no, el del propio jugador. Si no coinciden, ⚠️ hasta que se corrija (o el admin lo fija).
- Desempate: gana el índice de hándicap más bajo.
- Al entrar desde la portada se pregunta quién eres y se confirma el hándicap. Se puede corregir hasta apuntar el primer hoyo; después, solo el admin.
- **Suspense:** quien lleva 15 hoyos solo ve los puntos y tarjetas de su partida. Quien solo mira los pierde cuando alguien llega a 15. En `#admin` se puede volver a enseñar todo. Es un ocultado en pantalla, no un secreto de la base de datos.

Datos del campo: [docs/campo-la-faisanera.md](docs/campo-la-faisanera.md).

## Desarrollo

```sh
python3 -m http.server 8000   # abre http://localhost:8000
npm test                      # tests de la lógica de puntuación
```
