-- Esquema de ÁGORA, reconstruido a partir de las consultas de Login/server.js.
-- Uso: mysql -u root < base-de-datos/agora.sql

CREATE DATABASE IF NOT EXISTS agora_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE agora_db;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    correo VARCHAR(255) NOT NULL UNIQUE,
    contrasena VARCHAR(255) NOT NULL,                           -- scrypt: sal:hash (ver contrasenas.js)
    rol VARCHAR(20) NOT NULL DEFAULT 'user',                    -- user | moderator | admin_server
    estado_aprobacion VARCHAR(20) NOT NULL DEFAULT 'pendiente', -- pendiente | aprobado | rechazado
    bio VARCHAR(500) NOT NULL DEFAULT '¡Hola! Bienvenido a mi perfil.',
    estado VARCHAR(100) DEFAULT NULL,
    municipio VARCHAR(100) DEFAULT NULL,
    foto_perfil VARCHAR(500) DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS publicaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    titulo VARCHAR(100) NOT NULL DEFAULT '',
    descripcion VARCHAR(500) NOT NULL DEFAULT '',
    precio DECIMAL(12,2) NOT NULL DEFAULT 0,
    estado_venta VARCHAR(20) NOT NULL DEFAULT 'disponible',     -- disponible | en trato | vendido
    estado VARCHAR(100) DEFAULT NULL,
    municipio VARCHAR(100) DEFAULT NULL,
    categoria VARCHAR(50) DEFAULT NULL,
    condicion VARCHAR(50) DEFAULT NULL,
    fotos TEXT,                                                 -- arreglo JSON de rutas; TEXT porque el servidor hace JSON.parse
    estado_aprobacion VARCHAR(50) DEFAULT 'pendiente',          -- pendiente | aprobado | pendiente_borrado
    motivo_borrado VARCHAR(500) DEFAULT NULL,
    mod_solicitante VARCHAR(100) DEFAULT NULL,
    fecha_publicacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (estado_aprobacion, fecha_publicacion),
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comentarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_publicacion INT NOT NULL,
    id_usuario INT NOT NULL,
    comentario VARCHAR(1000) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_publicacion) REFERENCES publicaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS borradores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    titulo VARCHAR(100) NOT NULL DEFAULT '',
    precio DECIMAL(12,2) DEFAULT NULL,
    estado_republica VARCHAR(100) DEFAULT NULL,
    municipio VARCHAR(100) DEFAULT NULL,
    categoria VARCHAR(50) DEFAULT NULL,
    condicion VARCHAR(50) DEFAULT NULL,
    descripcion VARCHAR(500) NOT NULL DEFAULT '',
    fecha_guardado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mensajes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_emisor INT NOT NULL,
    id_receptor INT NOT NULL,
    texto VARCHAR(1000) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (id_emisor, id_receptor),
    FOREIGN KEY (id_emisor) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (id_receptor) REFERENCES usuarios(id) ON DELETE CASCADE
);
