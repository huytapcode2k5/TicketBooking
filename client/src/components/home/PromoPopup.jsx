import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, TicketPercent, X } from 'lucide-react';
import { api } from '../../api/axios.js';
import { imgUrl } from '../../utils/format.js';

const STORAGE_KEY = 'tickethub_promo_dismissed_sig';

/**
 * Popup Banner khuyến mãi nổi dạng trong suốt trên trang chủ.
 * Giữ chrome nền tối tối giản để ảnh PNG tách nền là tâm điểm.
 */
export default function PromoPopup({ enabled = true }) {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    api
      .get('/banners/active')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : [];
        if (!list.length) return;
        const sig = list.map((b) => b.bannerId).join(',');
        if (sessionStorage.getItem(STORAGE_KEY) === sig) return;
        setBanners(list);
        setIdx(0);
        setOpen(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const dismiss = () => {
    const sig = banners.map((b) => b.bannerId).join(',');
    if (sig) sessionStorage.setItem(STORAGE_KEY, sig);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') dismiss();
      else if (e.key === 'ArrowRight' && banners.length > 1) setIdx((i) => (i + 1) % banners.length);
      else if (e.key === 'ArrowLeft' && banners.length > 1) setIdx((i) => (i - 1 + banners.length) % banners.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open || !banners.length) return null;

  const current = banners[idx] || banners[0];
  const src = current.imageUrl.startsWith('/sample-') ? current.imageUrl : imgUrl(current.imageUrl);

  const handleBannerClick = async () => {
    if (current.couponCode) {
      try {
        await navigator.clipboard?.writeText(current.couponCode);
        sessionStorage.setItem('tickethub_promo_coupon', current.couponCode);
        setCopiedMsg(`Đã sao chép mã ${current.couponCode}`);
      } catch {
        // Bỏ qua nếu trình duyệt chặn clipboard
      }
    }

    const link = (current.linkUrl || '').trim();
    if (!link) {
      if (!current.couponCode) dismiss();
      return;
    }

    dismiss();
    if (/^https?:\/\//i.test(link)) {
      window.open(link, '_blank', 'noopener,noreferrer');
    } else if (link !== '/') {
      navigate(link);
    }
  };

  const prev = (e) => {
    e.stopPropagation();
    setIdx((i) => (i - 1 + banners.length) % banners.length);
  };

  const next = (e) => {
    e.stopPropagation();
    setIdx((i) => (i + 1) % banners.length);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-[3px]"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label={current.title || 'Banner khuyến mãi'}
    >
      <div
        className="relative flex flex-col items-center max-w-[92vw] sm:max-w-[540px] max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Đóng banner quảng cáo"
          className="absolute -top-3 -right-2 sm:-right-4 z-20 w-9 h-9 rounded-full bg-surface/95 border border-white/25 text-slate-100 flex items-center justify-center hover:bg-accent hover:border-accent transition-colors duration-150 shadow-card"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Banner trước"
              className="hidden sm:flex absolute left-[-52px] top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-surface/90 border border-white/15 text-slate-200 items-center justify-center hover:border-white/35 transition-colors duration-150"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Banner tiếp theo"
              className="hidden sm:flex absolute right-[-52px] top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-surface/90 border border-white/15 text-slate-200 items-center justify-center hover:border-white/35 transition-colors duration-150"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleBannerClick}
          className="group relative focus:outline-none cursor-pointer transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99]"
          title={current.linkUrl ? `${current.title} — Nhấn để xem chi tiết` : current.title}
        >
          <img
            src={src}
            alt={current.title}
            className="max-h-[76vh] w-auto max-w-full object-contain select-none drop-shadow-[0_24px_55px_rgba(0,0,0,0.85)]"
          />
        </button>

        {(current.couponCode || copiedMsg) && (
          <button
            type="button"
            onClick={handleBannerClick}
            className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-white/15 text-slate-100 text-xs sm:text-sm font-medium shadow-card hover:border-white/30 transition-colors duration-150"
          >
            <TicketPercent className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
            <span>{copiedMsg || `Mã ưu đãi: ${current.couponCode} · Nhấn để sao chép`}</span>
          </button>
        )}

        {banners.length > 1 && (
          <div className="mt-3 flex items-center gap-2">
            {banners.map((b, i) => (
              <button
                key={b.bannerId}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Banner ${i + 1}`}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                  i === idx ? 'w-6 bg-slate-100' : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
