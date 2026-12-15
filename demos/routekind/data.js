/* Datos ficticios iniciales de la demo RouteKind.
   Estructuras basadas en las vistas del backend original (books_routes.py / operations_routes.py):
   pedido {id, client, customerId, ruc, date, status, total, purchaseOrderNumber, warehouseId, lines}
   factura {id, number, client, date, dueDate, status, total, balance}
   visita/viaje {id, customerId, client, responsibleUserId, date, time, address, status, notes, x, y, orderId, checkDate}
   Las coordenadas x/y son de un plano esquemático (no geográfico). */
window.RK_SEED = function () {
  const pad = (n, l) => String(n).padStart(l, '0');
  const day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  const customers = [
    ['Almacén La Esquina (demo)', 'Ciudad Demo'], ['Distribuidora Norte (demo)', 'Villa Ejemplo'], ['Ferretería El Puente (demo)', 'Ciudad Demo'],
    ['Supermercado Sur (demo)', 'Puerto Ficticio'], ['Kiosco Plaza (demo)', 'Ciudad Demo'], ['Farmacia Central (demo)', 'Villa Ejemplo'],
    ['Minimarket Lago (demo)', 'San Prueba'], ['Panadería Aurora (demo)', 'Ciudad Demo'], ['Despensa Don Ejemplo (demo)', 'San Prueba'],
    ['Comercial Las Palmas (demo)', 'Puerto Ficticio'], ['Librería Saber (demo)', 'Ciudad Demo'], ['Autoservicio Ruta 1 (demo)', 'Villa Ejemplo']
  ].map(([name, city], i) => ({
    id: 'C' + pad(i + 1, 3), name, ruc: i % 5 === 3 ? '' : `8000${pad(i + 1, 4)}-${(i * 7) % 10}`,
    phone: `0900 100 ${pad(i + 1, 3)}`, email: `contacto${i + 1}@ejemplo.test`, city,
    status: i === 10 ? 'Inactivo' : 'Activo', lastPurchase: day(-((i * 3) % 20) - 1),
    x: [180, 300, 420, 610, 250, 760, 860, 520, 700, 900, 360, 640][i], y: [140, 90, 260, 380, 420, 120, 300, 200, 470, 160, 330, 290][i]
  }));

  const products = [
    ['Arroz tipo 1 · 1 kg', 'Almacén', 8500, 320], ['Aceite de girasol · 900 ml', 'Almacén', 14500, 140], ['Azúcar blanca · 1 kg', 'Almacén', 7200, 410],
    ['Yerba mate · 500 g', 'Almacén', 16800, 95], ['Agua mineral · 2 L', 'Bebidas', 6500, 600], ['Gaseosa cola · 1,5 L', 'Bebidas', 11000, 260],
    ['Jugo en caja · 1 L', 'Bebidas', 9800, 0], ['Detergente · 750 ml', 'Limpieza', 12500, 180], ['Lavandina · 1 L', 'Limpieza', 6900, 210],
    ['Papel higiénico · 4 u', 'Limpieza', 15500, 75], ['Galletitas surtidas · 400 g', 'Snacks', 10500, 130], ['Fideos tallarín · 500 g', 'Almacén', 6200, 350]
  ].map(([name, category, price, stock], i) => ({ id: 'P' + pad(i + 1, 3), name, code: 'SKU-' + pad(i + 1, 3), category, price, stock, description: '' }));

  const warehouses = [
    { id: 'W1', name: 'Depósito Central', location: 'Ciudad Demo', address: 'Av. Ficticia 1000' },
    { id: 'W2', name: 'Depósito Norte', location: 'Villa Ejemplo', address: 'Ruta Demo km 12' }
  ];

  const users = [
    { id: 'U1', name: 'Administrador', username: 'admin', email: 'admin@ejemplo.test', type: 'Panel', role: 'admin', warehouseId: 'W1', status: 'Activo', lastAccess: day(0) + ' 08:12' },
    { id: 'U2', name: 'Supervisor Demo', username: 'supervisor', email: 'supervisor@ejemplo.test', type: 'Panel', role: 'supervisor', warehouseId: 'W1', status: 'Activo', lastAccess: day(-1) + ' 17:40' },
    { id: 'U3', name: 'Vendedor Uno', username: 'vendedor1', email: 'vendedor1@ejemplo.test', type: 'Panel', role: 'vendedor', warehouseId: 'W2', status: 'Activo', lastAccess: day(-2) + ' 10:05' },
    { id: 'U4', name: 'Marcos Chofer (demo)', username: 'chofer.a', email: '', type: 'Móvil', role: 'mobile', warehouseId: 'W1', status: 'Activo', lastAccess: day(0) + ' 07:55' },
    { id: 'U5', name: 'Teresa Chofer (demo)', username: 'chofer.b', email: '', type: 'Móvil', role: 'mobile', warehouseId: 'W1', status: 'Activo', lastAccess: day(-2) + ' 16:20' },
    { id: 'U6', name: 'Lucas Chofer (demo)', username: 'chofer.c', email: '', type: 'Móvil', role: 'mobile', warehouseId: 'W2', status: 'Activo', lastAccess: day(-5) + ' 09:00' }
  ];
  // Dispositivos (RK_DEVICES): última posición reportada por chofer
  const devices = [
    { userId: 'U4', x: 330, y: 160, lastSeenMin: 3 },
    { userId: 'U5', x: 560, y: 330, lastSeenMin: 60 * 26 },
    { userId: 'U6', x: 760, y: 220, lastSeenMin: 60 * 24 * 4 }
  ];

  const line = (pid, q) => { const p = products.find((x) => x.id === pid); return { productId: pid, qty: q, price: p.price }; };
  const orderDefs = [
    [0, -14, 'Entregado', 'OC-1001', [['P001', 10], ['P005', 24]]], [1, -12, 'Entregado', '', [['P002', 6], ['P003', 12]]],
    [2, -9, 'En ruta', '', [['P008', 8]]], [3, -8, 'Pendiente', 'OC-2044', [['P001', 40], ['P012', 30], ['P006', 12]]],
    [4, -6, 'En ruta', '', [['P011', 10]]], [5, -5, 'Pendiente', '', [['P009', 15], ['P010', 6]]],
    [6, -4, 'Pendiente', '', [['P004', 12]]], [7, -3, 'Pendiente', 'OC-0311', [['P005', 48], ['P006', 24]]],
    [8, -2, 'Pendiente', '', [['P003', 20], ['P012', 20]]], [9, -1, 'Pendiente', '', [['P002', 12], ['P008', 6]]],
    [11, 0, 'Pendiente', '', [['P001', 15]]]
  ];
  const orders = orderDefs.map(([ci, off, status, po, lines], i) => {
    const c = customers[ci]; const ls = lines.map(([p, q]) => line(p, q));
    return { id: 'OV-' + pad(i + 1, 5), customerId: c.id, client: c.name, ruc: c.ruc, date: day(off), status, purchaseOrderNumber: po, warehouseId: 'W1', lines: ls, total: ls.reduce((a, l) => a + l.qty * l.price, 0) };
  });

  // Facturas (solo lectura, provienen de Zoho Books en el original)
  const raw = ['paid', 'paid', 'sent', 'overdue', 'paid', 'partially_paid', 'void', 'paid', 'draft', 'unpaid', 'paid', 'overdue', 'paid', 'sent', 'paid', 'draft', 'paid', 'overdue', 'paid', 'unpaid', 'paid', 'paid', 'sent', 'void'];
  const invoices = raw.map((st, i) => {
    const c = customers[i % customers.length]; const total = 150000 + ((i * 7919) % 40) * 47500;
    const date = day(-(i * 2) - 1);
    const due = new Date(date); due.setDate(due.getDate() + (i % 3) * 15);
    const balance = st === 'paid' || st === 'void' ? 0 : st === 'partially_paid' ? Math.round(total / 2) : total;
    return { id: 'INV' + i, number: st === 'draft' ? String(1795944500000 + i * 137) : `001-001-${pad(3016 - i, 7)}`, client: c.name, date, dueDate: due.toISOString().slice(0, 10), raw: st, total, balance };
  });

  // Visitas / viajes y entregas
  const vDefs = [
    [0, 'U4', -1, '15:30', 'Completada', 'OV-00001'], [1, 'U4', -1, '13:14', 'Completada', 'OV-00002'], [2, 'U4', 0, '04:50', 'En curso', 'OV-00003'],
    [4, 'U5', -1, '02:24', 'Completada', 'OV-00005'], [3, 'U5', 0, '', 'Pendiente', 'OV-00004'], [5, 'U5', 0, '', 'Pendiente', 'OV-00006'],
    [6, 'U6', 0, '', 'Completada', 'OV-00007'], [7, 'U4', 0, '', 'Pendiente', 'OV-00008'], [8, 'U6', 0, '', 'En curso', 'OV-00009'], [9, 'U6', 0, '', 'Pendiente', 'OV-00010']
  ];
  const visits = vDefs.map(([ci, uid, off, time, status, orderId], i) => {
    const c = customers[ci];
    return { id: 'V' + pad(i + 1, 3), customerId: c.id, client: c.name, responsibleUserId: uid, date: day(off), time, address: `Calle Ficticia ${100 + i * 17}, Barrio Demo, ${c.city}`, status, notes: '', x: c.x, y: c.y, orderId, checkDate: status === 'Pendiente' ? null : day(off) + ' ' + (time || '09:00') };
  });

  return {
    company: { name: 'Distribuidora Ejemplo S.A.', tradeName: 'Distribuidora Ejemplo', ruc: '80099999-0', phone: '021 000 000', email: 'info@ejemplo.test', web: 'www.ejemplo.test', address: 'Av. Ficticia 1000', city: 'Ciudad Demo', country: 'Paraguay', est: '001', pto: '001', timbrado: '12345678' },
    logged: true, customers, products, warehouses, users, devices, orders, invoices, visits,
    _seq: { order: orders.length, customer: customers.length, product: products.length, warehouse: warehouses.length, user: users.length, visit: visits.length }
  };
};
