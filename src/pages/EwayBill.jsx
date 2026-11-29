import { useState } from 'react';
import { useStore } from '../data/store';
import { calcVoucher, downloadFile, fmtDate, money } from '../utils/gst';
import { stateCode } from '../utils/constants';

const LIMIT = 50000; // E-way bill generally required above ₹50,000 consignment value

export default function EwayBill() {
  const { db } = useStore();
  const s = db.settings;
  const [distance, setDistance] = useState({});
  const sales = db.vouchers.filter((v) => v.kind === 'sale')
    .map((v) => ({ v, c: calcVoucher(v, db) }))
    .sort((a, b) => (a.v.date < b.v.date ? 1 : -1));

  const buildJson = ({ v, c }) => ({
    version: '1.0.0621',
    billLists: [{
      userGstin: s.gstin, supplyType: 'O', subSupplyType: 1, docType: 'INV', docNo: v.no, docDate: fmtDate(v.date),
      fromGstin: s.gstin, fromTrdName: s.businessName, fromAddr1: s.address, fromPlace: s.city, fromPincode: Number(s.pincode),
      fromStateCode: Number(stateCode(s.state)), actualFromStateCode: Number(stateCode(s.state)),
      toGstin: c.party?.gstin || 'URP', toTrdName: c.party?.name, toAddr1: c.party?.address, toPlace: c.party?.city,
      toPincode: Number(c.party?.pincode) || 0, toStateCode: Number(stateCode(c.party?.state)), actualToStateCode: Number(stateCode(c.party?.state)),
      transactionType: 1, totalValue: c.taxable, cgstValue: c.cgst, sgstValue: c.sgst, igstValue: c.igst, cessValue: 0,
      totInvValue: c.total, transMode: '1', transDistance: String(distance[v.id] || 0), vehicleNo: v.vehicleNo || '', vehicleType: 'R',
      itemList: c.lines.map((l, i) => ({
        itemNo: i + 1, productName: l.item.name, hsnCode: Number(l.item.hsn), quantity: l.netQty, qtyUnit: l.item.unit === 'KG' ? 'KGS' : l.item.unit,
        taxableAmount: l.taxable, cgstRate: c.inter ? 0 : l.rate / 2, sgstRate: c.inter ? 0 : l.rate / 2, igstRate: c.inter ? l.rate : 0, cessRate: 0,
      })),
    }],
  });

  return (
    <>
      <div className="page-head">
        <div><h1>E-way Bill</h1><p>Prepare e-way bill data from your sales invoices.</p></div>
      </div>
      <div className="alert alert-info">
        E-way bills are generated on the government portal (ewaybillgst.gov.in). Download the JSON file here and upload it there using
        <b> e-Way Bill → Generate Bulk</b>. Invoices above {money(LIMIT)} are marked as required.
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Invoice</th><th>Customer</th><th>To State</th><th>Vehicle</th><th className="r">Value</th><th>Status</th><th>Distance (km)</th><th></th></tr></thead>
            <tbody>
              {sales.map((x) => {
                const { v, c } = x;
                const need = c.total > LIMIT;
                return (
                  <tr key={v.id}>
                    <td>{fmtDate(v.date)}</td><td><b>{v.no}</b></td><td>{c.party?.name}</td><td>{c.party?.state}</td>
                    <td>{v.vehicleNo || <span className="hint">Not entered</span>}</td>
                    <td className="r">{money(c.total)}</td>
                    <td>{need ? <span className="badge badge-amber">Required</span> : <span className="badge">Not required</span>}</td>
                    <td><input type="number" min="0" className="num" style={{ width: 90 }} value={distance[v.id] || ''} onChange={(e) => setDistance({ ...distance, [v.id]: e.target.value })} /></td>
                    <td><button className="btn btn-sm btn-primary" onClick={() => downloadFile(`EWB-${v.no}.json`, JSON.stringify(buildJson(x), null, 2), 'application/json')}>⬇ JSON</button></td>
                  </tr>
                );
              })}
              {!sales.length && <tr><td colSpan={9} className="empty">No sales invoices yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="hint">Prototype: the JSON follows the portal's bulk-upload layout; it will be validated against the latest official schema in the final app.</p>
      </div>
    </>
  );
}
