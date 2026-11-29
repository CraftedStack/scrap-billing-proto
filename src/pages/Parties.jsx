import { useState } from 'react';
import { uid, useStore } from '../data/store';
import { GSTIN_RE, STATES, stateFromGstin } from '../utils/constants';

const blank = { name: '', type: 'customer', gstin: '', state: '', address: '', city: '', pincode: '', phone: '' };
const TYPE_LABEL = { customer: 'Customer', supplier: 'Supplier', both: 'Both' };

export default function Parties() {
  const { db, upsert, remove } = useStore();
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const rows = db.parties.filter((p) => filter === 'all' || p.type === filter || p.type === 'both');
  const inUse = (id) => db.vouchers.some((v) => v.partyId === id);

  const setGstin = (gstin) => {
    const g = gstin.toUpperCase();
    setEdit((e) => ({ ...e, gstin: g, state: stateFromGstin(g) || e.state }));
  };
  const save = () => {
    if (!edit.name.trim()) return setError('Name is required.');
    if (!edit.state) return setError('State is required (decides CGST+SGST or IGST).');
    if (edit.gstin && !GSTIN_RE.test(edit.gstin)) return setError('GSTIN format looks wrong (15 characters, e.g. 27ABCDE1234F1Z5). Leave empty for unregistered.');
    upsert('parties', { ...edit, id: edit.id || uid() });
    setEdit(null); setError('');
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Parties</h1><p>Customers and suppliers. The party's state decides CGST+SGST or IGST.</p></div>
        <button className="btn btn-primary" onClick={() => { setEdit({ ...blank }); setError(''); }}>+ Add Party</button>
      </div>

      {edit && (
        <div className="card">
          <h2>{edit.id ? 'Edit party' : 'New party'}</h2>
          {error && <div className="alert alert-warn">{error}</div>}
          <div className="form-grid">
            <label className="field">Name<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="field">Type
              <select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}>
                <option value="customer">Customer</option><option value="supplier">Supplier</option><option value="both">Both</option>
              </select>
            </label>
            <label className="field">GSTIN (leave empty if unregistered)<input value={edit.gstin} maxLength={15} onChange={(e) => setGstin(e.target.value)} /></label>
            <label className="field">State
              <select value={edit.state} onChange={(e) => setEdit({ ...edit, state: e.target.value })}>
                <option value="">— Select —</option>
                {STATES.map((s) => <option key={s.code} value={s.name}>{s.code} - {s.name}</option>)}
              </select>
            </label>
            <label className="field">Address<input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></label>
            <label className="field">City<input value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} /></label>
            <label className="field">Pincode<input value={edit.pincode} maxLength={6} onChange={(e) => setEdit({ ...edit, pincode: e.target.value })} /></label>
            <label className="field">Phone<input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
          </div>
          <div className="hint" style={{ marginTop: 8 }}>Tip: typing the GSTIN fills the state automatically.</div>
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={save}>Save</button>
            <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="tabs">
          {['all', 'customer', 'supplier'].map((f) => (
            <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : TYPE_LABEL[f] + 's'}</button>
          ))}
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>GSTIN</th><th>State</th><th>City</th><th>Phone</th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.name}</b></td><td>{TYPE_LABEL[p.type]}</td>
                  <td>{p.gstin || <span className="badge">Unregistered</span>}</td>
                  <td>{p.state}{p.state !== db.settings.state && <span className="badge badge-blue" style={{ marginLeft: 6 }}>IGST</span>}</td>
                  <td>{p.city}</td><td>{p.phone}</td>
                  <td className="r">
                    <div className="actions" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => { setEdit({ ...p }); setError(''); }}>Edit</button>
                      <button className="btn btn-sm btn-danger" disabled={inUse(p.id)} title={inUse(p.id) ? 'Used in bills — cannot delete' : 'Delete'}
                        onClick={() => window.confirm(`Delete ${p.name}?`) && remove('parties', p.id)}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
