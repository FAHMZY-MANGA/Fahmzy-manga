/* FAHMZY MANGA: Modul Kriptografi Chat (Web Crypto API)
   - Enkripsi AEAD: AES-256-GCM + AAD (room + user_key) -> anti-tamper & anti-replay lintas room
   - Derivasi Kunci: PBKDF2-SHA256 (100.000 iterasi)
   - CSPRNG: crypto.getRandomValues (tanpa Math.random)
   - Sanitasi Unicode bidi override & validasi ketat URL gambar
*/
(function () {
  'use strict';

  var PREFIX = 'fz1.';
  var ITERATIONS = 100000;
  var keyCache = new Map();

  function te(s) { return new TextEncoder().encode(String(s || '')); }
  function td(b) { return new TextDecoder().decode(b); }

  function b64uEncode(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64uDecode(str) {
    var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function randomHex(byteLen) {
    var a = new Uint8Array(byteLen || 16);
    crypto.getRandomValues(a);
    return Array.from(a).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function sanitizeText(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[\u202A-\u202E\u2066-\u2069]/g, '');
  }

  function safeImageUrl(url, supabaseBase) {
    var s = String(url || '').trim();
    if (!s) return null;
    if (/^blob:/i.test(s)) return s;
    try {
      var u = new URL(s);
      if (u.protocol !== 'https:') return null;
      if (supabaseBase) {
        var b = new URL(supabaseBase);
        if (u.origin !== b.origin) return null;
      }
      if (u.pathname.indexOf('/storage/v1/object/public/fahmzy-chat/') !== 0) return null;
      return u.toString();
    } catch (e) {
      return null;
    }
  }

  async function sha256Hex(input) {
    var buf = await crypto.subtle.digest('SHA-256', te(input));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  async function deriveUserKey(u) {
    var src = String((u && (u.email || u.id || u.username)) || 'anon').trim().toLowerCase();
    var h = await sha256Hex('fahmzy-chat-user-v2|' + src);
    return h.slice(0, 32);
  }

  function roomSecretKey(room) {
    return 'fz_room_e2ee_' + String(room || 'umum');
  }

  function getRoomPassphrase(room) {
    try {
      var custom = sessionStorage.getItem(roomSecretKey(room)) || localStorage.getItem(roomSecretKey(room)) || '';
      if (custom) return custom;
    } catch (e) {}
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    return String(cfg.chatKey || 'fahmzy-manga-community-v1');
  }

  function setRoomPassphrase(room, pass) {
    try {
      var v = String(pass || '').trim();
      if (v) localStorage.setItem(roomSecretKey(room), v);
      else localStorage.removeItem(roomSecretKey(room));
      keyCache.clear();
    } catch (e) {}
  }

  function hasCustomPassphrase(room) {
    try { return !!localStorage.getItem(roomSecretKey(room)); } catch (e) { return false; }
  }

  async function deriveAesKey(room, customPass) {
    var secret = customPass != null && customPass !== '' ? String(customPass) : getRoomPassphrase(room);
    var cacheId = room + '|' + secret;
    if (keyCache.has(cacheId)) return keyCache.get(cacheId);

    var baseKey = await crypto.subtle.importKey('raw', te(secret), 'PBKDF2', false, ['deriveKey']);
    var salt = te('fahmzy-chat-salt-v1|' + String(room || 'umum'));
    var aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
    keyCache.set(cacheId, aesKey);
    return aesKey;
  }

  function makeAad(room, userKey) {
    return te('fahmzy-v1|' + String(room || '') + '|' + String(userKey || ''));
  }

  function isEncrypted(body) {
    return typeof body === 'string' && body.indexOf(PREFIX) === 0;
  }

  async function encrypt(plainText, room, userKey, customPass) {
    var clean = sanitizeText(plainText);
    if (!clean) return '';
    var key = await deriveAesKey(room, customPass);
    var iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    var ct = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv, additionalData: makeAad(room, userKey), tagLength: 128 },
      key,
      te(clean)
    );
    return PREFIX + b64uEncode(iv) + '.' + b64uEncode(ct);
  }

  async function decrypt(payload, room, userKey, customPass) {
    var raw = String(payload == null ? '' : payload);
    if (!isEncrypted(raw)) {
      return { ok: true, encrypted: false, text: sanitizeText(raw) };
    }
    var parts = raw.slice(PREFIX.length).split('.');
    if (parts.length !== 2) {
      return { ok: false, encrypted: true, tampered: true, text: 'Pesan terenkripsi tidak valid.' };
    }
    try {
      var iv = b64uDecode(parts[0]);
      var ct = b64uDecode(parts[1]);
      var key = await deriveAesKey(room, customPass);
      var pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv, additionalData: makeAad(room, userKey), tagLength: 128 },
        key,
        ct
      );
      return { ok: true, encrypted: true, text: sanitizeText(td(pt)) };
    } catch (e) {
      return { ok: false, encrypted: true, locked: true, text: 'Pesan terenkripsi (kunci ruang tidak cocok / data berubah).' };
    }
  }

  window.FZCrypto = {
    PREFIX: PREFIX,
    randomHex: randomHex,
    sanitizeText: sanitizeText,
    safeImageUrl: safeImageUrl,
    sha256Hex: sha256Hex,
    deriveUserKey: deriveUserKey,
    getRoomPassphrase: getRoomPassphrase,
    setRoomPassphrase: setRoomPassphrase,
    hasCustomPassphrase: hasCustomPassphrase,
    isEncrypted: isEncrypted,
    encrypt: encrypt,
    decrypt: decrypt
  };
})();
