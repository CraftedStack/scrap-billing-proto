import { NavLink, Route, Routes } from 'react-router-dom';
import { useStore } from './data/store';
import Dashboard from './pages/Dashboard';
import VoucherList from './pages/VoucherList';
import VoucherForm from './pages/VoucherForm';
import VoucherView from './pages/VoucherView';
import Stock from './pages/Stock';
import GstReports from './pages/GstReports';
import EwayBill from './pages/EwayBill';
import Parties from './pages/Parties';
import Items from './pages/Items';
import Settings from './pages/Settings';

const NAV = [
  { group: '', links: [['/', 'Dashboard', '🏠']] },
  { group: 'Billing', links: [['/sales', 'Sales', '🧾'], ['/purchases', 'Purchase', '📥'], ['/credit-notes', 'Credit Note', '↩️'], ['/eway', 'E-way Bill', '🚚'], ['/gst', 'GST Reports', '📊']] },
  { group: 'Inventory', links: [['/stock', 'Stock IN / OUT', '📦']] },
  { group: 'Masters', links: [['/parties', 'Parties', '👥'], ['/items', 'Items & HSN', '🏷️'], ['/settings', 'Settings', '⚙️']] },
];

export default function App() {
  const { db } = useStore();
  return (
    <div className="layout">
      <aside className="sidebar no-print">
        <div className="brand">
          <div className="brand-logo">SB</div>
          <div>
            <div className="brand-name">Scrap Billing</div>
            <div className="brand-sub">{db.settings.businessName}</div>
          </div>
        </div>
        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="nav-group">
              {g.group && <div className="nav-title">{g.group}</div>}
              {g.links.map(([to, label, icon]) => (
                <NavLink key={to} to={to} end={to === '/'} className="nav-link">
                  <span className="nav-icon">{icon}</span>{label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="proto-note">Prototype · demo data is saved only in this browser</div>
      </aside>
      <main className="content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/sales" element={<VoucherList kind="sale" />} />
          <Route path="/sales/new" element={<VoucherForm kind="sale" />} />
          <Route path="/purchases" element={<VoucherList kind="purchase" />} />
          <Route path="/purchases/new" element={<VoucherForm kind="purchase" />} />
          <Route path="/credit-notes" element={<VoucherList kind="credit" />} />
          <Route path="/credit-notes/new" element={<VoucherForm kind="credit" />} />
          <Route path="/voucher/:id" element={<VoucherView />} />
          <Route path="/voucher/:id/edit" element={<VoucherForm />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/gst" element={<GstReports />} />
          <Route path="/eway" element={<EwayBill />} />
          <Route path="/parties" element={<Parties />} />
          <Route path="/items" element={<Items />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}
