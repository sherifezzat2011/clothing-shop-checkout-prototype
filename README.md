# Clothing Shop full client demo

The GitHub Pages site runs the Clothing Shop Blazor client with a browser-only demonstration API. No production service, database, or credentials are used. Login and records are fictional. Changes are scoped to the browser tab session. Use **Reset demo** to restore the sample data.

- Admin login: `demoadmin`
- Cashier login: `democashier`
- Demo password and supervisor code: `DemoShop2026`

Open POS, start a shift, search for Avery, and scan `200000001001`. Add one unit and check out. Open Products to see the revised stock. Try barcode `200000001004` to demonstrate an out-of-stock rejection. Invoice Lookup has samples in Pending, Ready, and Delivered states.

## Demo features pending implementation in the main application

| Feature | Demo behavior | Implementation status |
| --- | --- | --- |
| Customer details and invoice history | The eye icon in Customers → Actions opens contact details, notes, invoices, product and service lines, and receipts. | Demo only. Pending implementation in the main application. |
| Sales report | Reports opens on Today. Choose an inclusive date range to list invoices and see invoice count, subtotal, GST, and total sales. It filters by invoice creation date in the device's time zone. | Demo only. Pending implementation in the main application. |
| Invoice payment methods | POS records Cash, Visa card, Master card, or Debit card per invoice. Reports combines the payment method and date filters and recalculates totals. | Demo only. Pending implementation in the main application. |
| Reports dashboard and estimates | Sales date and payment filters, all-time customer rankings, and sortable variant stock with alerts below 3 pieces. Estimated price saves a quote without deducting stock or adding to paid sales. | Demo only. Pending implementation in the main application. |
