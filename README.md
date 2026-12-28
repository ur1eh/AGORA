# ÁGORA

Plataforma web de compraventa de productos nuevos y usados que conecta a personas del mismo estado y municipio.

> **Sobre esta versión.** ÁGORA nació como mi segundo proyecto universitario, hecho en equipo. Este repositorio es mi versión personal, que mejoro y mantengo por mi cuenta ([@ur1eh](https://github.com/ur1eh)). La entrega original del equipo se conserva en el tag [`v1.0-equipo`](https://github.com/ur1eh/AGORA/tree/v1.0-equipo).

![Muro de publicaciones de ÁGORA](capturas/muro.jpg)

| Publicación y comentarios | Inicio de sesión | Administración |
| --- | --- | --- |
| ![Publicación abierta con sus comentarios](capturas/publicacion.jpg) | ![Pantalla de inicio de sesión](capturas/login.jpg) | ![Panel de administración](capturas/admin.jpg) |

## Qué incluye

- Publicaciones con fotos, precio, categoría y ubicación.
- Chat privado en tiempo real y perfiles de usuario.
- Panel de administración para aprobar usuarios y publicaciones.
- Recuperación de contraseña por correo.

## Tecnologías

HTML, CSS y JavaScript en el frontend; Node.js, Express y Socket.IO en el servidor; MySQL como base de datos.

## Ejecutarlo desde el código

Necesitas Node.js y MySQL en `localhost:3306`, con el usuario `root` sin contraseña.

```bash
git clone https://github.com/ur1eh/AGORA.git
cd AGORA
mysql -u root < base-de-datos/agora.sql
mysql --default-character-set=utf8mb4 -u root < base-de-datos/demo.sql   # opcional: datos de ejemplo
cd Login
npm install
npm start
```

Abre <http://localhost:3000>. Con los datos de ejemplo puedes entrar como:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Usuario | `mariana@example.com` | `Demo123!` |
| Moderador | `mod@agora.com` | `mod123` |
| Administrador | `admin@servidor.com` | `root123` |

Son cuentas públicas de prueba: en un servidor abierto a internet úsalas solo con el modo demo.

Para enviar correos de recuperación, crea `Login/.env` y arranca con `node --env-file=.env server.js`:

```
GMAIL_USER=tu-correo
GMAIL_APP_PASSWORD=tu-contraseña-de-aplicación
```

### Modo demo con Docker

Levanta la app y su base de datos juntas, sin instalar Node.js ni MySQL:

```bash
docker build -t agora .
docker run --rm --init -p 3000:3000 agora
```

Las cuentas de prueba se eligen con un clic. No hay registro ni correos, las fotos que se suben no se guardan y los datos vuelven a su estado inicial al arrancar y cada 6 horas.

## Qué cambia respecto a la versión del equipo

- Diseño nuevo en todas las pantallas, adaptado a celular, con ilustración propia a partir del logo.
- Esquema de la base de datos y datos de ejemplo incluidos.
- Vuelven a funcionar el inicio de sesión, los comentarios, los borradores y la actividad del panel.
- El buscador encuentra publicaciones y vendedores.
- Seguridad: sesiones en el servidor, contraseñas cifradas con scrypt, permisos por rol en cada ruta y límite de intentos al iniciar sesión.
- El chat es privado y guarda el historial; antes cada mensaje llegaba a todos.
- Fuera del repositorio las dependencias, las credenciales y las fotos personales.

## Pruebas

Con el servidor encendido y los datos de ejemplo cargados, `npm test` (dentro de `Login`) comprueba los permisos, las sesiones, el límite de intentos y la privacidad del chat.

## Antes y después

<p align="center">
  <img src="capturas/antes.svg" width="400" alt="Antes, con el equipo: Uriel 5,063 líneas (93%), Estefanía 367 (7%)">
  <img src="capturas/despues.svg" width="400" alt="Después, mi versión: Uriel 4,217 líneas (97%), Estefanía 146 (3%)">
</p>

Cerca del 34% del código actual lo escribí después de la entrega en equipo.

<sub>Líneas de código según el historial de Git: a la izquierda, el tag `v1.0-equipo`; a la derecha, mi versión al 28 de diciembre de 2026. Muestran quién escribió cada línea, no el trabajo fuera del código.</sub>

## Quién hizo qué en la versión del equipo

<p align="center">
  <img src="capturas/commits.svg" width="400" alt="Commits de la versión del equipo: Uriel 32 (80%), Estefanía 6 (15%), Kevin y Ángel 2 (5%)">
  <img src="capturas/modulos.svg" width="400" alt="Código por módulo: Uriel hizo todo el muro, los estilos, la administración y los perfiles, el 93% del chat, el 73% del acceso y registro, el 61% del servidor y el 7% de la recuperación de contraseña; el resto es de Estefanía">
</p>

<sub>Datos del historial de Git en el tag `v1.0-equipo`. Muestran quién subió cada cambio, no el trabajo fuera del código. El primer prototipo del chat, de Estefanía, no entra en la segunda gráfica.</sub>

## Créditos

**Versión original (2026), en equipo:** [@Esteffz](https://github.com/Esteffz) (Estefanía Radillo Domínguez), [@kolivera2](https://github.com/kolivera2) (Kevin Orlando Olivera López), [@4NGEL3MANUEL](https://github.com/4NGEL3MANUEL) (Angel Emanuel Arres Naranjo) y [@ur1eh](https://github.com/ur1eh) (Uriel Dominyk Ramirez Larios). Mi parte fue la mayor del código: el muro, los perfiles, los comentarios, los borradores, el panel de administración, los estilos y gran parte del servidor. Estefanía hizo el primer prototipo del chat, la validación de contraseñas y la recuperación por correo. La entrega se conserva en el tag [`v1.0-equipo`](https://github.com/ur1eh/AGORA/tree/v1.0-equipo).

**Mejoras de esta versión:** [@ur1eh](https://github.com/ur1eh).
