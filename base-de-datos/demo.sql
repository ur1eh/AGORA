-- Datos de ejemplo para desarrollo local. NO usar en un servidor público: las contraseñas son conocidas.
-- Uso (después de agora.sql, con la base vacía): mysql --default-character-set=utf8mb4 -u root < base-de-datos/demo.sql

USE agora_db;

INSERT INTO usuarios (id, nombre, correo, contrasena, rol, estado_aprobacion, estado, municipio, foto_perfil, bio) VALUES
(1, 'Administrador', 'admin@servidor.com', 'root123', 'admin_server', 'aprobado', NULL, NULL, NULL, 'Administración de ÁGORA.'),
(2, 'Moderador', 'mod@agora.com', 'mod123', 'moderator', 'aprobado', 'Colima', 'Colima', NULL, 'Cuido que el mercado siga en orden.'),
(3, 'Mariana', 'mariana@example.com', 'Demo123!', 'user', 'aprobado', 'Colima', 'Colima', '/uploads/1779383064084-imagen_2026-05-21_110413403.png', 'Vendo lo que ya no uso. Entregas en el centro.'),
(4, 'Diego', 'diego@example.com', 'Demo123!', 'user', 'aprobado', 'Colima', 'Villa de Álvarez', '/uploads/1779382159492-imagen_2026-05-21_104856274.png', 'Electrónica y videojuegos.'),
(5, 'Lucía', 'lucia@example.com', 'Demo123!', 'user', 'aprobado', 'Colima', 'Manzanillo', NULL, 'Muebles con historia.'),
(6, 'Tomás', 'tomas@example.com', 'Demo123!', 'user', 'aprobado', 'Colima', 'Colima', NULL, 'Respondo por chat en la tarde.'),
(7, 'Cuenta en revisión', 'pendiente@example.com', 'Demo123!', 'user', 'pendiente', NULL, NULL, NULL, 'Esperando aprobación.');

