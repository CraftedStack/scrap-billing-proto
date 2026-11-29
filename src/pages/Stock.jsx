import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { uid, useStore } from '../data/store';
import { downloadFile, fmtDate, money, num, stockLedger, stockSummary, toCsv, today } from '../utils/gst';

export default function Stock() {
  const { db, upsert, remove } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const adding = params.get('add'); // 'in' | 'out' | null
  const [tab, setTab] = useState('summary');
  const [form, setForm] = useState({ date: today(), itemId: '', qty: '', reason: '' });
  const [error, setError] = useState('');

  const summary = stockSummary(db);
  const ledger = stockLedger(db);
  const itemName = (id) => db.items.find((i) => i.id === id)?.name || '-';
  const unit = (id) => db.items.find((i) => i.id === id)?.unit || '';

  const open = (type) => { setForm({ date: today(), itemId: '', qty: '', reason: '' }); setError(''); setParams({ add: type }); };
  const save = () => {
    if (!form.itemId || !(Number(form.qty) > 0)) return setError('Select an item and enter a quantity.');
    upsert('adjustments', { id: uid(), type: adding, ...form, qty: Number(form.qty) });
    setParams({});
    setTab('movements');
  };

  const exportCsv = () => downloadFile('stock-summary.csv', toCsv(
    ['Item', 'HSN', 'Unit', 'IN', 'OUT', 'Balance', 'Value at cost'],
    summary.map((s) => [s.item.name, s.item.hsn, s.item.unit, s.inQty, s.outQty, s.balance, s.value])), 'text/csv');

  return (
    <>
      <div className="page-head">
        <div><h1>Inventory</h1><p>Stock updates automatically from purchases, sales and credit notes.</p></div>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => open('in')}>+ Stock IN</button>
          <button className="btn" onClick={() => open('out')}>− Stock OUT</button>
          <button className="btn" onClick={exportCsv}>⬇ Export Excel (CSV)</button>
        </div>
      </div>

      {adding && (
        <div className="card" style={{ borderColor: adding === 'in' ? '#0f766e' : '#b54708' }}>
          <h2>{adding === 'in' ? 'Manual Stock IN' : 'Manual Stock OUT'}</h2>
          <p className="hint" style={{ marginTop: -6 }}>
            {adding === 'in' ? 'Use for opening stock or material received without a purchase bill.' : 'Use for weighing loss, wastage or material used internally.'}
          </p>
          {error && <div className="alert alert-warn">{error}</div>}
          <div className="form-grid">
            <label className="field">Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
            <label className="field">Item
              <select value={form.itemId} onChange={(e) => setForm({ ...form, itemId: e.target.value })}>
                <option value="">— Select item —</option>
                {db.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </label>
            <label className="field">Quantity {form.itemId && `(${unit(form.itemId)})`}<input type="number" min="0" className="num" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></label>
            <label className="field">Reason<input value={form.reason} placeholder={adding === 'in' ? 'Opening stock' : 'Weighing loss'} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></label>
          </div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={save}>Save</button>
            <button className="btn" onClick={() => setParams({})}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="tabs">
          <button className={`tab ${tab === 'summary' ? 'active' : ''}`} onClick={() => setTab('summary')}>Current Stock</button>
          <button className={`tab ${tab === 'movements' ? 'active' : ''}`} onClick={() => setTab('movements')}>IN / OUT Movements</button>
        </div>

        {tab === 'summary' ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Item</th><th>HSN</th><th className="r">Total IN</th><th className="r">Total OUT</th><th className="r">Balance</th><th className="r">Value (at cost)</th></tr></thead>
              <tbody>
                {summary.map((s) => (
                  <tr key={s.item.id}>
                    <td><b>{s.item.name}</b></td><td>{s.item.hsn}</td>
                    <td className="r">{num(s.inQty)} {s.item.unit}</td><td className="r">{num(s.outQty)} {s.item.unit}</td>
                    <td className="r">{s.balance < 0 ? <span className="badge badge-red">{num(s.balance)} {s.item.unit}</span> : <b>{num(s.balance)} {s.item.unit}</b>}</td>
                    <td className="r">{money(s.value)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={5}>Total stock value</td><td className="r">{money(summary.reduce((a, s) => a + s.value, 0))}</td></tr></tfoot>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Item</th><th>Reference</th><th className="r">IN</th><th className="r">OUT</th><th></th></tr></thead>
              <tbody>
                {ledger.map((r, i) => (
                  <tr key={i} className={r.voucherId ? 'clickable' : ''} onClick={() => r.voucherId && nav(`/voucher/${r.voucherId}`)}>
                    <td>{fmtDate(r.date)}</td>
                    <td><span className={`badge ${r.qty > 0 ? 'badge-green' : 'badge-amber'}`}>{r.type}</span></td>
                    <td>{itemName(r.itemId)}</td><td>{r.ref}</td>
                    <td className="r">{r.qty > 0 ? `${num(r.qty)} ${unit(r.itemId)}` : ''}</td>
                    <td className="r">{r.qty < 0 ? `${num(-r.qty)} ${unit(r.itemId)}` : ''}</td>
                    <td>{r.adjId && <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); if (window.confirm('Delete this stock entry?')) remove('adjustments', r.adjId); }}>✕</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
