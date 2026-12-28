// Texto escrito por usuarios: siempre pasa por aquí antes de entrar a innerHTML
const esc = texto => String(texto ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function cerrarSesion(destino = '/index.html') {
    await fetch('/logout', { method: 'POST' }).catch(() => {});
    localStorage.clear();
    window.location.replace(destino);
}

// localStorage solo sirve para pintar la página; quien manda es la sesión del servidor
if (localStorage.getItem('userId')) {
    fetch('/api/sesion').then(async res => {
        if (res.status === 401) return cerrarSesion();
        const { nombre, role } = await res.json();
        const cambio = role !== localStorage.getItem('userRole') || nombre !== localStorage.getItem('nombreUsuario');
        localStorage.setItem('nombreUsuario', nombre);
        localStorage.setItem('userRole', role);
        if (cambio) window.location.reload();
    }).catch(() => {});
}