INSERT INTO publicaciones (id, id_usuario, titulo, descripcion, precio, estado_venta, estado, municipio, categoria, condicion, fotos, estado_aprobacion, fecha_publicacion) VALUES
(1, 3, 'Ford Maverick clásico', 'Motor en buen estado, interiores originales y papeles en regla. Se puede ver en fin de semana.', 145000, 'disponible', 'Colima', 'Colima', 'Vehículos', 'Buen estado', '["/uploads/1779382810015-imagen_2026-05-21_105848833.png", "/uploads/1779382810018-imagen_2026-05-21_105954430.png", "/uploads/1779382810022-imagen_2026-05-21_110007379.png"]', 'aprobado', NOW() - INTERVAL 2 HOUR),
(2, 4, 'Nintendo Switch con caja', 'Incluye base, controles y cargador. Sin detalles en pantalla.', 4200, 'disponible', 'Colima', 'Villa de Álvarez', 'Electrónica', 'Buen estado', '["/uploads/1779383315200-imagen_2026-05-21_110755168.png", "/uploads/1779383315202-imagen_2026-05-21_110812161.png"]', 'aprobado', NOW() - INTERVAL 5 HOUR),
(3, 5, 'Sillón de lectura azul', 'Tapizado en terciopelo, patas de madera. Muy cómodo.', 3800, 'disponible', 'Colima', 'Manzanillo', 'Hogar y Muebles', 'Buen estado', '["/uploads/1779333947184-sillon.jpg"]', 'aprobado', NOW() - INTERVAL 9 HOUR),
(4, 6, 'Cafetera espresso', 'Con molino integrado. Incluye portafiltro y accesorios.', 7900, 'en trato', 'Colima', 'Colima', 'Hogar y Muebles', 'Usado', '["/uploads/1779341309893-imagen_2026-05-20_232712725.png", "/uploads/1779341309898-imagen_2026-05-20_232742263.png"]', 'aprobado', NOW() - INTERVAL 20 HOUR),
(5, 4, 'iPhone verde 128 GB', 'Liberado, con su cable. Siempre usado con funda.', 11500, 'disponible', 'Colima', 'Colima', 'Electrónica', 'Buen estado', '["/uploads/1779232553978-iPhone_Verde.jpeg"]', 'aprobado', NOW() - INTERVAL 26 HOUR),
(6, 3, 'Tenis negros talla 27', 'Nuevos, me quedaron chicos.', 2600, 'disponible', 'Colima', 'Tecomán', 'Ropa', 'Nuevo', '["/uploads/1779382540924-imagen_2026-05-21_105435456.png", "/uploads/1779382540926-imagen_2026-05-21_105509581.png"]', 'aprobado', NOW() - INTERVAL 31 HOUR),
(7, 5, 'Comedor de madera', 'Mesa y cuatro sillas. Hay que recogerlo en domicilio.', 5400, 'disponible', 'Colima', 'Comala', 'Hogar y Muebles', 'Usado', '["/uploads/1779382349944-imagen_2026-05-21_105228841.png"]', 'aprobado', NOW() - INTERVAL 48 HOUR),
(8, 6, 'PC gamer completa', 'Torre, monitor, teclado, mouse y audífonos.', 13900, 'disponible', 'Colima', 'Villa de Álvarez', 'Electrónica', 'Buen estado', '["/uploads/1779382422325-imagen_2026-05-21_105137918.png"]', 'aprobado', NOW() - INTERVAL 52 HOUR),
(9, 3, 'Lavado de autos a domicilio', 'Exterior, rines e interiores. Agenda por chat.', 250, 'disponible', 'Colima', 'Colima', 'Servicios', 'Nuevo', '["/uploads/1779383570008-imagen_2026-05-21_111206934.png"]', 'aprobado', NOW() - INTERVAL 70 HOUR),
(10, 4, 'Chamarra de piel', 'Talla M, cierres completos.', 1200, 'vendido', 'Colima', 'Manzanillo', 'Ropa', 'Usado', '["/uploads/1779381820816-imagen_2026-05-21_104338177.png"]', 'aprobado', NOW() - INTERVAL 75 HOUR),
(11, 5, 'Anillo de compromiso', 'Con su estuche original.', 9800, 'disponible', 'Colima', 'Colima', 'Accesorios', 'Nuevo', '["/uploads/1779383818976-imagen_2026-05-21_111419014.png", "/uploads/1779383818978-imagen_2026-05-21_111624667.png"]', 'aprobado', NOW() - INTERVAL 98 HOUR),
(12, 6, 'Silla ergonómica', 'Altura y descansabrazos ajustables.', 2300, 'disponible', 'Colima', 'Coquimatlán', 'Hogar y Muebles', 'Buen estado', '["/uploads/1779233137921-imagen_2026-05-19_172536100.png", "/uploads/1779233137921-images.jpg"]', 'aprobado', NOW() - INTERVAL 120 HOUR),
(13, 5, 'Perfume floral', 'Usado pocas veces.', 1500, 'disponible', 'Colima', 'Manzanillo', 'Accesorios', 'Usado', '["/uploads/1779381711959-imagen_2026-05-21_104048206.png", "/uploads/1779381711961-imagen_2026-05-21_104146503.png"]', 'pendiente', NOW()),
(14, 6, 'Sillón reclinable', 'Giratorio, piel sintética.', 4600, 'disponible', 'Colima', 'Colima', 'Hogar y Muebles', 'Buen estado', '["/uploads/1779381233497-imagen_2026-05-21_103335346.png", "/uploads/1779381233493-imagen_2026-05-21_103308289.png"]', 'pendiente', NOW());

INSERT INTO comentarios (id_publicacion, id_usuario, comentario, fecha) VALUES
(1, 4, '¿Se puede ver el sábado?', NOW() - INTERVAL 80 MINUTE),
(1, 3, 'Sí, por la mañana.', NOW() - INTERVAL 62 MINUTE),
(1, 6, '¿El motor es original?', NOW() - INTERVAL 20 MINUTE),
(2, 5, '¿Trae juegos?', NOW() - INTERVAL 140 MINUTE),
(3, 6, '¿Haces entregas en Colima?', NOW() - INTERVAL 200 MINUTE),
(5, 3, '¿Cómo está la batería?', NOW() - INTERVAL 600 MINUTE),
(8, 4, '¿Qué tarjeta gráfica tiene?', NOW() - INTERVAL 900 MINUTE);
