const express = require('express');
const session = require('express-session');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const mysql = require('mysql2');
const { cifrar, verificar } = require('./contrasenas');

const app = express();
const http = require('http').Server(app);
const io = require('socket.io')(http);

// Demo pública (Dockerfile): cuentas compartidas, sin registro, sin correos y sin guardar fotos de visitantes
const DEMO = process.env.DEMO === '1';
app.set('trust proxy', DEMO ? 1 : 'loopback');

// ==============================
// 🗄️ BASE DE DATOS
// ==============================
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'agora_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    stringifyObjects: true // un objeto enviado como valor no puede alterar la consulta
}).promise();

const consulta = async (sql, valores) => (await db.query(sql, valores))[0];

consulta('SELECT 1')
    .then(() => console.log("✅ MySQL conectado correctamente"))
    .catch(err => console.error("❌ Error conexión MySQL:", err.message));

// ==============================
// 📩 CORREO
// ==============================
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// ==============================
// 🔐 SESIÓN Y PERMISOS
// ==============================
// shortcut: sesiones en memoria, se pierden al reiniciar; usar un almacén en MySQL si los datos dejan de ser de prueba
const sesion = session({
    name: 'agora.sid',
    secret: crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: 7 * 24 * 60 * 60 * 1000 }
});

// Se consulta en cada petición para que un cambio de rol o un rechazo apliquen de inmediato
async function usuarioDeSesion(req) {
    if (!req.session?.idUsuario) return null;
    const [usuario] = await consulta("SELECT id, nombre, rol FROM usuarios WHERE id = ? AND estado_aprobacion = 'aprobado'", [req.session.idUsuario]);
    return usuario || null;
}

const requiereSesion = async (req, res, next) => {
    req.usuario = await usuarioDeSesion(req);
    if (!req.usuario) return res.status(401).json({ message: "Inicia sesión para continuar." });
    next();
};

const soloAdmin = [requiereSesion, (req, res, next) => {
    if (req.usuario.rol !== 'admin_server') return res.status(403).json({ message: "No tienes permiso." });
    next();
}];

app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
    next();
});
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==============================
// 📂 FOTOS
// ==============================
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

// SVG queda fuera porque puede contener código
const EXTENSIONES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadDir,
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONES[file.mimetype])
    }),
    fileFilter: (req, file, cb) => {
        if (DEMO) cb(null, false);
        else if (EXTENSIONES[file.mimetype]) cb(null, true);
        else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    },
    limits: { fileSize: 5 * 1024 * 1024 }
});

app.use(sesion);

const rutasDe = archivos => (archivos || []).map(f => `/uploads/${f.filename}`);
const leerFotos = fotos => JSON.parse(fotos || '[]');

function eliminarArchivos(rutas) {
    if (DEMO) return; // las fotos de ejemplo se reutilizan en cada reinicio
    rutas.forEach(ruta => {
        const nombre = path.basename(ruta);
        fs.unlink(path.join(uploadDir, nombre), err => {
            if (err && err.code !== 'ENOENT') console.error("Error al borrar:", nombre);
        });
    });
}

let passwordResets = [];
let logEventos = [];
const enLinea = new Map();

function registrarEvento(usuario, rol, accion, detalles = "") {
    const fecha = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    logEventos.push({ fecha, usuario, rol, accion, detalles });
    if (logEventos.length > 500) logEventos.shift();
}

// ==============================
// 👤 CUENTAS
// ==============================
const noEnDemo = (req, res, next) => {
    if (DEMO) return res.status(403).json({ success: false, message: "Esto está desactivado en la demo. Entra con una cuenta de prueba." });
    next();
};

// 10 intentos por IP cada 15 minutos; entrar bien no gasta intento
// shortcut: se cuentan en memoria; pasarlos a la base de datos si hay más de un servidor
const intentos = new Map();
const limitarIntentos = (req, res, next) => {
    const ahora = Date.now();
    for (const [ip, i] of intentos) if (i.vence < ahora) intentos.delete(ip);
    const intento = intentos.get(req.ip) || { usados: 0, vence: ahora + 15 * 60 * 1000 };
    if (intento.usados >= 10) return res.status(429).json({ success: false, message: "Demasiados intentos. Espera 15 minutos." });
    intento.usados++;
    intentos.set(req.ip, intento);
    if (req.path === '/login') res.on('finish', () => { if (res.statusCode === 200) intento.usados--; });
    next();
};

