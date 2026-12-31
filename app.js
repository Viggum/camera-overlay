'use strict';
const VERSION = '1.1.0';                      // ainoa paikka versiolle: myös päivityksen tarkistus lukee tämän rivin
const $ = id => document.getElementById(id);
const video = $('video'), frame = $('frame'), oldC = $('old'), edgeC = $('edges');
const WANT = { width: { ideal: 4032 }, height: { ideal: 3024 } };

let stream = null, deviceId = null, lens = 'wide';
let hasRef = false, aspect = 3 / 4;
let mode = 'photo', opacity = { photo: 50, edges: 100 }, zoom = 1, adjusting = false, blinkOn = true;
let pose = { x: 0, y: 0, s: 1, r: 0 };       // siirto kehyksen osuuksina, mittakaava, kierto
let shot = null;                              // { photo, compare } valmiina jaettavaksi

/* ---------- Muisti: viimeisin vanha kuva ja asetukset säilyvät ---------- */
const db = new Promise((ok, no) => {
  const q = indexedDB.open('camera-overlay:db', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('kv');
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
db.catch(() => {});
async function put(key, value) {
  try { (await db).transaction('kv', 'readwrite').objectStore('kv').put(value, key); } catch {}
}
async function get(key) {
  try {
    const q = (await db).transaction('kv').objectStore('kv').get(key);
    return await new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = no; });
  } catch { return undefined; }
}
let saveTimer;
function remember() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => put('state', { mode, opacity, zoom, pose, lens, deviceId }), 300);
}

/* ---------- Kamera ---------- */
const ERRORS = {
  NotAllowedError: 'Kameran käyttö on estetty. Salli kamera iPhonen asetuksista (Safari, Kamera) ja yritä uudelleen.',
  NotFoundError: 'Kameraa ei löytynyt.',
  NotReadableError: 'Kamera on toisen sovelluksen käytössä. Sulje se ja yritä uudelleen.',
};
/* Vain kiinteät linssit: iPhonen yhdistelmäkamerat (Triple, Dual) voivat vaihtaa linssiä kesken
   kohdistuksen, jolloin perspektiivi hyppää. */
const LENSES = [
  ['ultra', '0,5×', 'Ultralaajakulma', /^back ultra wide camera$/i],
  ['wide', '1×', 'Peruslinssi', /^back camera$/i],
  ['tele', 'Tele', 'Teleobjektiivi', /^back telephoto camera$/i],
  ['front', 'Etu', 'Etukamera', /^front camera$/i],
];
/* Jokainen käynnistys saa oman numeron. Jos kamera aukeaa vasta kun sovellus on jo piilossa tai
   käynnistys on vanhentunut, se suljetaan saman tien eikä jää päälle taustalle. */
