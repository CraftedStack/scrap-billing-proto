import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../data/store';
import { calcVoucher, fmtDate, money, num, stockSummary, today } from '../utils/gst';
import { KINDS } from '../utils/constants';

export default function Dashboard() {
  const { db } = useStore();
  const nav = useNavigate();
  const month = today().slice(0, 7);
  const inMonth = db.vouchers.filter((v) => v.date.startsWith(month)).map((v) => ({ v, c: calcVoucher(v, db) }));
  const sum = (kind, f) => inMonth.filter((x) => x.v.kind === kind).reduce((s, x) => s + x.c[f], 0);

  const sales = sum('sale', 'total');
  const purchases = sum('purchase', 'total');
  const outputTax = sum('sale', 'tax') - sum('credit', 'tax');
  const itc = sum('purchase', 'tax');
  const stock = stockSummary(db);
  const stockValue = stock.reduce((s, r) => s + r.value, 0);
  const recent = [...db.vouchers].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const monthName = new Date(month + '-01').toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>{db.settings.businessName} · {monthName}</p>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card"><div className="stat-label">Sales this month</div><div className="stat-value">{money(sales)}</div><div className="stat-sub">{inMonth.filter((x) => x.v.kind === 'sale').length} invoices</div></div>
        <div className="card"><div className="stat-label">Purchases this month</div><div className="stat-value">{money(purchases)}</div><div className="stat-sub">{inMonth.filter((x) => x.v.kind === 'purchase').length} bills</div></div>
        {outputTax >= itc
          ? <div className="card"><div className="stat-label">Estimated GST payable</div><div className="stat-value">{money(outputTax - itc)}</div><div className="stat-sub">Output {money(outputTax)} − ITC {money(itc)}</div></div>
          : <div className="card"><div className="stat-label">ITC balance (carry forward)</div><div className="stat-value">{money(itc - outputTax)}</div><div className="stat-sub">No GST payable · Output {money(outputTax)}, ITC {money(itc)}</div></div>}
        <div className="card"><div className="stat-label">Stock value (at cost)</div><div className="stat-value">{money(stockValue)}</div><div className="stat-sub">{stock.filter((s) => s.balance > 0).length} items in stock</div></div>
      </div>

      <div className="card">
        <h2>Quick actions</h2>
        <div className="quick">
          <button className="btn btn-primary btn-lg" onClick={() => nav('/sales/new')}>🧾 New Sale</button>
          <button className="btn btn-lg" onClick={() => nav('/purchases/new')}>📥 New Purchase</button>
          <button className="btn btn-lg" onClick={() => nav('/credit-notes/new')}>↩️ Credit Note</button>
          <button className="btn btn-lg" onClick={() => nav('/stock?add=in')}>📦 Stock IN</button>
          <button className="btn btn-lg" onClick={() => nav('/stock?add=out')}>📤 Stock OUT</button>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Recent entries</h2>
          <table>
            <thead><tr><th>Date</th><th>No.</th><th>Type</th><th>Party</th><th className="r">Amount</th></tr></thead>
            <tbody>
              {recent.map((v) => {
                const c = calcVoucher(v, db);
                return (
                  <tr key={v.id} className="clickable" onClick={() => nav(`/voucher/${v.id}`)}>
                    <td>{fmtDate(v.date)}</td><td>{v.no}</td>
                    <td><span className={`badge ${v.kind === 'sale' ? 'badge-green' : v.kind === 'purchase' ? 'badge-blue' : 'badge-amber'}`}>{KINDS[v.kind].title}</span></td>
                    <td>{c.party?.name}</td><td className="r">{money(c.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Current stock <Link to="/stock" style={{ fontSize: 13, fontWeight: 400, marginLeft: 8 }}>View all →</Link></h2>
          <table>
            <thead><tr><th>Item</th><th className="r">Balance</th></tr></thead>
            <tbody>
              {stock.map((s) => (
                <tr key={s.item.id}>
                  <td>{s.item.name}</td>
                  <td className="r">{s.balance < 0 ? <span className="badge badge-red">{num(s.balance)} {s.item.unit}</span> : `${num(s.balance)} ${s.item.unit}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
