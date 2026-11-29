import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../data/store';
import { calcVoucher, fmtDate, money } from '../utils/gst';
import { KINDS } from '../utils/constants';

export default function VoucherList({ kind }) {
  const { db } = useStore();
  const nav = useNavigate();
  const cfg = KINDS[kind];
  const [q, setQ] = useState('');
  const [month, setMonth] = useState('');

  const rows = db.vouchers
    .filter((v) => v.kind === kind)
    .map((v) => ({ v, c: calcVoucher(v, db) }))
    .filter(({ v, c }) => (!month || v.date.startsWith(month)) &&
      (!q || `${v.no} ${v.billNo || ''} ${c.party?.name || ''}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (a.v.date < b.v.date ? 1 : -1));

  const tot = (f) => rows.reduce((s, r) => s + r.c[f], 0);

  return (
    <>
      <div className="page-head">
        <div><h1>{cfg.plural}</h1><p>{rows.length} entries</p></div>
        <button className="btn btn-primary" onClick={() => nav(`${cfg.path}/new`)}>+ New {cfg.title}</button>
      </div>
      <div className="card">
        <div className="actions" style={{ marginBottom: 12 }}>
          <input placeholder={`Search no. or ${cfg.partyLabel.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} />
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ maxWidth: 180 }} />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>No.</th>{kind === 'purchase' && <th>Supplier Bill</th>}<th>{cfg.partyLabel}</th><th>Supply</th>
                <th className="r">Taxable</th><th className="r">GST</th><th className="r">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ v, c }) => (
                <tr key={v.id} className="clickable" onClick={() => nav(`/voucher/${v.id}`)}>
                  <td>{fmtDate(v.date)}</td><td><b>{v.no}</b></td>{kind === 'purchase' && <td>{v.billNo}</td>}
                  <td>{c.party?.name}</td>
                  <td>{c.inter ? <span className="badge badge-blue">Inter-state · IGST</span> : <span className="badge badge-green">Intra-state · CGST+SGST</span>}</td>
                  <td className="r">{money(c.taxable)}</td><td className="r">{money(c.tax)}</td><td className="r"><b>{money(c.total)}</b></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} className="empty">No entries yet.</td></tr>}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr><td colSpan={kind === 'purchase' ? 5 : 4}>Total</td><td className="r">{money(tot('taxable'))}</td><td className="r">{money(tot('tax'))}</td><td className="r">{money(tot('total'))}</td></tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  );
}
