import { useState } from 'react';
import { uid, useStore } from '../data/store';
import { money } from '../utils/gst';
import { GST_RATES, UNITS } from '../utils/constants';

export default function Items() {
  const { db, upsert, remove } = useStore();
  const blank = { name: '', hsn: '', unit: 'KG', gstRate: db.settings.defaultGstRate, purchaseRate: '', saleRate: '' };
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState('');
  const inUse = (id) => db.vouchers.some((v) => v.lines.some((l) => l.itemId === id)) || db.adjustments.some((a) => a.itemId === id);

  const save = () => {
    if (!edit.name.trim()) return setError('Item name is required.');
    if (!/^\d{4,8}$/.test(edit.hsn)) return setError('HSN code should be 4 to 8 digits.');
    upsert('items', { ...edit, id: edit.id || uid(), gstRate: +edit.gstRate, purchaseRate: +edit.purchaseRate || 0, saleRate: +edit.saleRate || 0 });
    setEdit(null); setError('');
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Items & HSN</h1><p>Scrap types with HSN code, unit, fixed GST rate and default rates.</p></div>
        <button className="btn btn-primary" onClick={() => { setEdit({ ...blank }); setError(''); }}>+ Add Item</button>
      </div>

      {edit && (
        <div className="card">
          <h2>{edit.id ? 'Edit item' : 'New item'}</h2>
          {error && <div className="alert alert-warn">{error}</div>}
          <div className="form-grid">
            <label className="field">Item name<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="field">HSN code<input value={edit.hsn} maxLength={8} onChange={(e) => setEdit({ ...edit, hsn: e.target.value.replace(/\D/g, '') })} /></label>
            <label className="field">Unit
              <select value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
            </label>
            <label className="field">GST rate
              <select value={edit.gstRate} onChange={(e) => setEdit({ ...edit, gstRate: e.target.value })}>{GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}</select>
            </label>
            <label className="field">Purchase rate (₹ per unit)<input type="number" className="num" value={edit.purchaseRate} onChange={(e) => setEdit({ ...edit, purchaseRate: e.target.value })} /></label>
            <label className="field">Sale rate (₹ per unit)<input type="number" className="num" value={edit.saleRate} onChange={(e) => setEdit({ ...edit, saleRate: e.target.value })} /></label>
          </div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={save}>Save</button>
            <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Item</th><th>HSN</th><th>Unit</th><th>GST</th><th className="r">Purchase rate</th><th className="r">Sale rate</th><th></th></tr></thead>
            <tbody>
              {db.items.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.name}</b></td><td>{i.hsn}</td><td>{i.unit}</td><td>{i.gstRate}%</td>
                  <td className="r">{money(i.purchaseRate)}</td><td className="r">{money(i.saleRate)}</td>
                  <td className="r">
                    <div className="actions" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => { setEdit({ ...i }); setError(''); }}>Edit</button>
                      <button className="btn btn-sm btn-danger" disabled={inUse(i.id)} title={inUse(i.id) ? 'Used in entries — cannot delete' : 'Delete'}
                        onClick={() => window.confirm(`Delete ${i.name}?`) && remove('items', i.id)}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Demo GST rates — confirm the correct rate for each HSN with your CA.</p>
      </div>
    </>
  );
}