let run = 0;
class Stale extends Error {}
const release = s => s?.getTracks().forEach(t => t.stop());
function stopCamera() {
  run++;
  release(stream);
  stream = null;
  video.srcObject = null;
}
async function openStream(id, me) {
  const s = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }), ...WANT },
  });
  if (me !== run || document.hidden) { release(s); throw new Stale(); }
  return s;
}
async function startCamera() {
  stopCamera();
  if (document.hidden || !cameraWanted()) return;
  const me = run;
  $('error').hidden = true;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera toimii vain https-osoitteessa.');
    try {
      stream = await openStream(deviceId, me);
    } catch (e) {
      if (!deviceId || !['OverconstrainedError', 'NotFoundError'].includes(e.name)) throw e;
      deviceId = null;                       // muistettu linssi ei enää kelpaa
      stream = await openStream(null, me);
    }
    const better = await listLenses();
    if (me !== run) return;
    if (better) {                            // linssien nimet selviävät vasta kameraluvan jälkeen
      release(stream);
      stream = null;
      try {
        stream = await openStream(better, me);
        deviceId = better;
        remember();
      } catch (e) {                          // linssi ei aukea: jatketaan oletuskameralla
        if (e instanceof Stale) throw e;
        stream = await openStream(deviceId = null, me);
        $('lenses').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false));
        lens = null;
      }
    }
    video.srcObject = stream;
    video.play().catch(() => {});
    navigator.wakeLock?.request('screen').catch(() => {});
  } catch (e) {
    if (e instanceof Stale || me !== run) return;
    $('errorText').textContent = ERRORS[e.name] || 'Kamera ei käynnistynyt. ' + (e.message || '');
    $('error').hidden = false;
  }
}
/* Näyttää linssit ja palauttaa valitun linssin laitetunnuksen, jos käynnissä on jokin muu */
async function listLenses() {
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const now = stream.getVideoTracks()[0].getSettings().deviceId;
  const known = LENSES.map(l => [...l, cams.find(d => l[3].test(d.label))]).filter(l => l[4]);
  const wide = known.find(l => l[0] === 'wide');
  $('lenses').hidden = !wide || known.length < 2;
  if (wide) {
    $('lens').hidden = true;
    const chosen = known.find(l => l[0] === lens) || wide;
    lens = chosen[0];
    $('lenses').replaceChildren(...known.map(([key, text, name, , cam]) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-pressed', key === lens);
      b.onclick = () => {
        if (key === lens) return;
        lens = key; deviceId = cam.deviceId; zoom = 1;
        render(); remember(); startCamera();
      };
      return b;
    }));
    return chosen[4].deviceId === now ? null : chosen[4].deviceId;
  }
  $('lens').replaceChildren(...cams.map((d, i) => new Option(d.label || 'Kamera ' + (i + 1), d.deviceId, false, d.deviceId === now)));
  $('lens').hidden = cams.length < 2;       // muut laitteet: tavallinen valikko
  return null;
}
$('lens').onchange = e => { deviceId = e.target.value; remember(); startCamera(); };
$('retry').onclick = () => { deviceId = null; startCamera(); };
const cameraWanted = () => hasRef && $('start').hidden && $('review').hidden && !$('settings').open;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCamera();
  else if (cameraWanted()) startCamera();   // iOS katkaisee kameran taustalla
});
addEventListener('pagehide', stopCamera);

/* ---------- Vanha kuva ---------- */
$('pick').onclick = $('change').onclick = () => $('file').click();
$('file').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    await loadRef(file);
  } catch {
    showHint('Kuvaa ei voitu avata. Kokeile JPEG- tai PNG-kuvaa.', 4000);
    $('intro').querySelector('p').textContent = 'Kuvaa ei voitu avata. Kokeile JPEG- tai PNG-kuvaa.';
    return;
  }
  pose = { x: 0, y: 0, s: 1, r: 0 };
  zoom = 1;
  oldC.toBlob(b => b && b.arrayBuffer().then(a => put('ref', a)), 'image/jpeg', .92);
  remember();
  openCamera();
};
async function loadRef(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    oldC.width = Math.round(img.naturalWidth * k);
    oldC.height = Math.round(img.naturalHeight * k);
    oldC.getContext('2d').drawImage(img, 0, 0, oldC.width, oldC.height);
  } finally { URL.revokeObjectURL(url); }
  aspect = oldC.width / oldC.height;
  hasRef = true;
  drawEdges();
  const side = Math.min(oldC.width, oldC.height);
  $('thumb').getContext('2d').drawImage(oldC, (oldC.width - side) / 2, (oldC.height - side) / 2, side, side, 0, 0, 88, 88);
}
/* Ääriviivat: Sobel-suodin pienennetystä harmaasävykuvasta */
function drawEdges() {
  const k = Math.min(1, 900 / Math.max(oldC.width, oldC.height));
  const w = edgeC.width = Math.max(3, Math.round(oldC.width * k)), h = edgeC.height = Math.max(3, Math.round(oldC.height * k));
  const c = edgeC.getContext('2d', { willReadFrequently: true });
  c.drawImage(oldC, 0, 0, w, h);
  const img = c.getImageData(0, 0, w, h), d = img.data, n = w * h;
  const raw = new Float32Array(n), g = new Float32Array(n), mag = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {   // kevyt pehmennys vähentää kohinaa
    const i = y * w + x;
    g[i] = (4 * raw[i] + 2 * (raw[i - 1] + raw[i + 1] + raw[i - w] + raw[i + w]) + raw[i - w - 1] + raw[i - w + 1] + raw[i + w - 1] + raw[i + w + 1]) / 16;
  }
  const strong = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x;
    const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
    const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
    mag[i] = Math.hypot(gx, gy);
    if (i % 7 === 0) strong.push(mag[i]);
  }
  strong.sort((a, b) => a - b);
  const limit = Math.max(24, strong[Math.floor(strong.length * .88)] || 0);   // vahvin noin 12 % reunoista
  for (let i = 0; i < n; i++) {
    d[i * 4] = 255; d[i * 4 + 1] = 90; d[i * 4 + 2] = 60;
    d[i * 4 + 3] = Math.max(0, Math.min(255, (mag[i] / limit - .8) * 400));
  }
  c.putImageData(img, 0, 0);
}

