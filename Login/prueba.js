// Prueba de permisos. Requiere el servidor encendido y los datos de demo.sql: npm test
const test = require('node:test');
const assert = require('node:assert');
const { io } = require('socket.io-client');
const URL_BASE = process.env.URL_BASE || 'http://localhost:3000';

async function entrar(email, password) {
    const res = await pedir('', '/login', { email, password });
    assert.equal(res.status, 200, email);
    return res.headers.get('set-cookie').split(';')[0];
}
const pedir = (cookie, ruta, cuerpo) => fetch(URL_BASE + ruta, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { cookie, 'Content-Type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo)
});
const estado = async (...args) => (await pedir(...args)).status;

test('sin sesión no se escribe ni se ve el panel', async () => {
    for (const ruta of ['/publicar', '/comentar', '/borrar-post', '/editar-post', '/cambiar-estado', '/api/borradores', '/api/actualizar-perfil', '/api/admin/resolver-usuario']) {
        assert.equal(await estado('', ruta, { postId: 1, id: 1 }), 401, ruta);
    }
    for (const ruta of ['/api/admin/pendientes', '/admin-full-stats', '/api/chats']) assert.equal(await estado('', ruta), 401, ruta);
});

test('el código del servidor no se descarga', async () => {
    for (const ruta of ['/server.js', '/package.json', '/contrasenas.js', '/conexion.php', '/.env', '/uploads/..%2fserver.js']) {
        assert.ok(await estado('', ruta) >= 400, ruta);
    }
});

test('login rechaza contraseñas malas, cuentas pendientes y objetos', async () => {
    assert.equal(await estado('', '/login', { email: 'mariana@example.com', password: 'mala' }), 401);
    assert.equal(await estado('', '/login', { email: 'pendiente@example.com', password: 'Demo123!' }), 403);
    assert.equal(await estado('', '/login', { email: { correo: 1 }, password: 'Demo123!' }), 401);
});

test('un usuario no toca lo ajeno ni el panel', async () => {
    const diego = await entrar('diego@example.com', 'Demo123!'); // la publicación 1 es de Mariana
    assert.equal(await estado(diego, '/borrar-post', { postId: 1 }), 403);
    assert.equal(await estado(diego, '/editar-post', { postId: 1, estado_venta: 'vendido' }), 403);
    assert.equal(await estado(diego, '/cambiar-estado', { id: 1, estado_venta: 'vendido' }), 403);
    assert.equal(await estado(diego, '/borrar-comentario', { idComentario: 2 }), 403);
    assert.equal(await estado(diego, '/api/admin/pendientes'), 403);
    assert.equal(await estado(diego, '/api/admin/promover-moderador', { idUsuario: 4 }), 403);
    assert.equal(await estado(diego, '/cambiar-estado', { id: 2, estado_venta: 'disponible' }), 200);
});

test('no se aceptan archivos SVG', async () => {
    const cookie = await entrar('diego@example.com', 'Demo123!');
    const body = new FormData();
    body.append('fotoPerfil', new Blob(['<svg/>'], { type: 'image/svg+xml' }), 'x.svg');
    assert.equal((await fetch(URL_BASE + '/api/actualizar-foto-perfil', { method: 'POST', headers: { cookie }, body })).status, 400);
});

test('cerrar sesión la invalida', async () => {
    const cookie = await entrar('diego@example.com', 'Demo123!');
    await pedir(cookie, '/logout', {});
    assert.equal(await estado(cookie, '/api/sesion'), 401);
});

test('el chat solo llega a su destinatario', async () => {
    const correos = ['mariana', 'diego', 'tomas'];
    const sockets = await Promise.all(correos.map(async c => {
        const s = io(URL_BASE, { extraHeaders: { cookie: await entrar(`${c}@example.com`, 'Demo123!') }, forceNew: true });
        s.recibidos = [];
        s.on('mostrar-mensaje', m => s.recibidos.push(m));
        await new Promise((ok, mal) => { s.on('connect', ok); s.on('connect_error', mal); });
        return s;
    }));
    const [mariana, diego, tomas] = sockets;
    const anonimo = io(URL_BASE, { forceNew: true, reconnection: false });
    try {
        assert.equal(await new Promise(ok => { anonimo.on('connect_error', e => ok(e.message)); anonimo.on('connect', () => ok('entró')); }), 'Sin sesión');
        assert.deepEqual(await mariana.emitWithAck('enviar-mensaje', { para: 'Diego', texto: 'mensaje de prueba' }), { ok: true });
        await new Promise(ok => setTimeout(ok, 300));
        assert.equal(diego.recibidos[0]?.con, 'Mariana');
        assert.equal(tomas.recibidos.length, 0);
    } finally {
        [...sockets, anonimo].forEach(s => s.close());
    }
});

test('limita los intentos fallidos de inicio de sesión', async () => {
    // IP inventada (el servidor local confía en este encabezado) para no bloquear a las demás pruebas
    const ip = `198.51.100.${Math.floor(Math.random() * 255)}`;
    const intentar = password => fetch(URL_BASE + '/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
        body: JSON.stringify({ email: 'lucia@example.com', password })
    }).then(res => res.status);
    assert.equal(await intentar('Demo123!'), 200);
    for (let i = 0; i < 10; i++) assert.equal(await intentar('mala'), 401);
    assert.equal(await intentar('Demo123!'), 429);
});