app.get('/api/demo', (req, res) => res.json({ demo: DEMO }));

const FORMATO_CONTRASENA = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*#?&._-])[A-Za-z\d@$!%*#?&._-]{8,12}$/;

app.post('/register', noEnDemo, limitarIntentos, async (req, res) => {
    const { password_reg } = req.body;
    const nombre = String(req.body.fullname || '').trim();
    const correo = String(req.body.email_reg || '').trim();

    if (!nombre || !correo.includes('@')) return res.status(400).json({ message: "Escribe tu nombre y un correo válido." });
    if (!FORMATO_CONTRASENA.test(password_reg)) return res.status(400).json({ message: "Contraseña débil." });

    try {
        await consulta('INSERT INTO usuarios (nombre, correo, contrasena) VALUES (?, ?, ?)', [nombre, correo, await cifrar(password_reg)]);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: "El usuario o correo ya existe" });
        throw err;
    }
    registrarEvento(nombre, "user", "Solicitud de Registro");
    res.json({ message: "Solicitud de registro enviada con éxito." });
});

app.post('/login', limitarIntentos, async (req, res) => {
    const { email, password } = req.body;
    const [u] = await consulta('SELECT * FROM usuarios WHERE correo = ?', [email]);

    if (!u) return res.status(401).json({ error: 'wrong_email' });
    if (!await verificar(String(password), u.contrasena)) return res.status(401).json({ error: 'wrong_password' });
    if (u.estado_aprobacion === 'pendiente') return res.status(403).json({ error: 'pending_approval' });
    if (u.estado_aprobacion !== 'aprobado') return res.status(403).json({ error: 'account_rejected' });

    // Sesión nueva al entrar: evita que alguien fije de antemano el identificador
    await new Promise((ok, mal) => req.session.regenerate(err => err ? mal(err) : ok()));
    req.session.idUsuario = u.id;
    registrarEvento(u.nombre, u.rol, "Inicio de Sesión");
    res.json({ role: u.rol, nombre: u.nombre, id: u.id });
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => res.clearCookie('agora.sid').json({ message: "Sesión cerrada" }));
});

app.get('/api/sesion', requiereSesion, (req, res) => {
    const { id, nombre, rol } = req.usuario;
    res.json({ id, nombre, role: rol });
});

app.post('/recover-password', noEnDemo, limitarIntentos, async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Correo vacío" });

    const [u] = await consulta('SELECT correo FROM usuarios WHERE correo = ?', [email]);
    if (!u) return res.status(404).json({ success: false, message: "Ese correo no existe" });

    const token = crypto.randomBytes(32).toString('hex');
    passwordResets = passwordResets.filter(r => r.expires > Date.now() && r.email !== u.correo);
    passwordResets.push({ email: u.correo, token, expires: Date.now() + 15 * 60 * 1000 });

    try {
        await transporter.sendMail({
            from: process.env.GMAIL_USER,
            to: u.correo,
            subject: 'Recuperar contraseña',
            html: `<h2>Recuperar contraseña</h2><a href="http://localhost:3000/reset-password.html?token=${token}">Restablecer contraseña</a>`
        });
    } catch (err) {
        console.error("❌ Error al enviar correo:", err.message);
        return res.status(500).json({ success: false, message: "No se pudo enviar el correo." });
    }
    res.json({ success: true, message: "Correo enviado" });
});

app.post('/reset-password', async (req, res) => {
    const { token, newPassword } = req.body;
    const record = passwordResets.find(r => r.token === token && r.expires > Date.now());

    if (!record) return res.status(400).json({ success: false, message: "El enlace no es válido o ya venció." });
    if (!FORMATO_CONTRASENA.test(newPassword)) {
        return res.status(400).json({ success: false, message: "Usa de 8 a 12 caracteres, con mayúscula, número y símbolo." });
    }
    passwordResets = passwordResets.filter(r => r !== record);
    await consulta('UPDATE usuarios SET contrasena = ? WHERE correo = ?', [await cifrar(newPassword), record.email]);
    res.json({ success: true, message: "Contraseña actualizada" });
});