/* ---------- Näkymä ---------- */
function openCamera() {
  $('start').hidden = true;
  $('review').hidden = true;
  layout();
  render();
  if (!stream) startCamera();
}
function fit(el, box) {
  const W = box.clientWidth, H = box.clientHeight, w = Math.min(W, H * aspect);
  el.style.width = w + 'px';
  el.style.height = w / aspect + 'px';
}
function layout() {
  if (!$('review').hidden) fit($('cmp'), $('cmpStage'));
  fit(frame, $('stage'));
  render();
  const wide = innerWidth > innerHeight;
  if (!cameraWanted() || adjusting) return;
  if (Math.abs(aspect - 1) < .05 || (aspect > 1) === wide) $('hint').hidden = true;
  else showHint(aspect > 1 ? 'Vanha kuva on vaakakuva. Käännä puhelin vaakaan.' : 'Vanha kuva on pystykuva. Käännä puhelin pystyyn.', 5000);
}
new ResizeObserver(layout).observe($('stage'));
new ResizeObserver(layout).observe($('cmpStage'));

function render() {
  const edges = mode === 'edges', o = mode === 'blink' ? (blinkOn ? 1 : 0) : opacity[mode] / 100;
  const t = `translate(${pose.x * 100}%, ${pose.y * 100}%) rotate(${pose.r}rad) scale(${pose.s})`;
  oldC.style.transform = edgeC.style.transform = t;
  oldC.style.opacity = edges ? 0 : o;
  edgeC.style.opacity = edges ? o : 0;
  video.style.transform = `scale(${zoom})`;
  const shown = mode === 'blink' ? 100 : opacity[mode];
  $('opacity').value = shown;
  $('opacity').disabled = mode === 'blink';
  $('opacityOut').textContent = shown + ' %';
  $('zoom').value = zoom;
  $('zoomOut').textContent = zoom.toFixed(1).replace('.', ',') + '×';
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('adjust').setAttribute('aria-pressed', adjusting);
  $('reset').hidden = !(adjusting && (pose.x || pose.y || pose.r || pose.s !== 1));
}
setInterval(() => { if (mode === 'blink' && cameraWanted()) { blinkOn = !blinkOn; render(); } }, 700);

let hintTimer;
function showHint(text, ms) {
  clearTimeout(hintTimer);
  $('hint').textContent = text;
  $('hint').hidden = false;
  if (ms) hintTimer = setTimeout(() => $('hint').hidden = true, ms);
}
$('modes').onclick = e => {
  const b = e.target.closest('button');
  if (b) { mode = b.dataset.mode; blinkOn = true; render(); remember(); }
};
$('opacity').oninput = e => { opacity[mode] = +e.target.value; render(); remember(); };
$('zoom').oninput = e => { zoom = +e.target.value; render(); remember(); };
$('adjust').onclick = () => {
  adjusting = !adjusting;
  if (adjusting) showHint('Siirrä vanhaa kuvaa sormella, skaalaa ja kierrä kahdella.'); else $('hint').hidden = true;
  render();
};
$('reset').onclick = () => { pose = { x: 0, y: 0, s: 1, r: 0 }; render(); remember(); };

