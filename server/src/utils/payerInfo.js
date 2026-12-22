import { query } from './db.js';
import { getPaymentLink } from '../services/payment.service.js';

/** Trích xuất thông tin tài khoản người chuyển từ payload của PayOS (Webhook hoặc PaymentLink). */
export function parsePayosPayer(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const tx =
    (Array.isArray(rawObj.transactions) && rawObj.transactions[0]) ||
    (rawObj.data && typeof rawObj.data === 'object' ? rawObj.data : rawObj);
  if (!tx) return null;

  const bankId = tx.counterAccountBankId || null;
  const bankName = tx.counterAccountBankName || null;
  const accountName = tx.counterAccountName || null;
  const accountNumber = tx.counterAccountNumber || null;
  const reference = tx.reference || null;
  const transactionDateTime = tx.transactionDateTime || null;

  if (!bankId && !bankName && !accountName && !accountNumber && !reference) return null;
  return { bankId, bankName, accountName, accountNumber, reference, transactionDateTime };
}

/** Tạo URL ảnh VietQR để Admin quét chuyển hoàn tiền (nếu ngân hàng không che số tài khoản). */
export function buildRefundQrUrl({ bankId, accountNumber, accountName, amount, orderCode }) {
  if (!bankId || !accountNumber || String(accountNumber).includes('*')) return null;
  const addInfo = `Hoan ve ${orderCode}`;
  const params = new URLSearchParams({
    amount: String(Math.round(Number(amount) || 0)),
    addInfo,
  });
  if (accountName) params.set('accountName', accountName);
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNumber)}-compact2.png?${params.toString()}`;
}

/** Lấy thông tin thanh toán/hoàn tiền của một đơn hàng dành cho Admin. */
export async function getAdminOrderPaymentInfo(orderId, orderCode, totalAmount) {
  const [p] = await query(
    `SELECT TOP 1 PaymentId, Provider, ProviderRef, Amount, Status, PaidAt, RawPayload
     FROM Payments
     WHERE OrderId = @Id AND Status = 'PAID'
     ORDER BY PaymentId DESC`,
    { Id: orderId },
  );
  if (!p) return null;

  let raw = null;
  try {
    raw = p.rawPayload ? JSON.parse(p.rawPayload) : null;
  } catch {
    raw = null;
  }

  let payer = parsePayosPayer(raw);
  // Nếu chưa có thông tin tài khoản đối ứng trong RawPayload và là đơn PAYOS thật -> hỏi lại PayOS
  if ((!payer || !payer.accountNumber) && p.provider === 'PAYOS' && orderCode) {
    try {
      const link = await getPaymentLink(Number(orderCode));
      const freshPayer = parsePayosPayer(link);
      if (freshPayer) payer = freshPayer;
    } catch {
      /* Bỏ qua nếu không hỏi được PayOS */
    }
  }

  const amount = Number(p.amount || totalAmount || 0);
  const qrUrl = payer
    ? buildRefundQrUrl({ ...payer, amount, orderCode })
    : null;

  return {
    provider: p.provider,
    providerRef: p.providerRef,
    amount,
    paidAt: p.paidAt,
    payer,
    qrUrl,
  };
}
