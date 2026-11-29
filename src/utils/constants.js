export const STATES = [
  ['01', 'Jammu & Kashmir'], ['02', 'Himachal Pradesh'], ['03', 'Punjab'], ['04', 'Chandigarh'],
  ['05', 'Uttarakhand'], ['06', 'Haryana'], ['07', 'Delhi'], ['08', 'Rajasthan'],
  ['09', 'Uttar Pradesh'], ['10', 'Bihar'], ['11', 'Sikkim'], ['12', 'Arunachal Pradesh'],
  ['13', 'Nagaland'], ['14', 'Manipur'], ['15', 'Mizoram'], ['16', 'Tripura'],
  ['17', 'Meghalaya'], ['18', 'Assam'], ['19', 'West Bengal'], ['20', 'Jharkhand'],
  ['21', 'Odisha'], ['22', 'Chhattisgarh'], ['23', 'Madhya Pradesh'], ['24', 'Gujarat'],
  ['26', 'Dadra & Nagar Haveli and Daman & Diu'], ['27', 'Maharashtra'], ['29', 'Karnataka'],
  ['30', 'Goa'], ['31', 'Lakshadweep'], ['32', 'Kerala'], ['33', 'Tamil Nadu'],
  ['34', 'Puducherry'], ['35', 'Andaman & Nicobar Islands'], ['36', 'Telangana'],
  ['37', 'Andhra Pradesh'], ['38', 'Ladakh'],
].map(([code, name]) => ({ code, name }));

export const stateCode = (name) => STATES.find((s) => s.name === name)?.code || '';
export const stateFromGstin = (gstin) =>
  STATES.find((s) => s.code === (gstin || '').slice(0, 2))?.name || '';

export const UNITS = ['KG', 'QTL', 'TON', 'PCS', 'NOS'];
export const GST_RATES = [0, 5, 12, 18, 28];

export const KINDS = {
  sale: {
    title: 'Sales Invoice', plural: 'Sales', path: '/sales', prefix: 'INV',
    partyLabel: 'Customer', partyTypes: ['customer', 'both'], rateField: 'saleRate',
    printTitle: 'TAX INVOICE',
  },
  purchase: {
    title: 'Purchase Bill', plural: 'Purchases', path: '/purchases', prefix: 'PUR',
    partyLabel: 'Supplier', partyTypes: ['supplier', 'both'], rateField: 'purchaseRate',
    printTitle: 'PURCHASE BILL',
  },
  credit: {
    title: 'Credit Note', plural: 'Credit Notes', path: '/credit-notes', prefix: 'CN',
    partyLabel: 'Customer', partyTypes: ['customer', 'both'], rateField: 'saleRate',
    printTitle: 'CREDIT NOTE',
  },
};

export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
