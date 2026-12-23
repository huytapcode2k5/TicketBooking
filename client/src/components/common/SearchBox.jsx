import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, ArrowUpRight, Loader2 } from 'lucide-react';
import { api } from '../../api/axios.js';
import { fmtDateTime, imgUrl, vnd } from '../../utils/format.js';

const WAIT = 200; // chờ ngừng gõ (ms) rồi mới hỏi máy chủ, khỏi gọi theo từng phím
const MAX = 6;

/** Ô tìm kiếm thông minh: gợi ý kết quả tức thì khi gõ. */
export default function SearchBox({ className = '', inputClass = '', placeholder, onDone }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const urlQ = params.get('q') || '';
  const [q, setQ] = useState(urlQ);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [found, setFound] = useState(null); // { term, items, total } hoặc { term, error }
  const [active, setActive] = useState(-1); // dòng đang chọn bằng phím mũi tên
  const box = useRef(null);
  const inputRef = useRef(null);
  const listId = useId();
  const term = q.trim();

  useEffect(() => { setQ(urlQ); }, [urlQ]);

  useEffect(() => {
    if (!open || !term) {
      setLoading(false);
      return undefined;
    }
    let stale = false;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get(`/movies?${new URLSearchParams({ q: term, limit: MAX })}`)
        .then((r) => {
          if (!stale) {
            setFound({ term, items: r.data.items, total: r.data.total });
            setActive(-1);
          }
        })
        .catch((e) => {
          if (!stale) {
            setFound({ term, error: e.message });
            setActive(-1);
          }
        })
        .finally(() => {
          if (!stale) setLoading(false);
        });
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
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); return; }
    if (!show || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % items.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? items.length : i) - 1); }
  };

  return (
    <form
      ref={box}
      role="search"
      className={`relative group ${className}`}
      onSubmit={(e) => { e.preventDefault(); if (show && items[active]) pick(items[active]); else seeAll(); }}
      onBlur={(e) => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false); }}
    >
      {loading ? (
        <Loader2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-400 animate-spin pointer-events-none" />
      ) : (
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-sky-400 transition-colors pointer-events-none" />
      )}
      <input
        ref={inputRef}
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
          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          onClick={() => { setQ(''); setFound(null); inputRef.current?.focus(); }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {show && (
        <div className="absolute inset-x-0 top-full mt-2 z-50 rounded-2xl border border-white/15 bg-[#0C1222]/95 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden">
          {found.error ? (
            <p className="px-4 py-4 text-xs sm:text-sm text-rose-300">{found.error}</p>
          ) : !items.length ? (
            <p className="px-4 py-4 text-xs sm:text-sm text-slate-300 break-words">Không tìm thấy phim nào khớp với "{found.term}".</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Phim gợi ý" className="max-h-[min(60vh,440px)] overflow-y-auto p-1.5 divide-y divide-white/[0.04]">
                {items.map((m, i) => (
                  <li
                    key={m.movieId}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    ref={(el) => { if (el && i === active) el.scrollIntoView({ block: 'nearest' }); }}
                    onClick={() => pick(m)}
                    className={`flex items-center gap-3 rounded-xl p-2 cursor-pointer transition-colors ${
                      i === active ? 'bg-sky-500/15 border border-sky-400/30' : 'hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <img src={imgUrl(m.posterUrl)} alt="" className="h-14 w-10 shrink-0 rounded-lg object-cover bg-surface2 border border-white/10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-display font-bold text-white">{m.title}</span>
                      <span className="block truncate text-xs text-slate-400 mt-0.5">{[m.genres, m.durationMin && `${m.durationMin} phút`].filter(Boolean).join(' · ')}</span>
                      <span className="block truncate text-[11px] font-mono text-amber-300 mt-0.5">
                        {m.nextShowtime ? `${fmtDateTime(m.nextShowtime)}${m.minPrice != null ? ` · từ ${vnd(m.minPrice)}` : ''}` : 'Chưa có suất mới'}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-500 shrink-0" />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={seeAll}
                className="w-full border-t border-white/10 bg-white/[0.02] px-4 py-2.5 text-xs font-semibold text-sky-400 hover:text-white hover:bg-sky-500/15 transition-colors flex items-center justify-between"
              >
                <span>Xem tất cả {found.total} kết quả</span>
                <span className="font-mono text-[10px] text-slate-400">Enter ↵</span>
              </button>
            </>
          )}
        </div>
      )}
    </form>
  );
}
