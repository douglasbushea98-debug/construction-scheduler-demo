// ── State ─────────────────────────────────────────────────────────
let jobs        = [];
let clients     = [];
let subs        = [];
let invoices    = [];
let quotes      = [];
let tasks       = [];
let projects    = [];
let connected   = false;
let overviewFilter = 'all'; // 'all', 'jobs', 'tasks', 'completed'
let calFilter      = 'all'; // 'all', 'jobs', 'tasks'
let calName     = '';

