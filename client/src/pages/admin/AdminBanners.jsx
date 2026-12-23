import { useCallback, useEffect, useState } from 'react';
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Power,
  ExternalLink,
  TicketPercent,
  X,
} from 'lucide-react';
import { api } from '../../api/axios.js';
import Spinner from '../../components/common/Spinner.jsx';
import {
  Modal,
  Field,
  Badge,
  PageHeader,
  Notice,
  ImageField,
  toInputVN,
  fromInputVN,
} from '../../components/admin/AdminUI.jsx';
import { fmtDateTime, imgUrl } from '../../utils/format.js';

const bannerSrc = (u) => (u && u.startsWith('/sample-') ? u : imgUrl(u));

const EMPTY_FORM = {
  title: '',
  imageUrl: '',
  linkUrl: '/',
  couponCode: '',
  startAt: '',
  endAt: '',
  sortOrder: 0,
  isActive: true,
};

function bannerStatus(b) {
  if (!b.isActive) return { label: 'Đã tắt', tone: 'slate' };
  const now = Date.now();
  if (b.startAt && new Date(b.startAt).getTime() > now) return { label: 'Chờ lịch chạy', tone: 'gold' };
  if (b.endAt && new Date(b.endAt).getTime() < now) return { label: 'Hết hạn', tone: 'red' };
  return { label: 'Đang hiển thị', tone: 'green' };
}

