import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { amountInWords, calcVoucher, fmtDate, money, num } from '../utils/gst';
import { KINDS, stateCode } from '../utils/constants';

export default function VoucherView() {
  const { db, remove } = useStore();
  const { id } = useParams();
  const nav = useNavigate();
  const v = db.vouchers.find((x) => x.id === id);
  if (!v) return <div className="card empty">Entry not found.</div>;

  const cfg = KINDS[v.kind];
  const c = calcVoucher(v, db);
  const s = db.settings;
  const ref = v.refVoucherId && db.vouchers.find((x) => x.id === v.refVoucherId);
  const del = () => {
    if (window.confirm(`Delete ${v.no}? This cannot be undone.`)) { remove('vouchers', v.id); nav(cfg.path); }
  };

  // For a purchase, the supplier is the seller; for sale/credit note we are.
  const seller = v.kind === 'purchase'
    ? { name: c.party?.name, gstin: c.party?.gstin, address: `${c.party?.address || ''} ${c.party?.city || ''}`, state: c.party?.state }
    : { name: s.businessName, gstin: s.gstin, address: `${s.address}, ${s.city} - ${s.pincode}`, state: s.state };
  const buyer = v.kind === 'purchase'
    ? { name: s.businessName, gstin: s.gstin, address: `${s.address}, ${s.city} - ${s.pincode}`, state: s.state }
    : { name: c.party?.name, gstin: c.party?.gstin, address: `${c.party?.address || ''} ${c.party?.city || ''} ${c.party?.pincode || ''}`, state: c.party?.state };

  return (
    <>
      <div className="page-head no-print">
        <div><h1>{cfg.title} {v.no}</h1><p>{c.party?.name} · {fmtDate(v.date)}</p></div>
        <div className="actions">
          <button className="btn" onClick={() => nav(cfg.path)}>← Back</button>
          <button className="btn" onClick={() => nav(`/voucher/${v.id}/edit`)}>Edit</button>
          <button className="btn btn-danger" onClick={del}>Delete</button>
          <button className="btn btn-primary" onClick={() => window.print()}>🖨 Print / Save PDF</button>
        </div>
      </div>

      <div className="invoice">
        <div className="inv-head">
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{s.businessName}</div>
            <div>{s.address}, {s.city} - {s.pincode}</div>
            <div>Phone: {s.phone}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div><b>GSTIN:</b> {s.gstin}</div>
            <div><b>State:</b> {s.state} ({stateCode(s.state)})</div>
          </div>
        </div>

        <div className="inv-title">{cfg.printTitle}</div>

        <div className="inv-parties">
          <div className="inv-box">
            <b>{v.kind === 'purchase' ? 'Supplier (Seller)' : 'Bill To'}</b>
            {v.kind === 'purchase' ? seller.name : buyer.name}<br />
            {v.kind === 'purchase' ? seller.address : buyer.address}<br />
            GSTIN: {(v.kind === 'purchase' ? seller.gstin : buyer.gstin) || 'Unregistered'}<br />
            State: {(v.kind === 'purchase' ? seller.state : buyer.state)} ({stateCode(v.kind === 'purchase' ? seller.state : buyer.state)})
          </div>
          <div className="inv-box">
            <div><b style={{ display: 'inline' }}>{v.kind === 'purchase' ? 'Our Ref' : 'No.'}:</b> {v.no}</div>
            {v.billNo && <div><b style={{ display: 'inline' }}>Supplier Bill No:</b> {v.billNo}</div>}
            <div><b style={{ display: 'inline' }}>Date:</b> {fmtDate(v.date)}</div>
            <div><b style={{ display: 'inline' }}>Place of Supply:</b> {c.party?.state} ({stateCode(c.party?.state)})</div>
            <div><b style={{ display: 'inline' }}>Supply Type:</b> {c.inter ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}</div>
            {v.vehicleNo && <div><b style={{ display: 'inline' }}>Vehicle No:</b> {v.vehicleNo}</div>}
            {ref && <div><b style={{ display: 'inline' }}>Against Invoice:</b> {ref.no} dt. {fmtDate(ref.date)}</div>}
            {v.reason && <div><b style={{ display: 'inline' }}>Reason:</b> {v.reason}</div>}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th><th>Description</th><th>HSN</th><th className="r">Gross</th><th className="r">Less</th><th className="r">Net Qty</th>
              <th className="r">Rate</th><th className="r">Taxable</th><th className="r">GST %</th>
              {c.inter ? <th className="r">IGST</th> : <><th className="r">CGST</th><th className="r">SGST</th></>}
              <th className="r">Amount</th>
            </tr>
          </thead>
          <tbody>
            {c.lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td><td>{l.item.name}</td><td>{l.item.hsn}</td>
                <td className="r">{num(l.qty)}</td><td className="r">{num(l.deduction || 0)}</td><td className="r">{num(l.netQty)} {l.item.unit}</td>
                <td className="r">{money(l.rate)}</td><td className="r">{money(l.taxable)}</td><td className="r">{l.rate}%</td>
                {c.inter ? <td className="r">{money(l.igst)}</td> : <><td className="r">{money(l.cgst)}</td><td className="r">{money(l.sgst)}</td></>}
                <td className="r">{money(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="inv-foot">
          <div style={{ maxWidth: 440 }}>
            <div><b>Amount in words:</b> {amountInWords(c.total)}</div>
            {v.kind === 'sale' && <div style={{ marginTop: 10, fontSize: 12 }}><b>Bank:</b> {s.bank}</div>}
            <div style={{ marginTop: 10, fontSize: 12, color: '#667085' }}>This is a computer-generated document.</div>
          </div>
          <div className="totals">
            <div><span>Taxable value</span><span>{money(c.taxable)}</span></div>
            {c.inter ? <div><span>IGST</span><span>{money(c.igst)}</span></div>
              : <><div><span>CGST</span><span>{money(c.cgst)}</span></div><div><span>SGST</span><span>{money(c.sgst)}</span></div></>}
            <div><span>Round off</span><span>{money(c.roundOff)}</span></div>
            <div className="grand"><span>Total</span><span>{money(c.total)}</span></div>
          </div>
        </div>
        <div className="sign">For <b>{s.businessName}</b><br /><br /><br />Authorised Signatory</div>
      </div>
    </>
  );
}
