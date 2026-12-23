import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api/axios.js';
import Spinner from '../../components/common/Spinner.jsx';
import { Notice, Badge } from '../../components/admin/AdminUI.jsx';
import { clipOf } from '../../components/home/HeroRing.jsx';
import { imgUrl } from '../../utils/format.js';
import {
  Clapperboard,
  Upload,
  Trash2,
  Link2,
  CheckCircle2,
  Film,
  Search,
  Play,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';

const STATUS_LABEL = {
  NOW_SHOWING: ['Đang mở bán', 'green'],
  COMING_SOON: ['Sắp mở bán', 'gold'],
  ENDED: ['Đã kết thúc', 'slate'],
  HIDDEN: ['Đã ẩn', 'red'],
};

export default function AdminTrailers() {
  const [movies, setMovies] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'HAS_VIDEO' | 'NO_VIDEO'
  const [uploadingId, setUploadingId] = useState(null);
  const [progress, setProgress] = useState(0);
  const [editingLink, setEditingLink] = useState(null); // { movieId, url }
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(() => {
    api
      .get('/admin/movies')
      .then((r) => setMovies(r.data))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (msg) => {
    setSuccess(msg);
    setError('');
    setTimeout(() => setSuccess(''), 3500);
  };

  const handleUpload = async (movie, file) => {
    if (!file) return;
    setError('');
    setUploadingId(movie.movieId);
    setProgress(0);
    const fd = new FormData();
    fd.append('video', file);
    try {
      const up = await api.post('/admin/upload-video', fd, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      const url = up.data.url;
      await api.put(`/admin/movies/${movie.movieId}`, { trailerUrl: url });
      flash(`Đã tải lên & gắn video trailer cho "${movie.title}"!`);
      load();
    } catch (e) {
      setError(e.message || 'Tải video thất bại (chỉ hỗ trợ MP4/WebM/MOV tối đa 100MB).');
    } finally {
      setUploadingId(null);
      setProgress(0);
    }
  };

  const saveLink = async (e) => {
    e.preventDefault();
    if (!editingLink) return;
    setError('');
    try {
      await api.put(`/admin/movies/${editingLink.movieId}`, {
        trailerUrl: editingLink.url.trim() || null,
      });
      flash('Đã cập nhật đường dẫn video trailer.');
      setEditingLink(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeTrailer = async (movie) => {
    if (!window.confirm(`Gỡ video trailer của "${movie.title}"? Trang chủ sẽ hiển thị lại poster của phim này.`)) return;
    setError('');
    try {
      await api.put(`/admin/movies/${movie.movieId}`, { trailerUrl: null });
      flash(`Đã gỡ video trailer của "${movie.title}".`);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const stats = useMemo(() => {
    if (!movies) return { total: 0, withVideo: 0, withoutVideo: 0 };
    const visible = movies.filter((m) => m.status !== 'HIDDEN');
    const withVideo = visible.filter((m) => Boolean(clipOf(m))).length;
    return { total: visible.length, withVideo, withoutVideo: visible.length - withVideo };
  }, [movies]);

  const list = useMemo(() => {
    if (!movies) return [];
    const kw = q.trim().toLowerCase();
    return movies.filter((m) => {
      if (m.status === 'HIDDEN') return false;
      if (kw && !m.title.toLowerCase().includes(kw)) return false;
      const hasClip = Boolean(clipOf(m));
      if (filter === 'HAS_VIDEO' && !hasClip) return false;
      if (filter === 'NO_VIDEO' && hasClip) return false;
      return true;
    });
  }, [movies, q, filter]);

  if (!movies) return error ? <Notice error={error} /> : <Spinner label="Đang tải danh sách phim & trailer..." />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-accent font-semibold text-xs">
            <Clapperboard className="h-4 w-4" />
            <span>Trang chủ 3D Carousel</span>
          </div>
          <h1 className="font-display font-bold text-2xl text-white">Quản lý Video Trailer</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Tải lên video <code className="text-slate-300">.mp4 / .webm</code> cho từng phim để tự động phát mượt mà trên vòng màn hình 3D đầu trang chủ.
          </p>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="btn-ghost !py-2 !px-3.5 text-xs font-semibold border border-white/10 inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>Xem trang chủ</span>
          <ExternalLink className="h-3.5 w-3.5 text-accent" />
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Tổng phim / sự kiện hiển thị</span>
          <div className="mt-1 font-mono text-2xl font-bold text-white">{stats.total}</div>
        </div>
        <div className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/20">
          <span className="text-xs font-medium text-emerald-300">Đã có video phát trang chủ</span>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{stats.withVideo}</div>
        </div>
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Chưa có video (đang hiện poster)</span>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-300">{stats.withoutVideo}</div>
        </div>
      </div>

      <Notice error={error} success={success} />

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input !pl-10 !py-2 text-xs sm:text-sm w-full"
            placeholder="Tìm theo tên phim / sự kiện..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['ALL', 'Tất cả'],
            ['HAS_VIDEO', 'Đã có video'],
            ['NO_VIDEO', 'Chưa có video'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`btn !py-1.5 !px-3 text-xs font-medium ${filter === k ? 'btn-primary' : 'btn-ghost border border-white/10'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Movie Trailer Grid */}
      {list.length === 0 ? (
        <div className="card p-12 text-center text-slate-400 space-y-2">
          <Film className="h-10 w-10 text-slate-600 mx-auto" />
          <p className="text-sm font-medium">Không có phim nào phù hợp với bộ lọc.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {list.map((m) => {
            const clip = clipOf(m);
            const isUploading = uploadingId === m.movieId;
            const [statusText, statusTone] = STATUS_LABEL[m.status] || [m.status, 'slate'];

            return (
              <div
                key={m.movieId}
                className="card p-4 bg-surface/90 border border-white/10 flex flex-col justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="space-y-3">
                  {/* 16:9 Preview Area */}
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black/70 border border-white/10 group">
                    {clip ? (
                      <video
                        key={clip.src}
                        src={clip.src}
                        controls
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <img
                          src={imgUrl(m.bannerUrl || m.posterUrl)}
                          alt={m.title}
                          className="w-full h-full object-cover opacity-45"
                        />
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-black/45">
                          <div className="h-10 w-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-slate-300 mb-2">
                            <Play className="h-4 w-4 ml-0.5" />
                          </div>
                          <span className="text-xs font-semibold text-slate-200">Chưa có video trailer</span>
                          <span className="text-[11px] text-slate-400 mt-0.5">Đang hiển thị poster trên trang chủ</span>
                        </div>
                      </>
                    )}

                    {isUploading && (
                      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-2">
                        <span className="text-xs font-semibold text-white">Đang tải video lên... {progress}%</span>
                        <div className="w-full max-w-[200px] h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-accent transition-all duration-200"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Movie Info */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-white line-clamp-1" title={m.title}>
                        {m.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge tone={statusTone}>{statusText}</Badge>
                        {clip ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Đang phát trên trang chủ</span>
                          </span>
                        ) : m.trailerUrl ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-300" title={m.trailerUrl}>
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>Link ngoài (không tự phát 3D)</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  <label
                    className={`btn-primary !py-1.5 !px-3 text-xs flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isUploading ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{clip ? 'Đổi video (.mp4)' : 'Tải video lên'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/ogg,video/quicktime"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) handleUpload(m, file);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setEditingLink({ movieId: m.movieId, title: m.title, url: m.trailerUrl || '' })}
                    className="btn-ghost !py-1.5 !px-2.5 text-xs border border-white/10 inline-flex items-center gap-1"
                    title="Nhập link .mp4/.webm hoặc đoạn cắt #t=giây_đầu,giây_cuối"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Link</span>
                  </button>

                  {m.trailerUrl && (
                    <button
                      type="button"
                      onClick={() => removeTrailer(m)}
                      className="btn-ghost !py-1.5 !px-2.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20"
                      title="Gỡ video trailer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal chỉnh sửa link video trực tiếp */}
      {editingLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="card max-w-md w-full p-6 space-y-4 bg-surface border-white/20 shadow-2xl">
            <h3 className="font-display font-bold text-lg text-white">Cập nhật link Video Trailer</h3>
            <p className="text-xs text-slate-400">
              Phim: <b className="text-white">{editingLink.title}</b>
            </p>
            <form onSubmit={saveLink} className="space-y-4">
              <div>
                <label className="label">Đường dẫn video (.mp4 / .webm)</label>
                <input
                  className="input text-xs"
                  placeholder="VD: /uploads/abc.mp4 hoặc https://.../trailer.mp4#t=5,20"
                  value={editingLink.url}
                  onChange={(e) => setEditingLink((prev) => ({ ...prev, url: e.target.value }))}
                />
                <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                  Mẹo: Bạn có thể thêm <code className="text-amber-300">#t=10,25</code> vào cuối đường dẫn để trang chủ tự động lặp đoạn hay nhất từ giây thứ 10 đến giây 25.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-ghost text-xs" onClick={() => setEditingLink(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
