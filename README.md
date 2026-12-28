# ÁGORA

Plataforma web de compraventa de productos nuevos y usados que conecta a personas del mismo estado y municipio.

> **Sobre esta versión.** ÁGORA nació como mi segundo proyecto universitario, hecho en equipo. Este repositorio es mi versión personal, que mejoro y mantengo por mi cuenta ([@ur1eh](https://github.com/ur1eh)). La entrega original del equipo se conserva en el tag [`v1.0-equipo`](https://github.com/ur1eh/AGORA/tree/v1.0-equipo).

## Vista previa

### Pantalla principal
<img alt="Pantalla principal de ÁGORA" width="1582" height="765" src="https://github.com/user-attachments/assets/041ff126-66e1-44e5-accd-a2a0e38334e8" />

### Inicio de sesión
<img alt="Inicio de sesión de ÁGORA" width="1596" height="765" src="https://github.com/user-attachments/assets/894442c3-5077-4b1b-be95-af468939f5c0" />

### Panel de administración
<img alt="Panel de administración de ÁGORA" width="1570" height="765" src="https://github.com/user-attachments/assets/fe06c6a4-32e2-4e85-9bcc-ab61facee112" />

## Qué incluye

- Publicaciones con fotos, precio, categoría y ubicación.
- Chat y perfiles de usuario.
- Panel de administración para aprobar usuarios y publicaciones.
- Recuperación de contraseña por correo.

## Tecnologías

HTML, CSS y JavaScript en el frontend; Node.js, Express y Socket.IO en el servidor; MySQL como base de datos.

## Ejecutarlo desde el código

Necesitas Node.js y MySQL con una base de datos llamada `agora_db`. El esquema de la base todavía no está en el repositorio.

```bash
git clone https://github.com/ur1eh/AGORA.git
cd AGORA/Login
npm install
npm start
```

Para enviar correos de recuperación, crea `Login/.env` y arranca con `node --env-file=.env server.js`:

```
GMAIL_USER=tu-correo
GMAIL_APP_PASSWORD=tu-contraseña-de-aplicación
```

## Créditos

**Versión original (2026), en equipo:** [@Esteffz](https://github.com/Esteffz) (Estefanía Radillo Domínguez), [@kolivera2](https://github.com/kolivera2) (Kevin Orlando Olivera López), [@4NGEL3MANUEL](https://github.com/4NGEL3MANUEL) (Angel Emanuel Arres Naranjo) y [@ur1eh](https://github.com/ur1eh) (Uriel Dominyk Ramirez Larios). Repositorio original: [ur1eh/Proyecto_Integrador-AGORA](https://github.com/ur1eh/Proyecto_Integrador-AGORA).

**Mejoras de esta versión:** [@ur1eh](https://github.com/ur1eh).