/* ---------- Sormieleet: vanhan kuvan siirto tai kameran zoom ---------- */
const touches = new Map();
const stage = $('stage');
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button, select')) return;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  try { stage.setPointerCapture(e.pointerId); } catch {}
});
stage.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  const before = [...touches.values()].slice(0, 2);
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  const after = [...touches.values()].slice(0, 2);
  const two = after.length === 2;
  const span = p => Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) || 1;
  const ratio = two ? span(after) / span(before) : 1;
  if (!adjusting) {
    if (two) { zoom = Math.min(5, Math.max(1, zoom * ratio)); render(); remember(); }
    return;
  }
  const box = frame.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  const mid = p => two ? [(p[0][0] + p[1][0]) / 2 - cx, (p[0][1] + p[1][1]) / 2 - cy] : [p[0][0] - cx, p[0][1] - cy];
  const angle = p => Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
  let turn = two ? angle(after) - angle(before) : 0;
  if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;
  const s = Math.min(6, Math.max(.2, pose.s * ratio)), k = s / pose.s;
  const m0 = mid(before), m1 = mid(after);
  const dx = pose.x * box.width - m0[0], dy = pose.y * box.height - m0[1], cos = Math.cos(turn) * k, sin = Math.sin(turn) * k;
  pose = { x: (m1[0] + dx * cos - dy * sin) / box.width, y: (m1[1] + dx * sin + dy * cos) / box.height, s, r: pose.r + turn };
  render();
  remember();
});
for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => touches.delete(e.pointerId));
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });

/* ---------- Kuvan ottaminen: sama rajaus kuin esikatselussa ---------- */
const toBlob = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Kuvan tallennus epäonnistui')), 'image/jpeg', .95));
$('shutter').onclick = async () => {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!stream || !vw) return showHint('Kamera ei ole vielä valmis.', 2000);
  const sw = Math.min(vw, vh * aspect) / zoom, sh = sw / aspect;
  const n = $('newC'), W = n.width = Math.round(sw), H = n.height = Math.round(sh);
  n.getContext('2d').drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H);
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');

  // Vanha kuva samaan kehykseen niin kuin se oli ruudulla
  const o = $('oldC'), k = Math.min(1, 2000 / Math.max(W, H));
  const w = o.width = Math.round(W * k), h = o.height = Math.round(H * k), c = o.getContext('2d');
  c.fillStyle = '#121314';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2 + pose.x * w, h / 2 + pose.y * h);
  c.rotate(pose.r);
  c.scale(pose.s, pose.s);
  c.drawImage(oldC, -w / 2, -h / 2, w, h);

  shot = null;
  $('save').disabled = $('saveCmp').disabled = true;
  $('back').textContent = 'Hylkää';
  $('size').textContent = `${W} × ${H} pikseliä`;
  $('review').hidden = false;
  $('wipe').value = 50;
  wipe();
  layout();
  stopCamera();

  // Tiedostot tehdään valmiiksi, koska iOS avaa jakovalikon vain suoraan napautuksesta
  try {
    const side = document.createElement('canvas'), gap = Math.round(Math.max(w, h) * .01), row = aspect <= 1;
    side.width = row ? w * 2 + gap : w;
    side.height = row ? h : h * 2 + gap;
    const s = side.getContext('2d');
    s.fillStyle = '#fff';
    s.fillRect(0, 0, side.width, side.height);
    s.drawImage(o, 0, 0);
    s.drawImage(n, row ? w + gap : 0, row ? 0 : h + gap, w, h);
    shot = { photo: await toBlob(n), compare: await toBlob(side) };
    $('save').disabled = $('saveCmp').disabled = false;
  } catch (e) { $('size').textContent = e.message; }
};
function wipe() {
  const p = $('wipe').value;
  $('oldC').style.clipPath = `inset(0 ${100 - p}% 0 0)`;
  $('line').style.left = p + '%';
}
$('wipe').oninput = wipe;

