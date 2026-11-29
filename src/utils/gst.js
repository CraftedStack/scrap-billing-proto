export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (n) => '₹' + inr.format(Number(n) || 0);
export const num = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 }).format(Number(n) || 0);

export const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
export const fmtDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

/**
 * Calculates a voucher (sale / purchase / credit note).
 * Same state as the business -> CGST + SGST (half each). Other state -> IGST.
 */
export function calcVoucher(v, db) {
  const party = db.parties.find((p) => p.id === v.partyId);
  const inter = party ? party.state !== db.settings.state : false;
  const t = { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
  const lines = (v.lines || []).map((l) => {
    const item = db.items.find((i) => i.id === l.itemId) || {};
    const netQty = Math.max(0, (Number(l.qty) || 0) - (Number(l.deduction) || 0));
    const taxable = round2(netQty * (Number(l.rate) || 0));
    const rate = Number(l.gstRate ?? item.gstRate ?? 0);
    const tax = round2((taxable * rate) / 100);
    const cgst = inter ? 0 : round2(tax / 2);
    const sgst = inter ? 0 : round2(tax - cgst);
    const igst = inter ? tax : 0;
    t.taxable += taxable; t.cgst += cgst; t.sgst += sgst; t.igst += igst;
    return { ...l, item, netQty, taxable, rate, cgst, sgst, igst, amount: round2(taxable + tax) };
  });
  Object.keys(t).forEach((k) => (t[k] = round2(t[k])));
  const gross = round2(t.taxable + t.cgst + t.sgst + t.igst);
  const total = Math.round(gross);
  return { party, inter, lines, ...t, tax: round2(t.cgst + t.sgst + t.igst), roundOff: round2(total - gross), total };
}

/** Stock per item: purchases + stock-in + credit-note returns - sales - stock-out. */
export function stockLedger(db) {
  const rows = [];
  db.vouchers.forEach((v) => {
    const sign = v.kind === 'sale' ? -1 : v.kind === 'purchase' ? 1 : v.returnStock ? 1 : 0;
    if (!sign) return;
    v.lines.forEach((l) => {
      const qty = Math.max(0, (Number(l.qty) || 0) - (Number(l.deduction) || 0));
      rows.push({ date: v.date, itemId: l.itemId, qty: sign * qty, ref: v.no,
        type: v.kind === 'sale' ? 'Sale' : v.kind === 'purchase' ? 'Purchase' : 'Sales return', voucherId: v.id });
    });
  });
  db.adjustments.forEach((a) =>
    rows.push({ date: a.date, itemId: a.itemId, qty: (a.type === 'in' ? 1 : -1) * Number(a.qty || 0),
      ref: a.reason || '-', type: a.type === 'in' ? 'Stock IN' : 'Stock OUT', adjId: a.id }));
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function stockSummary(db) {
  const ledger = stockLedger(db);
  return db.items.map((item) => {
    const mine = ledger.filter((r) => r.itemId === item.id);
    const inQty = mine.filter((r) => r.qty > 0).reduce((s, r) => s + r.qty, 0);
    const outQty = mine.filter((r) => r.qty < 0).reduce((s, r) => s - r.qty, 0);
    const balance = round2(inQty - outQty);
    return { item, inQty: round2(inQty), outQty: round2(outQty), balance, value: round2(balance * (item.purchaseRate || 0)) };
  });
}

export function nextVoucherNo(db, kind, prefix) {
  const n = db.vouchers.filter((v) => v.kind === kind).length + 1;
  return `${prefix}-${String(n).padStart(4, '0')}`;
}

// Indian numbering words: 1,25,000 -> "One Lakh Twenty Five Thousand"
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
  'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function two(n) { return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim(); }
function three(n) { const h = Math.floor(n / 100); const r = n % 100; return [h ? `${ONES[h]} Hundred` : '', r ? two(r) : ''].filter(Boolean).join(' '); }
export function amountInWords(amount) {
  let n = Math.round(Number(amount) || 0);
  if (n === 0) return 'Zero Rupees Only';
  const parts = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return `Rupees ${parts.join(' ')} Only`;
}

export function downloadFile(name, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function toCsv(headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
}