// ==============================
// 🪪 PERFIL
// ==============================
app.get('/api/perfil/:nombre', async (req, res) => {
    const [u] = await consulta('SELECT nombre, bio, estado, municipio, foto_perfil, rol FROM usuarios WHERE nombre = ?', [req.params.nombre]);
    if (!u) return res.status(404).json({ message: "No encontrado" });
    res.json(u);
});

app.post('/api/actualizar-perfil', requiereSesion, async (req, res) => {
    const { bio, municipio, estado } = req.body;
    const nuevoNombre = String(req.body.nuevoNombre || '').trim();
    if (!nuevoNombre) return res.status(400).json({ message: "Escribe un nombre." });

    try {
        await consulta('UPDATE usuarios SET nombre = ?, bio = ?, municipio = ?, estado = ? WHERE id = ?', [nuevoNombre, bio || '', municipio, estado, req.usuario.id]);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: "Ese nombre ya está en uso." });
        throw err;
    }
    res.json({ message: "Perfil actualizado", nuevoNombre });
});

app.post('/api/actualizar-foto-perfil', requiereSesion, upload.single('fotoPerfil'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: DEMO ? "En la demo no se guardan fotos." : "Falta la foto" });
    const [nuevaRuta] = rutasDe([req.file]);
    await consulta('UPDATE usuarios SET foto_perfil = ? WHERE id = ?', [nuevaRuta, req.usuario.id]);
    res.json({ message: "Foto actualizada", nuevaRuta });
});

// ==============================
// 🛒 PUBLICACIONES
// ==============================
const ESTADOS_VENTA = ['disponible', 'en trato', 'vendido'];

async function publicacionesAprobadas(filtro = '', valores = []) {
    const posts = await consulta(`SELECT p.*, u.nombre AS autor, u.rol AS autor_rol FROM publicaciones p JOIN usuarios u ON p.id_usuario = u.id WHERE p.estado_aprobacion = 'aprobado' ${filtro} ORDER BY p.fecha_publicacion DESC`, valores);
    if (posts.length === 0) return [];
    const comentarios = await consulta('SELECT c.*, c.comentario AS texto, u.nombre AS autor, u.rol AS autor_rol FROM comentarios c JOIN usuarios u ON c.id_usuario = u.id WHERE c.id_publicacion IN (?) ORDER BY c.fecha ASC', [posts.map(p => p.id)]);
    return posts.map(p => ({ ...p, texto: p.descripcion, imagenes: leerFotos(p.fotos), comentarios: comentarios.filter(c => c.id_publicacion === p.id) }));
}

// Busca la publicación y deja pasar solo a su dueño
const soloDuenio = campo => async (req, res, next) => {
    [req.post] = await consulta('SELECT * FROM publicaciones WHERE id = ?', [req.body[campo]]);
    const permitido = req.post?.id_usuario === req.usuario.id;
    if (permitido) return next();
    eliminarArchivos(rutasDe(req.files));
    if (!req.post) return res.status(404).json({ message: "Publicación no encontrada" });
    res.status(403).json({ message: "Esta publicación no es tuya." });
};

app.get('/get-posts', async (req, res) => res.json(await publicacionesAprobadas()));

app.get('/api/publicaciones/usuario/:nombre', async (req, res) => {
    res.json(await publicacionesAprobadas('AND u.nombre = ?', [req.params.nombre]));
});

