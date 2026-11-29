# Scrap Billing – Prototype

Clickable prototype of the offline billing and inventory app for a scrap business.
Built with React + Vite (Node.js is used for development and build only).

> Prototype only: data is saved in the browser (localStorage). The final desktop app
> will store data in a local SQLite file on the client's computer.

## Screens

- **Dashboard** – monthly sales, purchases, GST position, stock value, quick actions
- **Sales / Purchase / Credit Note** – GST bills with automatic CGST+SGST (same state) or IGST (other state), weight deductions, printable invoice / PDF
- **E-way Bill** – JSON file for bulk upload on the e-way bill portal
- **GST Reports** – GSTR-3B summary, GSTR-1 (B2B, B2C, credit notes), HSN summary, CSV export
- **Stock IN / OUT** – automatic stock from bills, manual IN/OUT, movement history
- **Parties, Items & HSN, Settings** – masters, business profile, backup/restore

## Run locally

```bash
npm install
npm run dev
```

## Publish to GitHub Pages

```bash
npm run deploy
```
