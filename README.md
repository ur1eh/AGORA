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

Son cuentas públicas de prueba: no cargues `demo.sql` en un servidor abierto a internet.

Para enviar correos de recuperación, crea `Login/.env` y arranca con `node --env-file=.env server.js`:

```
GMAIL_USER=tu-correo
GMAIL_APP_PASSWORD=tu-contraseña-de-aplicación
```

## Qué cambia respecto a la versión del equipo

- Diseño nuevo en todas las pantallas, adaptado a celular, con ilustración propia a partir del logo.
- Esquema de la base de datos y datos de ejemplo incluidos.
- Vuelven a funcionar el inicio de sesión, los comentarios, los borradores y la actividad del panel.
- El buscador encuentra publicaciones y vendedores.
- Seguridad: sesiones en el servidor, contraseñas cifradas con scrypt y permisos por rol en cada ruta.
- El chat es privado y guarda el historial; antes cada mensaje llegaba a todos.
- Fuera del repositorio las dependencias, las credenciales y las fotos personales.

## Pruebas

Con el servidor encendido y los datos de ejemplo cargados, `npm test` (dentro de `Login`) comprueba los permisos, las sesiones y la privacidad del chat.

## Créditos

**Versión original (2026), en equipo:** [@Esteffz](https://github.com/Esteffz) (Estefanía Radillo Domínguez), [@kolivera2](https://github.com/kolivera2) (Kevin Orlando Olivera López), [@4NGEL3MANUEL](https://github.com/4NGEL3MANUEL) (Angel Emanuel Arres Naranjo) y [@ur1eh](https://github.com/ur1eh) (Uriel Dominyk Ramirez Larios). Repositorio original: [ur1eh/Proyecto_Integrador-AGORA](https://github.com/ur1eh/Proyecto_Integrador-AGORA).

**Mejoras de esta versión:** [@ur1eh](https://github.com/ur1eh).