async function share(blob, name) {
  const d = new Date(), two = v => String(v).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
  const file = new File([blob], `${name}-${stamp}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) {
      if (e.name !== 'AbortError') $('size').textContent = 'Jakaminen ei onnistunut. Yritä uudelleen.';
      return;
    }
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  $('back').textContent = 'Takaisin kameraan';
}
$('save').onclick = () => share(shot.photo, 'uusi');
$('saveCmp').onclick = () => share(shot.compare, 'vertailu');
$('back').onclick = () => { shot = null; openCamera(); };

/* ---------- Asetukset ja päivitys ---------- */
$('version').textContent = VERSION;
document.querySelectorAll('.gear').forEach(b => b.onclick = () => {
  $('updateStatus').textContent = '';
  $('settings').showModal();
  stopCamera();
});
$('closeSettings').onclick = () => $('settings').close();
$('settings').onclose = () => { if (cameraWanted()) startCamera(); };

async function fetchFresh(url, cache) {
  const r = await fetch(url, { cache, signal: AbortSignal.timeout?.(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
}
/* Julkaistu versio palvelimelta. Service worker ei vastaa no-store-pyyntöihin välimuistista. */
async function publishedVersion() {
  const found = /^const VERSION = '([^']+)';/m.exec(await (await fetchFresh('app.js', 'no-store')).text());
  if (!found) throw new Error('Versionumeroa ei löytynyt');
  return found[1];
}
async function updateTask(busy, failed, task) {
  const buttons = [$('checkUpdate'), $('reinstall')];
  buttons.forEach(b => b.disabled = true);
  $('updateStatus').textContent = busy;
  try { await task(); } catch { $('updateStatus').textContent = failed; }
  buttons.forEach(b => b.disabled = false);
}
$('checkUpdate').onclick = () => updateTask('Tarkistetaan…', 'Päivitystä ei voitu tarkistaa. Tarkista verkkoyhteys.', async () => {
  const published = await publishedVersion();
  $('updateStatus').textContent = published === VERSION
    ? 'Käytössä on uusin versio.'
    : `Versio ${published} on saatavilla. Valitse Asenna uusin versio uudelleen.`;
});
$('reinstall').onclick = () => updateTask('Asennetaan…', 'Asennus ei onnistunut. Tarkista verkkoyhteys.', async () => {
  // Kaikki haetaan ensin verkosta: ilman yhteyttä mitään ei poisteta, ja selaimen HTTP-välimuisti uusiutuu
  const files = [...document.querySelectorAll('script[src], link[href]')].map(e => e.src || e.href);
  await publishedVersion();
  await Promise.all(['./', 'index.html', ...files].map(async f => (await fetchFresh(f, 'reload')).blob()));
  const scope = new URL('./', location.href).href;
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg?.scope === scope) await reg.unregister();
  const names = await caches.keys();
  await Promise.all(names.filter(n => n.startsWith('camera-overlay-')).map(n => caches.delete(n)));
  location.reload();
});

/* ---------- Käynnistys ---------- */
(async () => {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  $('install').hidden = !!standalone;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const [ref, state] = await Promise.all([get('ref'), get('state')]);
  if (state) ({ mode, opacity, zoom, pose, lens, deviceId } = { mode, opacity, zoom, pose, lens, deviceId, ...state });
  if (ref && !hasRef) {
    try { await loadRef(new Blob([ref], { type: 'image/jpeg' })); openCamera(); } catch {}
  }
})();
