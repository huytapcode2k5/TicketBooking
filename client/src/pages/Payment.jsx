import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api/axios.js';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import { useCountdown } from '../hooks/useCountdown.js';
import CountdownTimer from '../components/booking/CountdownTimer.jsx';
import Spinner from '../components/common/Spinner.jsx';
import { vnd } from '../utils/format.js';
import { 
  QrCode, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldCheck, 
  AlertCircle, 
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Info
} from 'lucide-react';

// Gộp request đang chạy theo orderId để React StrictMode không gửi 2 lần song song lên PayOS
const pendingCreateRequests = new Map();

export default function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [pay, setPay] = useState(null);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const done = useRef(false);

  const goResult = () => {
    if (done.current) return;
    done.current = true;
    navigate(`/payment/result?orderId=${orderId}`, { replace: true });
  };

  // Tạo (hoặc lấy lại) link thanh toán VietQR PayOS
  useEffect(() => {
    let alive = true;
    setPay(null);
    setError('');

    const key = String(orderId);
    let req = pendingCreateRequests.get(key);
    if (!req) {
      req = api
        .post('/payments/create', { orderId: Number(orderId), provider: 'PAYOS' })
        .finally(() => {
          pendingCreateRequests.delete(key);
        });
      pendingCreateRequests.set(key, req);
    }

    req
      .then((r) => alive && setPay(r.data))
      .catch((e) => {
        if (!alive) return;
        setError(e.message || 'Không thể tạo phiên thanh toán PayOS.');
      });
    return () => { alive = false; };
  }, [orderId]);

  // Cách 1: server báo ngay qua Socket.IO khi webhook PayOS về
  useSocketEvent('payment:success', (p) => { 
    if (String(p.orderId) === String(orderId)) goResult(); 
  });

  // Cách 2 (dự phòng): hỏi lại server mỗi 2.5 giây. Server tự hỏi PayOS nếu webhook chưa về.
  useEffect(() => {
    if (!pay) return undefined;
    const t = setInterval(async () => {
      try {
        const r = await api.get(`/payments/${orderId}/status`);
        if (r.data.status !== 'PENDING') goResult();
      } catch { /* bỏ qua lỗi tạm thời */ }
    }, 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pay, orderId]);

  const left = useCountdown(pay?.expiresAt);

  const copyToClipboard = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const cancel = async () => {
    try { await api.post(`/orders/${orderId}/cancel`, {}); } catch { /* đơn có thể đã hết hạn */ }
    sessionStorage.removeItem('booking');
    navigate('/');
  };

  return (
    <div className="max-w-lg mx-auto space-y-6 py-6 px-4">
      <div className="card p-6 md:p-8 space-y-6 border border-white/10 shadow-2xl relative overflow-hidden">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-accent/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-gold/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface2 border border-white/10 text-xs text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Cổng thanh toán VietQR · PayOS</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white">Thanh toán chuyển khoản QR</h1>
          <p className="text-sm text-slate-400">Quét mã VietQR bằng App Ngân hàng hoặc Ví điện tử bất kỳ</p>
        </div>

        {/* Lỗi */}
        {error && (
          <div className="error-box flex items-start gap-2.5 p-4 text-left">
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-red-200">
              <p className="font-semibold">{error}</p>
            </div>
          </div>
        )}

        {/* Loading */}
        {!pay && !error && (
          <div className="py-12 text-center">
            <Spinner label="Đang tạo mã VietQR PayOS..." />
          </div>
        )}

        {/* Payment Details */}
        {pay && (
          <div className="text-center space-y-5 relative">
            {/* Countdown */}
            <div className="flex justify-center">
              <CountdownTimer expiresAt={pay.expiresAt} label="Thời gian giữ chỗ còn lại" />
            </div>

            {/* QR Code */}
            {pay.qrCode && (
              <div className="flex flex-col items-center justify-center w-full">
                <div className="inline-flex items-center justify-center rounded-2xl bg-white p-4 shadow-xl border-4 border-surface2">
                  <QRCodeSVG value={pay.qrCode} size={215} level="M" className="block" />
                </div>
                <div className="mt-2.5 text-xs text-slate-300 flex items-center justify-center gap-1.5 font-medium">
                  <QrCode className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Hỗ trợ mọi App Ngân hàng, MoMo, ZaloPay (VietQR)</span>
                </div>
              </div>
            )}

            {/* Amount */}
            <div className="space-y-1">
              <div className="text-xs text-slate-400 font-medium">Số tiền cần thanh toán</div>
              <div className="text-3xl font-extrabold font-mono text-gold tracking-tight">
                {vnd(pay.amount)}
              </div>
            </div>

            {/* PayOS Manual Bank Transfer Info */}
            {(pay.accountNumber || pay.description) && (
              <div className="text-sm text-left rounded-xl bg-surface2/80 border border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                  <Sparkles className="h-4 w-4" />
                  <span>Thông tin chuyển khoản thủ công (nếu không quét QR)</span>
                </div>

                {pay.accountName && (
                  <div className="flex items-center justify-between border-b border-white/5 pb-2 gap-2">
                    <span className="text-xs text-slate-400">Chủ tài khoản:</span>
                    <span className="font-semibold text-slate-100 text-right">{pay.accountName}</span>
                  </div>
                )}

                {pay.accountNumber && (
                  <div className="flex items-center justify-between border-b border-white/5 pb-2 gap-2">
                    <span className="text-xs text-slate-400">Số tài khoản:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-accent">{pay.accountNumber}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(pay.accountNumber, 'acc')}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition"
                        title="Sao chép số tài khoản"
                      >
                        {copiedField === 'acc' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {pay.description && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Nội dung CK:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-gold">{pay.description}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(pay.description, 'desc')}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition"
                        title="Sao chép nội dung chuyển khoản"
                      >
                        {copiedField === 'desc' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[11px] text-amber-200/90 flex items-start gap-2">
                  <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Vui lòng giữ nguyên <b>số tiền</b> và <b>nội dung chuyển khoản</b> để hệ thống tự động xác nhận vé ngay lập tức sau 1-3 giây.</span>
                </div>
              </div>
            )}

            {/* Waiting indicator */}
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 py-1">
              <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
              <span>Hệ thống đang tự động kiểm tra giao dịch từ PayOS...</span>
            </div>

            {left === 0 && (
              <div className="error-box text-xs">
                Đơn hàng đã hết thời gian giữ chỗ. Nếu bạn đã chuyển khoản, hệ thống sẽ kiểm tra đối soát.
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-2">
              {pay.checkoutUrl && (
                <a
                  href={pay.checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary w-full !py-3.5 !px-4 text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <span>Mở trang thanh toán PayOS</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}

              <button 
                onClick={cancel} 
                className="btn-ghost w-full flex items-center justify-center gap-2 !py-2.5 !px-4 text-xs text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Hủy thanh toán & nhả ghế</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="text-center">
        <Link to="/" className="btn-ghost !py-2 !px-4 text-xs text-slate-400 hover:text-white inline-flex items-center gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại trang chủ</span>
        </Link>
      </div>
    </div>
  );
}