app.post('/publicar', requiereSesion, upload.array('imagenes', 5), async (req, res) => {
    const { titulo, precio, estado, municipio, texto, categoria, condicion } = req.body;
    const result = await consulta('INSERT INTO publicaciones (id_usuario, titulo, descripcion, precio, estado, municipio, categoria, condicion, fotos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [req.usuario.id, titulo || '', texto || '', parseFloat(precio) || 0, estado, municipio, categoria, condicion, JSON.stringify(rutasDe(req.files))]);
    registrarEvento(req.usuario.nombre, req.usuario.rol, "Publicación nueva", `ID: ${result.insertId}`);
    res.status(201).json({ id: result.insertId });
});

app.post('/editar-post', requiereSesion, upload.array('imagenes', 5), soloDuenio('postId'), async (req, res) => {
    const { titulo, texto, precio, estado_venta, condicion, categoria, estado, municipio, imagenesRestantes } = req.body;
    if (!ESTADOS_VENTA.includes(estado_venta)) return res.status(400).json({ message: "Estado de venta no válido." });

    // Solo se conservan fotos que ya eran de esta publicación
    const viejas = leerFotos(req.post.fotos);
    const seQuedan = viejas.filter(f => [].concat(imagenesRestantes || []).includes(f));

    await consulta('UPDATE publicaciones SET titulo = ?, descripcion = ?, precio = ?, estado_venta = ?, condicion = ?, categoria = ?, estado = ?, municipio = ?, fotos = ? WHERE id = ?',
        [titulo, texto, parseFloat(precio) || 0, estado_venta, condicion, categoria, estado, municipio, JSON.stringify([...seQuedan, ...rutasDe(req.files)]), req.post.id]);
    eliminarArchivos(viejas.filter(f => !seQuedan.includes(f)));
    res.json({ message: "Publicación actualizada" });
});

app.post('/cambiar-estado', requiereSesion, soloDuenio('id'), async (req, res) => {
    if (!ESTADOS_VENTA.includes(req.body.estado_venta)) return res.status(400).json({ message: "Estado de venta no válido." });
    await consulta('UPDATE publicaciones SET estado_venta = ? WHERE id = ?', [req.body.estado_venta, req.post.id]);
    res.json({ message: "Estado actualizado correctamente." });
});

async function eliminarPublicacion(id) {
    const [post] = await consulta('SELECT fotos FROM publicaciones WHERE id = ?', [id]);
    if (!post) return;
    await consulta('DELETE FROM publicaciones WHERE id = ?', [id]);
    eliminarArchivos(leerFotos(post.fotos));
}

// El dueño y el administrador borran; un moderador solo lo solicita
app.post('/borrar-post', requiereSesion, async (req, res) => {
    const { postId, motivo } = req.body;
    const { id, nombre, rol } = req.usuario;
    const [post] = await consulta('SELECT id_usuario FROM publicaciones WHERE id = ?', [postId]);
    if (!post) return res.status(404).json({ message: "No se encontró" });

    if (post.id_usuario === id || rol === 'admin_server') {
        await eliminarPublicacion(postId);
        registrarEvento(nombre, rol, "Eliminó Publicación", `ID: ${postId}`);
        return res.json({ message: "Eliminado con éxito" });
    }
    if (rol !== 'moderator') return res.status(403).json({ message: "Esta publicación no es tuya." });

    const motivoSeguro = String(motivo || "Sin motivo especificado").slice(0, 500);
    await consulta("UPDATE publicaciones SET estado_aprobacion = 'pendiente_borrado', motivo_borrado = ?, mod_solicitante = ? WHERE id = ?", [motivoSeguro, nombre, postId]);
    registrarEvento(nombre, rol, "Solicitó borrar Publicación", `Motivo: ${motivoSeguro}`);
    res.json({ message: "Solicitud de eliminación enviada al administrador." });
});

// ==============================
// 💬 COMENTARIOS
// ==============================
app.post('/comentar', requiereSesion, async (req, res) => {
    const { postId, textoComentario } = req.body;
    if (!textoComentario) return res.status(400).json({ message: "Comentario vacío" });
    const [post] = await consulta("SELECT id FROM publicaciones WHERE id = ? AND estado_aprobacion = 'aprobado'", [postId]);
    if (!post) return res.status(404).json({ message: "Publicación no encontrada" });

    const result = await consulta('INSERT INTO comentarios (id_publicacion, id_usuario, comentario) VALUES (?, ?, ?)', [post.id, req.usuario.id, textoComentario]);
    registrarEvento(req.usuario.nombre, req.usuario.rol, "Comentario nuevo", `Publicación: ${post.id}`);
    res.json({ message: "Añadido correctamente", id: result.insertId });
});

app.post('/editar-comentario', requiereSesion, async (req, res) => {
    const { idComentario, nuevoTexto } = req.body;
    if (!nuevoTexto) return res.status(400).json({ message: "Comentario vacío" });
    const result = await consulta('UPDATE comentarios SET comentario = ? WHERE id = ? AND id_usuario = ?', [nuevoTexto, idComentario, req.usuario.id]);
    if (result.affectedRows === 0) return res.status(403).json({ message: "No se pudo editar" });
    res.json({ message: "Comentario editado" });
});

app.post('/borrar-comentario', requiereSesion, async (req, res) => {
    const modera = ['moderator', 'admin_server'].includes(req.usuario.rol);
    const result = await consulta('DELETE FROM comentarios WHERE id = ? AND (id_usuario = ? OR ?)', [req.body.idComentario, req.usuario.id, modera]);
    if (result.affectedRows === 0) return res.status(403).json({ message: "No se pudo eliminar" });
    res.json({ message: "Comentario eliminado" });
});

// ==============================
// 📝 BORRADORES
// ==============================
app.get('/api/borradores', requiereSesion, async (req, res) => {
    res.json(await consulta('SELECT * FROM borradores WHERE usuario_id = ? ORDER BY id DESC', [req.usuario.id]));
});

app.post('/api/borradores', requiereSesion, async (req, res) => {
    const { titulo, precio, estado, municipio, categoria, condicion, descripcion } = req.body;
    const result = await consulta('INSERT INTO borradores (usuario_id, titulo, precio, estado_republica, municipio, categoria, condicion, descripcion) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [req.usuario.id, titulo || '', parseFloat(precio) || 0, estado, municipio, categoria, condicion, descripcion || '']);
    res.status(201).json({ message: "Borrador guardado", id: result.insertId });
});

app.delete('/api/borradores/:id', requiereSesion, async (req, res) => {
    const result = await consulta('DELETE FROM borradores WHERE id = ? AND usuario_id = ?', [req.params.id, req.usuario.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Borrador no encontrado" });
    res.json({ message: "Borrador eliminado" });
});

// ==============================
// 🛡️ PANEL DE ADMIN
// ==============================
app.get('/api/admin/pendientes', soloAdmin, async (req, res) => {
    const posts = estado => consulta('SELECT p.id, p.titulo, p.descripcion, p.precio, p.fotos, p.motivo_borrado, p.mod_solicitante, u.nombre AS autor FROM publicaciones p JOIN usuarios u ON p.id_usuario = u.id WHERE p.estado_aprobacion = ?', [estado]);
    const [usuarios, publicaciones, solicitudesBorrado] = await Promise.all([
        consulta("SELECT id, nombre, correo FROM usuarios WHERE estado_aprobacion = 'pendiente'"),
        posts('pendiente'),
        posts('pendiente_borrado')
    ]);
    res.json({ usuarios, publicaciones, solicitudesBorrado });
});

app.post('/api/admin/resolver-borrado', soloAdmin, async (req, res) => {
    const { idPost, resolucion } = req.body;
    if (resolucion === 'aprobar') {
        await eliminarPublicacion(idPost);
        registrarEvento(req.usuario.nombre, req.usuario.rol, "Aprobó borrar Publicación", `ID: ${idPost}`);
        return res.json({ message: "Publicación eliminada permanentemente." });
    }
    if (resolucion !== 'rechazar') return res.status(400).json({ message: "Acción no válida." });

    await consulta("UPDATE publicaciones SET estado_aprobacion = 'aprobado', motivo_borrado = NULL, mod_solicitante = NULL WHERE id = ?", [idPost]);
    registrarEvento(req.usuario.nombre, req.usuario.rol, "Conservó Publicación", `ID: ${idPost}`);
    res.json({ message: "Solicitud rechazada. La publicación sigue activa." });
});

app.post('/api/admin/resolver-usuario', soloAdmin, async (req, res) => {
    const { idUsuario, estado } = req.body;
    if (!['aprobado', 'rechazado'].includes(estado)) return res.status(400).json({ message: "Acción no válida." });
    await consulta("UPDATE usuarios SET estado_aprobacion = ? WHERE id = ? AND rol <> 'admin_server'", [estado, idUsuario]);
    res.json({ message: `Usuario ${estado}.` });
});

app.post('/api/admin/resolver-publicacion', soloAdmin, async (req, res) => {
    const { idPost, estado } = req.body;
    if (estado === 'rechazado') {
        await eliminarPublicacion(idPost);
        return res.json({ message: "Rechazada y eliminada." });
    }
    if (estado !== 'aprobado') return res.status(400).json({ message: "Acción no válida." });
    await consulta("UPDATE publicaciones SET estado_aprobacion = 'aprobado' WHERE id = ?", [idPost]);
    res.json({ message: "Aprobada." });
});

app.post('/api/admin/promover-moderador', soloAdmin, async (req, res) => {
    await consulta("UPDATE usuarios SET rol = 'moderator' WHERE id = ? AND rol = 'user'", [req.body.idUsuario]);
    res.json({ message: "Ascendido." });
});

app.post('/track-online', requiereSesion, (req, res) => {
    enLinea.set(req.usuario.id, Date.now());
    res.sendStatus(204);
});

app.get('/admin-full-stats', soloAdmin, (req, res) => {
    const conectados = [...enLinea.values()].filter(t => Date.now() - t < 20000).length;
    res.json({ conectados, eventos: logEventos });
});

// ==============================
// ✉️ CHAT PRIVADO
// ==============================
app.get('/api/chats', requiereSesion, async (req, res) => {
    const yo = req.usuario.id;
    res.json(await consulta(`
        SELECT u.nombre, m.texto, m.fecha FROM mensajes m
        JOIN (SELECT MAX(id) AS id FROM mensajes WHERE ? IN (id_emisor, id_receptor)
              GROUP BY IF(id_emisor = ?, id_receptor, id_emisor)) ultimo ON ultimo.id = m.id
        JOIN usuarios u ON u.id = IF(m.id_emisor = ?, m.id_receptor, m.id_emisor)
        ORDER BY m.id DESC`, [yo, yo, yo]));
});

app.get('/api/chats/:nombre', requiereSesion, async (req, res) => {
    const yo = req.usuario.id;
    const [otro] = await consulta('SELECT id FROM usuarios WHERE nombre = ?', [req.params.nombre]);
    if (!otro) return res.status(404).json({ message: "Usuario no encontrado" });
    // shortcut: solo los últimos 200 mensajes; paginar si las conversaciones crecen
    const mensajes = await consulta(`
        SELECT id_emisor = ? AS mio, texto, fecha FROM mensajes
        WHERE (id_emisor = ? AND id_receptor = ?) OR (id_emisor = ? AND id_receptor = ?)
        ORDER BY id DESC LIMIT 200`, [yo, yo, otro.id, otro.id, yo]);
    res.json(mensajes.reverse());
});

io.engine.use(sesion);
io.use(async (socket, next) => {
    const usuario = await usuarioDeSesion(socket.request).catch(() => null);
    if (!usuario) return next(new Error('Sin sesión'));
    socket.join(`usuario-${usuario.id}`);
    next();
});

io.on('connection', socket => {
    socket.on('enviar-mensaje', async (data, responder) => {
        if (typeof responder !== 'function') return;
        try {
            // La sesión pudo cerrarse o la cuenta rechazarse después de conectar
            await new Promise((ok, mal) => socket.request.session.reload(err => err ? mal(err) : ok()));
            const usuario = await usuarioDeSesion(socket.request);
            const texto = String(data?.texto || '').trim().slice(0, 1000);
            const [otro] = await consulta("SELECT id, nombre FROM usuarios WHERE nombre = ? AND estado_aprobacion = 'aprobado'", [data?.para]);
            if (!usuario || !otro || !texto || otro.id === usuario.id) return responder({ ok: false });

            await consulta('INSERT INTO mensajes (id_emisor, id_receptor, texto) VALUES (?, ?, ?)', [usuario.id, otro.id, texto]);
            const fecha = new Date();
            io.to(`usuario-${otro.id}`).emit('mostrar-mensaje', { con: usuario.nombre, mio: false, texto, fecha });
            io.to(`usuario-${usuario.id}`).emit('mostrar-mensaje', { con: otro.nombre, mio: true, texto, fecha });
            responder({ ok: true });
        } catch (err) {
            console.error("❌ Error en el chat:", err.message);
            responder({ ok: false });
        }
    });
});

// ==============================
// ⚠️ ERRORES
// ==============================
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ message: "Sube hasta 5 fotos JPG, PNG, WebP o GIF de máximo 5 MB." });
    if (err.status && err.status < 500) return res.status(err.status).json({ message: "Solicitud no válida." });
    console.error("❌", req.method, req.path, err.message);
    res.status(500).json({ message: "Error en el servidor" });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, '0.0.0.0', () => console.log(`🚀 ÁGORA en http://localhost:${PORT}`));
