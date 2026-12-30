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

  var DM_PREFIX = 'fzd1.';
  var ID_STORE = 'fz_dm_identity_v1';
  var identityPromise = null;

  function isDmPayload(body) {
    return typeof body === 'string' && body.indexOf(DM_PREFIX) === 0;
  }

  function loadIdentity() {
    try { return JSON.parse(localStorage.getItem(ID_STORE) || 'null'); } catch (e) { return null; }
  }

  async function ensureIdentity() {
    if (identityPromise) return identityPromise;
    identityPromise = (async function () {
      var saved = loadIdentity();
      if (saved && saved.priv && saved.pub) return saved;
      var pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
      var priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
      var pub = b64uEncode(await crypto.subtle.exportKey('raw', pair.publicKey));
      var next = { priv: priv, pub: pub, created: Date.now() };
      localStorage.setItem(ID_STORE, JSON.stringify(next));
      return next;
    })();
    try { return await identityPromise; }
    catch (e) { identityPromise = null; throw e; }
  }

  function hasLocalIdentity() {
    var saved = loadIdentity();
    return !!(saved && saved.priv && saved.pub);
  }

  async function importPriv(jwk) {
    return crypto.subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  }
  async function importPub(b64) {
    return crypto.subtle.importKey('raw', b64uDecode(b64), { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  }
  async function dmAes(privJwk, peerPubB64) {
    var priv = await importPriv(privJwk);
    var pub = await importPub(peerPubB64);
    var bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
    return crypto.subtle.importKey('raw', bits, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function publishPublicKey(userKey) {
    var id = await ensureIdentity();
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    var base = String(sb.url || '').replace(/\/+$/, '');
    var key = sb.anonKey || '';
    if (!base || !key || !userKey) return id.pub;
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    await f(base + '/rest/v1/fahmzy_chat_keys?on_conflict=user_key', {
      method: 'POST',
      headers: (window.FZAuth && window.FZAuth.headers) ? window.FZAuth.headers({ Prefer: 'resolution=merge-duplicates,return=minimal' }) : { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_key: userKey, owner_id: window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : null, public_key: id.pub, updated_at: new Date().toISOString() })
    });
    return id.pub;
  }

  async function fetchPublicKey(userKey) {
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    var base = String(sb.url || '').replace(/\/+$/, '');
    var key = sb.anonKey || '';
    if (!base || !key || !userKey) return '';
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(base + '/rest/v1/fahmzy_chat_keys?user_key=eq.' + encodeURIComponent(userKey) + '&select=public_key&limit=1', {
      headers: { apikey: key, Authorization: 'Bearer ' + key }
    });
    if (!res.ok) return '';
    var rows = await res.json();
    return rows && rows[0] && rows[0].public_key ? String(rows[0].public_key) : '';
  }

  async function encryptDm(plainText, room, peerKey) {
    var clean = sanitizeText(plainText);
    if (!clean) return '';
    var id = await ensureIdentity();
    var peerPub = await fetchPublicKey(peerKey);
    if (!peerPub) {
      var err = new Error('Kunci chat teman belum siap. Minta mereka buka Komunitas sekali.');
      err.code = 'NO_PEER_KEY';
      throw err;
    }
    var aes = await dmAes(id.priv, peerPub);
    var iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    var ct = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv, additionalData: te('fahmzy-dm-v1|' + String(room || '')), tagLength: 128 },
      aes,
      te(clean)
    );
    return DM_PREFIX + id.pub + '.' + peerPub + '.' + b64uEncode(iv) + '.' + b64uEncode(ct);
  }

  async function decryptDm(payload, room) {
    var raw = String(payload == null ? '' : payload);
    if (!isDmPayload(raw)) return { ok: true, encrypted: false, text: sanitizeText(raw) };
    var parts = raw.slice(DM_PREFIX.length).split('.');
    if (parts.length !== 4) return { ok: false, encrypted: true, text: 'Pesan terenkripsi tidak valid.' };
    if (!hasLocalIdentity()) {
      return { ok: false, encrypted: true, newDevice: true, text: 'Pesan lama tidak bisa dibaca di perangkat baru.' };
    }
    try {
      var id = loadIdentity();
      var peerPub = id.pub === parts[0] ? parts[1] : parts[0];
      var aes = await dmAes(id.priv, peerPub);
      var pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64uDecode(parts[2]), additionalData: te('fahmzy-dm-v1|' + String(room || '')), tagLength: 128 },
        aes,
        b64uDecode(parts[3])
      );
      return { ok: true, encrypted: true, text: sanitizeText(td(pt)) };
    } catch (e) {
      return { ok: false, encrypted: true, newDevice: true, text: 'Pesan lama tidak bisa dibaca di perangkat baru.' };
    }
  }

  window.FZCrypto = {
    PREFIX: PREFIX,
    DM_PREFIX: DM_PREFIX,
    randomHex: randomHex,
    sanitizeText: sanitizeText,
    safeImageUrl: safeImageUrl,
    sha256Hex: sha256Hex,
    deriveUserKey: deriveUserKey,
    getRoomPassphrase: getRoomPassphrase,
    setRoomPassphrase: setRoomPassphrase,
    hasCustomPassphrase: hasCustomPassphrase,
    isEncrypted: isEncrypted,
    isDmPayload: isDmPayload,
    encrypt: encrypt,
    decrypt: decrypt,
    ensureIdentity: ensureIdentity,
    hasLocalIdentity: hasLocalIdentity,
    publishPublicKey: publishPublicKey,
    fetchPublicKey: fetchPublicKey,
    encryptDm: encryptDm,
    decryptDm: decryptDm
  };
})();
