import { useState } from 'react';
import { useStore } from '../data/store';
import { calcVoucher, downloadFile, fmtDate, money, num, round2, toCsv, today } from '../utils/gst';
import { stateCode } from '../utils/constants';

export default function GstReports() {
  const { db } = useStore();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [tab, setTab] = useState('3b');

  const list = db.vouchers.filter((v) => v.date.startsWith(month)).map((v) => ({ v, c: calcVoucher(v, db) }));
  const sales = list.filter((x) => x.v.kind === 'sale');
  const credits = list.filter((x) => x.v.kind === 'credit');
  const purchases = list.filter((x) => x.v.kind === 'purchase');
  const add = (arr, f) => round2(arr.reduce((s, x) => s + x.c[f], 0));
  const heads = ['taxable', 'igst', 'cgst', 'sgst'];
  const out = Object.fromEntries(heads.map((h) => [h, round2(add(sales, h) - add(credits, h))]));
  const itc = Object.fromEntries(heads.map((h) => [h, add(purchases, h)]));
  const totalOut = out.igst + out.cgst + out.sgst;
  const totalItc = itc.igst + itc.cgst + itc.sgst;

  const b2b = sales.filter((x) => x.c.party?.gstin);
  const b2c = sales.filter((x) => !x.c.party?.gstin);

  // HSN summary of outward supplies
  const hsnMap = {};
  sales.forEach(({ c }) => c.lines.forEach((l) => {
    const k = `${l.item.hsn}|${l.rate}`;
    hsnMap[k] ??= { hsn: l.item.hsn, desc: l.item.name, uqc: l.item.unit, rate: l.rate, qty: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
    const h = hsnMap[k];
    h.qty += l.netQty; h.taxable += l.taxable; h.igst += l.igst; h.cgst += l.cgst; h.sgst += l.sgst;
  }));
  const hsn = Object.values(hsnMap);

  const exportGstr1 = () => {
    const rows = sales.map(({ v, c }) => [c.party?.gstin || 'B2C', c.party?.name, v.no, fmtDate(v.date), c.total,
      `${stateCode(c.party?.state)}-${c.party?.state}`, c.taxable, c.igst, c.cgst, c.sgst]);
    credits.forEach(({ v, c }) => rows.push([c.party?.gstin || 'B2C', c.party?.name, `${v.no} (Credit Note)`, fmtDate(v.date), -c.total,
      `${stateCode(c.party?.state)}-${c.party?.state}`, -c.taxable, -c.igst, -c.cgst, -c.sgst]));
    downloadFile(`GSTR1-${month}.csv`, toCsv(['GSTIN', 'Party', 'Invoice No', 'Date', 'Invoice Value', 'Place of Supply', 'Taxable', 'IGST', 'CGST', 'SGST'], rows), 'text/csv');
  };
  const exportHsn = () => downloadFile(`HSN-${month}.csv`, toCsv(['HSN', 'Description', 'UQC', 'Qty', 'Rate %', 'Taxable', 'IGST', 'CGST', 'SGST'],
    hsn.map((h) => [h.hsn, h.desc, h.uqc, h.qty, h.rate, round2(h.taxable), round2(h.igst), round2(h.cgst), round2(h.sgst)])), 'text/csv');

  return (
    <>
      <div className="page-head">
        <div><h1>GST Reports</h1><p>Monthly summaries ready for your CA or for filing on the GST portal.</p></div>
        <div className="actions">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: 180 }} />
          <button className="btn" onClick={exportGstr1}>⬇ GSTR-1 (Excel/CSV)</button>
          <button className="btn" onClick={exportHsn}>⬇ HSN Summary</button>
        </div>
      </div>

      <div className="alert alert-info">
        GST returns are filed on gst.gov.in. This app prepares the figures and export files; you or your CA upload them on the portal.
      </div>

      <div className="card">
        <div className="tabs">
          <button className={`tab ${tab === '3b' ? 'active' : ''}`} onClick={() => setTab('3b')}>GSTR-3B Summary</button>
          <button className={`tab ${tab === '1' ? 'active' : ''}`} onClick={() => setTab('1')}>GSTR-1 (Sales)</button>
          <button className={`tab ${tab === 'hsn' ? 'active' : ''}`} onClick={() => setTab('hsn')}>HSN Summary</button>
        </div>

        {tab === '3b' && (
          <>
            <table>
              <thead><tr><th>Section</th><th className="r">Taxable</th><th className="r">IGST</th><th className="r">CGST</th><th className="r">SGST</th><th className="r">Total Tax</th></tr></thead>
              <tbody>
                <tr><td>3.1(a) Outward taxable supplies (sales − credit notes)</td><td className="r">{money(out.taxable)}</td><td className="r">{money(out.igst)}</td><td className="r">{money(out.cgst)}</td><td className="r">{money(out.sgst)}</td><td className="r"><b>{money(totalOut)}</b></td></tr>
                <tr><td>4(A) Input Tax Credit (purchases)</td><td className="r">{money(itc.taxable)}</td><td className="r">{money(itc.igst)}</td><td className="r">{money(itc.cgst)}</td><td className="r">{money(itc.sgst)}</td><td className="r"><b>{money(totalItc)}</b></td></tr>
              </tbody>
              <tfoot>
                {totalOut >= totalItc
                  ? <tr><td>Net GST payable (simplified)</td><td colSpan={4}></td><td className="r">{money(totalOut - totalItc)}</td></tr>
                  : <tr><td>Net GST payable: ₹0 · ITC carried forward to next month</td><td colSpan={4}></td><td className="r">{money(totalItc - totalOut)}</td></tr>}
              </tfoot>
            </table>
            <p className="hint">Simplified view for the prototype. The final app will apply the official ITC set-off order (IGST → CGST → SGST).</p>
          </>
        )}

        {tab === '1' && (
          <>
            <h2>B2B invoices (registered customers)</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>GSTIN</th><th>Party</th><th>Invoice</th><th>Date</th><th>Place of Supply</th><th className="r">Taxable</th><th className="r">IGST</th><th className="r">CGST</th><th className="r">SGST</th><th className="r">Value</th></tr></thead>
                <tbody>
                  {b2b.map(({ v, c }) => (
                    <tr key={v.id}><td>{c.party.gstin}</td><td>{c.party.name}</td><td>{v.no}</td><td>{fmtDate(v.date)}</td><td>{stateCode(c.party.state)}-{c.party.state}</td>
                      <td className="r">{money(c.taxable)}</td><td className="r">{money(c.igst)}</td><td className="r">{money(c.cgst)}</td><td className="r">{money(c.sgst)}</td><td className="r">{money(c.total)}</td></tr>
                  ))}
                  {!b2b.length && <tr><td colSpan={10} className="empty">No B2B invoices this month.</td></tr>}
                </tbody>
              </table>
            </div>
            <h2 style={{ marginTop: 18 }}>B2C (unregistered customers)</h2>
            <table>
              <thead><tr><th>Invoices</th><th className="r">Taxable</th><th className="r">IGST</th><th className="r">CGST</th><th className="r">SGST</th></tr></thead>
              <tbody><tr><td>{b2c.length}</td><td className="r">{money(add(b2c, 'taxable'))}</td><td className="r">{money(add(b2c, 'igst'))}</td><td className="r">{money(add(b2c, 'cgst'))}</td><td className="r">{money(add(b2c, 'sgst'))}</td></tr></tbody>
            </table>
            <h2 style={{ marginTop: 18 }}>Credit notes (CDNR)</h2>
            <table>
              <thead><tr><th>Note No.</th><th>Date</th><th>Party</th><th className="r">Taxable</th><th className="r">Tax</th><th className="r">Value</th></tr></thead>
              <tbody>
                {credits.map(({ v, c }) => <tr key={v.id}><td>{v.no}</td><td>{fmtDate(v.date)}</td><td>{c.party?.name}</td><td className="r">{money(c.taxable)}</td><td className="r">{money(c.tax)}</td><td className="r">{money(c.total)}</td></tr>)}
                {!credits.length && <tr><td colSpan={6} className="empty">No credit notes this month.</td></tr>}
              </tbody>
            </table>
          </>
        )}

        {tab === 'hsn' && (
          <table>
            <thead><tr><th>HSN</th><th>Description</th><th>UQC</th><th className="r">Qty</th><th className="r">Rate</th><th className="r">Taxable</th><th className="r">IGST</th><th className="r">CGST</th><th className="r">SGST</th></tr></thead>
            <tbody>
              {hsn.map((h) => <tr key={h.hsn + h.rate}><td>{h.hsn}</td><td>{h.desc}</td><td>{h.uqc}</td><td className="r">{num(h.qty)}</td><td className="r">{h.rate}%</td><td className="r">{money(h.taxable)}</td><td className="r">{money(h.igst)}</td><td className="r">{money(h.cgst)}</td><td className="r">{money(h.sgst)}</td></tr>)}
              {!hsn.length && <tr><td colSpan={9} className="empty">No sales this month.</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
