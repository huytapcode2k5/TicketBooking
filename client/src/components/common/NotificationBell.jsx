import { useCallback, useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../api/axios.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useSocketEvent } from '../../hooks/useSocketEvent.js';
import { fmtDateTime } from '../../utils/format.js';
import { Bell, Inbox, Clock } from 'lucide-react';

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 64, right: 16 });
  const bellRef = useRef(null);
  const dropdownRef = useRef(null);

  const load = useCallback(() => api.get('/notifications').then((r) => setData(r.data)).catch(() => {}), []);

  useEffect(() => { load(); }, [load]);
  useSocketEvent('notification:new', load);

  // Tính toán vị trí dropdown neo theo nút chuông để render qua Portal lên trên tất cả layout
  const updatePosition = useCallback(() => {
    if (!bellRef.current) return;
    const rect = bellRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 10,
      right: Math.max(12, window.innerWidth - rect.right),
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  // Đóng dropdown khi bấm ra ngoài hoặc nhấn Esc
  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(event) {
      if (
        bellRef.current && !bellRef.current.contains(event.target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(event.target))
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const read = async (n) => {
    if (!n.isRead) await api.patch(`/notifications/${n.notificationId}/read`).catch(() => {});
    load();
  };

  const handleItemClick = async (n) => {
    await read(n);
    setOpen(false);

    // Trích xuất mã đơn hàng dạng #12345 từ tiêu đề hoặc nội dung thông báo
    const match = n.title?.match(/#(\d+)/) || n.content?.match(/#(\d+)/);
    const code = match ? match[1] : null;
    const isAdminView = location.pathname.startsWith('/admin') || user?.role === 'ADMIN';

    if (code) {
      if (isAdminView) {
        navigate(`/admin/orders?q=${code}&autoOpen=true`);
      } else {
        navigate(`/my-tickets?orderCode=${code}`);
      }
    } else if (isAdminView) {
      navigate('/admin/orders');
    } else {
      navigate('/my-tickets');
    }
  };

  return (
    <div className="relative" ref={bellRef}>
      <button
        type="button"
        className="relative h-9 w-9 rounded-xl flex items-center justify-center bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white border border-white/10 transition-all active:scale-95"
        onClick={() => {
          if (!open) updatePosition();
          setOpen((v) => !v);
        }}
        aria-label="Thông báo"
      >
        <Bell className="h-4 w-4" />
        {data.unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-white">
            <span className="relative">{data.unread > 9 ? '9+' : data.unread}</span>
          </span>
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{ top: `${pos.top}px`, right: `${pos.right}px` }}
            className="fixed w-80 sm:w-96 max-w-[calc(100vw-24px)] rounded-2xl bg-[#11172a] border border-white/15 p-0 z-[9999] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 bg-surface2/90">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-accent" />
                <span className="text-sm font-bold text-white">Thông báo</span>
              </div>
              {data.unread > 0 && (
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent border border-accent/30">
                  {data.unread} mới
                </span>
              )}
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-white/5 p-1.5">
              {data.items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                  <Inbox className="h-10 w-10 text-slate-600 mb-2 stroke-[1.5]" />
                  <p className="text-xs font-medium">Bạn chưa có thông báo nào</p>
                </div>
              ) : (
                data.items.map((n) => (
                  <button
                    key={n.notificationId}
                    type="button"
                    onClick={() => handleItemClick(n)}
                    className={`w-full text-left rounded-xl p-3 transition-colors hover:bg-white/[0.06] flex gap-3 items-start group ${
                      n.isRead ? 'opacity-65' : 'bg-white/[0.02]'
                    }`}
                    title="Nhấn để mở chi tiết vé/đơn hàng"
                  >
                    <div className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${n.isRead ? 'bg-transparent' : 'bg-accent'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-200 line-clamp-1">{n.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">{n.content}</div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1.5 font-medium">
                        <Clock className="h-3 w-3" />
                        <span>{fmtDateTime(n.createdAt)}</span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
