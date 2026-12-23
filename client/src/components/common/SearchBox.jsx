import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api } from '../../api/axios.js';
import { fmtDateTime, imgUrl, vnd } from '../../utils/format.js';

const WAIT = 200; // chờ ngừng gõ (ms) rồi mới hỏi máy chủ, khỏi gọi theo từng phím
const MAX = 6;

/** Ô tìm kiếm: gõ tới đâu hiện phim tới đó. onDone chạy sau khi đã chọn phim hoặc xem tất cả. */
export default function SearchBox({ className = '', inputClass = '', placeholder, onDone }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const urlQ = params.get('q') || '';
  const [q, setQ] = useState(urlQ);
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState(null); // { term, items, total } hoặc { term, error }
  const [active, setActive] = useState(-1); // dòng đang chọn bằng phím mũi tên
  const box = useRef(null);
  const listId = useId();
  const term = q.trim();

  useEffect(() => { setQ(urlQ); }, [urlQ]);

  useEffect(() => {
    if (!open || !term) return undefined;
    let stale = false; // đã gõ tiếp thì bỏ kết quả cũ về trễ
    const timer = setTimeout(() => {
      api
        .get(`/movies?${new URLSearchParams({ q: term, limit: MAX })}`)
        .then((r) => { if (!stale) { setFound({ term, items: r.data.items, total: r.data.total }); setActive(-1); } })
        .catch((e) => { if (!stale) { setFound({ term, error: e.message }); setActive(-1); } });
    }, WAIT);
    return () => { stale = true; clearTimeout(timer); };
  }, [term, open]);

  useEffect(() => {
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);

  const items = found?.items ?? [];
  const show = open && term && found;

  const leave = (to) => {
    setOpen(false);
    setActive(-1);
    navigate(to);
    onDone?.();
  };
  const pick = (m) => { setQ(urlQ); leave(`/events/${m.movieId}`); };
  const seeAll = () => leave(term ? `/?q=${encodeURIComponent(term)}` : '/');

  const onKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return; // bộ gõ tiếng Việt đang ghép chữ
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!show || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % items.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? items.length : i) - 1); }
  };

  return (
    <form
      ref={box}
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => { e.preventDefault(); if (show && items[active]) pick(items[active]); else seeAll(); }}
      onBlur={(e) => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false); }}
    >
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
      <input
        type="text"
        role="combobox"
        aria-label="Tìm phim, sự kiện"
        aria-expanded={Boolean(show)}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className={inputClass}
        placeholder={placeholder}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {q && (
        <button
          type="button"
          aria-label="Xóa ô tìm kiếm"
          className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
          onClick={() => { setQ(''); setFound(null); box.current.querySelector('input').focus(); }}
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {show && (
        <div className="absolute inset-x-0 top-full mt-2 z-50 rounded-2xl border border-white/10 bg-surface shadow-2xl overflow-hidden">
          {found.error ? (
            <p className="px-4 py-4 text-sm text-rose-300">{found.error}</p>
          ) : !items.length ? (
            <p className="px-4 py-4 text-sm text-slate-300 break-words">Không tìm thấy phim nào khớp với "{found.term}".</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Phim gợi ý" className="max-h-[min(60vh,440px)] overflow-y-auto p-1.5">
                {items.map((m, i) => (
                  <li
                    key={m.movieId}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    ref={(el) => { if (el && i === active) el.scrollIntoView({ block: 'nearest' }); }}
                    onClick={() => pick(m)}
                    className={`flex items-center gap-3 rounded-xl p-2 cursor-pointer ${i === active ? 'bg-white/10' : 'hover:bg-white/[0.06]'}`}
                  >
                    <img src={imgUrl(m.posterUrl)} alt="" className="h-14 w-10 shrink-0 rounded-md object-cover bg-surface2" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{m.title}</span>
                      <span className="block truncate text-xs text-slate-400">{[m.genres, m.durationMin && `${m.durationMin} phút`].filter(Boolean).join(' · ')}</span>
                      <span className="block truncate text-xs text-slate-300">
                        {m.nextShowtime ? `${fmtDateTime(m.nextShowtime)}${m.minPrice != null ? `, từ ${vnd(m.minPrice)}` : ''}` : 'Chưa có suất mới'}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={seeAll} className="w-full border-t border-white/10 px-4 py-3 text-sm font-medium text-accent hover:bg-white/[0.06]">
                Xem tất cả {found.total} kết quả
              </button>
            </>
          )}
        </div>
      )}
    </form>
  );
}
