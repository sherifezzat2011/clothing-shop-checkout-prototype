"use strict";

(() => {
  const prefix = "clothing-shop-full-demo-v1";
  const apiRoot = new URL("__demo__/api/", document.baseURI);
  const nativeFetch = window.fetch.bind(window);
  const uid = () => crypto.randomUUID();
  const iso = (offset = 0) => new Date(Date.now() + offset).toISOString();
  const day = 86400000;
  const adminId = "de000000-0000-4001-8000-000000000001";
  const cashierId = "de000000-0000-4001-8000-000000000002";
  const roles = [{ id: 1, name: "Admin" }, { id: 2, name: "Cashier" }];
  const authCode = "DemoShop2026";
  const escapeToken = value => btoa(JSON.stringify(value)).replace(/=+$/, "");
  const json = (value, status = 200) => new Response(JSON.stringify(value), {
    status, headers: { "Content-Type": "application/json" }
  });
  const ok = (data = null) => json({ success: true, data });
  const fail = (message, status = 400) => json({ success: false, message }, status);
  const missing = label => fail(label + " not found", 404);
  const formatPhone = phone => {
    const digits = String(phone ?? "").replace(/[^0-9]/g, "");
    return digits.length === 10 ? "+1" + digits : "+" + digits;
  };
  const nextBarcode = () => String(++data.barcodeSequence);
  const find = (list, id) => list.find(record => record.id === id);
  const remove = (list, id) => list.splice(list.findIndex(record => record.id === id), 1);
  const search = (value, query) => String(value ?? "").toLowerCase().includes(query.toLowerCase());

  function seed() {
    const categories = ["Shirts", "Trousers", "Alterations"].map(name => ({
      id: uid(), name, description: "Sample " + name.toLowerCase(), isActive: true, imageUrl: null
    }));
    const products = [
      ["Oxford Shirt", 39.95, 0, [["White", "M", 5, "200000001001"], ["Navy", "L", 2, "200000001002"]]],
      ["Linen Shirt", 49.95, 0, [["Olive", "XL", 0, "200000001004"]]],
      ["Slim Chinos", 59.95, 1, [["Khaki", "32", 8, "200000001005"]]]
    ].map(([name, basePrice, categoryIndex, variants]) => ({
      id: uid(), name, basePrice, categoryId: categories[categoryIndex].id, isActive: true,
      description: "Fictional demo item", imageUrl: null, countryOfOrigin: "Canada",
      variants: variants.map(([color, size, quantity, barcode]) => ({
        id: uid(), color, size, quantity, barcode, priceOverride: null
      }))
    }));
    const customers = ["Avery Morgan", "Jordan Ellis", "Casey Brooks", "Jamie Patel"].map((name, index) => ({
      id: uid(), name, phone: "+1416555010" + (index + 1), email: name.toLowerCase().replace(" ", ".") + "@example.com",
      address: (101 + index) + " Demo Lane, Toronto", notes: "Fictional customer", isActive: true, createdAtUtc: iso()
    }));
    const services = [
      ["Hemming", [["Standard hem", 15], ["Blind hem", 22]]],
      ["Alterations", [["Sleeve shortening", 25], ["Waist adjustment", 28]]],
      ["Repairs", [["Zipper replacement", 30], ["Button replacement", 6]]]
    ].map(([name, options]) => {
      const id = uid();
      return {
        id, name, isActive: true, createdAtUtc: iso(),
        details: options.map(([name, price]) => ({ id: uid(), serviceId: id, name, price, isActive: true, createdAtUtc: iso() }))
      };
    });
    const invoices = ["Pending", "Ready", "Delivered"].map((status, index) => {
      const number = "INV-DEMO-00" + (index + 1);
      return {
        id: uid(), invoiceNumber: number, barcode: number, brandName: "Magdy Tailor Shop",
        customerId: customers[index].id, customerName: customers[index].name,
        createdAtUtc: index === 0 ? iso() : iso(-index * day), expectedReadyAtUtc: iso((1 - index) * day),
        totalAmount: 15, paymentMethod: index === 1 ? "Visa" : "Cash", status, isDelivered: status === "Delivered",
        deliveredAtUtc: status === "Delivered" ? iso(-day) : null,
        items: [{ name: "Standard hem", type: "Service", barcode: "", unitPrice: 15, quantity: 1, totalPrice: 15 }]
      };
    });
    invoices.push({
      id: uid(), invoiceNumber: "INV-DEMO-004", barcode: "INV-DEMO-004", brandName: "Mark & Matt",
      customerId: customers[0].id, customerName: customers[0].name,
      createdAtUtc: iso(-5 * day), expectedReadyAtUtc: iso(-3 * day),
      status: "Delivered", isDelivered: true, deliveredAtUtc: iso(-2 * day), totalAmount: 64.95, paymentMethod: "Visa",
      items: [
        { name: "Oxford Shirt (White - M)", type: "Product", barcode: products[0].variants[0].barcode, unitPrice: 39.95, quantity: 1, totalPrice: 39.95 },
        { name: "Sleeve shortening", type: "Service", barcode: "", unitPrice: 25, quantity: 1, totalPrice: 25 }
      ]
    });
    const users = [
      { id: adminId, username: "demoadmin", role: "Admin" },
      { id: cashierId, username: "democashier", role: "Cashier" }
    ];
    const shifts = [{
      id: uid(), userId: cashierId, employeeName: "democashier",
      startTimeUtc: iso(-day), endTimeUtc: iso(-day + 14400000), durationMinutes: 240
    }];
    return { categories, products, customers, services, invoices, users, shifts, sequence: 5, barcodeSequence: 200000001020 };
  }

  let data = JSON.parse(sessionStorage.getItem(prefix) || "null") || seed();
  // Add ranking examples once per demo session, including sessions from older builds.
  if (!data.customerRankingExamplesAdded) {
    const examples = [
      ["Jordan Ellis", "4165550102", [10, 10, 10, 10], "Button and seam repair"],
      ["Casey Brooks", "4165550103", [250], "Suit fitting and alterations"]
    ];
    for (const [name, phoneSuffix, amounts, service] of examples) {
      const customer = data.customers.find(row => row.phone.endsWith(phoneSuffix) && row.name === name);
      if (!customer) continue;
      amounts.forEach((amount, index) => {
        const number = "INV-RANK-" + phoneSuffix.slice(-2) + "-" + (index + 1);
        data.invoices.push({
          id: uid(), invoiceNumber: number, barcode: number, customerId: customer.id,
          customerName: customer.name, brandName: "Magdy Tailor Shop", paymentMethod: "Cash",
          createdAtUtc: iso(-(index + 10) * day), expectedReadyAtUtc: iso(-(index + 8) * day),
          deliveredAtUtc: iso(-(index + 7) * day), status: "Delivered", isDelivered: true,
          totalAmount: amount,
          items: [{ name: service, type: "Service", barcode: "", unitPrice: amount, quantity: 1, totalPrice: amount }]
        });
      });
    }
    data.customerRankingExamplesAdded = true;
  }
  function save() { sessionStorage.setItem(prefix, JSON.stringify(data)); }
  save();

  function tokens(user) {
    const payload = escapeToken({
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": user.username,
      role: user.role, uid: user.id, exp: Math.floor(Date.now() / 1000) + 86400
    });
    return json({
      username: user.username, roles: [user.role],
      accessToken: escapeToken({ alg: "none", typ: "JWT" }) + "." + payload + ".demo",
      refreshToken: "demo-" + user.id
    });
  }

  async function demoHash(value) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value || ""));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function decorateProduct(product, variants = product.variants) {
    return {
      ...product,
      categoryName: find(data.categories, product.categoryId)?.name ?? "",
      barcode: variants[0]?.barcode ?? "",
      totalStock: variants.reduce((sum, variant) => sum + variant.quantity, 0),
      variants: variants.map(variant => ({ ...variant, finalPrice: variant.priceOverride ?? product.basePrice }))
    };
  }

  function mergeVariants(values, previous = []) {
    const available = values?.length ? values : [{ color: "Default", size: "One size", quantity: 0 }];
    if (available.some(value => !Number.isInteger(value.quantity) || value.quantity < 0)) return null;
    return available.map(variant => {
      const old = previous.find(item => item.id === variant.id);
      return { ...variant, id: old?.id || uid(), barcode: old?.barcode || nextBarcode() };
    });
  }

  async function formImage(form) {
    const file = form.get("Image") || form.get("image");
    if (!(file instanceof File) || !file.size || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return null;
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.75);
    } finally { bitmap.close(); }
  }

  function createInvoice(body) {
    const customer = find(data.customers, body.customerId);
    if (!customer || !body.items?.length || !(Date.parse(body.expectedReadyAtUtc) > Date.now())) {
      return fail("Select a customer, add items, and choose a future ready date.");
    }
    if (!["Cash", "Visa", "Master card", "Debit card", "Estimated price"].includes(body.paymentMethod)) {
      return fail("Choose a payment method before checkout.");
    }
    const request = new Map();
    for (const item of body.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) return fail("Quantity must be greater than zero.");
      if (item.type === "Product") {
        request.set(item.productVariantId, (request.get(item.productVariantId) || 0) + item.quantity);
      }
    }
    const stockChanges = [];
    for (const [variantId, quantity] of body.paymentMethod === "Estimated price" ? [] : request) {
      const product = data.products.find(item => item.variants.some(variant => variant.id === variantId));
      const variant = product?.variants.find(item => item.id === variantId);
      if (!product?.isActive || !variant || variant.quantity < quantity) {
        return fail(product && variant
          ? product.name + " (" + variant.color + ", " + variant.size + ") has " + variant.quantity +
            " in stock. Requested: " + quantity + ". No stock was deducted."
          : "The selected product variant is unavailable.");
      }
      stockChanges.push({
        variant, name: product.name, color: variant.color, size: variant.size,
        sold: quantity, before: variant.quantity, remaining: variant.quantity - quantity
      });
    }
    const items = body.items.map(item => ({ ...item, barcode: item.barcode || "", totalPrice: item.unitPrice * item.quantity }));
    const number = "INV-DEMO-" + String(data.sequence++).padStart(3, "0");
    const row = {
      id: uid(), invoiceNumber: number, barcode: number,
      customerId: customer.id, customerName: customer.name, createdAtUtc: iso(),
      expectedReadyAtUtc: body.expectedReadyAtUtc, brandName: body.brandName, paymentMethod: body.paymentMethod, items,
      totalAmount: items.reduce((sum, item) => sum + item.totalPrice, 0),
      status: "Pending", isDelivered: false, deliveredAtUtc: null
    };
    for (const change of stockChanges) change.variant.quantity = change.remaining;
    data.invoices.unshift(row);
    save();
    return ok({
      invoiceId: row.id, invoiceNumber: row.invoiceNumber,
      stockChanges: stockChanges.map(({ name, color, size, sold, before, remaining }) =>
        ({ name, color, size, sold, before, remaining }))
    });
  }

  async function handle(url, request) {
    const [area, id, action, rest] = url.pathname.slice(apiRoot.pathname.length).split("/").map(decodeURIComponent);
    const method = request.method;
    const isJson = request.headers.get("Content-Type")?.includes("application/json");
    const body = isJson ? await request.json() : {};
    if (area === "auth") {
      if (id === "login") {
        const user = data.users.find(record => record.username === body.username);
        const valid = user && (user.passwordHash
          ? user.passwordHash === await demoHash(body.password) : body.password === authCode);
        return valid ? tokens(user) : fail("Incorrect demo username or password.", 401);
      }
      const user = find(data.users, String(body.refreshToken || "").replace(/^demo-/, ""));
      return user ? tokens(user) : fail("Demo session expired.", 401);
    }
    if (area === "reports" && method === "GET") {
      if (id === "stock") {
        return json(data.products.flatMap(product => product.variants.map(variant => ({ ...variant, name: product.name }))));
      }
      if (id === "customers") {
        const purchases = new Map();
        for (const invoice of data.invoices) {
          if (invoice.paymentMethod === "Estimated price") continue;
          const totals = purchases.get(invoice.customerId) || { orders: 0, cents: 0 };
          const subtotal = Math.round(invoice.totalAmount * 100);
          const gst = subtotal / 20;
          const tax = subtotal % 20 === 10 ? 2 * Math.round(gst / 2) : Math.round(gst);
          totals.orders++;
          totals.cents += subtotal + tax;
          purchases.set(invoice.customerId, totals);
        }
        return json(data.customers.map(customer => ({
          id: customer.id, name: customer.name || "Unnamed customer", phone: customer.phone,
          orders: purchases.get(customer.id)?.orders ?? 0, total: (purchases.get(customer.id)?.cents ?? 0) / 100
        })));
      }
    }
    if (area === "roles") return json(roles);
    if (area === "users") {
      if (method === "GET") return ok(data.users.map(({ id, username }) => ({ id, username })));
      if (id === "create") {
        if (!roles.some(role => role.name === body.role) || body.superAdminPassword !== authCode || !body.username) {
          return fail("Use a demo role and the demo supervisor code.");
        }
        if (data.users.some(row => row.username === body.username)) return fail("Username already exists.");
        const row = { id: uid(), username: body.username, role: body.role, passwordHash: await demoHash(body.password) };
        data.users.push(row); save(); return ok(row.id);
      }
      if (id === "change-password") {
        const user = data.users.find(row => row.username === body.userName);
        if (!user) return missing("User");
        user.passwordHash = await demoHash(body.newPassword);
        save(); return ok();
      }
    }
    if (area === "shifts") {
      const active = userId => data.shifts.find(shift => shift.userId === userId && !shift.endTimeUtc);
      if (method === "GET") return ok(id === "current" ? active(action) ?? null : data.shifts);
      if (id === "start" || (id === "admin" && action === "start")) {
        const employee = find(data.users, body.userId);
        if (!employee || active(body.userId)) return fail("The employee is unavailable or already on shift.");
        const row = { id: uid(), userId: employee.id, employeeName: employee.username, startTimeUtc: iso() };
        data.shifts.unshift(row); save(); return ok(row.id);
      }
      const row = id === "end" ? active(body.userId) : find(data.shifts, body.shiftId || rest);
      if (!row || row.endTimeUtc) return missing("Open shift");
      const start = Date.parse(row.startTimeUtc);
      const minutes = body.durationMinutes || Math.max(1, Math.floor((Date.now() - start) / 60000));
      row.durationMinutes = minutes;
      row.endTimeUtc = new Date(start + minutes * 60000).toISOString();
      save(); return ok();
    }
    if (area === "categories") {
      const row = find(data.categories, id);
      if (method === "GET") return id && id !== "lookup" ? (row ? ok(row) : missing("Category")) : ok(data.categories);
      if (method === "DELETE") {
        if (!row) return missing("Category");
        if (data.products.some(product => product.categoryId === id)) return fail("This category still contains products.");
        remove(data.categories, id); save(); return ok();
      }
      const form = await request.formData();
      const imageUrl = await formImage(form);
      const change = {
        name: String(form.get("Name") || "").trim(), description: form.get("Description"),
        internalComment: form.get("InternalComment") ?? row?.internalComment ?? null,
        imageUrl: imageUrl || row?.imageUrl || null, isActive: form.get("IsActive") !== "False"
      };
      if (!change.name) return fail("Enter a category name.");
      if (method === "PUT" && !row) return missing("Category");
      const category = row ? Object.assign(row, change) : { ...change, id: uid() };
      if (!row) data.categories.push(category);
      save(); return ok(category.id);
    }
    if (area === "products") {
      if (id === "barcode") {
        const product = data.products.find(row => row.variants.some(variant => variant.barcode === action));
        return product ? ok(decorateProduct(product, product.variants.filter(variant => variant.barcode === action))) : missing("Barcode");
      }
      const row = find(data.products, id);
      if (method === "GET") return id ? (row ? ok(decorateProduct(row)) : missing("Product")) : ok(data.products.map(row => decorateProduct(row)));
      if (method === "POST" && action === "image") {
        if (!row) return missing("Product");
        row.imageUrl = await formImage(await request.formData());
        save(); return ok();
      }
      if (method === "DELETE") {
        if (!row) return missing("Product");
        remove(data.products, id); save(); return ok();
      }
      if (method === "PUT" && !row) return missing("Product");
      if (!body.name || !find(data.categories, body.categoryId)) return fail("Enter a name and select a category.");
      const variants = mergeVariants(body.variants, row?.variants);
      if (!variants) return fail("Stock must be a nonnegative whole number.");
      const product = { ...row, ...body, id: row?.id || uid(), isActive: body.isActive ?? true, variants };
      if (row) Object.assign(row, product);
      else data.products.push(product);
      save(); return ok(product.id);
    }
    if (area === "customers") {
      if (method === "GET") {
        if (action === "history") {
          const customer = find(data.customers, id);
          if (!customer) return missing("Customer");
          const invoices = data.invoices.filter(invoice => invoice.customerId === customer.id)
            .sort((first, second) => Date.parse(second.createdAtUtc) - Date.parse(first.createdAtUtc));
          return ok({ customer, invoices });
        }
        if (id === "phone") {
          const row = data.customers.find(customer => customer.phone === formatPhone(action));
          return row ? ok(row) : missing("Customer");
        }
        if (id === "search") {
          const term = url.searchParams.get("term") || "";
          const digits = term.replace(/[^0-9]/g, "");
          return ok(data.customers.filter(row => search(row.name, term) || (digits && search(row.phone, digits))));
        }
        return ok(data.customers);
      }
      const row = find(data.customers, id);
      if (method === "DELETE") {
        if (!row) return missing("Customer");
        remove(data.customers, id); save(); return ok(true);
      }
      const phone = formatPhone(body.phone);
      if (phone.length !== 12 || data.customers.some(customer => customer.phone === phone && customer.id !== id)) {
        return fail("Use a unique Canadian-format sample phone number.");
      }
      if (method === "PUT" && !row) return missing("Customer");
      const change = { ...body, phone };
      if (row) Object.assign(row, change);
      else data.customers.push({ ...change, id: uid(), isActive: true, createdAtUtc: iso() });
      save(); return ok(row ? true : data.customers.at(-1).id);
    }
    if (area === "services") {
      const row = find(data.services, id);
      if (method === "GET") return id ? (row ? ok(row) : missing("Service")) : ok(data.services);
      if (method === "DELETE") {
        if (!row) return missing("Service");
        remove(data.services, id); save(); return ok();
      }
      if (method === "PUT" && !row) return missing("Service");
      const serviceId = row?.id || uid();
      const details = (body.details || []).map(detail => ({
        ...detail, id: find(row?.details || [], detail.id)?.id || uid(), serviceId, createdAtUtc: iso()
      }));
      const change = { ...body, id: serviceId, details, createdAtUtc: row?.createdAtUtc || iso() };
      if (row) Object.assign(row, change);
      else data.services.push(change);
      save(); return ok(serviceId);
    }
    if (area === "invoices") {
      if (method === "POST") return createInvoice(body);
      if (method === "GET" && !id) {
        const status = url.searchParams.get("status");
        return json(status && status !== "All" ? data.invoices.filter(row => row.status === status) : data.invoices);
      }
      const row = id === "by-barcode" ? data.invoices.find(invoice => invoice.barcode === action) : find(data.invoices, id);
      if (!row) return missing("Invoice");
      if (method === "GET") return json(row);
      if (method === "DELETE") remove(data.invoices, row.id);
      else if (action === "ready") row.status = "Ready";
      else if (action === "deliver") {
        row.status = "Delivered"; row.isDelivered = true; row.deliveredAtUtc = iso();
      }
      save(); return ok();
    }
    return missing("Demo operation");
  }

  window.fetch = (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    if (url.origin !== apiRoot.origin || !url.pathname.startsWith(apiRoot.pathname)) return nativeFetch(input, options);
    const request = new Request(input instanceof Request ? input : url, options);
    return handle(url, request).catch(error => {
      console.error("Demo request failed", error);
      return fail("Demo request failed. Check the fields or reset the demo.", 500);
    });
  };

  window.resetClothingDemo = () => {
    sessionStorage.removeItem(prefix);
    for (const key of ["checkout-demo-access", "checkout-demo-refresh"]) localStorage.removeItem(key);
    location.assign(document.baseURI);
  };
})();
