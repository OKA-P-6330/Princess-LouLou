// Verschlüsselung der Türchen (AES-256-GCM, Schlüssel aus Passwort via PBKDF2).
// Dateiformat: "LOU1" + salt(16) + iv(12) + ciphertext
window.LOU = (() => {
  const MAGIC = [76, 79, 85, 49];
  const te = new TextEncoder(), td = new TextDecoder();

  async function key(pw, salt) {
    const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function encrypt(obj, pw) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await key(pw, salt);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(JSON.stringify(obj))));
    const out = new Uint8Array(32 + ct.length);
    out.set(MAGIC, 0); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32);
    return out;
  }

  async function decrypt(buf, pw) {
    const b = new Uint8Array(buf);
    for (let i = 0; i < 4; i++) if (b[i] !== MAGIC[i]) throw new Error('Falsches Dateiformat');
    const k = await key(pw, b.slice(4, 20));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, 32) }, k, b.slice(32));
    return JSON.parse(td.decode(pt));
  }

  return { encrypt, decrypt };
})();
