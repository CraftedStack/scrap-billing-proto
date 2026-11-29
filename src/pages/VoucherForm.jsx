import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { uid, useStore } from '../data/store';
import { calcVoucher, fmtDate, money, nextVoucherNo, num, stockSummary, today } from '../utils/gst';
import { GST_RATES, KINDS } from '../utils/constants';

const blankLine = () => ({ key: uid(), itemId: '', qty: '', deduction: '', rate: '', gstRate: '' });

export default function VoucherForm({ kind: kindProp }) {
  const { db, upsert } = useStore();
  const nav = useNavigate();
  const { id } = useParams();
  const existing = id ? db.vouchers.find((v) => v.id === id) : null;
  const kind = existing?.kind || kindProp;
  const cfg = KINDS[kind];

  const [v, setV] = useState(() =>
    existing
      ? { ...existing, lines: existing.lines.map((l) => ({ ...l, key: uid() })) }
      : { id: uid(), kind, no: nextVoucherNo(db, kind, cfg.prefix), date: today(), partyId: '', billNo: '',
          vehicleNo: '', refVoucherId: '', reason: '', returnStock: true, lines: [blankLine()] });
  const [error, setError] = useState('');

  const parties = db.parties.filter((p) => cfg.partyTypes.includes(p.type));
  const calc = useMemo(() => calcVoucher(v, db), [v, db]);
  // Stock available before this voucher (excludes its own quantities when editing).
  const stock = useMemo(() => Object.fromEntries(
    stockSummary({ ...db, vouchers: db.vouchers.filter((x) => x.id !== v.id) }).map((s) => [s.item.id, s.balance])), [db, v.id]);
  const invoicesOfParty = db.vouchers.filter((x) => x.kind === 'sale' && x.partyId === v.partyId);

  const set = (patch) => setV((s) => ({ ...s, ...patch }));
  const setLine = (key, patch) => setV((s) => ({ ...s, lines: s.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));

  const pickItem = (key, itemId) => {
    const item = db.items.find((i) => i.id === itemId);
    setLine(key, { itemId, rate: item?.[cfg.rateField] ?? '', gstRate: item?.gstRate ?? db.settings.defaultGstRate });
  };

  const copyFromInvoice = () => {
    const inv = db.vouchers.find((x) => x.id === v.refVoucherId);
    if (inv) set({ lines: inv.lines.map((l) => ({ ...l, key: uid() })) });
  };

  const save = () => {
    const lines = v.lines.filter((l) => l.itemId && Number(l.qty) > 0);
    if (!v.partyId) return setError(`Please select a ${cfg.partyLabel.toLowerCase()}.`);
    if (!lines.length) return setError('Add at least one item with quantity.');
    if (kind === 'credit' && !v.refVoucherId) return setError('Select the original sales invoice for this credit note.');
    const rec = { ...v, lines: lines.map(({ key, ...l }) => ({ ...l, qty: +l.qty, deduction: +l.deduction || 0, rate: +l.rate || 0, gstRate: +l.gstRate || 0 })) };
    upsert('vouchers', rec);
    nav(`/voucher/${rec.id}`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{existing ? 'Edit' : 'New'} {cfg.title}</h1>
          <p>
            {calc.party
              ? calc.inter
                ? <span className="badge badge-blue">Inter-state supply ({calc.party.state}) → IGST</span>
                : <span className="badge badge-green">Intra-state supply ({calc.party.state}) → CGST + SGST</span>
              : `Select a ${cfg.partyLabel.toLowerCase()} — GST type is chosen automatically from their state.`}
          </p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => nav(-1)}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>Save {cfg.title}</button>
        </div>
      </div>

      {error && <div className="alert alert-warn">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <label className="field">{kind === 'purchase' ? 'Our Ref. No.' : `${cfg.title} No.`}
            <input value={v.no} onChange={(e) => set({ no: e.target.value })} /></label>
          <label className="field">Date<input type="date" value={v.date} onChange={(e) => set({ date: e.target.value })} /></label>
          <label className="field">{cfg.partyLabel}
            <select value={v.partyId} onChange={(e) => set({ partyId: e.target.value, refVoucherId: '' })}>
              <option value="">— Select —</option>
              {parties.map((p) => <option key={p.id} value={p.id}>{p.name}{p.gstin ? '' : ' (Unregistered)'}</option>)}
            </select>
          </label>
          {kind === 'purchase' && (
            <label className="field">Supplier Bill No.<input value={v.billNo} onChange={(e) => set({ billNo: e.target.value })} /></label>
          )}
          {kind === 'sale' && (
            <label className="field">Vehicle No. (for E-way bill)<input value={v.vehicleNo} placeholder="MH12AB1234" onChange={(e) => set({ vehicleNo: e.target.value.toUpperCase() })} /></label>
          )}
          {kind === 'credit' && (
            <>
              <label className="field">Against Sales Invoice
                <select value={v.refVoucherId} onChange={(e) => set({ refVoucherId: e.target.value })} disabled={!v.partyId}>
                  <option value="">— Select invoice —</option>
                  {invoicesOfParty.map((x) => <option key={x.id} value={x.id}>{x.no} · {fmtDate(x.date)}</option>)}
                </select>
              </label>
              <label className="field">Reason<input value={v.reason} placeholder="Goods returned / rate difference" onChange={(e) => set({ reason: e.target.value })} /></label>
            </>
          )}
        </div>
        {kind === 'credit' && (
          <div className="actions" style={{ marginTop: 12, alignItems: 'center' }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={v.returnStock} onChange={(e) => set({ returnStock: e.target.checked })} />
              Goods returned — add back to stock
            </label>
            <button className="btn btn-sm" disabled={!v.refVoucherId} onClick={copyFromInvoice}>Copy items from invoice</button>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Items</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ minWidth: 190 }}>Item</th><th>HSN</th><th className="r">Gross Qty</th><th className="r">Less (dust/moisture)</th>
                <th className="r">Net Qty</th><th className="r">Rate ₹</th><th>GST %</th><th className="r">Taxable</th><th className="r">GST</th><th></th>
              </tr>
            </thead>
            <tbody>
              {v.lines.map((l, i) => {
                const c = calc.lines[i];
                const avail = stock[l.itemId] ?? 0;
                const short = kind === 'sale' && l.itemId && c.netQty > avail;
                return (
                  <tr key={l.key}>
                    <td>
                      <select value={l.itemId} onChange={(e) => pickItem(l.key, e.target.value)}>
                        <option value="">— Select item —</option>
                        {db.items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
                      </select>
                      {l.itemId && kind === 'sale' && <div className={short ? 'err' : 'hint'}>In stock: {num(avail)} {c.item.unit}{short ? ' — not enough stock' : ''}</div>}
                    </td>
                    <td>{c.item.hsn || '-'}</td>
                    <td><input className="num" type="number" min="0" value={l.qty} onChange={(e) => setLine(l.key, { qty: e.target.value })} style={{ width: 100 }} /></td>
                    <td><input className="num" type="number" min="0" value={l.deduction} onChange={(e) => setLine(l.key, { deduction: e.target.value })} style={{ width: 90 }} /></td>
                    <td className="r">{num(c.netQty)} {c.item.unit || ''}</td>
                    <td><input className="num" type="number" min="0" value={l.rate} onChange={(e) => setLine(l.key, { rate: e.target.value })} style={{ width: 100 }} /></td>
                    <td>
                      <select value={l.gstRate} onChange={(e) => setLine(l.key, { gstRate: e.target.value })} style={{ width: 75 }}>
                        <option value="">-</option>
                        {GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </td>
                    <td className="r">{money(c.taxable)}</td>
                    <td className="r">{money(c.cgst + c.sgst + c.igst)}</td>
                    <td><button className="btn btn-sm btn-danger" title="Remove" onClick={() => set({ lines: v.lines.filter((x) => x.key !== l.key) })} disabled={v.lines.length === 1}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 16, marginTop: 14, flexWrap: 'wrap' }}>
          <div><button className="btn" onClick={() => set({ lines: [...v.lines, blankLine()] })}>+ Add item</button></div>
          <div className="totals">
            <div><span>Taxable value</span><span>{money(calc.taxable)}</span></div>
            {calc.inter
              ? <div><span>IGST</span><span>{money(calc.igst)}</span></div>
              : <><div><span>CGST</span><span>{money(calc.cgst)}</span></div><div><span>SGST</span><span>{money(calc.sgst)}</span></div></>}
            <div><span>Round off</span><span>{money(calc.roundOff)}</span></div>
            <div className="grand"><span>Total</span><span>{money(calc.total)}</span></div>
          </div>
        </div>
      </div>
    </>
  );
}
