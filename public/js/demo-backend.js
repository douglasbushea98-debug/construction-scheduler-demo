// ── Demo Backend ──────────────────────────────────────────────────
// Monkey-patches window.fetch so any /api/ request is handled in-memory.
// Non-API requests (CSS, JS, images) pass through to the real fetch.
// All data is seeded relative to TODAY so the demo always looks alive.

(function () {
  'use strict';

  // ── Date helpers ─────────────────────────────────────────────────
  const TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);
  function ds(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
  function todayStr() { return ds(TODAY); }
  function iso(d) { return (d || new Date()).toISOString(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  const STORAGE_PREFIX = 'irb_demo_';

  // ── Persistence helpers ──────────────────────────────────────────
  function save(key, data) {
    try { localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data)); } catch (_) {}
  }
  function load(key) {
    try { const v = localStorage.getItem(STORAGE_PREFIX + key); return v ? JSON.parse(v) : null; } catch (_) { return null; }
  }

  // ── Seed Data ────────────────────────────────────────────────────

  // Clients
  const SEED_CLIENTS = [
    { id: 'c1', name: 'Angela Reeves', company: 'Reeves Property Group', phone: '(305) 555-0101', email: 'angela@example.com', address: '1450 Coral Mangrove Way, Miami, FL 33101', notes: 'Repeat client, prefers morning starts', created: iso() },
    { id: 'c2', name: 'Marcus Delaney', company: 'Delaney Homes LLC', phone: '(305) 555-0102', email: 'marcus@example.com', address: '782 Sawgrass Blvd, Coral Gables, FL 33134', notes: 'Large portfolio, quick approvals', created: iso() },
    { id: 'c3', name: 'Nina Castellano', company: '', phone: '(305) 555-0103', email: 'nina.castellano@example.com', address: '210 Flamingo Terrace, Miami Beach, FL 33139', notes: 'First-time renovation', created: iso() },
    { id: 'c4', name: 'Dwayne Kimball', company: 'Kimball Commercial', phone: '(305) 555-0104', email: 'dwayne@example.com', address: '5600 Brickell Center Dr, Miami, FL 33131', notes: 'Commercial tenant work', created: iso() },
    { id: 'c5', name: 'Priya Nair', company: 'Nair Investments', phone: '(305) 555-0105', email: 'priya@example.com', address: '3321 Poinciana Lane, Coconut Grove, FL 33133', notes: 'Prefers afternoon site visits', created: iso() },
    { id: 'c6', name: 'Tom Whitfield', company: '', phone: '(305) 555-0106', email: 'tom.whitfield@example.com', address: '890 Palmetto Ridge Rd, Homestead, FL 33030', notes: 'Hurricane damage repair', created: iso() },
    { id: 'c7', name: 'Sandra Vega', company: 'Vega & Associates', phone: '(305) 555-0107', email: 'sandra@example.com', address: '1125 Hibiscus Cove Ct, Key Biscayne, FL 33149', notes: 'ADU project', created: iso() },
    { id: 'c8', name: 'Raymond Liu', company: 'Liu Development Corp', phone: '(305) 555-0108', email: 'raymond@example.com', address: '4400 Mangrove Bay Blvd, Doral, FL 33178', notes: 'Multiple projects planned', created: iso() },
  ];

  // Subs
  const SEED_SUBS = [
    { id: 's1', name: 'Carlos Medina', company: 'Medina Electric LLC', trade: 'Electrician', phone: '(305) 555-0111', email: 'carlos@example.com', notes: 'Licensed & insured, very reliable', created: iso() },
    { id: 's2', name: 'Jake Nguyen', company: 'Nguyen Plumbing', trade: 'Plumber', phone: '(305) 555-0112', email: 'jake@example.com', notes: 'Fast turnaround on permits', created: iso() },
    { id: 's3', name: 'Derek Blaine', company: 'Blaine HVAC Services', trade: 'HVAC', phone: '(305) 555-0113', email: 'derek@example.com', notes: 'Commercial & residential', created: iso() },
    { id: 's4', name: 'Marco Espinoza', company: 'Espinoza Drywall', trade: 'Drywall', phone: '(305) 555-0114', email: 'marco@example.com', notes: 'Crew of 4, available weekends', created: iso() },
    { id: 's5', name: 'Hank Russo', company: 'Russo Roofing Inc', trade: 'Roofing', phone: '(305) 555-0115', email: 'hank@example.com', notes: 'Specializes in tile and flat roofs', created: iso() },
    { id: 's6', name: 'Pete Alvarez', company: 'Alvarez Concrete', trade: 'Concrete', phone: '(305) 555-0116', email: 'pete@example.com', notes: 'Foundations, driveways, slabs', created: iso() },
    { id: 's7', name: 'Liam Ortega', company: 'Ortega Painting Co', trade: 'Painting', phone: '(305) 555-0117', email: 'liam@example.com', notes: 'Interior & exterior, detail work', created: iso() },
    { id: 's8', name: 'Yuki Tanaka', company: 'Tanaka Tile & Stone', trade: 'Tile', phone: '(305) 555-0118', email: 'yuki@example.com', notes: 'Custom tile, backsplash, showers', created: iso() },
  ];

  // Projects
  const SEED_PROJECTS = [
    { id: 'p1', name: 'Reeves Kitchen Remodel', clientId: 'c1', clientName: 'Angela Reeves', status: 'active', projectType: 'Kitchen Remodel', description: 'Full kitchen renovation including cabinets, countertops, backsplash, and new appliances.', jobIds: ['j1', 'j2', 'j3', 'j7'], budgetCents: 4500000, startDate: ds(addDays(TODAY, -14)), endDate: ds(addDays(TODAY, 28)), createdBy: 'demo', created: iso() },
    { id: 'p2', name: 'Delaney Bathroom Remodel', clientId: 'c2', clientName: 'Marcus Delaney', status: 'active', projectType: 'Bathroom Remodel', description: 'Master bath gut renovation: new tile, vanity, fixtures, and shower glass.', jobIds: ['j4', 'j5', 'j8'], budgetCents: 2800000, startDate: ds(addDays(TODAY, -7)), endDate: ds(addDays(TODAY, 21)), createdBy: 'demo', created: iso() },
    { id: 'p3', name: 'Whitfield Roof Replacement', clientId: 'c6', clientName: 'Tom Whitfield', status: 'active', projectType: 'Roofing', description: 'Complete re-roof after hurricane damage. Tile roof system.', jobIds: ['j6', 'j9'], budgetCents: 3200000, startDate: ds(addDays(TODAY, -5)), endDate: ds(addDays(TODAY, 14)), createdBy: 'demo', created: iso() },
    { id: 'p4', name: 'Kimball Tenant Build-Out', clientId: 'c4', clientName: 'Dwayne Kimball', status: 'active', projectType: 'Commercial', description: 'Commercial office build-out: framing, electrical, HVAC, drywall, paint, flooring.', jobIds: ['j10', 'j11', 'j15'], budgetCents: 8500000, startDate: ds(addDays(TODAY, 3)), endDate: ds(addDays(TODAY, 60)), createdBy: 'demo', created: iso() },
    { id: 'p5', name: 'Vega ADU Addition', clientId: 'c7', clientName: 'Sandra Vega', status: 'active', projectType: 'Addition', description: 'Accessory dwelling unit: foundation, framing, full MEP, finishes.', jobIds: ['j12', 'j13'], budgetCents: 12000000, startDate: ds(addDays(TODAY, 7)), endDate: ds(addDays(TODAY, 90)), createdBy: 'demo', created: iso() },
    { id: 'p6', name: 'Nair Hurricane Windows', clientId: 'c5', clientName: 'Priya Nair', status: 'on-hold', projectType: 'Window/Door Replacement', description: 'Full-home hurricane impact window and door installation.', jobIds: ['j14'], budgetCents: 5500000, startDate: ds(addDays(TODAY, 14)), endDate: ds(addDays(TODAY, 42)), createdBy: 'demo', created: iso() },
  ];

  // Jobs — spread over past 3 weeks and next 5 weeks
  const SEED_JOBS = [
    // Past jobs (completed)
    { id: 'j1', name: 'Demo & Prep Kitchen', client: 'Angela Reeves', address: '1450 Coral Mangrove Way, Miami, FL 33101', desc: 'Remove existing cabinets, countertops, appliances. Protect flooring.', date: ds(addDays(TODAY, -18)), time: '07:00', duration: 480, notes: 'Dumpster ordered', estimate: 3200, finalCost: 3100, subIds: [], createdBy: 'demo', created: iso(), jobStatus: 'completed', projectId: 'p1' },
    { id: 'j2', name: 'Rough Electrical - Kitchen', client: 'Angela Reeves', address: '1450 Coral Mangrove Way, Miami, FL 33101', desc: 'New circuits for appliances, island outlet, undercab lighting.', date: ds(addDays(TODAY, -14)), time: '07:30', duration: 360, notes: 'Panel has capacity', estimate: 4800, finalCost: 5100, subIds: ['s1'], createdBy: 'demo', created: iso(), jobStatus: 'completed', projectId: 'p1' },
    { id: 'j4', name: 'Bathroom Plumbing Rough-In', client: 'Marcus Delaney', address: '782 Sawgrass Blvd, Coral Gables, FL 33134', desc: 'Move drain for new shower layout, add valve for rain head.', date: ds(addDays(TODAY, -10)), time: '08:00', duration: 300, notes: 'Permit in hand', estimate: 3600, finalCost: 3600, subIds: ['s2'], createdBy: 'demo', created: iso(), jobStatus: 'completed', projectId: 'p2' },
    { id: 'j6', name: 'Tear-Off Old Roof', client: 'Tom Whitfield', address: '890 Palmetto Ridge Rd, Homestead, FL 33030', desc: 'Remove damaged shingles and underlayment. Inspect decking.', date: ds(addDays(TODAY, -5)), time: '06:00', duration: 600, notes: 'Full crew needed', estimate: 6500, finalCost: 6800, subIds: ['s5'], createdBy: 'demo', created: iso(), jobStatus: 'completed', projectId: 'p3' },
    { id: 'j16', name: 'Castellano Consultation', client: 'Nina Castellano', address: '210 Flamingo Terrace, Miami Beach, FL 33139', desc: 'Initial site visit and measurement for renovation scope.', date: ds(addDays(TODAY, -12)), time: '10:00', duration: 120, notes: '', estimate: 0, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), jobStatus: 'completed' },

    // Today's jobs
    { id: 'j3', name: 'Cabinet Install - Kitchen', client: 'Angela Reeves', address: '1450 Coral Mangrove Way, Miami, FL 33101', desc: 'Install upper and lower cabinets, island base. Level and shim.', date: todayStr(), time: '07:00', duration: 480, notes: 'Cabinets in garage', estimate: 8500, finalCost: 0, subIds: ['s4'], createdBy: 'demo', created: iso(), projectId: 'p1' },
    { id: 'j5', name: 'Bathroom Tile Work', client: 'Marcus Delaney', address: '782 Sawgrass Blvd, Coral Gables, FL 33134', desc: 'Shower walls, floor tile, niche. Waterproof membrane first.', date: todayStr(), time: '08:00', duration: 480, notes: 'Tile on site', estimate: 5200, finalCost: 0, subIds: ['s8'], createdBy: 'demo', created: iso(), projectId: 'p2' },
    { id: 'j17', name: 'Painting Touch-Up - Reeves', client: 'Angela Reeves', address: '1450 Coral Mangrove Way, Miami, FL 33101', desc: 'Touch up walls after cabinet install.', date: todayStr(), time: '14:00', duration: 180, notes: 'Color: SW Alabaster', estimate: 1200, finalCost: 0, subIds: ['s7'], createdBy: 'demo', created: iso(), projectId: 'p1' },

    // This week
    { id: 'j7', name: 'Countertop Template - Kitchen', client: 'Angela Reeves', address: '1450 Coral Mangrove Way, Miami, FL 33101', desc: 'Fabricator on-site to template quartz countertops.', date: ds(addDays(TODAY, 1)), time: '09:00', duration: 120, notes: 'Fabricator: Stone World', estimate: 0, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), projectId: 'p1' },
    { id: 'j8', name: 'Bathroom Vanity & Fixtures', client: 'Marcus Delaney', address: '782 Sawgrass Blvd, Coral Gables, FL 33134', desc: 'Install vanity, faucet, mirror, light fixtures.', date: ds(addDays(TODAY, 2)), time: '08:00', duration: 300, notes: 'All fixtures delivered', estimate: 3200, finalCost: 0, subIds: ['s2', 's1'], createdBy: 'demo', created: iso(), projectId: 'p2' },
    { id: 'j9', name: 'Roof Tile Install', client: 'Tom Whitfield', address: '890 Palmetto Ridge Rd, Homestead, FL 33030', desc: 'Install new underlayment and concrete tile.', date: ds(addDays(TODAY, 3)), time: '06:30', duration: 600, notes: 'Weather dependent', estimate: 18000, finalCost: 0, subIds: ['s5'], createdBy: 'demo', created: iso(), projectId: 'p3' },

    // Next week
    { id: 'j10', name: 'Framing - Tenant Build-Out', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'Metal stud framing for 3 offices, conference room, break area.', date: ds(addDays(TODAY, 7)), time: '07:00', duration: 480, notes: 'Plans approved', estimate: 7200, finalCost: 0, subIds: ['s4'], createdBy: 'demo', created: iso(), projectId: 'p4' },
    { id: 'j11', name: 'Electrical Rough - Build-Out', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'Wire offices, data drops, panel install.', date: ds(addDays(TODAY, 10)), time: '07:00', duration: 480, notes: '', estimate: 9500, finalCost: 0, subIds: ['s1'], createdBy: 'demo', created: iso(), projectId: 'p4' },
    { id: 'j18', name: 'HVAC Rough - Build-Out', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'Ductwork and unit placement for commercial space.', date: ds(addDays(TODAY, 12)), time: '07:30', duration: 480, notes: '', estimate: 11000, finalCost: 0, subIds: ['s3'], createdBy: 'demo', created: iso(), projectId: 'p4' },

    // 2 weeks out
    { id: 'j12', name: 'Foundation Pour - ADU', client: 'Sandra Vega', address: '1125 Hibiscus Cove Ct, Key Biscayne, FL 33149', desc: 'Slab-on-grade pour for ADU. Forms set previous day.', date: ds(addDays(TODAY, 14)), time: '06:00', duration: 600, notes: 'Concrete pumper booked', estimate: 14000, finalCost: 0, subIds: ['s6'], createdBy: 'demo', created: iso(), projectId: 'p5' },
    { id: 'j14', name: 'Window Measurements', client: 'Priya Nair', address: '3321 Poinciana Lane, Coconut Grove, FL 33133', desc: 'Measure all openings for hurricane impact windows.', date: ds(addDays(TODAY, 16)), time: '09:00', duration: 240, notes: 'Access to all rooms confirmed', estimate: 0, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), projectId: 'p6' },
    { id: 'j19', name: 'Drywall Hang - Build-Out', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'Hang and tape drywall in all offices.', date: ds(addDays(TODAY, 17)), time: '07:00', duration: 480, notes: '', estimate: 6800, finalCost: 0, subIds: ['s4'], createdBy: 'demo', created: iso(), projectId: 'p4' },

    // 3+ weeks out
    { id: 'j13', name: 'Framing - ADU', client: 'Sandra Vega', address: '1125 Hibiscus Cove Ct, Key Biscayne, FL 33149', desc: 'Wood framing for 1BR/1BA ADU structure.', date: ds(addDays(TODAY, 21)), time: '07:00', duration: 480, notes: 'Lumber delivery scheduled day before', estimate: 16000, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), projectId: 'p5' },
    { id: 'j15', name: 'Paint & Flooring - Build-Out', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'Interior paint and LVP flooring throughout.', date: ds(addDays(TODAY, 24)), time: '07:00', duration: 480, notes: 'LVP: Shaw Endura', estimate: 8500, finalCost: 0, subIds: ['s7'], createdBy: 'demo', created: iso(), projectId: 'p4' },
    { id: 'j20', name: 'Liu Office Consultation', client: 'Raymond Liu', address: '4400 Mangrove Bay Blvd, Doral, FL 33178', desc: 'Walkthrough and scope discussion for future office renovation.', date: ds(addDays(TODAY, 28)), time: '10:00', duration: 120, notes: '', estimate: 0, finalCost: 0, subIds: [], createdBy: 'demo', created: iso() },
    { id: 'j21', name: 'Roof Flashing & Cleanup', client: 'Tom Whitfield', address: '890 Palmetto Ridge Rd, Homestead, FL 33030', desc: 'Install flashing, ridge caps, clean up debris.', date: ds(addDays(TODAY, 5)), time: '07:00', duration: 360, notes: '', estimate: 3500, finalCost: 0, subIds: ['s5'], createdBy: 'demo', created: iso(), projectId: 'p3' },
    { id: 'j22', name: 'Bathroom Glass Install', client: 'Marcus Delaney', address: '782 Sawgrass Blvd, Coral Gables, FL 33134', desc: 'Frameless shower glass enclosure install.', date: ds(addDays(TODAY, 6)), time: '09:00', duration: 240, notes: 'Glass ordered — confirm arrival', estimate: 2800, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), projectId: 'p2' },
    { id: 'j23', name: 'Castellano Painting', client: 'Nina Castellano', address: '210 Flamingo Terrace, Miami Beach, FL 33139', desc: 'Full interior paint — living room, bedrooms, hallways.', date: ds(addDays(TODAY, 9)), time: '08:00', duration: 480, notes: 'Color selections TBD', estimate: 5500, finalCost: 0, subIds: ['s7'], createdBy: 'demo', created: iso() },
    { id: 'j24', name: 'Nair Electrical Panel Upgrade', client: 'Priya Nair', address: '3321 Poinciana Lane, Coconut Grove, FL 33133', desc: 'Upgrade main panel to 200A for new windows/doors load.', date: ds(addDays(TODAY, 18)), time: '08:00', duration: 360, notes: '', estimate: 4200, finalCost: 0, subIds: ['s1'], createdBy: 'demo', created: iso(), projectId: 'p6' },
    { id: 'j25', name: 'ADU Plumbing Rough', client: 'Sandra Vega', address: '1125 Hibiscus Cove Ct, Key Biscayne, FL 33149', desc: 'Rough-in plumbing for ADU kitchen and bathroom.', date: ds(addDays(TODAY, 25)), time: '07:30', duration: 480, notes: '', estimate: 6500, finalCost: 0, subIds: ['s2'], createdBy: 'demo', created: iso(), projectId: 'p5' },
    { id: 'j26', name: 'Liu Bathroom Demo', client: 'Raymond Liu', address: '4400 Mangrove Bay Blvd, Doral, FL 33178', desc: 'Demo existing executive bathroom for renovation.', date: ds(addDays(TODAY, 32)), time: '07:00', duration: 300, notes: '', estimate: 2200, finalCost: 0, subIds: [], createdBy: 'demo', created: iso() },
    { id: 'j27', name: 'Build-Out Final Inspection', client: 'Dwayne Kimball', address: '5600 Brickell Center Dr, Miami, FL 33131', desc: 'City final inspection for CO.', date: ds(addDays(TODAY, 30)), time: '09:00', duration: 120, notes: 'Schedule with city 1 week prior', estimate: 0, finalCost: 0, subIds: [], createdBy: 'demo', created: iso(), projectId: 'p4' },
  ];

  // Invoices
  const SEED_INVOICES = [
    { id: 'inv1', type: 'client', recipientId: 'c1', recipientName: 'Angela Reeves', invoiceNumber: 'INV-0001', jobId: 'j1', jobName: 'Demo & Prep Kitchen', date: ds(addDays(TODAY, -17)), dueDate: ds(addDays(TODAY, 13)), status: 'paid', lineItems: [{ description: 'Demo & Prep Kitchen', qty: 1, unitPrice: 3100, amount: 3100 }], subtotal: 3100, tax: 6, total: 3286, notes: '', created: iso(), downloadedDate: ds(addDays(TODAY, -17)) },
    { id: 'inv2', type: 'client', recipientId: 'c1', recipientName: 'Angela Reeves', invoiceNumber: 'INV-0002', jobId: 'j2', jobName: 'Rough Electrical - Kitchen', date: ds(addDays(TODAY, -13)), dueDate: ds(addDays(TODAY, 17)), status: 'sent', lineItems: [{ description: 'Rough Electrical - Kitchen', qty: 1, unitPrice: 5100, amount: 5100 }], subtotal: 5100, tax: 6, total: 5406, notes: '', created: iso(), downloadedDate: ds(addDays(TODAY, -13)) },
    { id: 'inv3', type: 'client', recipientId: 'c2', recipientName: 'Marcus Delaney', invoiceNumber: 'INV-0003', jobId: 'j4', jobName: 'Bathroom Plumbing Rough-In', date: ds(addDays(TODAY, -9)), dueDate: ds(addDays(TODAY, 21)), status: 'sent', lineItems: [{ description: 'Bathroom Plumbing Rough-In', qty: 1, unitPrice: 3600, amount: 3600 }], subtotal: 3600, tax: 6, total: 3816, notes: '', created: iso(), downloadedDate: ds(addDays(TODAY, -9)) },
    { id: 'inv4', type: 'client', recipientId: 'c6', recipientName: 'Tom Whitfield', invoiceNumber: 'INV-0004', jobId: 'j6', jobName: 'Tear-Off Old Roof', date: ds(addDays(TODAY, -4)), dueDate: ds(addDays(TODAY, 26)), status: 'sent', lineItems: [{ description: 'Tear-Off Old Roof', qty: 1, unitPrice: 6800, amount: 6800 }], subtotal: 6800, tax: 6, total: 7208, notes: '', created: iso(), downloadedDate: ds(addDays(TODAY, -4)) },
    { id: 'inv5', type: 'sub', recipientId: 's1', recipientName: 'Carlos Medina', invoiceNumber: 'SUB-0001', jobId: 'j2', jobName: 'Rough Electrical - Kitchen', date: ds(addDays(TODAY, -13)), dueDate: ds(addDays(TODAY, 17)), status: 'paid', lineItems: [{ description: 'Electrical rough-in labor', qty: 1, unitPrice: 2800, amount: 2800 }], subtotal: 2800, tax: 0, total: 2800, notes: '', created: iso() },
    { id: 'inv6', type: 'sub', recipientId: 's2', recipientName: 'Jake Nguyen', invoiceNumber: 'SUB-0002', jobId: 'j4', jobName: 'Bathroom Plumbing Rough-In', date: ds(addDays(TODAY, -9)), dueDate: ds(addDays(TODAY, 21)), status: 'sent', lineItems: [{ description: 'Plumbing rough-in labor & materials', qty: 1, unitPrice: 2200, amount: 2200 }], subtotal: 2200, tax: 0, total: 2200, notes: '', created: iso() },
    { id: 'inv7', type: 'sub', recipientId: 's5', recipientName: 'Hank Russo', invoiceNumber: 'SUB-0003', jobId: 'j6', jobName: 'Tear-Off Old Roof', date: ds(addDays(TODAY, -4)), dueDate: ds(addDays(TODAY, 26)), status: 'sent', lineItems: [{ description: 'Roof tear-off crew', qty: 1, unitPrice: 3500, amount: 3500 }], subtotal: 3500, tax: 0, total: 3500, notes: '', created: iso() },
    { id: 'inv8', type: 'client', recipientId: 'c3', recipientName: 'Nina Castellano', invoiceNumber: 'INV-0005', jobId: 'j16', jobName: 'Castellano Consultation', date: ds(addDays(TODAY, -11)), dueDate: ds(addDays(TODAY, -11 + 30)), status: 'overdue', lineItems: [{ description: 'Site consultation', qty: 1, unitPrice: 250, amount: 250 }], subtotal: 250, tax: 6, total: 265, notes: '', created: iso(), downloadedDate: ds(addDays(TODAY, -20)) },
  ];

  // Quotes
  const SEED_QUOTES = [
    { id: 'q1', jobId: 'j2', jobName: 'Rough Electrical - Kitchen', subId: 's1', subName: 'Carlos Medina', trade: 'Electrician', amount: 4800, scope: 'Complete electrical rough-in for kitchen remodel including 4 new circuits.', validUntil: ds(addDays(TODAY, 30)), status: 'accepted', notes: 'Includes permit fees', created: iso(), laborCost: 3200, materialCost: 1600 },
    { id: 'q2', jobId: 'j4', jobName: 'Bathroom Plumbing Rough-In', subId: 's2', subName: 'Jake Nguyen', trade: 'Plumber', amount: 3400, scope: 'Move drain, add rain head valve, rough-in for new layout.', validUntil: ds(addDays(TODAY, 30)), status: 'accepted', notes: '', created: iso(), laborCost: 2400, materialCost: 1000 },
    { id: 'q3', jobId: 'j6', jobName: 'Tear-Off Old Roof', subId: 's5', subName: 'Hank Russo', trade: 'Roofing', amount: 6200, scope: 'Full tear-off of existing roof including debris removal.', validUntil: ds(addDays(TODAY, 14)), status: 'accepted', notes: 'Dumpster included', created: iso() },
    { id: 'q4', jobId: 'j9', jobName: 'Roof Tile Install', subId: 's5', subName: 'Hank Russo', trade: 'Roofing', amount: 15500, scope: 'Install concrete barrel tile with new underlayment.', validUntil: ds(addDays(TODAY, 30)), status: 'pending', notes: 'Price includes materials', created: iso(), laborCost: 8000, materialCost: 7500 },
    { id: 'q5', jobId: 'j5', jobName: 'Bathroom Tile Work', subId: 's8', subName: 'Yuki Tanaka', trade: 'Tile', amount: 4800, scope: 'Shower walls, floor, niche installation with waterproof membrane.', validUntil: ds(addDays(TODAY, 21)), status: 'accepted', notes: 'Tile provided by owner', created: iso(), laborCost: 4800, materialCost: 0 },
    { id: 'q6', jobId: 'j10', jobName: 'Framing - Tenant Build-Out', subId: 's4', subName: 'Marco Espinoza', trade: 'Drywall', amount: 6800, scope: 'Metal stud framing for all office partitions and conference room.', validUntil: ds(addDays(TODAY, 45)), status: 'pending', notes: '', created: iso() },
    { id: 'q7', jobId: 'j11', jobName: 'Electrical Rough - Build-Out', subId: 's1', subName: 'Carlos Medina', trade: 'Electrician', amount: 8900, scope: 'Full commercial electrical rough-in with data drops.', validUntil: ds(addDays(TODAY, 45)), status: 'pending', notes: '', created: iso() },
    { id: 'q8', jobId: 'j12', jobName: 'Foundation Pour - ADU', subId: 's6', subName: 'Pete Alvarez', trade: 'Concrete', amount: 12500, scope: 'Slab-on-grade pour with rebar and moisture barrier.', validUntil: ds(addDays(TODAY, 30)), status: 'pending', notes: 'Includes pump truck', created: iso() },
    { id: 'q9', jobId: 'j15', jobName: 'Paint & Flooring - Build-Out', subId: 's7', subName: 'Liam Ortega', trade: 'Painting', amount: 5200, scope: 'Interior paint — offices, hallways, break room, restrooms.', validUntil: ds(addDays(TODAY, 60)), status: 'pending', notes: '', created: iso() },
  ];

  // Tasks
  const SEED_TASKS = [
    { id: 't1', title: 'Order backsplash tile for Reeves kitchen', category: 'job', priority: 'high', date: todayStr(), time: '10:00', status: 'todo', notes: 'Subway tile, white matte', recurring: false, jobId: 'j3', assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't2', title: 'Schedule city inspection for Whitfield roof', category: 'job', priority: 'high', date: ds(addDays(TODAY, 1)), time: '', status: 'todo', notes: 'Call building dept', recurring: false, jobId: 'j9', assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't3', title: 'Follow up on Nair window order', category: 'job', priority: 'normal', date: ds(addDays(TODAY, 3)), time: '', status: 'todo', notes: 'PGT windows, 8-week lead time', recurring: false, jobId: 'j14', assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't4', title: 'Weekly payroll review', category: 'personal', priority: 'normal', date: ds(addDays(TODAY, -1)), time: '09:00', status: 'done', notes: '', recurring: true, recurFreq: 'weekly', recurNext: ds(addDays(TODAY, 6)), assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't5', title: 'Review Kimball build-out plans', category: 'job', priority: 'normal', date: ds(addDays(TODAY, 2)), time: '', status: 'todo', notes: 'Verify HVAC layout with Derek', recurring: false, jobId: 'j10', assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't6', title: 'Send Delaney final bathroom quote', category: 'reminder', priority: 'high', date: todayStr(), time: '15:00', status: 'todo', notes: 'Include glass enclosure line item', recurring: false, assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't7', title: 'Monthly insurance review', category: 'personal', priority: 'low', date: ds(addDays(TODAY, 15)), time: '', status: 'todo', notes: '', recurring: true, recurFreq: 'monthly', recurNext: ds(addDays(TODAY, 45)), assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't8', title: 'Order drywall for ADU', category: 'job', priority: 'normal', date: ds(addDays(TODAY, 19)), time: '', status: 'todo', notes: '5/8" fire-rated', recurring: false, jobId: 'j13', assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't9', title: 'Update Vega on ADU permit status', category: 'reminder', priority: 'normal', date: ds(addDays(TODAY, 5)), time: '14:00', status: 'todo', notes: '', recurring: false, assignedTo: '', createdBy: 'demo', created: iso() },
    { id: 't10', title: 'Confirm concrete delivery for ADU', category: 'job', priority: 'high', date: ds(addDays(TODAY, 13)), time: '08:00', status: 'todo', notes: 'Call ready-mix supplier', recurring: false, jobId: 'j12', assignedTo: '', createdBy: 'demo', created: iso() },
  ];

  // Change orders
  const SEED_CHANGEORDERS = [
    { id: 'co1', projectId: 'p1', projectName: 'Reeves Kitchen Remodel', number: 'CO-001', scope: 'Client requested warm LED strip lighting under all upper cabinets.', totalCents: 185000, lineItems: [{ title: 'LED strip lighting supply & install', details: ['Warm white 3000K', '12 LF under uppers'], amountCents: 185000 }], status: 'approved', paid: false, date: ds(addDays(TODAY, -10)), created: iso() },
    { id: 'co2', projectId: 'p2', projectName: 'Delaney Bathroom Remodel', number: 'CO-002', scope: 'Switch from framed to frameless shower glass. Price difference covers upgraded hardware.', totalCents: 220000, lineItems: [{ title: 'Upgrade to frameless glass enclosure', details: ['3/8" tempered clear glass', 'Brushed nickel hardware'], amountCents: 220000 }], status: 'approved', paid: false, date: ds(addDays(TODAY, -3)), created: iso() },
    { id: 'co3', projectId: 'p3', projectName: 'Whitfield Roof Replacement', number: 'CO-003', scope: 'Discovered rot in fascia during tear-off. 40 LF of fascia board replacement.', totalCents: 140000, lineItems: [{ title: 'Replace damaged fascia boards', details: ['40 LF PVC fascia', 'Includes paint match'], amountCents: 140000 }], status: 'pending', paid: false, date: ds(addDays(TODAY, -2)), created: iso() },
    { id: 'co4', projectId: 'p4', projectName: 'Kimball Tenant Build-Out', number: 'CO-004', scope: 'Dedicated mini-split for server closet per tenant IT requirements.', totalCents: 450000, lineItems: [{ title: 'Server room mini-split install', details: ['12K BTU unit', 'Dedicated circuit'], amountCents: 325000 }, { title: 'Electrical for mini-split', details: ['30A dedicated circuit'], amountCents: 125000 }], status: 'pending', paid: false, date: ds(addDays(TODAY, 0)), created: iso() },
  ];

  // Bank transactions for costing
  const SEED_CATEGORIES = [
    { id: 'cat-materials', name: 'Materials' },
    { id: 'cat-labor', name: 'Labor' },
    { id: 'cat-permits', name: 'Permits & Fees' },
    { id: 'cat-equipment', name: 'Equipment Rental' },
    { id: 'cat-fuel', name: 'Fuel & Vehicle' },
    { id: 'cat-office', name: 'Office & Admin' },
    { id: 'cat-insurance', name: 'Insurance' },
    { id: 'cat-income', name: 'Income' },
    { id: 'cat-sub', name: 'Subcontractor' },
  ];

  const SEED_TRANSACTIONS = [
    { id: 'tx1', date: ds(addDays(TODAY, -20)), description: 'HOME DEPOT #3421 MIAMI', amount: -284500, categoryId: 'cat-materials', projectId: 'p1', source: 'rule' },
    { id: 'tx2', date: ds(addDays(TODAY, -18)), description: 'DUMPSTER RENTAL - WASTE MGMT', amount: -65000, categoryId: 'cat-equipment', projectId: 'p1', source: 'manual' },
    { id: 'tx3', date: ds(addDays(TODAY, -15)), description: 'MEDINA ELECTRIC LLC', amount: -280000, categoryId: 'cat-sub', projectId: 'p1', source: 'rule' },
    { id: 'tx4', date: ds(addDays(TODAY, -14)), description: 'REEVES PROPERTY GRP - DEPOSIT', amount: 1000000, categoryId: 'cat-income', projectId: 'p1', source: 'manual' },
    { id: 'tx5', date: ds(addDays(TODAY, -12)), description: 'NGUYEN PLUMBING SVC', amount: -220000, categoryId: 'cat-sub', projectId: 'p2', source: 'rule' },
    { id: 'tx6', date: ds(addDays(TODAY, -11)), description: 'DELANEY HOMES LLC - PAYMENT', amount: 500000, categoryId: 'cat-income', projectId: 'p2', source: 'manual' },
    { id: 'tx7', date: ds(addDays(TODAY, -10)), description: 'FLOOR & DECOR #198', amount: -189000, categoryId: 'cat-materials', projectId: 'p2', source: 'rule' },
    { id: 'tx8', date: ds(addDays(TODAY, -8)), description: 'SHELL OIL 0372818', amount: -12500, categoryId: 'cat-fuel', projectId: '', source: 'rule' },
    { id: 'tx9', date: ds(addDays(TODAY, -7)), description: 'RUSSO ROOFING INC', amount: -350000, categoryId: 'cat-sub', projectId: 'p3', source: 'rule' },
    { id: 'tx10', date: ds(addDays(TODAY, -6)), description: 'WHITFIELD TOM - ROOF DEPOSIT', amount: 800000, categoryId: 'cat-income', projectId: 'p3', source: 'manual' },
    { id: 'tx11', date: ds(addDays(TODAY, -5)), description: 'MIAMI-DADE BLDG DEPT PERMIT', amount: -42000, categoryId: 'cat-permits', projectId: 'p3', source: 'manual' },
    { id: 'tx12', date: ds(addDays(TODAY, -4)), description: 'ABC SUPPLY CO', amount: -725000, categoryId: 'cat-materials', projectId: 'p3', source: 'rule' },
    { id: 'tx13', date: ds(addDays(TODAY, -3)), description: 'STATE FARM INSURANCE - MONTHLY', amount: -85000, categoryId: 'cat-insurance', projectId: '', source: 'rule' },
    { id: 'tx14', date: ds(addDays(TODAY, -2)), description: 'OFFICE DEPOT SUPPLIES', amount: -4500, categoryId: 'cat-office', projectId: '', source: 'rule' },
    { id: 'tx15', date: ds(addDays(TODAY, -1)), description: 'HOME DEPOT #3421 MIAMI', amount: -156000, categoryId: 'cat-materials', projectId: 'p1', source: 'rule' },
    { id: 'tx16', date: todayStr(), description: 'TANAKA TILE & STONE', amount: -0, categoryId: '', projectId: '', source: '' },
    { id: 'tx17', date: todayStr(), description: 'REEVES PROPERTY GRP - PROGRESS', amount: 500000, categoryId: '', projectId: '', source: '' },
  ];

  // Rules
  const SEED_RULES = [
    { id: 'r1', matchText: 'HOME DEPOT', matchType: 'substring', categoryId: 'cat-materials', projectId: '', priority: 100, created: iso() },
    { id: 'r2', matchText: 'SHELL OIL', matchType: 'substring', categoryId: 'cat-fuel', projectId: '', priority: 100, created: iso() },
    { id: 'r3', matchText: 'STATE FARM', matchType: 'substring', categoryId: 'cat-insurance', projectId: '', priority: 100, created: iso() },
    { id: 'r4', matchText: 'OFFICE DEPOT', matchType: 'substring', categoryId: 'cat-office', projectId: '', priority: 100, created: iso() },
  ];

  // Threads (assistant conversations)
  const SEED_THREADS = [
    {
      id: 'th1', title: 'What am I owed?', created: iso(addDays(TODAY, -3)),
      messages: [
        { role: 'user', content: 'What am I owed right now?' },
        { role: 'assistant', content: 'Based on your outstanding invoices:\n\n- **INV-0002** (Angela Reeves) — $5,406.00 — Sent\n- **INV-0003** (Marcus Delaney) — $3,816.00 — Sent\n- **INV-0004** (Tom Whitfield) — $7,208.00 — Sent\n- **INV-0005** (Nina Castellano) — $265.00 — Overdue\n\n**Total outstanding: $16,695.00**\n\nThe Castellano invoice is overdue. You may want to follow up on that one.' },
      ],
    },
    {
      id: 'th2', title: 'Jobs this week', created: iso(addDays(TODAY, -1)),
      messages: [
        { role: 'user', content: 'What jobs do I have this week?' },
        { role: 'assistant', content: 'Here\'s your schedule for this week:\n\n- **Today**: Cabinet Install (Reeves), Bathroom Tile (Delaney), Painting Touch-Up (Reeves)\n- **Tomorrow**: Countertop Template (Reeves)\n- **' + ds(addDays(TODAY, 2)) + '**: Bathroom Vanity & Fixtures (Delaney)\n- **' + ds(addDays(TODAY, 3)) + '**: Roof Tile Install (Whitfield)\n\nThat\'s 6 jobs over the next few days. The roof tile install is weather-dependent — keep an eye on the forecast.' },
      ],
    },
    {
      id: 'th3', title: 'Budget check', created: iso(addDays(TODAY, -5)),
      messages: [
        { role: 'user', content: 'Which projects are over budget?' },
        { role: 'assistant', content: 'Looking at your active projects:\n\n- **Reeves Kitchen Remodel**: Budget $45,000. Spent so far ~$10,955 (invoiced $8,200 + sub costs). On track.\n- **Delaney Bathroom Remodel**: Budget $28,000. Spent ~$5,890. On track.\n- **Whitfield Roof Replacement**: Budget $32,000. Spent ~$11,830 so far. On track but watch the tile install quote ($15,500).\n\nNo projects are over budget yet, but the Whitfield roof will be tight once the tile install is factored in. Total estimated cost would be ~$27,330 against a $32,000 budget.' },
      ],
    },
  ];

  // Company
  const SEED_COMPANY = {
    name: 'Ironridge Builders',
    address: '2750 Coral Ridge Blvd, Suite 100, Miami, FL 33101',
    phone: '(305) 555-0100',
    email: 'info@example.com',
    license: 'CGC-DEMO-1234',
    footer: 'Licensed & Insured General Contractor',
    payTo: 'Ironridge Builders',
    acctName: 'Ironridge Builders LLC',
    routing: '000000000',
    acctNo: '000000000',
    wording: [],
  };

  // Templates
  const SEED_TEMPLATES = [];

  // Statements
  const SEED_STATEMENTS = [];

  // Proposals
  const SEED_PROPOSALS = [];

  // Users
  const SEED_USERS = [
    { id: 'u1', username: 'Demo.Admin', role: 'admin' },
  ];

  // ── Load or seed ─────────────────────────────────────────────────
  let db = {
    clients: load('clients') || SEED_CLIENTS,
    subs: load('subs') || SEED_SUBS,
    jobs: load('jobs') || SEED_JOBS,
    invoices: load('invoices') || SEED_INVOICES,
    quotes: load('quotes') || SEED_QUOTES,
    tasks: load('tasks') || SEED_TASKS,
    projects: load('projects') || SEED_PROJECTS,
    changeorders: load('changeorders') || SEED_CHANGEORDERS,
    categories: SEED_CATEGORIES,
    transactions: load('transactions') || SEED_TRANSACTIONS,
    rules: load('rules') || SEED_RULES,
    threads: load('threads') || SEED_THREADS,
    company: load('company') || SEED_COMPANY,
    templates: load('templates') || SEED_TEMPLATES,
    statements: load('statements') || SEED_STATEMENTS,
    proposals: load('proposals') || SEED_PROPOSALS,
    users: SEED_USERS,
    invoiceCounter: load('invoiceCounter') || 6,
    subInvoiceCounter: load('subInvoiceCounter') || 4,
  };

  function persist(key) { save(key, db[key]); }
  function persistAll() {
    ['clients', 'subs', 'jobs', 'invoices', 'quotes', 'tasks', 'projects',
      'changeorders', 'transactions', 'rules', 'threads', 'company',
      'templates', 'statements', 'proposals', 'invoiceCounter', 'subInvoiceCounter'].forEach(persist);
  }

  // ── Next invoice number ──────────────────────────────────────────
  function nextInvNum(type) {
    if (type === 'sub') {
      db.subInvoiceCounter = (db.subInvoiceCounter || 1) + 1;
      persist('subInvoiceCounter');
      return 'SUB-' + String(db.subInvoiceCounter - 1).padStart(4, '0');
    }
    db.invoiceCounter = (db.invoiceCounter || 1) + 1;
    persist('invoiceCounter');
    return 'INV-' + String(db.invoiceCounter - 1).padStart(4, '0');
  }

  // ── Route matching ───────────────────────────────────────────────
  function matchRoute(method, url) {
    const u = new URL(url, location.origin);
    const path = u.pathname;
    const params = Object.fromEntries(u.searchParams);
    const routes = [
      // Auth
      ['POST', '/api/auth', 'auth'],
      ['POST', '/api/auth/logout', 'authLogout'],
      ['GET', '/api/auth/me', 'authMe'],
      // Config
      ['GET', '/api/config', 'config'],
      ['POST', '/api/setup/connect', 'setupConnect'],
      ['POST', '/api/setup/select', 'setupSelect'],
      ['POST', '/api/setup/disconnect', 'setupDisconnect'],
      // Users
      ['GET', '/api/users', 'usersList'],
      ['POST', '/api/users', 'usersCreate'],
      ['POST', '/api/users/change-password', 'usersChangePassword'],
      // Jobs
      ['GET', '/api/jobs', 'jobsList'],
      ['POST', '/api/jobs', 'jobsCreate'],
      // Clients
      ['GET', '/api/clients', 'clientsList'],
      ['POST', '/api/clients', 'clientsCreate'],
      // Subs
      ['GET', '/api/subs', 'subsList'],
      ['POST', '/api/subs', 'subsCreate'],
      // Invoices
      ['GET', '/api/invoices', 'invoicesList'],
      ['POST', '/api/invoices', 'invoicesCreate'],
      // Quotes
      ['GET', '/api/quotes', 'quotesList'],
      ['POST', '/api/quotes', 'quotesCreate'],
      ['POST', '/api/quotes/read-document', 'quotesReadDocument'],
      ['POST', '/api/quotes/format-scope', 'quotesFormatScope'],
      ['POST', '/api/quotes/compare', 'quotesCompare'],
      ['POST', '/api/quotes/parse-csv', 'quotesParseCsv'],
      // Tasks
      ['GET', '/api/tasks', 'tasksList'],
      ['POST', '/api/tasks', 'tasksCreate'],
      // Projects
      ['GET', '/api/projects', 'projectsList'],
      ['POST', '/api/projects', 'projectsCreate'],
      // Categories
      ['GET', '/api/categories', 'categoriesList'],
      // Transactions
      ['GET', '/api/transactions', 'transactionsList'],
      ['POST', '/api/transactions/bulk', 'transactionsBulk'],
      ['POST', '/api/costing/import', 'costingImport'],
      ['DELETE', '/api/transactions', 'transactionsDelete'],
      // Rules
      ['GET', '/api/rules', 'rulesList'],
      ['POST', '/api/rules', 'rulesCreate'],
      ['POST', '/api/rules/preview', 'rulesPreview'],
      // P&L
      ['GET', '/api/pnl', 'pnl'],
      // Dashboard
      ['GET', '/api/dashboard', 'dashboard'],
      // Company
      ['GET', '/api/company', 'companyGet'],
      ['PUT', '/api/company', 'companyUpdate'],
      ['GET', '/api/company/prompt', 'companyPrompt'],
      // Templates
      ['GET', '/api/templates', 'templatesList'],
      ['POST', '/api/templates', 'templatesCreate'],
      // Change orders
      ['GET', '/api/changeorders', 'changeordersList'],
      ['POST', '/api/changeorders', 'changeordersCreate'],
      // Statements
      ['GET', '/api/statements', 'statementsList'],
      ['POST', '/api/statements', 'statementsCreate'],
      // Threads
      ['GET', '/api/threads', 'threadsList'],
      ['POST', '/api/threads', 'threadsCreate'],
      // Proposals
      ['GET', '/api/proposals', 'proposalsList'],
      // Assistant
      ['POST', '/api/assistant/chat', 'assistantChat'],
      // Uploads
      ['POST', '/api/upload', 'upload'],
    ];

    // Exact matches first
    for (const [m, p, name] of routes) {
      if (method === m && path === p) return { name, params, path };
    }

    // Parameterized routes
    const paramRoutes = [
      ['PUT', /^\/api\/jobs\/(.+)$/, 'jobsUpdate'],
      ['DELETE', /^\/api\/jobs\/(.+)$/, 'jobsDelete'],
      ['PUT', /^\/api\/clients\/(.+)$/, 'clientsUpdate'],
      ['DELETE', /^\/api\/clients\/(.+)$/, 'clientsDelete'],
      ['PUT', /^\/api\/subs\/(.+)$/, 'subsUpdate'],
      ['DELETE', /^\/api\/subs\/(.+)$/, 'subsDelete'],
      ['PUT', /^\/api\/invoices\/(.+)$/, 'invoicesUpdate'],
      ['DELETE', /^\/api\/invoices\/(.+)$/, 'invoicesDelete'],
      ['PUT', /^\/api\/quotes\/(.+)$/, 'quotesUpdate'],
      ['DELETE', /^\/api\/quotes\/(.+)$/, 'quotesDelete'],
      ['GET', /^\/api\/quotes\/analyze\/(.+)$/, 'quotesAnalyze'],
      ['PUT', /^\/api\/tasks\/(.+)$/, 'tasksUpdate'],
      ['DELETE', /^\/api\/tasks\/(.+)$/, 'tasksDelete'],
      ['PUT', /^\/api\/projects\/(.+)$/, 'projectsUpdate'],
      ['DELETE', /^\/api\/projects\/(.+)$/, 'projectsDelete'],
      ['PATCH', /^\/api\/transactions\/(.+)$/, 'transactionsPatch'],
      ['PATCH', /^\/api\/rules\/(.+)$/, 'rulesUpdate'],
      ['DELETE', /^\/api\/rules\/(.+)$/, 'rulesDelete'],
      ['PUT', /^\/api\/users\/(.+)$/, 'usersUpdate'],
      ['DELETE', /^\/api\/users\/(.+)$/, 'usersDelete'],
      ['GET', /^\/api\/pnl\/(.+)$/, 'pnlProject'],
      ['GET', /^\/api\/changeorders\/(.+)\/print$/, 'changeorderPrint'],
      ['GET', /^\/api\/changeorders\/(.+)$/, 'changeorderGet'],
      ['PATCH', /^\/api\/changeorders\/(.+)$/, 'changeorderPatch'],
      ['DELETE', /^\/api\/changeorders\/(.+)$/, 'changeorderDelete'],
      ['GET', /^\/api\/statements\/(.+)\/print$/, 'statementPrint'],
      ['GET', /^\/api\/statements\/(.+)$/, 'statementGet'],
      ['DELETE', /^\/api\/statements\/(.+)$/, 'statementDelete'],
      ['GET', /^\/api\/threads\/(.+)$/, 'threadGet'],
      ['PATCH', /^\/api\/threads\/(.+)$/, 'threadPatch'],
      ['DELETE', /^\/api\/threads\/(.+)$/, 'threadDelete'],
      ['GET', /^\/api\/proposals\/(.+)$/, 'proposalGet'],
      ['POST', /^\/api\/proposals\/(.+)\/confirm$/, 'proposalConfirm'],
      ['POST', /^\/api\/proposals\/(.+)\/discard$/, 'proposalDiscard'],
      ['GET', /^\/api\/uploads\/(.+)$/, 'uploadGet'],
    ];

    for (const [m, re, name] of paramRoutes) {
      if (method === m) {
        const match = path.match(re);
        if (match) return { name, params: { ...params, id: match[1] }, path };
      }
    }

    return null;
  }

  // ── JSON response helper ─────────────────────────────────────────
  function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function err(msg, status = 400) {
    return json({ error: msg }, status);
  }

  // ── Dashboard computation ────────────────────────────────────────
  function computeDashboard() {
    const activeProjects = db.projects.filter(p => p.status === 'active');
    const owedInvoices = db.invoices.filter(i => i.type === 'client' && !['paid', 'collected'].includes(i.status));
    const owedCents = Math.round(owedInvoices.reduce((s, i) => s + (i.total || 0), 0) * 100);
    const pendingCOs = db.changeorders.filter(co => co.status === 'pending');
    const pendingCOCents = pendingCOs.reduce((s, co) => s + (co.totalCents || 0), 0);
    const approvedCOs = db.changeorders.filter(co => co.status === 'approved');
    const approvedCOCents = approvedCOs.reduce((s, co) => s + (co.totalCents || 0), 0);

    // Count how many active projects have statements vs not
    const stmtProjectIds = new Set(db.statements.map(s => s.projectId));
    const owedFromProjects = activeProjects.filter(p => stmtProjectIds.has(p.id)).length;
    const projectsWithoutStatement = activeProjects.length - owedFromProjects;

    // Uncategorized/untagged transactions
    const uncategorisedTxns = db.transactions.filter(t => !t.categoryId);
    const uncategorisedCount = uncategorisedTxns.length;
    const uncategorisedSpendCents = uncategorisedTxns.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const untaggedCount = db.transactions.filter(t => !t.projectId && t.amount < 0).length;

    // Pending change orders for the todo section
    const pendingChangeOrders = pendingCOs.map((co) => ({
      number: co.number || co.id,
      scope: co.scope || co.title || co.description || '',
      projectName: co.projectName || '',
      totalCents: co.totalCents || 0,
    }));

    // Over-budget projects
    const overBudget = [];
    for (const p of activeProjects) {
      if (!p.budgetCents) continue;
      const spentCents = db.transactions.filter(t => t.projectId === p.id && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
      if (spentCents > p.budgetCents) {
        overBudget.push({ name: p.name, spentCents, budgetCents: p.budgetCents, overByCents: spentCents - p.budgetCents });
      }
    }

    // Project summaries for the table
    const projectsList = db.projects.map(p => {
      const spentCents = db.transactions.filter(t => t.projectId === p.id && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
      const receivedCents = db.transactions.filter(t => t.projectId === p.id && t.amount > 0).reduce((s, t) => s + t.amount, 0);
      const budgetUsedPercent = p.budgetCents > 0 ? Math.round(spentCents / p.budgetCents * 100) : 0;
      const pCOs = db.changeorders.filter(co => co.projectId === p.id);
      const approvedCOCentsP = pCOs.filter(co => co.status === 'approved').reduce((s, co) => s + (co.totalCents || 0), 0);
      const pendingCOCountP = pCOs.filter(co => co.status === 'pending').length;
      const stmt = computeStatement(p.id);
      const balanceDueCents = stmt ? (stmt.balanceDueCents || 0) : 0;
      return {
        id: p.id, name: p.name, client: p.clientName || '', status: p.status,
        budgetCents: p.budgetCents || 0, budgetUsedPercent, overBudget: spentCents > (p.budgetCents || Infinity),
        receivedCents, spentCents, approvedChangeOrderCents: approvedCOCentsP,
        pendingChangeOrders: pendingCOCountP, hasStatement: !!stmt, balanceDueCents,
      };
    });

    return {
      headline: {
        owedCents, projectsWithoutStatement, owedFromProjects,
        pendingChangeOrderCents: pendingCOCents, pendingChangeOrderCount: pendingCOs.length,
        approvedChangeOrderCents: approvedCOCents,
        activeProjects: activeProjects.length, totalProjects: db.projects.length,
      },
      pendingChangeOrders,
      overBudget,
      attention: { uncategorisedCount, uncategorisedSpendCents, untaggedCount },
      projects: projectsList,
    };
  }

  // ── P&L computation ──────────────────────────────────────────────
  function computePnlSummary() {
    // Returns the shape the costing.js pnl tab expects
    function projectPnl(p) {
      const pJobs = db.jobs.filter(j => j.projectId === p.id);
      const txns = db.transactions.filter(t => t.projectId === p.id);
      const spentCents = txns.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
      const receivedCents = txns.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
      const clientInvs = db.invoices.filter(i => i.type === 'client' && pJobs.some(j => j.id === i.jobId));
      const billedCents = clientInvs.reduce((s, i) => s + Math.round((i.total || 0) * 100), 0);
      const paidInvs = clientInvs.filter(i => ['paid', 'collected'].includes(i.status));
      const paidCents = paidInvs.reduce((s, i) => s + Math.round((i.total || 0) * 100), 0);
      const outstandingCents = billedCents - paidCents;
      const netCents = receivedCents - spentCents;
      const budgetUsedPercent = p.budgetCents > 0 ? Math.round(spentCents / p.budgetCents * 100) : 0;
      return {
        id: p.id, name: p.name, client: p.clientName || '',
        budgetCents: p.budgetCents || null, budgetUsedPercent,
        overBudget: p.budgetCents ? spentCents > p.budgetCents : false,
        outstandingCents: billedCents > 0 ? outstandingCents : null,
        billedCents, billedCount: clientInvs.length,
        receivedCents, spentCents, transactionCount: txns.length, netCents,
      };
    }

    const projectsData = db.projects.map(projectPnl);

    // Untagged transactions
    const untagged = db.transactions.filter(t => !t.projectId);
    const untaggedData = {
      receivedCents: untagged.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0),
      spentCents: untagged.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0),
      transactionCount: untagged.length,
      netCents: untagged.reduce((s, t) => s + t.amount, 0),
    };

    const allTxns = db.transactions;
    const totalBilledCents = db.invoices.filter(i => i.type === 'client').reduce((s, i) => s + Math.round((i.total || 0) * 100), 0);
    const totals = {
      billedCents: totalBilledCents,
      receivedCents: allTxns.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0),
      spentCents: allTxns.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0),
      netCents: allTxns.reduce((s, t) => s + t.amount, 0),
    };

    return { projects: projectsData, untagged: untaggedData, totals };
  }

  function computePnlDetail(projectId) {
    // Returns the shape for GET /api/pnl/:projectId
    const project = db.projects.find(p => p.id === projectId);
    const name = project ? project.name : 'Unknown';
    const txns = db.transactions.filter(t => t.projectId === projectId && t.amount < 0);
    const byCat = {};
    for (const t of txns) {
      const catId = t.categoryId || 'uncategorized';
      const cat = db.categories.find(c => c.id === catId);
      const catName = cat ? cat.name : 'Uncategorized';
      if (!byCat[catName]) byCat[catName] = { cents: 0, rows: 0 };
      byCat[catName].cents += Math.abs(t.amount);
      byCat[catName].rows += 1;
    }
    const categories = Object.entries(byCat)
      .map(([category, v]) => ({ category, cents: v.cents, rows: v.rows }))
      .sort((a, b) => b.cents - a.cents);
    return { name, categories };
  }

  // ── Statement computation ────────────────────────────────────────
  function computeStatement(projectId) {
    const project = db.projects.find(p => p.id === projectId);
    if (!project) return null;
    const pJobs = db.jobs.filter(j => j.projectId === projectId);
    const clientInvs = db.invoices.filter(i => i.type === 'client' && pJobs.some(j => j.id === i.jobId));
    const cos = db.changeorders.filter(co => co.projectId === projectId);
    const approvedCOs = cos.filter(co => co.status === 'approved');
    const materialTxns = db.transactions.filter(t => t.projectId === projectId && t.categoryId === 'cat-materials');

    // All values in cents for stmtMoney()
    const originalScopeCents = Math.round(pJobs.reduce((s, j) => s + (j.estimate || 0), 0) * 100);
    const changeOrdersCents = approvedCOs.reduce((s, co) => s + (co.totalCents || 0), 0);
    const materialsCents = materialTxns.reduce((s, t) => s + Math.abs(t.amount), 0); // already cents
    const totalCents = originalScopeCents + changeOrdersCents + materialsCents;
    const totalPaidCents = Math.round(clientInvs.filter(i => ['paid', 'collected'].includes(i.status)).reduce((s, i) => s + (i.total || 0), 0) * 100);
    const balanceDueCents = totalCents - totalPaidCents;

    return {
      projectId, projectName: project.name, clientName: project.clientName,
      originalScopeCents, changeOrdersCents, materialsCents,
      totalCents, totalPaidCents, balanceDueCents,
      changeOrders: approvedCOs, materials: materialTxns,
      updatedAt: iso(),
    };
  }

  // ── Handlers ─────────────────────────────────────────────────────
  const handlers = {
    // Auth
    auth: (body) => json({ token: 'demo-token', username: body?.username || 'demo', role: 'admin' }),
    authLogout: () => json({ ok: true }),
    authMe: () => json({ username: sessionStorage.getItem('irb_user') || 'demo', role: 'admin' }),

    // Config
    config: () => json({ connected: false, calendarName: '' }),
    setupConnect: () => json({ calendars: [{ url: 'demo://cal', name: 'Demo Calendar' }] }),
    setupSelect: () => json({ synced: 0 }),
    setupDisconnect: () => json({ ok: true }),

    // Users
    usersList: () => json(db.users),
    usersCreate: (body) => { const u = { id: uid(), ...body, role: body.role || 'user' }; db.users.push(u); return json(u); },
    usersUpdate: (body, p) => { db.users = db.users.map(u => u.id === p.id ? { ...u, ...body } : u); return json({ ok: true }); },
    usersDelete: (_, p) => { db.users = db.users.filter(u => u.id !== p.id); return json({ ok: true }); },
    usersChangePassword: () => json({ ok: true }),

    // Jobs
    jobsList: () => json(db.jobs),
    jobsCreate: (body) => {
      const job = { id: uid(), ...body, createdBy: 'demo', created: iso(), _synced: false };
      db.jobs.push(job); persist('jobs');
      return json({ job, sync: { synced: false } });
    },
    jobsUpdate: (body, p) => {
      db.jobs = db.jobs.map(j => j.id === p.id ? { ...j, ...body } : j);
      persist('jobs');
      const job = db.jobs.find(j => j.id === p.id);
      return json({ job, sync: { synced: false } });
    },
    jobsDelete: (_, p) => { db.jobs = db.jobs.filter(j => j.id !== p.id); persist('jobs'); return json({ ok: true }); },

    // Clients
    clientsList: () => json(db.clients),
    clientsCreate: (body) => { const c = { id: uid(), ...body, created: iso() }; db.clients.push(c); persist('clients'); return json(c); },
    clientsUpdate: (body, p) => { db.clients = db.clients.map(c => c.id === p.id ? { ...c, ...body } : c); persist('clients'); return json(db.clients.find(c => c.id === p.id)); },
    clientsDelete: (_, p) => { db.clients = db.clients.filter(c => c.id !== p.id); persist('clients'); return json({ ok: true }); },

    // Subs
    subsList: () => json(db.subs),
    subsCreate: (body) => { const s = { id: uid(), ...body, created: iso() }; db.subs.push(s); persist('subs'); return json(s); },
    subsUpdate: (body, p) => { db.subs = db.subs.map(s => s.id === p.id ? { ...s, ...body } : s); persist('subs'); return json(db.subs.find(s => s.id === p.id)); },
    subsDelete: (_, p) => { db.subs = db.subs.filter(s => s.id !== p.id); persist('subs'); return json({ ok: true }); },

    // Invoices
    invoicesList: (_, p) => {
      let list = db.invoices;
      if (p.type) list = list.filter(i => i.type === p.type);
      return json(list);
    },
    invoicesCreate: (body) => {
      const inv = { id: uid(), ...body, invoiceNumber: body.invoiceNumber || nextInvNum(body.type), created: iso() };
      db.invoices.push(inv); persist('invoices');
      return json(inv);
    },
    invoicesUpdate: (body, p) => { db.invoices = db.invoices.map(i => i.id === p.id ? { ...i, ...body } : i); persist('invoices'); return json(db.invoices.find(i => i.id === p.id)); },
    invoicesDelete: (_, p) => { db.invoices = db.invoices.filter(i => i.id !== p.id); persist('invoices'); return json({ ok: true }); },

    // Quotes
    quotesList: (_, p) => {
      let list = db.quotes;
      if (p.jobId) list = list.filter(q => q.jobId === p.jobId);
      if (p.subId) list = list.filter(q => q.subId === p.subId);
      return json(list);
    },
    quotesCreate: (body) => { const q = { id: uid(), ...body, created: iso() }; db.quotes.push(q); persist('quotes'); return json(q); },
    quotesUpdate: (body, p) => { db.quotes = db.quotes.map(q => q.id === p.id ? { ...q, ...body } : q); persist('quotes'); return json(db.quotes.find(q => q.id === p.id)); },
    quotesDelete: (_, p) => { db.quotes = db.quotes.filter(q => q.id !== p.id); persist('quotes'); return json({ ok: true }); },
    quotesAnalyze: (_, p) => json({ analysis: 'Demo mode: Quote analysis not available. Compare quotes manually using the comparison tool above.' }),
    quotesReadDocument: () => json({ trade: 'General', total: 5000, scope: 'Demo: document reading is disabled in this demo.', laborCost: 3000, materialCost: 2000, vendorName: 'Demo Vendor', lineItems: [], notes: '', validUntil: '' }),
    quotesFormatScope: (body) => json({ formatted: body.scope || 'Formatted scope text.' }),
    quotesCompare: () => json({ analysis: 'Demo mode: AI comparison is disabled. Use the manual comparison tool to compare quotes side by side.' }),
    quotesParseCsv: () => json({ rows: [{ trade: 'General', subName: 'Demo Vendor', amount: 1000, scope: 'Sample CSV row' }], headers: [] }),

    // Tasks
    tasksList: () => json(db.tasks),
    tasksCreate: (body) => { const t = { id: uid(), ...body, createdBy: 'demo', created: iso() }; db.tasks.push(t); persist('tasks'); return json(t); },
    tasksUpdate: (body, p) => {
      db.tasks = db.tasks.map(t => t.id === p.id ? { ...t, ...body } : t);
      // Handle recurring task completion
      const task = db.tasks.find(t => t.id === p.id);
      if (task && task.recurring && body.status === 'done' && task.recurNext) {
        const clone = { ...task, id: uid(), status: 'todo', date: task.recurNext, created: iso() };
        // Compute next recurrence
        const nd = new Date(task.recurNext + 'T00:00:00');
        const freq = task.recurFreq || 'weekly';
        if (freq === 'daily') nd.setDate(nd.getDate() + 1);
        else if (freq === 'weekly') nd.setDate(nd.getDate() + 7);
        else if (freq === 'biweekly') nd.setDate(nd.getDate() + 14);
        else if (freq === 'monthly') nd.setMonth(nd.getMonth() + 1);
        else if (freq === 'quarterly') nd.setMonth(nd.getMonth() + 3);
        else if (freq === 'yearly') nd.setFullYear(nd.getFullYear() + 1);
        clone.recurNext = ds(nd);
        db.tasks.push(clone);
      }
      persist('tasks');
      return json(task);
    },
    tasksDelete: (_, p) => { db.tasks = db.tasks.filter(t => t.id !== p.id); persist('tasks'); return json({ ok: true }); },

    // Projects
    projectsList: () => json(db.projects),
    projectsCreate: (body) => { const p = { id: uid(), ...body, createdBy: 'demo', created: iso() }; db.projects.push(p); persist('projects'); return json(p); },
    projectsUpdate: (body, p) => {
      db.projects = db.projects.map(proj => proj.id === p.id ? { ...proj, ...body } : proj);
      // If jobIds changed, update jobs' projectId
      if (body.jobIds) {
        const proj = db.projects.find(proj => proj.id === p.id);
        if (proj) {
          db.jobs.forEach(j => {
            if (body.jobIds.includes(j.id)) j.projectId = p.id;
            else if (j.projectId === p.id) delete j.projectId;
          });
          persist('jobs');
        }
      }
      persist('projects');
      return json(db.projects.find(proj => proj.id === p.id));
    },
    projectsDelete: (_, p) => {
      db.jobs.forEach(j => { if (j.projectId === p.id) delete j.projectId; });
      db.projects = db.projects.filter(proj => proj.id !== p.id);
      persist('projects'); persist('jobs');
      return json({ ok: true });
    },

    // Categories
    categoriesList: () => json(db.categories),

    // Transactions
    transactionsList: (_, p) => {
      let list = [...db.transactions];
      if (p.status === 'uncategorized') list = list.filter(t => !t.categoryId);
      else if (p.status === 'categorized') list = list.filter(t => !!t.categoryId);
      else if (p.status === 'rule') list = list.filter(t => t.source === 'rule');
      else if (p.status === 'manual') list = list.filter(t => t.source === 'manual');
      if (p.categoryId) list = list.filter(t => t.categoryId === p.categoryId);
      if (p.projectId) list = list.filter(t => t.projectId === p.projectId);
      if (p.dateFrom) list = list.filter(t => t.date >= p.dateFrom);
      if (p.dateTo) list = list.filter(t => t.date <= p.dateTo);
      if (p.q) { const q = p.q.toLowerCase(); list = list.filter(t => (t.description || '').toLowerCase().includes(q)); }
      list.sort((a, b) => b.date.localeCompare(a.date));
      const perPage = parseInt(p.perPage) || 100;
      const total = list.length;
      const uncategorized = db.transactions.filter(t => !t.categoryId).length;
      const netCents = list.reduce((s, t) => s + t.amount, 0);
      const pageCount = Math.max(1, Math.ceil(total / perPage));
      const page = Math.min(parseInt(p.page) || 1, pageCount);
      const rows = list.slice((page - 1) * perPage, page * perPage).map(t => ({
        id: t.id, date: t.date, description: t.description, amount: t.amount,
        category_id: t.categoryId || null, project_id: t.projectId || null,
        categorized_by: t.source || null, rule_match: t.source === 'rule' ? t.categoryId : null,
      }));
      return json({ rows, total, uncategorized, netCents, pageCount, perPage });
    },
    transactionsPatch: (body, p) => {
      db.transactions = db.transactions.map(t => t.id === p.id ? { ...t, ...body, source: body.source || 'manual' } : t);
      persist('transactions');
      const t = db.transactions.find(t => t.id === p.id);
      return json({ ...t, category_id: t.categoryId || null, project_id: t.projectId || null, categorized_by: t.source || null });
    },
    transactionsBulk: (body) => {
      const { ids, categoryId, projectId } = body;
      if (ids) {
        db.transactions = db.transactions.map(t => {
          if (!ids.includes(t.id)) return t;
          const upd = { ...t, source: 'manual' };
          if (categoryId !== undefined) upd.categoryId = categoryId;
          if (projectId !== undefined) upd.projectId = projectId;
          return upd;
        });
        persist('transactions');
      }
      return json({ updated: (ids || []).length });
    },
    costingImport: () => json({ imported: 0, parsed: 0, skippedExisting: 0, skippedDuplicateInFile: 0, categorized: 0, unmatched: 0, importedCents: 0, ruleHits: 0, errors: [], message: 'Demo mode: CSV import is simulated. Use the existing sample transactions to explore costing features.' }),
    transactionsDelete: () => { db.transactions = []; persist('transactions'); return json({ ok: true }); },

    // Rules
    rulesList: () => {
      return json(db.rules.map(r => {
        const cat = db.categories.find(c => c.id === r.categoryId);
        const fired = db.transactions.filter(t => t.source === 'rule' && matchesRule(t, r)).length;
        return {
          id: r.id, priority: r.priority || 100,
          match_value: r.matchText || r.matchValue || '',
          match_type: r.matchType || 'substring',
          category_id: r.categoryId, category_name: cat ? cat.name : '',
          project_id: r.projectId || null, fired, active: r.active !== false,
        };
      }));
    },
    rulesCreate: (body) => {
      const rule = {
        id: uid(),
        matchText: body.matchValue || body.matchText || '',
        matchType: body.matchType || 'substring',
        categoryId: body.categoryId,
        projectId: body.projectId || '',
        priority: body.priority || 100,
        active: true,
        created: iso(),
      };
      db.rules.push(rule);
      let categorized = 0;
      if (body.applyNow !== false) {
        for (const t of db.transactions) {
          if (t.categoryId && t.source === 'manual') continue;
          if (matchesRule(t, rule)) {
            t.categoryId = rule.categoryId;
            if (rule.projectId) t.projectId = rule.projectId;
            t.source = 'rule';
            categorized++;
          }
        }
      }
      persist('rules'); persist('transactions');
      return json({ ...rule, categorized });
    },
    rulesPreview: (body) => {
      const draft = { matchText: body.matchValue || '', matchType: body.matchType || 'substring' };
      const uncategorized = db.transactions.filter(t => !t.categoryId || t.source !== 'manual');
      const matched = uncategorized.filter(t => matchesRule(t, draft));
      const count = matched.length;
      const samples = matched.slice(0, 5).map(t => ({ date: t.date, description: t.description, amount: t.amount }));
      const pendingTotal = uncategorized.length;
      return json({ count, samples, pendingTotal });
    },
    rulesUpdate: (body, p) => {
      db.rules = db.rules.map(r => r.id === p.id ? { ...r, ...body } : r);
      persist('rules');
      return json(db.rules.find(r => r.id === p.id));
    },
    rulesDelete: (_, p) => { db.rules = db.rules.filter(r => r.id !== p.id); persist('rules'); return json({ ok: true }); },

    // P&L
    pnl: () => json(computePnlSummary()),
    pnlProject: (_, p) => json(computePnlDetail(p.id)),

    // Dashboard
    dashboard: () => json(computeDashboard()),

    // Company
    companyGet: () => json({ company: db.company, templates: db.templates, aiReady: false, model: 'demo' }),
    companyUpdate: (body) => { Object.assign(db.company, body); persist('company'); return json(db.company); },
    companyPrompt: () => json({ prompt: 'AI: Demo mode (scripted responses). The P.E.A.K. assistant uses pre-programmed responses in this demo.' }),

    // Templates
    templatesList: () => json(db.templates),
    templatesCreate: (body) => { const t = { id: uid(), ...body, created: iso() }; db.templates.push(t); persist('templates'); return json(t); },

    // Change orders
    changeordersList: () => json(db.changeorders),
    changeordersCreate: (body) => { const co = { id: uid(), ...body, created: iso() }; db.changeorders.push(co); persist('changeorders'); return json(co); },
    changeorderGet: (_, p) => { const co = db.changeorders.find(c => c.id === p.id); return co ? json(co) : err('Not found', 404); },
    changeorderPatch: (body, p) => { db.changeorders = db.changeorders.map(c => c.id === p.id ? { ...c, ...body } : c); persist('changeorders'); return json(db.changeorders.find(c => c.id === p.id)); },
    changeorderDelete: (_, p) => { db.changeorders = db.changeorders.filter(c => c.id !== p.id); persist('changeorders'); return json({ ok: true }); },
    changeorderPrint: (_, p) => {
      const co = db.changeorders.find(c => c.id === p.id);
      if (!co) return err('Not found', 404);
      const html = `<html><head><title>Change Order ${co.number || co.id}</title></head><body><h1>Change Order ${co.number || co.id}</h1><p>${co.scope || ''}</p><p>Amount: $${((co.totalCents || 0) / 100).toFixed(2)}</p></body></html>`;
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } });
    },

    // Statements
    statementsList: () => {
      const stmts = db.projects.filter(p => p.status === 'active').map(p => computeStatement(p.id)).filter(Boolean);
      return json(stmts);
    },
    statementsCreate: (body) => {
      const stmt = computeStatement(body.projectId);
      if (stmt) { stmt.frozen = true; stmt.id = uid(); db.statements.push(stmt); persist('statements'); }
      return json(stmt || {});
    },
    statementGet: (_, p) => {
      const stmt = computeStatement(p.id);
      return json(stmt || {});
    },
    statementDelete: (_, p) => { db.statements = db.statements.filter(s => s.projectId !== p.id); persist('statements'); return json({ ok: true }); },
    statementPrint: (_, p) => {
      const stmt = computeStatement(p.id);
      if (!stmt) return err('Not found', 404);
      const html = `<html><head><title>Statement - ${stmt.projectName}</title></head><body><h1>${stmt.projectName}</h1><p>Total: $${(stmt.totalCents / 100).toFixed(2)}</p><p>Paid: $${(stmt.totalPaidCents / 100).toFixed(2)}</p><p>Balance Due: $${(stmt.balanceDueCents / 100).toFixed(2)}</p></body></html>`;
      return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } });
    },

    // Threads
    threadsList: () => json(db.threads.map(t => ({ id: t.id, title: t.title, created: t.created }))),
    threadsCreate: (body) => { const t = { id: uid(), title: body.title || 'New conversation', messages: [], created: iso() }; db.threads.push(t); persist('threads'); return json(t); },
    threadGet: (_, p) => { const t = db.threads.find(t => t.id === p.id); return t ? json(t) : err('Not found', 404); },
    threadPatch: (body, p) => { db.threads = db.threads.map(t => t.id === p.id ? { ...t, ...body } : t); persist('threads'); return json({ ok: true }); },
    threadDelete: (_, p) => { db.threads = db.threads.filter(t => t.id !== p.id); persist('threads'); return json({ ok: true }); },

    // Proposals
    proposalsList: (_, p) => {
      let list = db.proposals;
      if (p.threadId) list = list.filter(pr => pr.threadId === p.threadId);
      return json(list);
    },
    proposalGet: (_, p) => { const pr = db.proposals.find(x => x.id === p.id); return pr ? json(pr) : err('Not found', 404); },
    proposalConfirm: (_, p) => {
      const pr = db.proposals.find(x => x.id === p.id);
      if (!pr) return err('Not found', 404);
      pr.status = 'confirmed';
      // Execute the proposal
      let result = {};
      if (pr.kind === 'change_order' && pr.payload) {
        const co = { id: uid(), ...pr.payload, created: iso() };
        db.changeorders.push(co); persist('changeorders');
        result = co;
      } else if (pr.kind === 'project' && pr.payload) {
        const proj = { id: uid(), ...pr.payload, createdBy: 'demo', created: iso() };
        db.projects.push(proj); persist('projects');
        result = proj;
      } else if (pr.kind === 'statement' && pr.payload) {
        const stmt = computeStatement(pr.payload.projectId);
        if (stmt) { stmt.frozen = true; stmt.id = uid(); db.statements.push(stmt); persist('statements'); result = stmt; }
      } else if (pr.kind === 'job' && pr.payload) {
        const job = { id: uid(), ...pr.payload, createdBy: 'demo', created: iso() };
        db.jobs.push(job); persist('jobs');
        result = { job, sync: { synced: false } };
      } else if (pr.kind === 'reschedule' && pr.payload) {
        db.jobs = db.jobs.map(j => j.id === pr.payload.jobId ? { ...j, date: pr.payload.date, time: pr.payload.time } : j);
        persist('jobs');
        result = db.jobs.find(j => j.id === pr.payload.jobId);
      }
      persist('proposals');
      return json({ proposal: pr, result });
    },
    proposalDiscard: (_, p) => {
      db.proposals = db.proposals.filter(x => x.id !== p.id);
      persist('proposals');
      return json({ ok: true });
    },

    // Assistant chat - returns SSE stream
    assistantChat: async (body) => {
      return handleAssistantChat(body);
    },

    // Upload
    upload: () => json({ fileId: 'demo-file-' + uid(), message: 'File upload simulated in demo mode.' }),
    uploadGet: () => json({ content: 'Demo mode: file content not available.' }),
  };

  // ── Rule matching helper ─────────────────────────────────────────
  function matchesRule(txn, rule) {
    const desc = (txn.description || '').toUpperCase();
    const match = (rule.matchText || '').toUpperCase();
    if (rule.matchType === 'exact') return desc === match;
    if (rule.matchType === 'prefix') return desc.startsWith(match);
    return desc.includes(match); // substring
  }

  function applyRule(rule) {
    for (const t of db.transactions) {
      if (t.categoryId && t.source === 'manual') continue; // Don't override manual
      if (matchesRule(t, rule)) {
        t.categoryId = rule.categoryId;
        if (rule.projectId) t.projectId = rule.projectId;
        t.source = 'rule';
      }
    }
  }

  // ── P.E.A.K. Assistant (scripted) ────────────────────────────────
  function handleAssistantChat(body) {
    const text = (body.text || '').toLowerCase().trim();
    let threadId = body.threadId;

    // Create thread if needed
    if (!threadId) {
      threadId = uid();
      const title = (body.text || '').slice(0, 50) || 'Conversation';
      db.threads.push({ id: threadId, title, messages: [], created: iso() });
    }

    // Store user message
    const thread = db.threads.find(t => t.id === threadId);
    if (thread) {
      thread.messages.push({ role: 'user', content: body.text || '' });
    }

    // Intent matching
    let reply = '';
    let pending = [];
    const tools = [];

    if (text.match(/today|today's|what.*today/)) {
      tools.push({ name: 'lookup_jobs', state: 'done' });
      const todayJobs = db.jobs.filter(j => j.date === todayStr() && j.jobStatus !== 'completed');
      const todayTasks = db.tasks.filter(t => t.date === todayStr() && t.status !== 'done');
      reply = `You have **${todayJobs.length} job(s)** and **${todayTasks.length} task(s)** today:\n\n`;
      if (todayJobs.length) {
        reply += todayJobs.map(j => `- **${j.name}** (${j.client}) at ${j.time || 'TBD'}`).join('\n') + '\n\n';
      }
      if (todayTasks.length) {
        reply += 'Tasks:\n' + todayTasks.map(t => `- ${t.title}${t.time ? ' at ' + t.time : ''}`).join('\n');
      }
      if (!todayJobs.length && !todayTasks.length) reply = 'Your schedule is clear today. No jobs or tasks scheduled.';
    } else if (text.match(/this week|week ahead|schedule/)) {
      tools.push({ name: 'lookup_jobs', state: 'done' });
      const weekEnd = addDays(TODAY, 7);
      const weekJobs = db.jobs.filter(j => j.date >= todayStr() && j.date <= ds(weekEnd) && j.jobStatus !== 'completed');
      reply = `Here's your schedule for the next 7 days (**${weekJobs.length} jobs**):\n\n`;
      weekJobs.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      reply += weekJobs.map(j => `- **${j.date}** — ${j.name} (${j.client})`).join('\n');
      if (!weekJobs.length) reply = 'No jobs scheduled for this week.';
    } else if (text.match(/overdue.*invoice|unpaid|outstanding|owed/)) {
      tools.push({ name: 'lookup_invoices', state: 'done' });
      const outstanding = db.invoices.filter(i => i.type === 'client' && !['paid', 'collected'].includes(i.status));
      const total = outstanding.reduce((s, i) => s + (i.total || 0), 0);
      reply = `You have **${outstanding.length} outstanding invoice(s)** totaling **$${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}**:\n\n`;
      reply += outstanding.map(i => `- **${i.invoiceNumber}** (${i.recipientName}) — $${(i.total || 0).toFixed(2)} — ${i.status}`).join('\n');
      const overdue = outstanding.filter(i => i.status === 'overdue');
      if (overdue.length) reply += `\n\n**${overdue.length}** of these are overdue and need follow-up.`;
    } else if (text.match(/profit|p\s*&\s*l|margin/)) {
      tools.push({ name: 'lookup_transactions', state: 'done' });
      const pnl = computePnlSummary();
      reply = `**Overall P&L Summary:**\n\n`;
      reply += `- Income (bank): $${(pnl.totals.receivedCents / 100).toFixed(2)}\n`;
      reply += `- Expenses (bank): $${(pnl.totals.spentCents / 100).toFixed(2)}\n`;
      reply += `- Net: $${(pnl.totals.netCents / 100).toFixed(2)}\n`;
      reply += `- Total billed (invoices): $${(pnl.totals.billedCents / 100).toFixed(2)}`;
    } else if (text.match(/which sub|recommend.*sub|sub.*recommend/)) {
      tools.push({ name: 'lookup_subs', state: 'done' });
      reply = 'Here are your subcontractors by trade:\n\n';
      reply += db.subs.map(s => {
        const jobCount = db.jobs.filter(j => (j.subIds || []).includes(s.id)).length;
        const quoteCount = db.quotes.filter(q => q.subId === s.id).length;
        return `- **${s.name}** (${s.trade}) — ${jobCount} job(s), ${quoteCount} quote(s)`;
      }).join('\n');
    } else if (text.match(/reschedule|move.*job|change.*date/)) {
      tools.push({ name: 'lookup_jobs', state: 'done' });
      const upcoming = db.jobs.filter(j => j.date >= todayStr() && j.jobStatus !== 'completed');
      if (upcoming.length) {
        // Try to parse a specific request
        const nextTue = addDays(TODAY, (9 - TODAY.getDay()) % 7 || 7);
        const targetJob = upcoming[0];
        const proposal = {
          id: uid(), kind: 'reschedule', status: 'pending', threadId,
          summary: `Reschedule "${targetJob.name}" to ${ds(nextTue)}`,
          lines: [
            { label: 'Job', detail: targetJob.name },
            { label: 'Current date', detail: targetJob.date },
            { label: 'New date', detail: ds(nextTue) },
          ],
          payload: { jobId: targetJob.id, date: ds(nextTue), time: targetJob.time },
        };
        db.proposals.push(proposal); persist('proposals');
        pending = [proposal];
        reply = `I can reschedule **${targetJob.name}** to ${ds(nextTue)}. Review the details below and confirm if that works.`;
      } else {
        reply = 'No upcoming jobs found to reschedule.';
      }
    } else if (text.match(/add.*job|schedule.*job|new.*job/)) {
      tools.push({ name: 'create_job', state: 'done' });
      const nextMon = addDays(TODAY, (8 - TODAY.getDay()) % 7 || 7);
      const proposal = {
        id: uid(), kind: 'job', status: 'pending', threadId,
        summary: 'New drywall job',
        lines: [
          { label: 'Job', detail: 'Drywall Repair' },
          { label: 'Client', detail: db.clients[0]?.name || 'TBD' },
          { label: 'Date', detail: ds(nextMon) },
          { label: 'Time', detail: '08:00' },
        ],
        payload: { name: 'Drywall Repair', client: db.clients[0]?.name || 'TBD', address: db.clients[0]?.address || '', date: ds(nextMon), time: '08:00', duration: 240, estimate: 2500, subIds: ['s4'] },
      };
      db.proposals.push(proposal); persist('proposals');
      pending = [proposal];
      reply = `I've drafted a drywall job for **${ds(nextMon)}**. Review below and confirm to add it to the schedule.`;
    } else if (text.match(/draft.*quote|create.*quote/)) {
      reply = 'To draft a quote, go to the **Quotes** tab and click **+ Add Quote**. You can assign it to a job and subcontractor, then track its status.\n\nI can help you analyze quotes once they\'re entered — just ask "compare quotes for [job name]".';
    } else if (text.match(/change\s*order/)) {
      tools.push({ name: 'lookup_changeorders', state: 'done' });
      const pend = db.changeorders.filter(co => co.status === 'pending');
      const approved = db.changeorders.filter(co => co.status === 'approved');
      reply = `**Change Orders Summary:**\n\n- Pending: ${pend.length} ($${((pend.reduce((s, c) => s + (c.totalCents || 0), 0)) / 100).toLocaleString()})\n- Approved: ${approved.length} ($${((approved.reduce((s, c) => s + (c.totalCents || 0), 0)) / 100).toLocaleString()})\n\n`;
      if (pend.length) {
        reply += 'Pending:\n' + pend.map(c => `- **${c.scope || c.number}** (${c.projectName}) — $${((c.totalCents || 0) / 100).toLocaleString()}`).join('\n');
      }
    } else if (text.match(/over\s*budget|budget/)) {
      tools.push({ name: 'lookup_projects', state: 'done' });
      tools.push({ name: 'lookup_transactions', state: 'done' });
      const active = db.projects.filter(p => p.status === 'active' && p.budgetCents);
      reply = '**Budget Status:**\n\n';
      for (const p of active) {
        const spent = db.transactions.filter(t => t.projectId === p.id && t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
        const pct = p.budgetCents > 0 ? Math.round(spent / p.budgetCents * 100) : 0;
        const status = pct > 90 ? ' (at risk)' : pct > 100 ? ' (OVER BUDGET)' : '';
        reply += `- **${p.name}**: $${(spent / 100).toFixed(0)} / $${(p.budgetCents / 100).toFixed(0)} (${pct}%)${status}\n`;
      }
    } else if (text.match(/help|what can you/)) {
      reply = 'I\'m P.E.A.K., your project assistant. Here are some things I can help with:\n\n' +
        '- **"What\'s on my schedule today?"** — See today\'s jobs and tasks\n' +
        '- **"What am I owed?"** — Check outstanding invoices\n' +
        '- **"Which projects are over budget?"** — Budget status check\n' +
        '- **"Reschedule the next job"** — Move a job to a new date\n' +
        '- **"Show me change orders"** — Review pending/approved COs\n' +
        '- **"What\'s the P&L look like?"** — Profit & loss summary';
    } else {
      // Fallback
      reply = 'This is a demo with scripted responses. Here are some things you can ask:\n\n' +
        '- "What jobs do I have today?"\n' +
        '- "What am I owed right now?"\n' +
        '- "Which projects are over budget?"\n' +
        '- "Show me the P&L"\n' +
        '- "Reschedule a job"';
    }

    // Store assistant message
    if (thread) {
      thread.messages.push({ role: 'assistant', content: reply });
      persist('threads');
    }

    // Build SSE response
    const delay = 600 + Math.random() * 300; // 600-900ms typing delay
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        setTimeout(() => {
          // Send tool events
          for (const tool of tools) {
            controller.enqueue(encoder.encode(`event: tool\ndata: ${JSON.stringify({ name: tool.name, state: 'start' })}\n\n`));
          }
          setTimeout(() => {
            for (const tool of tools) {
              controller.enqueue(encoder.encode(`event: tool\ndata: ${JSON.stringify({ name: tool.name, state: 'done' })}\n\n`));
            }
            // Send done event
            controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ reply, threadId, pending })}\n\n`));
            controller.close();
          }, tools.length ? 400 : 0);
        }, delay);
      },
    });

    return new Response(stream, {
      status: 200,
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  }

  // ── Reset demo data ──────────────────────────────────────────────
  window._demoResetData = function () {
    Object.keys(localStorage).forEach(k => {
      if (k.startsWith(STORAGE_PREFIX)) localStorage.removeItem(k);
    });
    location.reload();
  };

  // ── Monkey-patch fetch ───────────────────────────────────────────
  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input instanceof Request ? input.url : String(input));
    const method = (init?.method || 'GET').toUpperCase();

    // Only intercept API calls
    if (!url.includes('/api/')) return realFetch(input, init);

    const route = matchRoute(method, url);
    if (!route) {
      console.warn('[Demo] Unhandled API route:', method, url);
      return new Response(JSON.stringify({ error: 'Not found (demo)' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    }

    let body = null;
    if (init?.body) {
      try { body = JSON.parse(init.body); } catch (_) { body = {}; }
    }

    const handler = handlers[route.name];
    if (!handler) {
      console.warn('[Demo] No handler for:', route.name);
      return json({ error: 'Not implemented in demo' }, 501);
    }

    try {
      const result = await handler(body, route.params);
      return result;
    } catch (e) {
      console.error('[Demo] Handler error:', route.name, e);
      return json({ error: e.message || 'Demo error' }, 500);
    }
  };

  console.log('[Demo] Backend initialized. All API calls are handled in-browser.');
})();
