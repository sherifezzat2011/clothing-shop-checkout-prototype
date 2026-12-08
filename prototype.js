"use strict";

const sampleProducts = [
  { name: "Oxford Shirt", color: "White", size: "M", barcode: "200000001001", price: 3995, stock: 5 },
  { name: "Oxford Shirt", color: "Navy", size: "L", barcode: "200000001002", price: 4495, stock: 2 },
  { name: "Linen Shirt", color: "Olive", size: "XL", barcode: "200000001004", price: 4995, stock: 0 }
];
const services = {
  hem: { name: "Standard hem", price: 1500 },
  sleeve: { name: "Sleeve shortening", price: 2500 }
};
const customerName = "Avery Morgan";
const samplePhone = "416-555-0101";
const $ = id => document.getElementById(id);
const currency = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const money = cents => currency.format(cents / 100);
const html = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

let catalog;
let cart;
let scannedBarcode;
let customerSelected;
let invoiceNumber;

function reset() {
  catalog = sampleProducts.map(product => ({ ...product }));
  cart = [];
  scannedBarcode = null;
  customerSelected = false;
  invoiceNumber = 0;
  for (const form of document.forms) form.reset();
  for (const id of ["scan-error", "checkout-message", "customer-result", "product-message"]) $(id).replaceChildren();
  $("shift-time").textContent = new Intl.DateTimeFormat("en-CA", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  const tomorrow = new Date(Date.now() + 86400000);
  $("ready").value = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  render();
}

function selectCustomer() {
  customerSelected = true;
  $("customer").value = customerName;
  $("customer-result").textContent = customerName + " · " + samplePhone;
  renderCart();
}

function scan(barcode) {
  const product = catalog.find(item => item.barcode === barcode);
  scannedBarcode = product?.barcode ?? null;
  $("barcode").value = barcode;
  $("scan-error").textContent = product ? "" : "Barcode not found.";
  renderScan();
}

function renderScan() {
  const product = catalog.find(item => item.barcode === scannedBarcode);
  $("scanned").hidden = !product;
  if (!product) return;
  $("scanned").innerHTML =
    '<div class="row gy-3 align-items-center"><div class="col-md-3 text-center text-muted">No Image</div>' +
    '<div class="col-md-6"><h4>' + html(product.name) + '</h4><p class="mb-2"><b>Barcode:</b> ' + html(product.barcode) +
    '</p><p class="mb-2"><b>Color:</b> ' + html(product.color) + ' <b class="ms-3">Size:</b> ' + html(product.size) +
    '</p><p class="mb-2"><b>Stock:</b> <span class="stock-value">' + product.stock + '</span></p><h5 class="text-success mb-0">' +
    money(product.price) + '</h5></div><div class="col-md-3"><label class="form-label" for="scan-qty">Quantity</label>' +
    '<input id="scan-qty" class="form-control mb-2" type="number" value="1" min="1" max="9999">' +
    '<button type="button" class="btn btn-success w-100 mb-2" data-action="add">Add to Cart</button>' +
    '<button type="button" class="btn btn-danger w-100" data-action="cancel">Cancel</button></div></div>';
}

function renderCart() {
  $("invoice-customer").textContent = customerSelected ? samplePhone : "Select a customer";
  $("cart-empty").hidden = cart.length > 0;
  $("cart-table").hidden = cart.length === 0;
  $("checkout").disabled = cart.length === 0;
  $("cart").innerHTML = cart.map((item, index) =>
    '<tr><td>' + html(item.name) + '</td><td>' + item.quantity + '</td><td>' + money(item.price) + '</td><td>' +
    money(item.quantity * item.price) + '</td><td><button type="button" class="btn btn-sm btn-danger" data-remove="' +
    index + '" aria-label="Remove ' + html(item.name) + '">×</button></td></tr>').join("");
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  $("subtotal").textContent = money(subtotal);
  $("tax").textContent = money(tax);
  $("total").textContent = money(subtotal + tax);
}

function renderInventory() {
  $("inventory").innerHTML = catalog.map(item =>
    '<tr><td>' + html(item.name) + '</td><td>' + html(item.color) + '</td><td>' + html(item.size) +
    '</td><td>' + html(item.barcode) + '</td><td class="' + (item.stock ? "stock-value" : "text-danger") + '">' +
    item.stock + '</td><td><button type="button" class="btn btn-outline-primary btn-sm" data-scan="' +
    html(item.barcode) + '">Scan in POS</button></td></tr>').join("");
}

function render() {
  renderCart();
  renderScan();
  renderInventory();
}

function showTab() {
  const current = location.hash === "#products" ? "products" : "pos";
  $("pos").hidden = current !== "pos";
  $("products").hidden = current !== "products";
  document.querySelectorAll("[data-tab]").forEach(link => {
    const selected = link.dataset.tab === current;
    link.parentElement.classList.toggle("active", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function checkoutMessage(message, variant) {
  const container = $("checkout-message");
  container.className = "alert alert-" + variant;
  container.textContent = message;
}

$("reset").addEventListener("click", () => {
  reset();
  location.hash = "pos";
});
$("sample-customer").addEventListener("click", selectCustomer);
$("customer").addEventListener("input", () => {
  const query = $("customer").value.trim().toLowerCase();
  if (query === customerName.toLowerCase() || query.replace(/[^0-9]/g, "") === "4165550101") {
    selectCustomer();
  } else {
    customerSelected = false;
    $("customer-result").textContent = "";
    renderCart();
  }
});
$("sample-barcode").addEventListener("click", () => scan(sampleProducts[0].barcode));
$("scan-form").addEventListener("submit", event => {
  event.preventDefault();
  scan($("barcode").value.trim());
});
$("scanned").addEventListener("click", event => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "cancel") {
    scannedBarcode = null;
    renderScan();
  }
  if (action === "add" && $("scan-qty").reportValidity()) {
    const product = catalog.find(item => item.barcode === scannedBarcode);
    cart.push({ ...product, quantity: $("scan-qty").valueAsNumber });
    $("checkout-message").replaceChildren();
    renderCart();
  }
});
$("service-form").addEventListener("submit", event => {
  event.preventDefault();
  cart.push({ ...services[$("service").value], quantity: $("service-qty").valueAsNumber });
  $("checkout-message").replaceChildren();
  renderCart();
});
$("cart").addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  cart.splice(Number(button.dataset.remove), 1);
  $("checkout-message").replaceChildren();
  renderCart();
});
$("product-form").addEventListener("submit", event => {
  event.preventDefault();
  const barcode = $("product-barcode").value.trim();
  const fields = ["product-name", "color", "size"].map(id => $(id).value.trim());
  if (fields.some(value => !value) || catalog.some(item => item.barcode === barcode)) {
    $("product-message").textContent = "Enter a product name, color, and size and use a unique barcode.";
    return;
  }
  const [name, color, size] = fields;
  catalog.push({ name, color, size, barcode, price: Math.round($("price").valueAsNumber * 100), stock: $("stock").valueAsNumber });
  $("product-message").textContent = name + " added. Select Scan in POS to test a sale.";
  event.target.reset();
  renderInventory();
});
$("inventory").addEventListener("click", event => {
  const button = event.target.closest("[data-scan]");
  if (!button) return;
  location.hash = "pos";
  scan(button.dataset.scan);
});
$("checkout-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!customerSelected) {
    checkoutMessage("Select the demo customer before checking out.", "danger");
    return;
  }
  if (!cart.length) return;
  if (new Date($("ready").value) <= new Date()) {
    checkoutMessage("Choose a future ready date and time.", "danger");
    return;
  }
  const quantities = new Map();
  for (const item of cart) {
    if (item.barcode) quantities.set(item.barcode, (quantities.get(item.barcode) ?? 0) + item.quantity);
  }
  const adjustments = catalog.filter(product => quantities.has(product.barcode));
  const unavailable = adjustments.find(product => product.stock < quantities.get(product.barcode));
  if (unavailable) {
    checkoutMessage(unavailable.name + " (" + unavailable.color + ", " + unavailable.size + ") has " + unavailable.stock +
      " in stock. Requested: " + quantities.get(unavailable.barcode) + ". No invoice was created. Stock is unchanged.", "danger");
    return;
  }
  const changes = adjustments.map(product => {
    const before = product.stock;
    product.stock -= quantities.get(product.barcode);
    return product.name + " (" + product.color + ", " + product.size + "): " + before + " to " + product.stock;
  });
  invoiceNumber += 1;
  checkoutMessage("Demo invoice " + String(invoiceNumber).padStart(3, "0") + " saved. " +
    (changes.length ? changes.join("; ") + " in stock." : "Product stock is unchanged for a service-only invoice."), "success");
  cart = [];
  render();
});

window.addEventListener("hashchange", showTab);
reset();
showTab();
