import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/axios.js';
import { useSocketEvent } from '../../hooks/useSocketEvent.js';
import Spinner from '../../components/common/Spinner.jsx';
import { vnd, fmtDateTime, fmtDate, fmtTime, SEAT_TYPE_LABEL } from '../../utils/format.js';
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  Printer, 
  FileText, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  AlertCircle, 
  RotateCcw,
  User,
  Film,
  Building2,
  Calendar,
  Armchair,
  Coffee,
  Ticket,
  ChevronRight,
  X,
  CreditCard
} from 'lucide-react';

const STATUS_CONFIG = {
  ALL: { label: 'Tất cả' },
  PAID: { label: 'Đã thanh toán', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', icon: CheckCircle2 },
  PENDING: { label: 'Chờ thanh toán', badge: 'bg-amber-400/15 text-amber-300 border-amber-400/30', icon: Clock },
  CANCELLED: { label: 'Đã hủy', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30', icon: XCircle },
  REFUNDED: { label: 'Đã hoàn tiền', badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30', icon: RotateCcw },
  EXPIRED: { label: 'Hết hạn', badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30', icon: AlertCircle },
};

export default function AdminOrders() {
  const [searchParams] = useSearchParams();
  const urlOrderId = searchParams.get('orderId');
  const urlQ = searchParams.get('q');
  const autoOpen = searchParams.get('autoOpen');

  const [orders, setOrders] = useState(null);
  const [q, setQ] = useState(urlQ || '');
  const [status, setStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [refundModal, setRefundModal] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.append('q', q.trim());
    if (status) params.append('status', status);

    api.get(`/admin/orders?${params.toString()}`)
      .then((r) => setOrders(r.data))
      .catch((e) => setError(e.message));
  }, [q, status]);

  // Lắng nghe sự kiện khách đặt vé thành công theo thời gian thực để đưa đơn mới lên đầu danh sách
  useSocketEvent('admin:order_success', () => {
    load();
  });

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  // Tự động mở chi tiết vé/đơn hàng khi nhấn vào thông báo
  useEffect(() => {
    if (urlOrderId && (autoOpen === 'true' || autoOpen === '1')) {
      viewDetail(urlOrderId);
    }
  }, [urlOrderId, autoOpen]);

  useEffect(() => {
    if (urlQ) {
      setQ(urlQ);
    }
  }, [urlQ]);

  // Nếu tìm kiếm theo mã đơn từ thông báo và có autoOpen, tự động mở đơn đó
  useEffect(() => {
    if (orders && urlQ && (autoOpen === 'true' || autoOpen === '1') && !selectedOrder && orders.length > 0) {
      const matched = orders.find((o) => String(o.orderCode) === String(urlQ)) || orders[0];
      if (matched) {
        viewDetail(matched.orderId);
      }
    }
  }, [orders, urlQ, autoOpen]);

  const viewInvoice = async (orderId) => {
    setLoadingDetail(true);
    try {
      const res = await api.get(`/admin/orders/${orderId}`);
      setInvoiceOrder(res.data);
    } catch (e) {
      setError(e.message || 'Không thể tải chi tiết hóa đơn.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const viewDetail = async (orderId) => {
    setLoadingDetail(true);
    try {
      const res = await api.get(`/admin/orders/${orderId}`);
      setSelectedOrder(res.data);
    } catch (e) {
      setError(e.message || 'Không thể tải chi tiết đơn hàng.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const refund = async (order) => {
    if (!window.confirm(`Xác nhận hoàn vé cho đơn hàng #${order.orderCode} (${vnd(order.totalAmount)})? Hệ thống sẽ hủy vé và nhả lại ghế ngay.`)) return;
    try {
      const res = await api.post(`/admin/orders/${order.orderId}/refund`, {});
      setSuccess(`Đã hủy vé & nhả ghế cho đơn #${order.orderCode}.`);
      if (res.data) {
        setRefundModal({ ...res.data, customerName: order.fullName, customerEmail: order.email, customerPhone: order.phone });
      }
      load();
    } catch (e) {
      setError(e.message || 'Lỗi khi hoàn tiền.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Tính toán nhanh số liệu tóm tắt
  const summary = useMemo(() => {
    if (!orders) return { total: 0, revenue: 0, paid: 0, pending: 0 };
    return {
      total: orders.length,
      revenue: orders.filter((o) => o.status === 'PAID').reduce((sum, o) => sum + (o.totalAmount || 0), 0),
      paid: orders.filter((o) => o.status === 'PAID').length,
      pending: orders.filter((o) => o.status === 'PENDING').length,
    };
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium mb-1">
            <ShoppingBag className="h-3.5 w-3.5 text-accent" />
            <span>Quản lý giao dịch</span>
          </div>
          <h1 className="font-display font-bold text-2xl text-white">
            Đơn đặt hàng
          </h1>
        </div>
      </div>

      {/* Summary KPI mini cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Số lượng đơn hàng</span>
          <div className="mt-1 font-mono text-xl font-bold text-white">{summary.total}</div>
        </div>
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Doanh số lọc được</span>
          <div className="mt-1 font-mono text-xl font-bold text-amber-300">{vnd(summary.revenue)}</div>
        </div>
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Đơn đã thanh toán</span>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-400">{summary.paid}</div>
        </div>
        <div className="rounded-xl p-4 bg-surface2/30 border border-white/5">
          <span className="text-xs font-medium text-slate-400">Đơn chờ thanh toán</span>
          <div className="mt-1 font-mono text-xl font-bold text-amber-400">{summary.pending}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input !pl-10 !py-2 text-xs sm:text-sm w-full"
            placeholder="Tìm theo mã đơn (#123456), tên khách, email, SĐT..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {Object.entries(STATUS_CONFIG).map(([k, cfg]) => {
            const active = (k === 'ALL' && !status) || status === k;
            return (
              <button
                key={k}
                className={`btn !py-1.5 !px-3 text-xs font-medium select-none ${
                  active ? 'btn-primary' : 'btn-ghost border-white/5'
                }`}
                onClick={() => setStatus(k === 'ALL' ? '' : k)}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="error-box">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Orders Table */}
      {!orders ? (
        <Spinner label="Đang tải danh sách đơn hàng..." />
      ) : (
        <div className="card overflow-x-auto p-0 bg-surface/90 border-white/10 shadow-xl">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="text-slate-400 bg-white/[0.02] border-b border-white/10">
              <tr>
                <th className="py-3 px-3 font-semibold">Mã đơn / Thời gian</th>
                <th className="py-3 px-3 font-semibold">Khách hàng</th>
                <th className="py-3 px-3 font-semibold">Sự kiện / Vé</th>
                <th className="py-3 px-3 font-semibold">Tổng tiền</th>
                <th className="py-3 px-3 font-semibold">Trạng thái</th>
                <th className="py-3 px-3 font-semibold text-right sticky right-0 bg-[#141b2f] z-10 shadow-[-8px_0_14px_-4px_rgba(0,0,0,0.45)]">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((o) => {
                const cfg = STATUS_CONFIG[o.status] || { label: o.status, badge: 'bg-white/10 text-white' };
                const isTarget = (urlOrderId && o.orderId === Number(urlOrderId)) || (urlQ && String(o.orderCode) === String(urlQ));
                return (
                  <tr
                    key={o.orderId}
                    className={`transition-all ${
                      isTarget
                        ? 'bg-emerald-500/15 border-l-4 border-l-emerald-400 font-medium shadow-inner'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-white">#{o.orderCode}</div>
                      <div className="text-[11px] text-slate-400">{fmtDateTime(o.createdAt)}</div>
                      {o.paidAt && (
                        <div className="text-[10px] text-emerald-400">Đã trả: {fmtTime(o.paidAt)}</div>
                      )}
                    </td>

                    <td className="py-3 px-3 max-w-[170px]">
                      <div className="font-medium text-slate-200 truncate" title={o.fullName}>{o.fullName}</div>
                      <div className="text-[11px] text-slate-400 truncate" title={o.email || o.phone || '—'}>{o.email || o.phone || '—'}</div>
                    </td>

                    <td className="py-3 px-3 max-w-[190px]">
                      <div className="font-medium text-slate-200 truncate" title={o.movieTitle}>
                        {o.movieTitle || '—'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {o.ticketCount} vé {o.comboCount > 0 ? `• ${o.comboCount} combo` : ''}
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono font-bold text-amber-300 whitespace-nowrap">
                      {vnd(o.totalAmount)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${cfg.badge}`}>
                        {cfg.icon && <cfg.icon className="h-3 w-3" />}
                        <span>{cfg.label}</span>
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap sticky right-0 bg-[#11172a] z-10 shadow-[-8px_0_14px_-4px_rgba(0,0,0,0.45)]">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => viewInvoice(o.orderId)}
                          className="btn-ghost !py-1 !px-2 text-xs inline-flex items-center gap-1 hover:text-white border border-white/10"
                          title="Truy xuất và in hóa đơn"
                        >
                          <Printer className="h-3.5 w-3.5 text-accent" />
                          <span>Hóa đơn</span>
                        </button>

                        <button
                          onClick={() => viewDetail(o.orderId)}
                          className="btn-ghost !py-1 !px-2 text-xs inline-flex items-center gap-1 border border-white/10"
                          title="Xem chi tiết đơn"
                        >
                          <span>Chi tiết</span>
                        </button>

                        {o.status === 'PAID' && (
                          <button
                            onClick={() => refund(o)}
                            className="btn-ghost !py-1 !px-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20"
                            title="Hoàn tiền đơn hàng này"
                          >
                            Hoàn vé
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 space-y-2">
                    <ShoppingBag className="h-8 w-8 text-slate-600 mx-auto" />
                    <p className="text-sm font-medium">Không tìm thấy đơn hàng nào phù hợp với bộ lọc.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoice Modal (Truy xuất hóa đơn) */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="card max-w-2xl w-full p-6 sm:p-8 bg-surface border-white/20 shadow-2xl relative my-8">
            {/* Modal Actions Bar (hidden on print) */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6 print:hidden">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <FileText className="h-5 w-5 text-accent" />
                <span>Truy xuất hóa đơn thanh toán</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="btn-primary !py-2 !px-4 text-xs font-semibold inline-flex items-center gap-2"
                >
                  <Printer className="h-4 w-4" />
                  <span>In / Lưu PDF</span>
                </button>
                <button
                  onClick={() => setInvoiceOrder(null)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Sheet */}
            <div id="printable-invoice" className="bg-white text-slate-900 rounded-xl p-6 sm:p-8 text-xs sm:text-sm font-sans shadow-inner">
              {/* Invoice Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-5">
                <div>
                  <div className="font-display font-black text-2xl text-slate-900 tracking-tight">
                    Ticket<span className="text-rose-600">Hub</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 space-y-0.5">
                    <p>Công ty Cổ phần Vé trực tuyến TicketHub</p>
                    <p>Hotline: 1900 6868 • Email: support@tickethub.vn</p>
                    <p>Mã số thuế: 0108923456</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-600 block">
                    Hóa đơn điện tử
                  </span>
                  <span className="font-mono text-base font-black text-slate-900">
                    #{invoiceOrder.orderCode}
                  </span>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Ngày lập: {fmtDateTime(invoiceOrder.paidAt || invoiceOrder.createdAt)}
                  </div>
                </div>
              </div>

              {/* Customer and Event Info */}
              <div className="grid sm:grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
                <div>
                  <div className="font-bold text-slate-700 uppercase tracking-wide text-[10px] mb-1">
                    Thông tin người mua:
                  </div>
                  <p className="font-semibold text-slate-900 text-sm">
                    {invoiceOrder.fullName || 'Khách hàng TicketHub'}
                  </p>
                  <p className="text-slate-600">{invoiceOrder.email || '—'}</p>
                  {invoiceOrder.phone && <p className="text-slate-600">{invoiceOrder.phone}</p>}
                </div>

                <div className="sm:text-right">
                  <div className="font-bold text-slate-700 uppercase tracking-wide text-[10px] mb-1">
                    Phương thức thanh toán:
                  </div>
                  <p className="font-semibold text-slate-900">
                    Cổng thanh toán VietQR · PayOS
                  </p>
                  <p className="inline-block mt-1 font-semibold px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800">
                    {invoiceOrder.status === 'PAID' ? 'GIAO DỊCH THÀNH CÔNG' : invoiceOrder.status}
                  </p>
                </div>
              </div>

              {/* Items Breakdown Table */}
              <div className="py-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 text-slate-600 font-bold">
                      <th className="py-2">Mô tả dịch vụ</th>
                      <th className="py-2 text-center">Số lượng</th>
                      <th className="py-2 text-right">Đơn giá</th>
                      <th className="py-2 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {invoiceOrder.items?.map((item, idx) => {
                      const isTicket = item.itemType === 'TICKET';
                      const desc = isTicket
                        ? `${item.movieTitle} - Ghế ${item.seatLabel} (${SEAT_TYPE_LABEL[item.seatType] || 'Ghế'}) • ${item.cinemaName} (${item.roomName})`
                        : item.productName || 'Combo bắp nước';
                      const totalItem = (item.unitPrice || 0) * (item.quantity || 1);

                      return (
                        <tr key={idx}>
                          <td className="py-2.5 pr-2 font-medium text-slate-800">
                            {desc}
                            {isTicket && item.startTime && (
                              <div className="text-[10px] text-slate-500 font-normal">
                                Suất chiếu: {fmtDateTime(item.startTime)}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 text-center font-mono">{item.quantity || 1}</td>
                          <td className="py-2.5 text-right font-mono">{vnd(item.unitPrice)}</td>
                          <td className="py-2.5 text-right font-mono font-bold text-slate-900">{vnd(totalItem)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals Calculation */}
              <div className="border-t border-slate-300 pt-3 space-y-1.5 text-xs text-right">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính:</span>
                  <span className="font-mono font-semibold">{vnd(invoiceOrder.subTotal)}</span>
                </div>

                {invoiceOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Mã ưu đãi {invoiceOrder.couponCode ? `(${invoiceOrder.couponCode})` : ''}:</span>
                    <span className="font-mono">−{vnd(invoiceOrder.discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-2 border-t border-slate-400 font-bold text-sm text-slate-950">
                  <span>Tổng thanh toán:</span>
                  <span className="font-mono text-xl text-rose-600">{vnd(invoiceOrder.totalAmount)}</span>
                </div>
              </div>

              {/* Invoice Footer / Sign off */}
              <div className="mt-8 pt-4 border-t border-dashed border-slate-300 text-center text-[10px] text-slate-400 space-y-1">
                <p>Cảm ơn quý khách đã tin tưởng và sử dụng dịch vụ tại TicketHub!</p>
                <p>Hóa đơn điện tử này được khởi tạo tự động và có giá trị xác nhận giao dịch mua vé chính thức.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="card max-w-xl w-full p-6 space-y-5 bg-surface border-white/20 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display font-bold text-lg text-white">
                Chi tiết đơn hàng #{selectedOrder.orderCode}
              </h3>
              <button
                onClick={() => setSelectedOrder(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface2/60 border border-white/5">
                <div>
                  <span className="text-slate-400 text-xs">Khách hàng:</span>
                  <div className="font-semibold text-white mt-0.5">{selectedOrder.fullName || '—'}</div>
                  <div className="text-xs text-slate-400">{selectedOrder.email}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-xs">Trạng thái:</span>
                  <div className="font-semibold text-white mt-0.5">
                    <span className="inline-block px-2 py-0.5 rounded text-xs bg-accent/15 border border-accent/30 text-accent">
                      {selectedOrder.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Tạo lúc: {fmtDateTime(selectedOrder.createdAt)}
                  </div>
                </div>
              </div>

              <div>
                <span className="font-semibold text-slate-300 block mb-2">Danh sách mục vé & combo:</span>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {selectedOrder.items?.map((it, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-surface2/40 border border-white/5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-white">
                          {it.itemType === 'TICKET' ? `Ghế ${it.seatLabel} (${it.movieTitle})` : it.productName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {it.itemType === 'TICKET'
                            ? `${it.cinemaName} • ${it.roomName} • ${fmtDateTime(it.startTime)}`
                            : `Số lượng: ${it.quantity}`}
                        </div>
                      </div>
                      <div className="font-mono font-bold text-amber-300">
                        {vnd(it.unitPrice * (it.quantity || 1))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 flex items-baseline justify-between text-sm">
                <span className="text-slate-400 font-medium">Tổng tiền:</span>
                <span className="font-mono text-xl font-bold text-amber-300">
                  {vnd(selectedOrder.totalAmount)}
                </span>
              </div>

              {selectedOrder.paymentInfo?.payer && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1.5">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Thông tin tài khoản người chuyển (từ PayOS):</span>
                  </div>
                  <div className="text-slate-300 space-y-0.5 pl-5">
                    {selectedOrder.paymentInfo.payer.accountName && <div>Chủ TK: <b className="text-white">{selectedOrder.paymentInfo.payer.accountName}</b></div>}
                    {selectedOrder.paymentInfo.payer.accountNumber && <div>Số TK: <b className="font-mono text-emerald-300">{selectedOrder.paymentInfo.payer.accountNumber}</b></div>}
                    {(selectedOrder.paymentInfo.payer.bankName || selectedOrder.paymentInfo.payer.bankId) && (
                      <div>Ngân hàng: <b className="text-white">{selectedOrder.paymentInfo.payer.bankName || selectedOrder.paymentInfo.payer.bankId}</b></div>
                    )}
                    {selectedOrder.paymentInfo.payer.reference && <div>Mã tham chiếu NH: <span className="font-mono">{selectedOrder.paymentInfo.payer.reference}</span></div>}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => {
                  const ord = selectedOrder;
                  setSelectedOrder(null);
                  viewInvoice(ord.orderId);
                }}
                className="btn-primary !py-2 !px-4 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Xem & in hóa đơn</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Bank Transfer Modal */}
      {refundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="card max-w-md w-full p-6 space-y-4 bg-surface border-white/20 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-base">
                <RotateCcw className="h-5 w-5" />
                <span>Hoàn vé & Chuyển trả tiền</span>
              </div>
              <button
                onClick={() => setRefundModal(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 leading-relaxed">
                Hệ thống đã hủy vé điện tử và giải phóng ghế cho đơn <b>#{refundModal.orderCode}</b>. Số tiền cần hoàn trả cho khách hàng là:
                <div className="font-mono text-2xl font-black text-amber-300 mt-1">
                  {vnd(refundModal.amount)}
                </div>
              </div>

              {refundModal.paymentInfo?.qrUrl ? (
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-white text-slate-900 space-y-2">
                  <img
                    src={refundModal.paymentInfo.qrUrl}
                    alt="Mã VietQR hoàn tiền"
                    className="w-52 h-auto rounded-lg"
                  />
                  <p className="text-[11px] font-semibold text-center text-slate-700">
                    Quét mã VietQR trên bằng App Ngân hàng để chuyển trả tiền ngay cho người mua
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200/90 space-y-1.5 leading-relaxed">
                  <p className="font-semibold text-amber-300">Lưu ý chuyển tiền hoàn lại cho khách:</p>
                  <p>
                    Gói PayOS cá nhân hiện tại chỉ mở <b>Kênh Thu Tiền</b> (không hỗ trợ API tự động rút tiền từ ngân hàng cá nhân của bạn chuyển ra).
                  </p>
                  <p>
                    Ngoài ra, một số ngân hàng trung gian sẽ che bớt số tài khoản đối ứng của người chuyển để bảo mật. Bạn vui lòng liên hệ khách hàng ({refundModal.customerName}{refundModal.customerPhone ? ` - ${refundModal.customerPhone}` : refundModal.customerEmail ? ` - ${refundModal.customerEmail}` : ''}) hoặc xem sao kê ngân hàng để chuyển khoản hoàn trả thủ công.
                  </p>
                </div>
              )}

              {refundModal.paymentInfo?.payer && (
                <div className="p-3 rounded-xl bg-surface2/70 border border-white/10 space-y-1">
                  <div className="font-semibold text-white mb-1">Thông tin giao dịch đối ứng PayOS:</div>
                  {refundModal.paymentInfo.payer.accountName && <div>Chủ tài khoản: <b className="text-white">{refundModal.paymentInfo.payer.accountName}</b></div>}
                  {refundModal.paymentInfo.payer.accountNumber && <div>Số tài khoản: <b className="font-mono text-accent">{refundModal.paymentInfo.payer.accountNumber}</b></div>}
                  {(refundModal.paymentInfo.payer.bankName || refundModal.paymentInfo.payer.bankId) && (
                    <div>Ngân hàng: <b>{refundModal.paymentInfo.payer.bankName || refundModal.paymentInfo.payer.bankId}</b></div>
                  )}
                  {refundModal.paymentInfo.payer.reference && <div>Mã tham chiếu: <span className="font-mono">{refundModal.paymentInfo.payer.reference}</span></div>}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setRefundModal(null)}
                className="btn-primary !py-2 !px-5 text-xs font-semibold"
              >
                Đã xong & Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
