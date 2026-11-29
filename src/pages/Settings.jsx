import { useRef, useState } from 'react';
import { useStore } from '../data/store';
import { downloadFile, today } from '../utils/gst';
import { GST_RATES, STATES, stateFromGstin } from '../utils/constants';

export default function Settings() {
  const { db, setSettings, reset, replaceAll } = useStore();
  const [s, setS] = useState(db.settings);
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  const f = (k) => ({ value: s[k], onChange: (e) => setS({ ...s, [k]: e.target.value }) });
  const save = () => { setSettings({ ...s, defaultGstRate: +s.defaultGstRate }); setMsg('Settings saved.'); };

  const backup = () => { downloadFile(`scrap-billing-backup-${today()}.json`, JSON.stringify(db, null, 2), 'application/json'); setMsg('Backup file downloaded.'); };
  const restore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => {
      try {
        const data = JSON.parse(t);
        if (!data.settings || !data.vouchers) throw new Error('bad');
        if (window.confirm('Replace all current data with this backup?')) { replaceAll(data); setS(data.settings); setMsg('Backup restored.'); }
      } catch { setMsg('That file is not a valid backup.'); }
    });
    e.target.value = '';
  };

  return (
    <>
      <div className="page-head"><div><h1>Settings</h1><p>Business profile used on every invoice.</p></div></div>
      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="card">
        <h2>Business profile</h2>
        <div className="form-grid">
          <label className="field">Business name<input {...f('businessName')} /></label>
          <label className="field">GSTIN<input value={s.gstin} maxLength={15}
            onChange={(e) => { const g = e.target.value.toUpperCase(); setS({ ...s, gstin: g, state: stateFromGstin(g) || s.state }); }} /></label>
          <label className="field">State (home state for CGST+SGST)
            <select {...f('state')}>{STATES.map((x) => <option key={x.code} value={x.name}>{x.code} - {x.name}</option>)}</select>
          </label>
          <label className="field">Address<input {...f('address')} /></label>
          <label className="field">City<input {...f('city')} /></label>
          <label className="field">Pincode<input {...f('pincode')} maxLength={6} /></label>
          <label className="field">Phone<input {...f('phone')} /></label>
          <label className="field">Default GST rate (fixed)
            <select {...f('defaultGstRate')}>{GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}</select>
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>Bank details (printed on invoice)<input {...f('bank')} /></label>
        </div>
        <div className="actions" style={{ marginTop: 12 }}><button className="btn btn-primary" onClick={save}>Save settings</button></div>
      </div>

      <div className="card">
        <h2>Backup & restore</h2>
        <p className="hint" style={{ marginTop: -4 }}>In the desktop app, backup copies the database file to a folder or USB drive.</p>
        <div className="actions">
          <button className="btn" onClick={backup}>⬇ Download backup</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>⬆ Restore from backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={restore} />
          <button className="btn btn-danger" onClick={() => { if (window.confirm('Reset to demo data? Your changes will be lost.')) { reset(); setMsg('Demo data restored.'); setTimeout(() => window.location.reload(), 300); } }}>Reset demo data</button>
        </div>
      </div>
    </>
  );
}
