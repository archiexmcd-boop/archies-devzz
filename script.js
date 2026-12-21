(() => {
  // ===== EDIT ME =====
  const USERNAME = 'archie.exe';
  const ALT_NAME = 'god is good';
  // ===================

  const $ = id => document.getElementById(id);
  const ic = n => '<i class="fa-solid fa-' + n + '"></i>';
  const store = {
    get(k){ try { return localStorage.getItem(k); } catch { return null; } },
    set(k,v){ try { localStorage.setItem(k,v); } catch {} }
  };
  const audio = $('audio'), bg = $('bg'), enter = $('enter'), card = $('card');
  const play = $('play'), seek = $('seek'), cur = $('cur'), dur = $('dur'), vol = $('vol'), volbtn = $('volbtn');
  const fmt = s => isFinite(s) ? Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0') : '0:00';
  const fill = el => el.style.setProperty('--p', (el.value / el.max * 100) + '%');

  // ---- views: real count via /api/views (Cloudflare Pages Function + KV) ----
  (async () => {
    const el = $('views');
    const counted = store.get('archie-counted') === '1';   // count each browser once
    try {
      const r = await fetch('/api/views', { method: counted ? 'GET' : 'POST', cache: 'no-store' });
      if (!r.ok) throw new Error('bad status');
      const d = await r.json();
      el.textContent = Number(d.views).toLocaleString();
      if (!counted) store.set('archie-counted', '1');
    } catch { el.textContent = '—'; }
  })();

  // ---- volume slider ----
  let level = parseFloat(store.get('archie-vol'));
  if (!(level >= 0 && level <= 1)) level = 0.6;
  let last = level || 0.6;
  function setLevel(v){
    level = v; audio.volume = v; audio.muted = false;
    if (v > 0) last = v;
    vol.value = Math.round(v * 100); fill(vol);
    volbtn.innerHTML = ic(v === 0 ? 'volume-xmark' : v < 0.5 ? 'volume-low' : 'volume-high');
    store.set('archie-vol', String(v));
  }
  vol.addEventListener('input', () => setLevel(vol.value / 100));
  volbtn.addEventListener('click', () => setLevel(level > 0 ? 0 : last));
  setLevel(level);

  // ---- name animation: type -> wait 4s -> delete -> "god is good" -> delete -> type name again ----
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function nameAnim(){
    const el = $('typed');
    const typeTo = async t => { for (let i = 1; i <= t.length; i++) { el.textContent = t.slice(0, i); await sleep(110); } };
    const erase = async () => { while (el.textContent.length) { el.textContent = el.textContent.slice(0, -1); await sleep(60); } };
    await sleep(500);
    await typeTo(USERNAME);
    await sleep(4000);
    await erase();
    await typeTo(ALT_NAME);
    await sleep(4000);
    await erase();
    await typeTo(USERNAME);
  }

  function go(){
    if (enter.classList.contains('hide')) return;
    enter.classList.add('hide');
    card.classList.add('show');
    bg.play().catch(()=>{});
    audio.play().catch(()=>{});
    nameAnim();
  }
  enter.addEventListener('click', go);
  enter.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); });

  // ---- player ----
  const icon = () => play.innerHTML = ic(audio.paused ? 'play' : 'pause');
  play.addEventListener('click', () => { audio.paused ? audio.play() : audio.pause(); });
  audio.addEventListener('play', icon);
  audio.addEventListener('pause', icon);
  audio.addEventListener('loadedmetadata', () => dur.textContent = fmt(audio.duration));
  audio.addEventListener('timeupdate', () => {
    cur.textContent = fmt(audio.currentTime);
    if (audio.duration) { seek.value = (audio.currentTime / audio.duration) * 1000; fill(seek); }
  });
  seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; fill(seek); });

  // taskbar / media-overlay info
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: $('title').textContent, artist: USERNAME, album: USERNAME,
      artwork: [{ src: '/assets/cover.png', sizes: '474x474', type: 'image/png' }]
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('seekto', e => { audio.currentTime = e.seekTime; });
  }
  bg.muted = true; bg.volume = 0;
})();