export default function AdminBanners() {
  const [banners, setBanners] = useState(null);
  const [movies, setMovies] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [modal, setModal] = useState(null); // null | { mode: 'create' | 'edit', id?: number }
  const [form, setForm] = useState(EMPTY_FORM);
  const [previewBanner, setPreviewBanner] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(() => {
    api
      .get('/admin/banners')
      .then((r) => setBanners(r.data))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    api.get('/admin/movies').then((r) => setMovies(r.data || [])).catch(() => {});
    api.get('/admin/coupons').then((r) => setCoupons(r.data || [])).catch(() => {});
  }, [load]);

  const flash = (msg) => {
    setSuccess(msg);
    setError('');
    setTimeout(() => setSuccess(''), 3500);
  };

  const openCreate = () => {
    setError('');
    setForm({ ...EMPTY_FORM, sortOrder: (banners?.length || 0) + 1 });
    setModal({ mode: 'create' });
  };

  const openEdit = (b) => {
    setError('');
    setForm({
      title: b.title || '',
      imageUrl: b.imageUrl || '',
      linkUrl: b.linkUrl || '',
      couponCode: b.couponCode || '',
      startAt: toInputVN(b.startAt),
      endAt: toInputVN(b.endAt),
      sortOrder: b.sortOrder ?? 0,
      isActive: Boolean(b.isActive),
    });
    setModal({ mode: 'edit', id: b.bannerId });
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Vui lòng nhập tiêu đề banner');
    if (!form.imageUrl.trim()) return setError('Vui lòng chọn hoặc nhập đường dẫn ảnh banner');
    if (form.startAt && form.endAt && new Date(fromInputVN(form.endAt)) <= new Date(fromInputVN(form.startAt))) {
      return setError('Thời gian kết thúc phải sau thời gian bắt đầu');
    }

    const payload = {
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim(),
      linkUrl: form.linkUrl.trim() || null,
      couponCode: form.couponCode.trim() ? form.couponCode.trim().toUpperCase() : null,
      startAt: form.startAt ? fromInputVN(form.startAt) : null,
      endAt: form.endAt ? fromInputVN(form.endAt) : null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
    };

    setSaving(true);
    try {
      if (modal.mode === 'create') {
        await api.post('/admin/banners', payload);
        flash('Đã thêm banner quảng cáo');
      } else {
        await api.put(`/admin/banners/${modal.id}`, payload);
        flash('Đã cập nhật banner quảng cáo');
      }
      setModal(null);
      load();
    } catch (ex) {
      setError(ex.message || 'Lưu banner thất bại');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b) => {
    try {
      await api.put(`/admin/banners/${b.bannerId}`, { isActive: !b.isActive });
      flash(b.isActive ? `Đã tạm tắt "${b.title}"` : `Đã bật hiển thị "${b.title}"`);
      load();
    } catch (ex) {
      setError(ex.message);
    }
  };

  const remove = async (b) => {
    if (!window.confirm(`Xóa vĩnh viễn banner "${b.title}"?`)) return;
    try {
      await api.delete(`/admin/banners/${b.bannerId}`);
      flash('Đã xóa banner');
      load();
    } catch (ex) {
      setError(ex.message);
    }
  };

  const matchedMovieLink = movies.some((m) => `/events/${m.movieId}` === form.linkUrl);

  return (
    <div className="space-y-6">
      <PageHeader title="Banner quảng cáo">
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary inline-flex items-center gap-2 transition-colors duration-150 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          <span>Thêm banner</span>
        </button>
      </PageHeader>

      <Notice error={error} success={success} />

      {!banners ? (
        <Spinner />
      ) : banners.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-surface p-12 text-center space-y-3">
          <Megaphone className="w-8 h-8 text-slate-500 mx-auto" strokeWidth={1.5} />
          <p className="text-slate-200 font-medium">Chưa có banner quảng cáo</p>
          <p className="text-sm text-slate-400">Nhấn Thêm banner để tạo popup hiển thị trên trang chủ</p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-left text-xs font-medium text-slate-400">
                  <th className="py-3 pl-5 pr-3 w-14">Thứ tự</th>
                  <th className="py-3 px-3 w-24">Ảnh</th>
                  <th className="py-3 px-3">Chiến dịch & liên kết</th>
                  <th className="py-3 px-3">Lịch hiển thị</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 pl-3 pr-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {banners.map((b) => {
                  const st = bannerStatus(b);
                  return (
                    <tr key={b.bannerId} className="hover:bg-white/[0.02] transition-colors duration-150">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-400 tabular-nums align-middle">
                        #{b.sortOrder}
                      </td>
                      <td className="py-3 px-3 align-middle">
                        <button
                          type="button"
                          onClick={() => setPreviewBanner(b)}
                          title="Xem thử hiệu ứng popup"
                          className="w-16 h-20 rounded-lg overflow-hidden border border-white/[0.08] bg-bg flex items-center justify-center p-1 hover:border-white/25 transition-colors duration-150"
                        >
                          <img
                            src={bannerSrc(b.imageUrl)}
                            alt={b.title}
                            className="max-h-full max-w-full object-contain"
                          />
                        </button>
                      </td>
                      <td className="py-3 px-3 align-middle max-w-xs">
                        <div className="font-medium text-slate-100 truncate">{b.title}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" strokeWidth={1.5} />
                            <code className="text-slate-300">{b.linkUrl || 'Không gắn link'}</code>
                          </span>
                          {b.couponCode && (
                            <span className="inline-flex items-center gap-1 rounded bg-white/[0.06] border border-white/[0.08] px-1.5 py-0.5 font-mono text-xs text-slate-200">
                              <TicketPercent className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                              {b.couponCode}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-middle text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {b.startAt || b.endAt
                          ? `${b.startAt ? fmtDateTime(b.startAt) : 'Ngay lập tức'} – ${b.endAt ? fmtDateTime(b.endAt) : 'Không giới hạn'}`
                          : 'Luôn hiển thị'}
                      </td>
                      <td className="py-3 px-3 align-middle">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className="py-3 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewBanner(b)}
                            className="btn-ghost !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1.5 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                            <span>Xem thử</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(b)}
                            className="btn-ghost !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1.5 rounded-lg"
                          >
                            <Power
                              className={`w-3.5 h-3.5 ${b.isActive ? 'text-green-400' : 'text-slate-500'}`}
                              strokeWidth={1.5}
                            />
                            <span>{b.isActive ? 'Tạm tắt' : 'Bật'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className="btn-ghost !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1.5 rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(b)}
                            className="btn-ghost !py-1.5 !px-2.5 text-xs text-rose-400 hover:text-rose-300 inline-flex items-center gap-1.5 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Thêm / Sửa Banner */}
      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'Thêm banner quảng cáo' : 'Chỉnh sửa banner quảng cáo'}
          onClose={() => setModal(null)}
          wide
        >
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-4">
              {error && <div className="error-box">{error}</div>}

              <Field label="Tiêu đề chiến dịch">
                <input
                  className="input"
                  placeholder="Tên chiến dịch khuyến mãi"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </Field>

              <div>
                <ImageField
                  label="Ảnh banner (PNG tách nền, JPG hoặc WebP)"
                  value={form.imageUrl}
                  onChange={(url) => setForm({ ...form, imageUrl: url })}
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: '/sample-promo-banner.png' })}
                  className="mt-1.5 text-xs text-slate-400 hover:text-slate-200 underline underline-offset-2 transition-colors"
                >
                  Chọn ảnh mẫu (/sample-promo-banner.png)
                </button>
              </div>

              <Field label="Phim liên kết (tùy chọn)">
                <select
                  className="input"
                  value={matchedMovieLink ? form.linkUrl : '__custom__'}
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      setForm({ ...form, linkUrl: e.target.value });
                    }
                  }}
                >
                  <option value="__custom__">Nhập đường dẫn tùy chỉnh bên dưới</option>
                  <option value="/">Trang chủ</option>
                  {movies.map((m) => (
                    <option key={m.movieId} value={`/events/${m.movieId}`}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Đường dẫn khi nhấn banner" hint="Ví dụ /events/1 hoặc URL đầy đủ">
                <input
                  className="input"
                  placeholder="/events/1"
                  value={form.linkUrl}
                  onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Mã giảm giá đính kèm" hint="Tự sao chép khi khách bấm banner">
                  <input
                    className="input uppercase font-mono"
                    list="admin-banner-coupons"
                    placeholder="Mã voucher"
                    value={form.couponCode}
                    onChange={(e) => setForm({ ...form, couponCode: e.target.value })}
                  />
                  <datalist id="admin-banner-coupons">
                    {coupons.map((c) => (
                      <option key={c.couponId} value={c.code}>
                        {c.description || c.code}
                      </option>
                    ))}
                  </datalist>
                </Field>

                <Field label="Thứ tự ưu tiên" hint="Số nhỏ hiển thị trước">
                  <input
                    type="number"
                    min="0"
                    className="input tabular-nums"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Bắt đầu hiển thị">
                  <input
                    type="datetime-local"
                    className="input tabular-nums"
                    value={form.startAt}
                    onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                  />
                </Field>
                <Field label="Kết thúc hiển thị">
                  <input
                    type="datetime-local"
                    className="input tabular-nums"
                    value={form.endAt}
                    onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                  />
                </Field>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 accent-accent rounded"
                />
                <span>Kích hoạt hiển thị trên trang chủ</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal(null)} className="btn-ghost">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Đang lưu...' : modal.mode === 'create' ? 'Tạo banner' : 'Lưu thay đổi'}
                </button>
              </div>
            </div>

            {/* Khung xem trước nền rạp tối tĩnh, không pha màu giả */}
            <div className="md:col-span-5 flex flex-col">
              <span className="label mb-2">Xem trước popup trang chủ</span>
              <div className="relative flex-1 min-h-[340px] rounded-xl border border-white/[0.08] bg-bg p-6 flex flex-col items-center justify-center overflow-hidden">
                <div className="relative flex flex-col items-center max-w-full">
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-surface2 border border-white/25 text-slate-200 flex items-center justify-center">
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </span>
                  {form.imageUrl ? (
                    <img
                      src={bannerSrc(form.imageUrl)}
                      alt={form.title || 'Xem trước banner'}
                      className="max-h-[260px] w-auto max-w-full object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.8)]"
                    />
                  ) : (
                    <div className="text-center text-xs text-slate-500 px-6 py-12 border border-dashed border-white/[0.08] rounded-lg">
                      Chọn ảnh để xem trước
                    </div>
                  )}
                  {form.couponCode && (
                    <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface border border-white/10 text-slate-100 text-xs font-mono">
                      <TicketPercent className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                      <span>{form.couponCode.toUpperCase()}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Xem thử toàn màn hình */}
      {previewBanner && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setPreviewBanner(null)}
        >
          <div className="relative flex flex-col items-center max-w-[90vw] sm:max-w-[520px]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewBanner(null)}
              className="absolute -top-3 -right-2 sm:-right-4 z-20 w-9 h-9 rounded-full bg-surface/95 border border-white/25 text-slate-100 flex items-center justify-center hover:bg-accent hover:border-accent transition-colors duration-150"
              aria-label="Đóng xem thử"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <img
              src={bannerSrc(previewBanner.imageUrl)}
              alt={previewBanner.title}
              className="max-h-[78vh] w-auto max-w-full object-contain drop-shadow-[0_24px_55px_rgba(0,0,0,0.9)]"
            />
            {previewBanner.couponCode && (
              <span className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-white/10 text-slate-100 text-xs font-mono shadow-lg">
                <TicketPercent className="w-4 h-4 text-accent" strokeWidth={1.5} />
                <span>Mã ưu đãi: {previewBanner.couponCode}</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
