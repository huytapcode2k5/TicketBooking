import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { fmtDateTime, imgUrl, vnd } from '../../utils/format.js';
import Poster, { styleOf } from './Poster.jsx';
import './hero.css';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shortName = (t = '') => t.match(/"([^"]+)"/)?.[1] ?? t;
const linkOf = (m) => (m.movieId ? `/events/${m.movieId}` : '/');

// ------------------------------------------------------------------ Vòng poster 3D
const CRUISE = 10; // tốc độ tự xoay, độ/giây
const PLAY_WITHIN = 0.42; // cos góc: chỉ chiếu video ở các tấm quay về phía người xem (khoảng 65 độ mỗi bên)

/** Link video chiếu trực tiếp (.mp4/.webm/.mov/.ogg/.m4v), bao gồm video upload ở /uploads/... và có thể kèm "#t=60,72". */
export function clipOf(m) {
  const raw = String(m?.trailerUrl || '').trim();
  if (!raw) return null;
  const hit = raw.match(/^(.+\.(?:webm|mp4|m4v|ogg|mov)(?:\?[^#]*)?)(?:#t=([\d.]+)(?:,([\d.]+))?)?$/i);
  return hit ? { src: imgUrl(hit[1]), from: Number(hit[2] || 0), to: hit[3] ? Number(hit[3]) : null } : null;
}

// Màu ánh sáng hắt ra từ màn hình, theo tông của từng phim
const GLOWS = [
  [/sintel/i, '#ff9a5a'], [/bunny/i, '#86d94f'], [/tears of steel/i, '#5fd0bd'], [/cosmos/i, '#ff5d57'], [/^spring/i, '#e0a546'],
  [/caminandes/i, '#4fc8ff'], [/coffee run/i, '#ff5fae'], [/sprite/i, '#ff7a3c'], [/^charge/i, '#ff8f45'], [/wing it/i, '#5aa9ff'],
];
const glowOf = (m) => GLOWS.find(([re]) => re.test(m.title || ''))?.[1] ?? styleOf(m).bg;
// Nền mờ phía sau chỉ cần ảnh nhỏ
const backdropOf = (m) => imgUrl(m.bannerUrl || m.posterUrl).replace(/\/(?:960|1280)px-/, '/330px-');

// Tách riêng và memo để khi đổi tấm đứng trước chỉ vẽ lại đúng 2 tấm, không vẽ lại cả vòng
const RingCard = memo(function RingCard({ e, i, step, isFront, onPick }) {
  const clip = clipOf(e);
  return (
    <button
      type="button"
      className="dm-ring-card"
      data-front={isFront}
      tabIndex={isFront ? 0 : -1}
      style={{ '--a': `${i * step}deg` }}
      onClick={() => onPick(i)}
      aria-label={isFront ? `Xem ${e.title}` : `Đưa ${e.title} ra trước`}
    >
      <Poster m={e} />
      {clip && <video className="dm-film" data-src={clip.src} data-from={clip.from} data-to={clip.to ?? ''} muted playsInline preload="none" disablePictureInPicture aria-hidden="true" tabIndex={-1} />}
      <span className="dm-card-name">{shortName(e.title)}</span>
      <span className="dm-gloss" />
      <span className="dm-dim" />
    </button>
  );
});

/** Bật/tắt video theo góc của tấm; video chỉ được tải khi tấm lần đầu quay ra trước. */
function setPlaying(v, on, shouldUnmute = false) {
  if (on && !v.src) {
    const from = Number(v.dataset.from);
    const to = Number(v.dataset.to) || null;
    v.src = from > 0 ? `${v.dataset.src}#t=${from}` : v.dataset.src;
    v.addEventListener('timeupdate', () => { if (to && v.currentTime >= to) v.currentTime = from; });
    v.addEventListener('ended', () => { v.currentTime = from; v.play().catch(() => {}); });
    v.addEventListener('playing', () => v.classList.add('is-on'));
  }
  v.muted = !shouldUnmute;
  if (on && v.paused) v.play().catch(() => {});
  if (!on && v.src && !v.paused) v.pause();
}

/**
 * events: danh sách sự kiện (tấm đầu tiên đứng trước lúc mở trang).
 * featuredId: sự kiện tiêu điểm tuần; header: thanh menu riêng (trang demo); pinned: ghim và phóng to khi cuộn;
 * onSeeAll: bấm "Xem tất cả".
 */
export default function HeroRing({ events, featuredId, header = null, pinned = false, onSeeAll }) {
  const n = events.length;
  const step = 360 / n;
  const navigate = useNavigate();
  const wrap = useRef(null);
  const text = useRef(null);
  const stage = useRef(null);
  const ring = useRef(null);
  // Trạng thái chuyển động, để ngoài React vì đổi mỗi khung hình
  const s = useRef({ rot: 0, vel: 0, goal: null, hold: 0, drag: null, moved: false, front: 0, playing: true, muted: true });
  const [front, setFront] = useState(0);
  const [spinning, setSpinning] = useState(() => !calm());
  const [muted, setMuted] = useState(true);
  s.current.playing = spinning;
  s.current.muted = muted;
  const m = events[front] ?? events[0];
  const [ambient, setAmbient] = useState([m, m]); // [cũ, mới] để chuyển nền mượt
  useEffect(() => { setAmbient(([, cur]) => [cur, m]); }, [m]);
  const hasClips = events.some(clipOf);
  const openFilms = events.some((e) => /wikimedia\.org/.test(e.trailerUrl || ''));

  const go = useCallback((d) => {
    const c = s.current;
    c.goal = (Math.round((c.goal ?? c.rot) / step) + d) * step;
  }, [step]);

  useEffect(() => {
    let raf;
    let prev = performance.now();
    let lastP = -1;
    const pin = wrap.current.firstElementChild;
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    const still = calm();
    const dims = [...ring.current.querySelectorAll('.dm-dim')];
    const films = [...ring.current.children].map((card) => card.querySelector('.dm-film'));
    let nextCheck = 0;
    let shown = true;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - prev) / 1000); // tính theo thời gian thật nên màn 60Hz hay 144Hz đều cùng tốc độ
      prev = now;
      const c = s.current;
      const r = wrap.current.getBoundingClientRect();
      if (r.bottom < 0) { // đã cuộn qua: dừng video, khỏi vẽ
        if (shown) films.forEach((v) => v && setPlaying(v, false, false));
        shown = false;
        return;
      }
      shown = true;
      if (!still && now > nextCheck) {
        nextCheck = now + 250;
        films.forEach((v, i) => v && setPlaying(v, Math.cos(((i * step - c.rot) * Math.PI) / 180) > PLAY_WITHIN, !c.muted && i === c.front));
      }

      if (c.drag) {
        c.rot += (c.drag.to - c.rot) * (1 - Math.exp(-dt * 22));
      } else if (c.goal != null) {
        c.rot += (c.goal - c.rot) * (still ? 1 : 1 - Math.exp(-dt * 5.5));
        c.vel = 0;
        if (Math.abs(c.goal - c.rot) < 0.05) { c.rot = c.goal; c.goal = null; c.hold = now + 1100; }
      } else {
        const want = c.playing && now > c.hold ? CRUISE : 0;
        c.vel += (want - c.vel) * (1 - Math.exp(-dt * 1.8)); // tăng, giảm tốc từ từ
        c.rot += c.vel * dt;
        if (!c.playing && now > c.hold && Math.abs(c.vel) < 1.5 && c.vel !== 0) { c.vel = 0; c.goal = Math.round(c.rot / step) * step; }
      }

      ring.current.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(-4deg) rotateY(${-c.rot}deg)`;
      for (let i = 0; i < dims.length; i++) {
        dims[i].style.opacity = ((1 - Math.cos(((i * step - c.rot) * Math.PI) / 180)) * 0.39).toFixed(3);
      }

      // 0 = chưa cuộn, 1 = cuộn hết đoạn ghim; pinTop là chỗ ghim (dưới thanh menu)
      const p = pinned ? Math.min(1, Math.max(0, (pinTop - r.top) / Math.max(1, r.height - pin.offsetHeight))) : 0;
      if (p !== lastP) {
        lastP = p;
        text.current.style.opacity = Math.max(0, 1 - p * 2.4);
        text.current.style.transform = `translateY(${-16 * p}svh)`;
        stage.current.style.transform = `translateY(${-9 * p}svh) scale(${1 + p * 1.08})`;
      }
      const f = ((Math.round(c.rot / step) % n) + n) % n;
      if (f !== c.front) { c.front = f; setFront(f); }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [n, step, pinned]);

  const onDown = (e) => {
    const c = s.current;
    c.drag = { x: e.clientX, from: c.rot, to: c.rot, lx: e.clientX, lt: performance.now(), v: 0 };
    c.goal = null;
    c.moved = false;
  };
  const onMove = (e) => {
    const c = s.current;
    if (!c.drag) return;
    const d = c.drag;
    if (Math.abs(e.clientX - d.x) > 6) c.moved = true;
    if (!c.moved) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lt) / 1000;
    d.v = d.v * 0.6 + ((-(e.clientX - d.lx) * 0.28) / dt) * 0.4;
    d.lx = e.clientX;
    d.lt = now;
    d.to = d.from - (e.clientX - d.x) * 0.28;
  };
  const onUp = () => {
    const c = s.current;
    if (!c.drag) return;
    const stale = performance.now() - c.drag.lt > 90; // giữ yên rồi mới thả thì không trôi
    c.vel = c.moved && !stale ? Math.max(-260, Math.min(260, c.drag.v)) : 0;
    c.drag = null;
  };
  const onPick = useCallback((i) => {
    const c = s.current;
    if (c.moved) return;
    if (i === c.front) { navigate(linkOf(events[i])); return; }
    let d = (i - c.front + n) % n;
    if (d > n / 2) d -= n;
    go(d);
  }, [events, go, n, navigate]);

  const facts = [m.movieId && m.movieId === featuredId && 'Tiêu điểm tuần', m.genres, m.durationMin && `${m.durationMin} phút`].filter(Boolean).join(' · ');
  const when = m.nextShowtime
    ? `${fmtDateTime(m.nextShowtime)}${m.minPrice != null ? `, từ ${vnd(m.minPrice)}` : ''}`
    : m.status === 'COMING_SOON' ? 'Sắp mở bán' : 'Chưa có suất mới';

  return (
    <section className={`dm-hero ${pinned ? 'is-pinned' : ''}`} ref={wrap} style={{ '--glow': glowOf(m) }}>
      <div className="dm-hero-pin">
        <div className="dm-ambient" aria-hidden="true">
          <img src={backdropOf(ambient[0])} alt="" />
          <img src={backdropOf(ambient[1])} alt="" key={ambient[1].key} className="is-new" />
        </div>
        {header}

        <div className="dm-hero-text" ref={text}>
          <h1>Hôm nay xem gì?</h1>
          <p>{hasClips ? 'Phim đang chiếu thử ngay trên các màn hình bên dưới. Thấy thích thì bấm vào chọn ghế.' : 'Chọn suất, chọn ghế rồi nhận vé QR ngay trên điện thoại.'}</p>
        </div>

        <div className="dm-stage" ref={stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onPointerCancel={onUp}>
          <span className="dm-floor" />
          <div className="dm-ring" ref={ring} style={{ '--n': n }}>
            {events.map((e, i) => <RingCard key={e.key} e={e} i={i} step={step} isFront={i === front} onPick={onPick} />)}
          </div>
        </div>

        <div className="dm-hero-foot">
          <div className="dm-now">
            <button type="button" className="dm-round" onClick={() => go(-1)} aria-label="Phim trước"><ChevronLeft /></button>
            <p><b>{shortName(m.title)}</b><span>{facts}</span><span className="dm-when">{when}</span></p>
            <button type="button" className="dm-round" onClick={() => go(1)} aria-label="Phim sau"><ChevronRight /></button>
          </div>
          <div className="dm-row">
            <Link to={linkOf(m)} className="dm-btn is-hot">Đặt vé phim này</Link>
            {onSeeAll && <button type="button" className="dm-btn is-glass" onClick={onSeeAll}>Xem tất cả phim</button>}
            {hasClips && (
              <button type="button" className="dm-round" onClick={() => setMuted((v) => !v)} aria-label={muted ? 'Bật tiếng trailer' : 'Tắt tiếng trailer'} title={muted ? 'Bật tiếng trailer' : 'Tắt tiếng trailer'}>
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
            )}
            <button type="button" className="dm-round" onClick={() => setSpinning((v) => !v)} aria-label={spinning ? 'Dừng xoay' : 'Tự xoay'} title={spinning ? 'Dừng xoay' : 'Tự xoay'}>
              {spinning ? <Pause /> : <Play />}
            </button>
          </div>
          {openFilms && <p className="dm-credit">Phim mở của <a href="https://studio.blender.org/films/" target="_blank" rel="noreferrer">Blender Studio</a>, giấy phép Creative Commons</p>}
        </div>
      </div>
    </section>
  );
}
