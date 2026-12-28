const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

async function cifrar(contrasena) {
    const sal = crypto.randomBytes(16).toString('hex');
    return `${sal}:${(await scrypt(contrasena, sal, 64)).toString('hex')}`;
}

async function verificar(contrasena, guardada) {
    const [sal, hash] = guardada.split(':');
    if (!hash) return false;
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), await scrypt(contrasena, sal, 64));
}

module.exports = { cifrar, verificar };
