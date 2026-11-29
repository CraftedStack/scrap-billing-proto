// Demo data so the client sees a working app on first open.
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export function seed() {
  return {
    settings: {
      businessName: 'Demo Scrap Traders',
      gstin: '27ABCDE1234F1Z5',
      state: 'Maharashtra',
      address: 'Plot 12, MIDC Industrial Area',
      city: 'Pune',
      pincode: '411019',
      phone: '98765 43210',
      defaultGstRate: 18,
      bank: 'State Bank of India · A/c 0000000000 · IFSC SBIN0000000',
    },
    items: [
      { id: 'i1', name: 'Iron Scrap (HMS)', hsn: '7204', unit: 'KG', gstRate: 18, purchaseRate: 32, saleRate: 36 },
      { id: 'i2', name: 'Copper Scrap', hsn: '7404', unit: 'KG', gstRate: 18, purchaseRate: 690, saleRate: 735 },
      { id: 'i3', name: 'Aluminium Scrap', hsn: '7602', unit: 'KG', gstRate: 18, purchaseRate: 155, saleRate: 172 },
      { id: 'i4', name: 'Brass Scrap', hsn: '7404', unit: 'KG', gstRate: 18, purchaseRate: 450, saleRate: 485 },
      { id: 'i5', name: 'Plastic Scrap (Mixed)', hsn: '3915', unit: 'KG', gstRate: 18, purchaseRate: 22, saleRate: 28 },
    ],
    parties: [
      { id: 'p1', name: 'Shree Steel Re-Rolling Mills', type: 'customer', gstin: '27AAACS1111K1Z2', state: 'Maharashtra', address: 'Chakan Industrial Area', city: 'Pune', pincode: '410501', phone: '98220 11111' },
      { id: 'p2', name: 'Gujarat Metal Recyclers', type: 'customer', gstin: '24AAAFG2222L1Z8', state: 'Gujarat', address: 'GIDC Vatva', city: 'Ahmedabad', pincode: '382445', phone: '98250 22222' },
      { id: 'p3', name: 'Ravi Kumar (Walk-in)', type: 'customer', gstin: '', state: 'Maharashtra', address: '', city: 'Pune', pincode: '', phone: '' },
      { id: 'p4', name: 'Patil Scrap Suppliers', type: 'supplier', gstin: '27AAKFP3333M1Z1', state: 'Maharashtra', address: 'Bhosari', city: 'Pune', pincode: '411026', phone: '98900 33333' },
      { id: 'p5', name: 'Karnataka Industrial Waste Co.', type: 'supplier', gstin: '29AABCK4444N1Z4', state: 'Karnataka', address: 'Peenya', city: 'Bengaluru', pincode: '560058', phone: '98450 44444' },
    ],
    vouchers: [
      { id: 'v1', kind: 'purchase', no: 'PUR-0001', billNo: 'PS/221', date: daysAgo(12), partyId: 'p4',
        lines: [{ itemId: 'i1', qty: 5200, deduction: 200, rate: 32, gstRate: 18 }, { itemId: 'i3', qty: 400, deduction: 0, rate: 155, gstRate: 18 }] },
      { id: 'v2', kind: 'purchase', no: 'PUR-0002', billNo: 'KIW-908', date: daysAgo(9), partyId: 'p5',
        lines: [{ itemId: 'i2', qty: 150, deduction: 0, rate: 690, gstRate: 18 }, { itemId: 'i4', qty: 220, deduction: 5, rate: 450, gstRate: 18 }] },
      { id: 'v3', kind: 'sale', no: 'INV-0001', date: daysAgo(7), partyId: 'p1', vehicleNo: 'MH12AB1234',
        lines: [{ itemId: 'i1', qty: 3500, deduction: 0, rate: 36, gstRate: 18 }] },
      { id: 'v4', kind: 'sale', no: 'INV-0002', date: daysAgo(4), partyId: 'p2', vehicleNo: 'GJ01CD5678',
        lines: [{ itemId: 'i2', qty: 100, deduction: 0, rate: 735, gstRate: 18 }, { itemId: 'i3', qty: 250, deduction: 0, rate: 172, gstRate: 18 }] },
      { id: 'v5', kind: 'sale', no: 'INV-0003', date: daysAgo(2), partyId: 'p3',
        lines: [{ itemId: 'i5', qty: 300, deduction: 0, rate: 28, gstRate: 18 }] },
      { id: 'v6', kind: 'credit', no: 'CN-0001', date: daysAgo(1), partyId: 'p2', refVoucherId: 'v4', reason: 'Quality difference – 10 kg copper returned', returnStock: true,
        lines: [{ itemId: 'i2', qty: 10, deduction: 0, rate: 735, gstRate: 18 }] },
    ],
    adjustments: [
      { id: 'a1', date: daysAgo(14), itemId: 'i5', type: 'in', qty: 800, reason: 'Opening stock' },
      { id: 'a2', date: daysAgo(3), itemId: 'i1', type: 'out', qty: 50, reason: 'Weighing loss' },
    ],
  };
}
