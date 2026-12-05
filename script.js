// ============================================================
// Supabase client
// ============================================================
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function phoneToEmail(phone){
  return phone.replace(/[^0-9]/g,'') + '@' + PHONE_EMAIL_DOMAIN;
}

let currentUser = null;
let currentProfile = null; // { id, phone, name, role }

// ============================================================
// Product / pricing config (unchanged)
// ============================================================
const PRODUCTS = {
  "A-BULB": [
    {model:"SOT-9W", qtyCtn:100, tiers:[0.37,0.32,0.3]},
    {model:"SOT-12W", qtyCtn:100, tiers:[0.42,0.37,0.35]},
    {model:"SOT-15W", qtyCtn:100, tiers:[0.5,0.45,0.43]},
  ],
  "T-BULB": [
    {model:"SOT-16W", qtyCtn:50, tiers:[0.7,0.65,0.63]},
    {model:"SOT-20W", qtyCtn:30, tiers:[0.9,0.8,0.7]},
    {model:"SOT-30W", qtyCtn:30, tiers:[1.2,1.0,0.9]},
    {model:"SOT-40W", qtyCtn:30, tiers:[1.5,1.3,1.2]},
    {model:"SOT-50W", qtyCtn:30, tiers:[1.8,1.6,1.5]},
  ],
  "SPOTLIGHT": [
    {model:"SOT-3D10W", qtyCtn:100, tiers:[0.8,0.7,0.6]},
    {model:"SOT-3D18W", qtyCtn:60, tiers:[1.2,1.0,0.7]},
    {model:"SOT-3D36W", qtyCtn:20, tiers:[2.0,1.7,1.5]},
  ],
  "SQUARE EXHAUST": [
    {model:"SOT-100SE", qtyCtn:20, tiers:[3.5,3.2,2.8]},
    {model:"SOT-150SE", qtyCtn:20, tiers:[4.8,4.5,4.2]},
  ],
  "ROUND VENTILATION": [
    {model:"SOT-150RV", qtyCtn:20, tiers:[4.0,3.6,3.3]},
    {model:"SOT-200RV", qtyCtn:10, tiers:[6.0,5.2,4.5]},
  ],
  "SQUARE VENTILATION": [
    {model:"SOT-150SV", qtyCtn:20, tiers:[4.4,4.0,3.6]},
    {model:"SOT-200SV", qtyCtn:10, tiers:[7.2,6.5,5.5]},
    {model:"SOT-250SV", qtyCtn:8, tiers:[8.0,7.0,6.0]},
    {model:"SOT-300SV", qtyCtn:5, tiers:[9.0,8.0,7.0]},
  ],
  "PANEL LIGHT": [
    {model:"SOT-PL600", qtyCtn:10, tiers:[6.0,5.5,5.0]},
  ],
  "FLOOD LIGHT": [
    {model:"SOT-FL100W", qtyCtn:20, tiers:[6.0,5.5,5.0]},
    {model:"SOT-FL200W", qtyCtn:10, tiers:[10.0,9.0,8.0]},
  ],
};

const GOVERNORATES = [
  "عمان","إربد","الزرقاء","البلقاء","المفرق","الكرك",
  "معان","الطفيلة","مادبا","جرش","عجلون","العقبة"
];

const ORDER_STATUSES = ["pending","delivered","cancelled"];
const STATUS_META = {
  pending:   {label:"قيد الانتظار", color:"var(--gold)"},
  delivered: {label:"تم التسليم",   color:"var(--green)"},
  cancelled: {label:"ملغي",         color:"var(--red)"},
};

// ============================================================
// NEW — settings you can edit
// ============================================================
// TARGET_PERIOD: 'month' = the target restarts every month, 'all' = counts all orders ever
// TARGET_BASIS : which orders count toward the target
//   'orders'    = every order that is not cancelled (default)
//   'paid'      = only orders whose money has been received
//   'delivered' = only delivered orders
const TARGET_PERIOD = 'month';
const TARGET_BASIS  = 'orders';

// ============================================================
// NEW — small helpers (safe against missing elements / HTML injection)
// ============================================================
function esc(s){
  return String(s ?? '').replace(/[&<>"']/g, c => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]
  ));
}
// escapes text AND turns any link inside it into a clickable "open map" link
function linkify(text){
  return esc(text).replace(/(https?:\/\/[^\s]+)/g,
    '<a href="$1" target="_blank" rel="noopener">' + tr('فتح الخريطة 📍') + '</a>');
}
function val(id){
  const el = document.getElementById(id);
  return el ? el.value : '';
}
function setVal(id, v){
  const el = document.getElementById(id);
  if(el) el.value = v;
}
function setText(id, t){
  const el = document.getElementById(id);
  if(el) el.textContent = t;
}
function on(id, evt, fn){
  const el = document.getElementById(id);
  if(el) el.addEventListener(evt, fn);
}
function fmtMoney(n){
  return Number(n || 0).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
}

// ---- country / phone rules ----
const HOME_COUNTRY = 'الأردن';
const COUNTRIES = [
  "السعودية","الإمارات","الكويت","قطر","البحرين","عُمان","اليمن","العراق","سوريا","لبنان","فلسطين",
  "مصر","ليبيا","تونس","الجزائر","المغرب","موريتانيا","السودان","جيبوتي","الصومال","جزر القمر",
  "تركيا","إيران","باكستان","الهند","بنغلاديش","أفغانستان","الصين","اليابان","كوريا الجنوبية",
  "ماليزيا","إندونيسيا","سنغافورة","الفلبين","تايلاند","فيتنام","روسيا","أوكرانيا","ألمانيا","فرنسا",
  "المملكة المتحدة","إيطاليا","إسبانيا","هولندا","بلجيكا","سويسرا","السويد","النرويج","الدنمارك",
  "اليونان","قبرص","بولندا","رومانيا","بلغاريا","الولايات المتحدة","كندا","البرازيل","المكسيك",
  "الأرجنتين","أستراليا","نيجيريا","كينيا","إثيوبيا","جنوب أفريقيا","أخرى"
];
// Phone must be international: + country code + number (8-15 digits total), e.g. +962791234567
function normalizePhone(p){ return String(p || '').replace(/[\s\-().]/g, ''); }
function isIntlPhone(p){ return /^\+[1-9]\d{7,14}$/.test(p); }
function sanitizePhoneInput(v){
  v = String(v || '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))   // Arabic digits -> 0-9
    .replace(/[^\d+]/g, '');
  v = v.charAt(0) === '+' ? '+' + v.slice(1).replace(/\+/g, '') : v.replace(/\+/g, '');
  return v.slice(0, 16);
}
let orderClientCountry = HOME_COUNTRY;   // country of the client chosen in the order form

// 'paid' (fully received) | 'partial' | 'unpaid'
function payStatusOf(o){
  const paid = o.amountPaid || 0;
  if(o.total > 0 && paid >= o.total) return 'paid';
  if(paid > 0) return 'partial';
  return 'unpaid';
}
function cleanNumberInput(v){
  return String(v || '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/٫/g, '.')
    .replace(/,/g, '');
}

let rowCount = 0;
let editingOrderId = null;
let editingCreatedAt = null;
let editingStatus = null;
let allOrders = [];
let activeStatusFilter = "";
const orderRowsEl = document.getElementById('orderRows');

function tierIndex(ctns){
  if(ctns >= 50) return 2;
  if(ctns >= 10) return 1;
  return 0;
}
function tierLabel(ctns){
  if(ctns >= 50) return "شريحة 50+ كرتون";
  if(ctns >= 10) return "شريحة 10-49 كرتون";
  if(ctns >= 1) return "شريحة 1-9 كرتون";
  return "";
}

function buildCategoryOptions(){
  let html = '<option value="">اختر الفئة</option>';
  for(const cat in PRODUCTS){
    html += `<option value="${cat}">${cat}</option>`;
  }
  return html;
}
function buildModelOptions(cat){
  if(!cat) return '<option value="">اختر المنتج أولاً</option>';
  let html = '<option value="">اختر الموديل</option>';
  PRODUCTS[cat].forEach((p,i)=>{
    html += `<option value="${i}">${p.model}</option>`;
  });
  return html;
}

function initGovernorateSelects(){
  const formSel = document.getElementById('clientGovernorate');
  formSel.innerHTML = '<option value="">اختر المحافظة</option>' +
    GOVERNORATES.map(g=>`<option value="${g}">${g}</option>`).join('');

  const filterSel = document.getElementById('governorateFilter');
  filterSel.innerHTML = '<option value="">كل المحافظات</option>' +
    GOVERNORATES.map(g=>`<option value="${g}">${g}</option>`).join('');
}

function initStatusFilterSelect(){
  const sel = document.getElementById('statusFilter');
  sel.innerHTML = '<option value="">كل حالات الطلب</option>' +
    ORDER_STATUSES.map(s=>`<option value="${s}">${STATUS_META[s].label}</option>`).join('');
}

function addRow(prefill){
  rowCount++;
  const id = rowCount;
  const div = document.createElement('div');
  div.className = 'order-row';
  div.dataset.id = id;
  div.innerHTML = `
    <button class="remove-btn" onclick="removeRow(${id})">حذف ✕</button>
    <div class="row-grid">
      <div class="field" style="margin-bottom:0">
        <label>الفئة</label>
        <select class="cat-select">${buildCategoryOptions()}</select>
      </div>
      <div class="field" style="margin-bottom:0">
        <label>الموديل</label>
        <select class="model-select">${buildModelOptions('')}</select>
      </div>
    </div>
    <div class="qty-line">
      <div class="field" style="margin-bottom:0">
        <label>عدد الكراتين</label>
        <input type="text" inputmode="numeric" class="ctn-input" placeholder="0">
      </div>
      <div class="field" style="margin-bottom:0">
        <span class="tier-note ctn-info">اختر منتجاً لعرض التفاصيل</span>
      </div>
    </div>
    <div class="line-summary">
      <span class="tier-txt">—</span>
      <span><b class="line-total">0.00 د.أ</b></span>
    </div>
  `;
  orderRowsEl.appendChild(div);

  const catSelect = div.querySelector('.cat-select');
  const modelSelect = div.querySelector('.model-select');
  const ctnInput = div.querySelector('.ctn-input');

  catSelect.addEventListener('change', ()=>{
    modelSelect.innerHTML = buildModelOptions(catSelect.value);
    updateRow(div);
  });
  modelSelect.addEventListener('change', ()=>updateRow(div));
  ctnInput.addEventListener('input', ()=>{
    ctnInput.value = ctnInput.value.replace(/[^0-9]/g,'');
    updateRow(div);
  });

  if(prefill){
    catSelect.value = prefill.cat;
    modelSelect.innerHTML = buildModelOptions(prefill.cat);
    modelSelect.value = prefill.modelIdx;
    ctnInput.value = prefill.ctns;
  }

  updateRow(div);
}

function removeRow(id){
  const el = orderRowsEl.querySelector(`.order-row[data-id="${id}"]`);
  if(el) el.remove();
  updateAll();
}

function updateRow(rowEl){
  const cat = rowEl.querySelector('.cat-select').value;
  const modelIdx = rowEl.querySelector('.model-select').value;
  const ctns = parseInt(rowEl.querySelector('.ctn-input').value || '0', 10);
  const infoEl = rowEl.querySelector('.ctn-info');
  const tierTxt = rowEl.querySelector('.tier-txt');
  const lineTotal = rowEl.querySelector('.line-total');

  if(!cat || modelIdx === ''){
    infoEl.textContent = 'اختر منتجاً لعرض التفاصيل';
    tierTxt.textContent = '—';
    lineTotal.textContent = '0.00 د.أ';
    rowEl.dataset.total = 0;
    delete rowEl.dataset.cat;
    delete rowEl.dataset.modelidx;
    updateAll();
    return;
  }

  const product = PRODUCTS[cat][modelIdx];
  const pieces = ctns * product.qtyCtn;
  const idx = tierIndex(ctns);
  const unitPrice = ctns > 0 ? product.tiers[idx] : product.tiers[0];
  const total = ctns > 0 ? pieces * unitPrice : 0;

  infoEl.textContent = `${product.qtyCtn} قطعة/كرتون × سعر ${unitPrice.toFixed(2)} د.أ`;
  tierTxt.textContent = ctns > 0 ? `${tierLabel(ctns)} — ${pieces} قطعة` : 'أدخل عدد الكراتين';
  lineTotal.textContent = total.toFixed(2) + ' د.أ';
  rowEl.dataset.total = total;
  rowEl.dataset.label = `${product.model} (${ctns} كرتون)`;
  rowEl.dataset.cat = cat;
  rowEl.dataset.modelidx = modelIdx;
  rowEl.dataset.ctns = ctns;

  updateAll();
}

function updateAll(){
  const rows = Array.from(orderRowsEl.querySelectorAll('.order-row'));
  const ticketLines = document.getElementById('ticketLines');
  const grandTotalEl = document.getElementById('grandTotal');

  let grand = 0;
  let linesHtml = '';
  rows.forEach(r=>{
    const total = parseFloat(r.dataset.total || 0);
    if(total > 0){
      grand += total;
      linesHtml += `<div class="ticket-row"><span>${r.dataset.label}</span><span>${total.toFixed(2)} د.أ</span></div>`;
    }
  });

  ticketLines.innerHTML = linesHtml || '<div class="empty-note">لم يتم إضافة منتجات بعد</div>';
  grandTotalEl.textContent = grand.toFixed(2) + ' د.أ';
}

document.getElementById('addRowBtn').addEventListener('click', ()=>addRow());
initGovernorateSelects();
initStatusFilterSelect();
addRow();

document.querySelectorAll('.radio-opt').forEach(opt=>{
  opt.addEventListener('click', ()=>{
    const groupName = opt.querySelector('input').name;
    document.querySelectorAll(`input[name="${groupName}"]`).forEach(inp=>{
      inp.closest('.radio-opt').classList.remove('checked');
    });
    opt.classList.add('checked');
  });
});

document.querySelectorAll('input[name="paymentMethod"]').forEach(inp=>{
  inp.addEventListener('change', ()=>{
    document.getElementById('installmentField').style.display =
      inp.value === 'installment' && inp.checked ? 'block' : 'none';
  });
});

function setRadioValue(name, value){
  document.querySelectorAll(`input[name="${name}"]`).forEach(inp=>{
    const opt = inp.closest('.radio-opt');
    if(inp.value === value){
      inp.checked = true;
      opt.classList.add('checked');
    } else {
      inp.checked = false;
      opt.classList.remove('checked');
    }
  });
}

// ============================================================
// Data mapping: DB row (snake_case) <-> app order object (camelCase)
// ============================================================
function dbRowToOrder(row){
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    userId: row.user_id,
    salesPersonName: row.sales_person_name,
    name: row.name,
    phone: row.phone,
    businessType: row.business_type,
    governorate: row.governorate,
    locationDetail: row.location_detail,
    location: row.location,
    deliveryLocation: row.delivery_location,
    clientId: row.client_id,
    isPaid: !!row.is_paid,
    amountPaid: parseFloat(row.amount_paid || 0),
    paidAt: row.paid_at,
    deliveryDate: row.delivery_date,
    deliveryWindow: row.delivery_window,
    payment: { method: row.payment_method, installments: row.installments },
    status: row.status,
    items: row.items,
    total: parseFloat(row.total)
  };
}

// ============================================================
// Phone-based autofill (limited to orders visible to this user under RLS)
// ============================================================
let autofillTimer = null;
document.getElementById('clientPhone').addEventListener('input', (e)=>{
  clearTimeout(autofillTimer);
  document.getElementById('autofillNote').style.display = 'none';
  if(editingOrderId) return;
  const phone = e.target.value.trim();
  if(phone.length < 7) return;
  autofillTimer = setTimeout(()=>tryAutofillByPhone(phone), 500);
});

async function tryAutofillByPhone(phone){
  try{
    const { data, error } = await sb.from('orders')
      .select('*')
      .eq('phone', phone)
      .order('created_at', {ascending:false})
      .limit(1);
    if(error || !data || data.length === 0) return;
    const latest = dbRowToOrder(data[0]);

    if(!document.getElementById('clientName').value.trim()){
      document.getElementById('clientName').value = latest.name || '';
    }
    if(latest.businessType && !document.querySelector('input[name="businessType"]:checked')){
      setRadioValue('businessType', latest.businessType);
    }
    if(!document.getElementById('clientGovernorate').value){
      document.getElementById('clientGovernorate').value = latest.governorate || '';
    }
    if(!document.getElementById('clientLocationDetail').value.trim()){
      document.getElementById('clientLocationDetail').value = latest.locationDetail || '';
    }
    document.getElementById('autofillNote').style.display = 'block';
  } catch(err){
    console.error(err);
  }
}

// ============================================================
// Tabs
// ============================================================
const tabBtns = document.querySelectorAll('.tab-btn');
const viewOrder = document.getElementById('view-order');
const viewDashboard = document.getElementById('view-dashboard');
const viewUsers = document.getElementById('view-users');
const viewClients = document.getElementById('view-clients');

currentTab = tab;
function showTab(tab){
  tabBtns.forEach(b=>b.classList.toggle('active', b.dataset.tab === tab));
  viewOrder.style.display = tab === 'order' ? 'block' : 'none';
  viewDashboard.style.display = tab === 'dashboard' ? 'block' : 'none';
  viewUsers.style.display = tab === 'users' ? 'block' : 'none';
  if(viewClients) viewClients.style.display = tab === 'clients' ? 'block' : 'none';
  if(tab === 'dashboard') loadDashboard();
  if(tab === 'users') loadUsers();
  if(tab === 'clients') openClientsTab();
  if(tab === 'order') refreshTargetCard();
}

tabBtns.forEach(btn=>{
  btn.addEventListener('click', ()=>showTab(btn.dataset.tab));
});

function resetOrderForm(){
  document.getElementById('clientPhone').value = '';
  document.getElementById('clientName').value = '';
  document.getElementById('clientGovernorate').value = '';
  document.getElementById('clientLocationDetail').value = '';
  document.getElementById('deliveryDate').value = '';
  document.getElementById('deliveryWindow').value = '';
  document.getElementById('installmentCount').value = '';
  document.getElementById('installmentField').style.display = 'none';
  document.getElementById('autofillNote').style.display = 'none';
  setVal('clientSelect', '');
  setVal('deliveryLocation', '');
  orderClientCountry = HOME_COUNTRY;
  hideNote('clientDupNote');
  document.querySelectorAll('.radio-opt').forEach(o=>o.classList.remove('checked'));
  document.querySelectorAll('input[type=radio]').forEach(r=>r.checked = false);
  orderRowsEl.innerHTML = '';
  addRow();
  editingOrderId = null;
  editingCreatedAt = null;
  editingStatus = null;
  document.getElementById('editBanner').style.display = 'none';
  document.getElementById('cancelEditBtn').style.display = 'none';
  document.getElementById('submitBtn').textContent = 'تأكيد الطلب';
  document.getElementById('confirmBox').style.display = 'none';
}

document.getElementById('cancelEditBtn').addEventListener('click', resetOrderForm);

// ============================================================
// Submit: create or update an order
// ============================================================
const submitBtn = document.getElementById('submitBtn');
submitBtn.addEventListener('click', async ()=>{
  const name = document.getElementById('clientName').value.trim();
  const phone = normalizePhone(document.getElementById('clientPhone').value);
  const businessType = document.querySelector('input[name="businessType"]:checked');
  const governorate = document.getElementById('clientGovernorate').value;
  const locationDetail = document.getElementById('clientLocationDetail').value.trim();
  const date = document.getElementById('deliveryDate').value;
  const window_ = document.getElementById('deliveryWindow').value;
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked');
  const installmentCount = parseInt(document.getElementById('installmentCount').value || '0', 10);

  if(!name || !phone || !businessType || (!governorate && orderClientCountry === HOME_COUNTRY) || !date){
    alert('الرجاء تعبئة جميع الحقول المطلوبة (الاسم، الهاتف، نوع النشاط، المحافظة، تاريخ التسليم)');
    return;
  }
  if(!isIntlPhone(phone)){
    alert('رقم الهاتف يجب أن يكون بالصيغة الدولية، مثال: +962791234567');
    return;
  }
  if(!paymentMethod){
    alert('الرجاء اختيار طريقة الدفع');
    return;
  }
  if(paymentMethod.value === 'installment' && (!installmentCount || installmentCount < 2)){
    alert('الرجاء إدخال عدد الأقساط (2 على الأقل)');
    return;
  }

  const rows = Array.from(orderRowsEl.querySelectorAll('.order-row'))
    .filter(r => parseFloat(r.dataset.total || 0) > 0)
    .map(r => ({
      label: r.dataset.label,
      total: parseFloat(r.dataset.total),
      cat: r.dataset.cat,
      modelIdx: r.dataset.modelidx,
      ctns: parseInt(r.dataset.ctns || '0', 10)
    }));

  if(rows.length === 0){
    alert('الرجاء إضافة منتج واحد على الأقل للطلب');
    return;
  }

  const grandTotal = rows.reduce((s,r)=>s+r.total, 0);
  const isEdit = !!editingOrderId;
  const place = orderClientCountry !== HOME_COUNTRY ? orderClientCountry : governorate;
  const location = locationDetail ? `${place} - ${locationDetail}` : place;

  const payload = {
    name, phone,
    business_type: businessType.value,
    governorate,
    location_detail: locationDetail,
    location,
    delivery_date: date,
    delivery_window: window_,
    payment_method: paymentMethod.value,
    installments: paymentMethod.value === 'installment' ? installmentCount : null,
    status: isEdit ? (editingStatus || 'pending') : 'pending',
    items: rows,
    total: grandTotal,
    delivery_location: val('deliveryLocation').trim() || location
  };
  if(!isEdit){
    payload.user_id = currentUser.id;
    payload.sales_person_name = currentProfile.name || currentProfile.phone;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = isEdit ? 'جاري التحديث...' : 'جاري الحفظ...';
  try{
    const cid = await ensureClientId({ name, phone, businessType: businessType.value, governorate, locationDetail, country: orderClientCountry });
    if(cid === false){            // blocked: client belongs to another sales person / user cancelled
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'تحديث الطلب' : 'تأكيد الطلب';
      return;
    }
    payload.client_id = cid;
    const { error } = isEdit
      ? await sb.from('orders').update(payload).eq('id', editingOrderId)
      : await sb.from('orders').insert(payload);

    if(error){
      console.error(error);
      alert('حدث خطأ أثناء حفظ الطلب، الرجاء المحاولة مرة أخرى');
      submitBtn.disabled = false;
      submitBtn.textContent = isEdit ? 'تحديث الطلب' : 'تأكيد الطلب';
      return;
    }
    document.getElementById('confirmBox').textContent = isEdit
      ? '✓ تم تحديث الطلب بنجاح.'
      : '✓ تم تسجيل الطلب بنجاح. سيتم التواصل معك قريباً.';
    document.getElementById('confirmBox').style.display = 'block';
    document.getElementById('confirmBox').scrollIntoView({behavior:'smooth', block:'center'});
    if(isEdit){
      editingOrderId = null;
      editingCreatedAt = null;
      editingStatus = null;
      document.getElementById('editBanner').style.display = 'none';
      document.getElementById('cancelEditBtn').style.display = 'none';
    }
    refreshTargetCard();
  } catch(err){
    console.error(err);
    alert('حدث خطأ أثناء حفظ الطلب، الرجاء المحاولة مرة أخرى');
  }
  submitBtn.disabled = false;
  submitBtn.textContent = isEdit ? 'تحديث الطلب' : 'تأكيد الطلب';
});

// ============================================================
// Dashboard
// ============================================================
async function fetchAllOrders(){
  let q = sb.from('orders').select('*').order('created_at', {ascending:false});
  if(!isAdmin()) q = q.eq('user_id', currentUser.id);   // salesperson: own orders only
  const { data, error } = await q;
  if(error){ console.error(error); return []; }
  return data.map(dbRowToOrder);
}

function paymentLabel(o){
  if(!o.payment || !o.payment.method) return '';
  if(o.payment.method === 'cod') return 'الدفع عند الاستلام';
  return `تقسيط (${o.payment.installments} أقساط)`;
}

function renderStatusSummary(){
  const el = document.getElementById('statusSummary');
  const counts = {};
  ORDER_STATUSES.forEach(s => counts[s] = 0);
  allOrders.forEach(o => { counts[o.status || 'pending']++; });

  el.innerHTML = ORDER_STATUSES.map(s=>{
    const active = activeStatusFilter === s ? 'active' : '';
    return `
      <div class="status-chip ${active}" data-status="${s}" style="border-color:${activeStatusFilter===s ? 'var(--gold)':'var(--line)'}">
        <div class="sc-num" style="color:${STATUS_META[s].color}">${counts[s]}</div>
        <div class="sc-label">${STATUS_META[s].label}</div>
      </div>
    `;
  }).join('');

  renderOrdersChart();
  el.querySelectorAll('.status-chip').forEach(chip=>{
    chip.addEventListener('click', ()=>{
      const s = chip.dataset.status;
      activeStatusFilter = activeStatusFilter === s ? '' : s;
      document.getElementById('statusFilter').value = activeStatusFilter;
      renderStatusSummary();
      applyFiltersAndRender();
    });
  });
}

function renderOrdersList(orders){
  const listEl = document.getElementById('ordersList');

  if(orders.length === 0){
    listEl.innerHTML = '<div class="loading-note">لا توجد طلبات مطابقة</div>';
    return;
  }

  listEl.innerHTML = orders.map(o=>{
    const itemsHtml = (o.items || []).map(i=>`${esc(i.label)} — ${Number(i.total).toFixed(2)} د.أ`).join('<br>');
    const dateStr = new Date(o.createdAt).toLocaleString(localeCode(), {dateStyle:'medium', timeStyle:'short'});
    const payClass = o.payment && o.payment.method === 'installment' ? 'pay-installment' : 'pay-cod';
    const status = o.status || 'pending';
    const statusColor = STATUS_META[status].color;
    const delivered = status === 'delivered';
    const cancelled = status === 'cancelled';
    const paidAmt = o.amountPaid || 0;
    const payState = payStatusOf(o);
    const paid = payState === 'paid';
    const isInstallment = !!(o.payment && o.payment.method === 'installment');
    const statusOptions = ORDER_STATUSES.map(s=>
      `<option value="${s}" ${s===status?'selected':''}>${STATUS_META[s].label}</option>`
    ).join('');
    const canManage = currentProfile.role === 'super_admin' || o.userId === currentUser.id;

    // --- the two signs: delivered? / money received? ---
    const deliveredBadge = cancelled
      ? `<span class="badge badge-cancel">🚫 ملغي</span>`
      : delivered
        ? `<span class="badge badge-ok">🚚 تم التسليم</span>`
        : `<span class="badge badge-no">⏳ لم يُسلَّم بعد</span>`;
    const paidTitle = paid && o.paidAt
      ? `title="${esc(new Date(o.paidAt).toLocaleDateString(localeCode()))}"` : '';
    const paidBadge = payState === 'paid'
      ? `<span class="badge badge-ok" ${paidTitle}>💰 تم استلام المبلغ</span>`
      : payState === 'partial'
        ? `<span class="badge badge-part">🟡 استُلم جزئياً: ${fmtMoney(paidAmt)} / ${fmtMoney(o.total)} د.أ</span>`
        : `<span class="badge badge-no">❌ لم يُستلم المبلغ</span>`;
    // ONLY admins can record money received (installment orders can be partially paid)
    const payBtn = !isAdmin() ? '' : (isInstallment
      ? `<button class="oc-btn edit" onclick="recordPayment('${o.id}')">💰 تسجيل دفعة</button>`
      : `<button class="oc-btn ${paid ? '' : 'edit'}" onclick="recordPayment('${o.id}')">${paid ? '↩ إلغاء الاستلام' : '💰 تم استلام المبلغ'}</button>`);

    const noticeHtml = noticeLinesHtml(notices.filter(n=>n.order_id === o.id));
    const notifyBtn = (!isAdmin() && o.userId === currentUser.id && !cancelled && payState !== 'paid')
      ? `<button class="oc-btn edit" onclick="notifyPayment('${o.id}')">💬 إبلاغ عن دفعة</button>` : '';
    const deliveryLoc = o.deliveryLocation || o.location || o.governorate || '';

    return `
      <div class="order-card" data-order-id="${o.id}" style="border-inline-start-color:${statusColor}">
        <div class="oc-top">
          <div>
            <div class="oc-name"><span translate="no">${esc(o.name)}</span></div>
            <div class="oc-meta"><span translate="no">${esc(o.phone)}</span></div>
          </div>
          <div class="oc-total">${o.total.toFixed(2)} د.أ</div>
        </div>
        <div class="oc-badges">${deliveredBadge}${paidBadge}</div>
        ${noticeHtml}
        <div class="oc-items">${itemsHtml}</div>
        <div class="oc-meta oc-delivery-loc" style="margin-top:8px">📍 موقع التسليم: <span translate="no">${linkify(deliveryLoc)}</span></div>
        <div class="oc-meta">تسليم: ${esc(o.deliveryDate)}${o.deliveryWindow ? ' · ' + esc(o.deliveryWindow) : ''} · سُجل: ${dateStr}</div>
        <div class="oc-meta">الموظف: ${o.salesPersonName ? `<span translate="no">${esc(o.salesPersonName)}</span>` : 'غير محدد'}</div>
        <div class="oc-tags">
          <span class="oc-tag">${esc(o.businessType)}</span>
          <span class="oc-tag ${payClass}">${esc(paymentLabel(o))}</span>
        </div>
        ${canManage ? `
        <div class="oc-quick">
          <button class="oc-btn ${delivered ? '' : 'edit'}" onclick="toggleDelivered('${o.id}')">
            ${delivered ? '↩ إلغاء التسليم' : '🚚 تم التسليم'}
          </button>
          ${payBtn}
          ${notifyBtn}
        </div>
        <div class="status-row">
          <span class="status-dot" style="background:${statusColor}"></span>
          <select class="status-select" onchange="updateOrderStatus('${o.id}', this.value)">
            ${statusOptions}
          </select>
        </div>
        <div class="oc-actions">
          <button class="oc-btn edit" onclick="editOrder('${o.id}')">تعديل</button>
          <button class="oc-btn delete" onclick="deleteOrder('${o.id}')">حذف</button>
        </div>` : ''}
      </div>
    `;
  }).join('');
}

function applyFiltersAndRender(){
  const search = document.getElementById('searchInput').value.trim().toLowerCase();
  const paymentF = document.getElementById('paymentFilter').value;
  const businessF = document.getElementById('businessFilter').value;
  const windowF = document.getElementById('deliveryWindowFilter').value;
  const govF = document.getElementById('governorateFilter').value;
  const statusF = document.getElementById('statusFilter').value;
  const salesPersonF = document.getElementById('salesPersonFilter').value;
  const sort = document.getElementById('sortSelect').value;
  const deliveredF = val('deliveredFilter');
  const paidF = val('paidFilter');

  let filtered = allOrders.filter(o=>{
    if(search){
      const hay = (o.name + ' ' + o.phone).toLowerCase();
      if(!hay.includes(search)) return false;
    }
    if(paymentF && (!o.payment || o.payment.method !== paymentF)) return false;
    if(businessF && o.businessType !== businessF) return false;
    if(windowF && o.deliveryWindow !== windowF) return false;
    if(govF && o.governorate !== govF) return false;
    if(statusF && (o.status || 'pending') !== statusF) return false;
    if(salesPersonF && o.salesPersonName !== salesPersonF) return false;
    if(deliveredF === 'yes' && o.status !== 'delivered') return false;
    if(deliveredF === 'no' && o.status === 'delivered') return false;
    if(paidF === 'yes' && payStatusOf(o) !== 'paid') return false;
    if(paidF === 'partial' && payStatusOf(o) !== 'partial') return false;
    if(paidF === 'no' && payStatusOf(o) !== 'unpaid') return false;
    return true;
  });

  filtered.sort((a,b)=>{
    if(sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
    if(sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
    if(sort === 'highest') return b.total - a.total;
    if(sort === 'lowest') return a.total - b.total;
    return 0;
  });

  renderOrdersList(filtered);
  return filtered;
}

async function loadDashboard(){
  const listEl = document.getElementById('ordersList');
  listEl.innerHTML = '<div class="loading-note">جاري التحميل...</div>';
  allOrders = await fetchAllOrders();
  await loadNotices();

  document.getElementById('dashOrderCount').textContent = allOrders.length;
  const revenue = allOrders.reduce((s,o)=>s+(o.total||0),0);
  document.getElementById('dashRevenue').textContent = revenue.toFixed(2);
  document.getElementById('orderCountBadge').textContent = allOrders.length;
  updateDashStats();
  refreshTargetCard();

  populateSalesPersonFilter();
  renderStatusSummary();
  applyFiltersAndRender();
}

function populateSalesPersonFilter(){
  const sel = document.getElementById('salesPersonFilter');
  sel.style.display = isAdmin() ? '' : 'none';
  const current = sel.value;
  const names = [...new Set(allOrders.map(o=>o.salesPersonName).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">كل الموظفين</option>' +
    names.map(n=>`<option value="${esc(n)}" translate="no">${esc(n)}</option>`).join('');
  if(names.includes(current)) sel.value = current;
}

document.getElementById('refreshBtn').addEventListener('click', loadDashboard);
document.getElementById('searchInput').addEventListener('input', applyFiltersAndRender);
document.getElementById('paymentFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('businessFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('deliveryWindowFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('governorateFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('statusFilter').addEventListener('change', ()=>{
  activeStatusFilter = document.getElementById('statusFilter').value;
  renderStatusSummary();
  applyFiltersAndRender();
});
document.getElementById('sortSelect').addEventListener('change', applyFiltersAndRender);
document.getElementById('salesPersonFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('clearFiltersBtn').addEventListener('click', ()=>{
  document.getElementById('searchInput').value = '';
  document.getElementById('paymentFilter').value = '';
  document.getElementById('businessFilter').value = '';
  document.getElementById('deliveryWindowFilter').value = '';
  document.getElementById('governorateFilter').value = '';
  document.getElementById('statusFilter').value = '';
  document.getElementById('salesPersonFilter').value = '';
  document.getElementById('sortSelect').value = 'newest';
  activeStatusFilter = '';
  renderStatusSummary();
  applyFiltersAndRender();
});

window.updateOrderStatus = async function(id, newStatus){
  const order = allOrders.find(o=>o.id === id);
  if(!order) return;
  const prevStatus = order.status;
  order.status = newStatus;
  const { error } = await sb.from('orders').update({status:newStatus}).eq('id', id);
  if(error){
    console.error(error);
    order.status = prevStatus;
    alert('تعذّر تحديث حالة الطلب، الرجاء المحاولة مرة أخرى');
    applyFiltersAndRender();
    return;
  }
  renderStatusSummary();
  applyFiltersAndRender();
  refreshTargetCard();
};

window.editOrder = function(id){
  const order = allOrders.find(o=>o.id === id);
  if(!order) return;

  document.getElementById('clientPhone').value = order.phone;
  document.getElementById('clientName').value = order.name;
  document.getElementById('clientGovernorate').value = order.governorate || '';
  document.getElementById('clientLocationDetail').value = order.locationDetail || '';
  document.getElementById('deliveryDate').value = order.deliveryDate;
  document.getElementById('deliveryWindow').value = order.deliveryWindow || '';
  setRadioValue('businessType', order.businessType);
  setVal('clientSelect', order.clientId || '');
  { const oc = clients.find(x=>x.id === order.clientId); orderClientCountry = (oc && oc.country) || HOME_COUNTRY; }
  setVal('deliveryLocation', order.deliveryLocation || order.location || '');
  document.getElementById('autofillNote').style.display = 'none';

  if(order.payment){
    setRadioValue('paymentMethod', order.payment.method);
    document.getElementById('installmentField').style.display =
      order.payment.method === 'installment' ? 'block' : 'none';
    document.getElementById('installmentCount').value = order.payment.installments || '';
  }

  orderRowsEl.innerHTML = '';
  (order.items || []).forEach(it=>{
    if(it.cat && it.modelIdx !== undefined){
      addRow({cat: it.cat, modelIdx: it.modelIdx, ctns: it.ctns});
    }
  });
  if(orderRowsEl.children.length === 0) addRow();
  updateAll();

  editingOrderId = order.id;
  editingCreatedAt = order.createdAt;
  editingStatus = order.status || 'pending';
  document.getElementById('editBanner').style.display = 'block';
  document.getElementById('cancelEditBtn').style.display = 'block';
  document.getElementById('submitBtn').textContent = 'تحديث الطلب';
  document.getElementById('confirmBox').style.display = 'none';

  showTab('order');
  window.scrollTo({top:0, behavior:'smooth'});
};

window.deleteOrder = async function(id){
  if(!confirm('هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء.')) return;
  const { error } = await sb.from('orders').delete().eq('id', id);
  if(error) console.error(error);
  await loadDashboard();
};

document.getElementById('exportBtn').addEventListener('click', ()=>{
  const filtered = applyFiltersAndRender();
  if(filtered.length === 0){
    alert('لا توجد طلبات لتصديرها');
    return;
  }
  const headers = ['الموظف','الاسم','الهاتف','النشاط التجاري','المحافظة','تفاصيل الموقع','تاريخ التسليم','الوقت المفضل','طريقة الدفع','عدد الأقساط','حالة الطلب','موقع التسليم','تم التسليم','المبلغ المستلم','المنتجات','الإجمالي','تاريخ التسجيل'];
  const rows = filtered.map(o=>{
    const itemsStr = (o.items || []).map(i=>i.label).join(' | ');
    return [
      o.salesPersonName || '', o.name, o.phone, tr(o.businessType), tr(o.governorate || ''), o.locationDetail || '', o.deliveryDate, tr(o.deliveryWindow || ''),
      o.payment ? tr(paymentLabel(o)) : '', o.payment && o.payment.installments ? o.payment.installments : '',
      tr(STATUS_META[o.status || 'pending'].label),
      o.deliveryLocation || o.location || '',
      tr((o.status || 'pending') === 'delivered' ? 'نعم' : 'لا'),
      (o.amountPaid || 0).toFixed(2),
      tr(itemsStr), o.total.toFixed(2), new Date(o.createdAt).toLocaleString(localeCode())
    ].map(v => `"${String(v).replace(/"/g,'""')}"`).join(',');
  });
  const csv = '\uFEFF' + headers.map(h=>tr(h)).join(',') + '\n' + rows.join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'orders_' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// ============================================================
// NEW — Clients (sales persons add and manage their clients)
// ============================================================
let clients = [];
let editingClientId = null;

function isAdmin(){
  return currentProfile && currentProfile.role === 'super_admin';
}

function clientLocationString(c){
  if(!c) return '';
  const place = (c.country && c.country !== HOME_COUNTRY) ? c.country : (c.governorate || '');
  return c.location_detail ? `${place} - ${c.location_detail}` : place;
}

async function loadClients(){
  let q = sb.from('clients').select('*').order('name', {ascending:true});
  if(!isAdmin()) q = q.eq('user_id', currentUser.id);
  const { data, error } = await q;
  if(error){
    console.error(error);
    clients = [];
  } else {
    clients = data;
  }
  populateClientSelect();
  renderClientsList();
  loadDirectory();
}

// dropdown inside the order form
function populateClientSelect(){
  const sel = document.getElementById('clientSelect');
  if(!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="">— عميل جديد / إدخال يدوي —</option>' +
    clients.map(c=>{
      const owner = isAdmin() && c.user_id !== currentUser.id && c.sales_person_name
        ? ` (${esc(c.sales_person_name)})` : '';
      return `<option value="${c.id}" translate="no">${esc(c.name)} · ${esc(c.phone)}${owner}</option>`;
    }).join('');
  if(clients.some(c=>c.id === current)) sel.value = current;
}

// copy the chosen client's data into the order form
function applyClientSelection(){
  const c = clients.find(x=>x.id === val('clientSelect'));
  if(!c) return;
  orderClientCountry = c.country || HOME_COUNTRY;
  hideNote('clientDupNote');
  setVal('clientName', c.name || '');
  setVal('clientPhone', c.phone || '');
  setVal('clientGovernorate', c.governorate || '');
  setVal('clientLocationDetail', c.location_detail || '');
  setVal('deliveryLocation', clientLocationString(c));
  if(c.business_type) setRadioValue('businessType', c.business_type);
  const note = document.getElementById('autofillNote');
  if(note) note.style.display = 'none';
}

on('clientSelect', 'change', ()=>{
  if(val('clientSelect')){
    applyClientSelection();
  } else {
    // "new client" chosen: clear the client fields
    setVal('clientName', '');
    setVal('clientPhone', '');
    setVal('clientGovernorate', '');
    setVal('clientLocationDetail', '');
    setVal('deliveryLocation', '');
    setRadioValue('businessType', '');
    orderClientCountry = HOME_COUNTRY;
  }
});

// ============================================================
// NEW — phone check ("client already in the system"), directory, claim
// ============================================================
const PHONE_HINT = 'اكتب الرقم بالصيغة الدولية، مثال: +962791234567';

function hideNote(id){
  const el = document.getElementById(id);
  if(el){ el.style.display = 'none'; el.textContent = ''; }
}
function dupMessage(hit){
  if(hit.is_mine) return `مسجّل لديك باسم "${hit.name}"`;
  if(hit.is_unowned) return `"${hit.name}" غير مرتبط بأي موظف حالياً — يمكنك استلامه من دليل العملاء`;
  return `"${hit.name}" مسجّل لدى الموظف "${hit.owner_name || ''}"`;
}

// looks the phone up in the WHOLE system (returns only name + salesperson, no other details)
async function checkPhone(phone){
  if(!isIntlPhone(phone)) return null;
  const { data, error } = await sb.rpc('check_client_phone', { p_phone: phone });
  if(error){ console.error(error); return null; }
  return (data && data.length) ? data[0] : null;
}
async function claimClient(id){
  const { data, error } = await sb.rpc('claim_client', { p_id: id });
  if(error){ console.error(error); return false; }
  return !!data;
}
// clients with no order for a month lose their sales person (also runs daily on the server)
async function releaseInactive(){
  const { error } = await sb.rpc('release_inactive_clients');
  if(error) console.error(error);
}

async function updatePhoneNote(inputId, noteId, ignoreId){
  const el = document.getElementById(noteId);
  if(!el) return;
  const phone = normalizePhone(val(inputId));
  if(!phone){ hideNote(noteId); return; }
  if(!isIntlPhone(phone)){
    el.className = 'phone-note warn';
    el.textContent = '📞 ' + PHONE_HINT;
    el.style.display = 'block';
    return;
  }
  const hit = await checkPhone(phone);
  if(normalizePhone(val(inputId)) !== phone) return;      // user kept typing
  if(!hit || hit.id === ignoreId()){ hideNote(noteId); return; }
  el.className = 'phone-note warn';
  el.textContent = '⚠️ العميل موجود مسبقاً في النظام — ' + dupMessage(hit);
  el.style.display = 'block';
}
const phoneTimers = {};
function watchPhoneInput(inputId, noteId, ignoreId){
  on(inputId, 'input', e=>{
    e.target.value = sanitizePhoneInput(e.target.value);
    clearTimeout(phoneTimers[inputId]);
    phoneTimers[inputId] = setTimeout(()=>updatePhoneNote(inputId, noteId, ignoreId), 400);
  });
}
watchPhoneInput('cfPhone', 'cfPhoneNote', ()=>editingClientId);
watchPhoneInput('clientPhone', 'clientDupNote', ()=>val('clientSelect'));

// --- clients directory: everybody sees ONLY client name + sales person name ---
let directory = [];
async function loadDirectory(){
  const { data, error } = await sb.rpc('get_client_directory');
  if(error){ console.error(error); directory = []; } else directory = data || [];
  renderDirectory();
}
function renderDirectory(){
  const el = document.getElementById('clientDirectory');
  if(!el) return;
  const s = val('directorySearch').trim().toLowerCase();
  const rows = directory.filter(c=>!s || (c.name || '').toLowerCase().includes(s));
  if(rows.length === 0){
    el.innerHTML = '<div class="loading-note">لا توجد نتائج</div>';
    return;
  }
  el.innerHTML = rows.map(c=>`
    <div class="dir-row">
      <div class="dir-name"><span translate="no">${esc(c.name)}</span></div>
      <div class="dir-owner">${c.sales_person_name
        ? '👤 <span translate="no">' + esc(c.sales_person_name) + '</span>' + (c.is_mine ? ' (أنت)' : '')
        : '🟢 غير مرتبط بموظف'}</div>
      ${!c.sales_person_name ? `<button class="oc-btn edit" onclick="claimFromDirectory('${c.id}')">استلام العميل</button>` : ''}
    </div>`).join('');
}
on('directorySearch', 'input', renderDirectory);

window.claimFromDirectory = async function(id){
  if(!confirm('هل تريد ربط هذا العميل بحسابك؟')) return;
  const ok = await claimClient(id);
  if(!ok) alert('تعذّر استلام العميل، ربما تم استلامه من موظف آخر');
  await loadClients();
};

async function openClientsTab(){
  await releaseInactive();
  await loadClients();
  renderTemplateBox();
}

// make sure every order is linked to a client (creates it if needed, blocks if it belongs to someone else)
// returns: client id | null (saved without link) | false (stop, do not save the order)
async function ensureClientId(info){
  try{
    const selectedId = val('clientSelect');
    let c = selectedId ? clients.find(x=>x.id === selectedId) : null;
    if(c && c.phone === info.phone) return c.id;

    c = clients.find(x=>x.phone === info.phone);      // own clients (admin: all)
    if(c) return c.id;

    const hit = await checkPhone(info.phone);
    if(hit){
      if(hit.is_unowned){
        if(confirm(`العميل "${hit.name}" موجود في النظام وغير مرتبط بأي موظف.\nهل تريد ربطه بحسابك وإنشاء الطلب؟`)){
          if(!(await claimClient(hit.id))){ alert('تعذّر استلام العميل'); return false; }
          await loadClients();
          return hit.id;
        }
        return false;
      }
      if(hit.is_mine){ await loadClients(); return hit.id; }
      alert(`⚠️ العميل موجود مسبقاً في النظام: ${dupMessage(hit)}.\nلا يمكن إنشاء طلب له من حسابك.`);
      return false;
    }

    const foreign = info.country && info.country !== HOME_COUNTRY;
    const { data, error } = await sb.from('clients').insert({
      user_id: currentUser.id,
      sales_person_name: currentProfile.name || currentProfile.phone,
      name: info.name,
      phone: info.phone,
      business_type: info.businessType,
      country: info.country || HOME_COUNTRY,
      governorate: foreign ? null : info.governorate,
      location_detail: info.locationDetail
    }).select('id').single();
    if(error){ console.error(error); return null; }
    await loadClients();
    return data.id;
  } catch(err){
    console.error(err);
    return null;
  }
}

// --- clients tab: form ---
function toggleCfGovernorate(){
  const sel = document.getElementById('cfGovernorate');
  if(!sel) return;
  const wrap = sel.closest('.field') || sel;
  wrap.style.display = (val('cfCountry') || HOME_COUNTRY) === HOME_COUNTRY ? '' : 'none';
}

function initClientForm(){
  const bizSel = document.getElementById('cfBusiness');
  if(bizSel){
    // reuse the same business types that already exist in the order form
    const opts = Array.from(document.querySelectorAll('input[name="businessType"]')).map(inp=>({
      value: inp.value,
      label: ((inp.closest('.radio-opt') || {}).textContent || inp.value).trim()
    }));
    bizSel.innerHTML = '<option value="">اختر نوع النشاط</option>' +
      opts.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
  }
  const govSel = document.getElementById('cfGovernorate');
  if(govSel){
    govSel.innerHTML = '<option value="">اختر المحافظة</option>' +
      GOVERNORATES.map(g=>`<option value="${g}">${g}</option>`).join('');
  }
  const countrySel = document.getElementById('cfCountry');
  if(countrySel){
    countrySel.innerHTML = `<option value="${HOME_COUNTRY}">${HOME_COUNTRY}</option>` +
      COUNTRIES.map(c=>`<option value="${c}">${c}</option>`).join('');
    countrySel.addEventListener('change', toggleCfGovernorate);
  }
  toggleCfGovernorate();
}
initClientForm();

function resetClientForm(){
  ['cfName','cfPhone','cfBusiness','cfGovernorate','cfLocation','cfNotes'].forEach(id=>setVal(id, ''));
  setVal('cfCountry', HOME_COUNTRY);
  toggleCfGovernorate();
  hideNote('cfPhoneNote');
  setVal('cfCrFile', '');
  setVal('cfEinvFile', '');
  editingClientId = null;
  setText('cfSaveBtn', 'حفظ العميل');
  const cancel = document.getElementById('cfCancelBtn');
  if(cancel) cancel.style.display = 'none';
}

on('cfSaveBtn', 'click', async ()=>{
  const name = val('cfName').trim();
  const phone = normalizePhone(val('cfPhone'));
  const business = val('cfBusiness');
  const country = val('cfCountry') || HOME_COUNTRY;
  const inHome = country === HOME_COUNTRY;
  const governorate = val('cfGovernorate');
  const locationDetail = val('cfLocation').trim();
  const notes = val('cfNotes').trim();

  if(!name || !phone || (inHome && !governorate)){
    alert(inHome ? 'الرجاء إدخال اسم العميل ورقم الهاتف والمحافظة' : 'الرجاء إدخال اسم العميل ورقم الهاتف');
    return;
  }
  if(!isIntlPhone(phone)){
    alert('رقم الهاتف يجب أن يكون بالصيغة الدولية، مثال: +962791234567');
    return;
  }

  const crFile = pickFile('cfCrFile'), einvFile = pickFile('cfEinvFile');
  const fileErr = (crFile && validateFile(crFile)) || (einvFile && validateFile(einvFile));
  if(fileErr){ alert(fileErr); return; }

  const btn = document.getElementById('cfSaveBtn');
  btn.disabled = true;

  // "client already in the system" check
  const hit = await checkPhone(phone);
  if(hit && hit.id !== editingClientId){
    btn.disabled = false;
    alert('⚠️ العميل موجود مسبقاً في النظام: ' + dupMessage(hit));
    return;
  }

  const payload = {
    name, phone,
    business_type: business || null,
    country,
    governorate: inHome ? governorate : null,
    location_detail: locationDetail,
    notes
  };

  let error, clientId = editingClientId;
  if(editingClientId){
    ({ error } = await sb.from('clients').update(payload).eq('id', editingClientId));
  } else {
    payload.user_id = currentUser.id;
    payload.sales_person_name = currentProfile.name || currentProfile.phone;
    const r = await sb.from('clients').insert(payload).select('id').single();
    error = r.error;
    clientId = r.data ? r.data.id : null;
  }
  btn.disabled = false;

  if(error){
    console.error(error);
    alert(error.code === '23505'
      ? 'العميل موجود مسبقاً في النظام (نفس رقم الهاتف)'
      : 'تعذّر حفظ العميل، الرجاء المحاولة مرة أخرى');
    return;
  }
  if(clientId && (crFile || einvFile)){
    btn.disabled = true;
    btn.textContent = 'جاري الرفع...';
    if(crFile) await uploadClientDoc(clientId, 'cr', crFile);
    if(einvFile) await uploadClientDoc(clientId, 'einvoice', einvFile);
    btn.disabled = false;
  }
  resetClientForm();
  await loadClients();
});

on('cfCancelBtn', 'click', resetClientForm);
on('refreshClientsBtn', 'click', openClientsTab);
on('clientSearch', 'input', renderClientsList);

// --- clients tab: list ---
function renderClientsList(){
  const listEl = document.getElementById('clientsList');
  if(!listEl) return;
  const search = val('clientSearch').trim().toLowerCase();
  const rows = clients.filter(c=>{
    if(!search) return true;
    return ((c.name || '') + ' ' + (c.phone || '')).toLowerCase().includes(search);
  });

  if(rows.length === 0){
    listEl.innerHTML = '<div class="loading-note">لا يوجد عملاء بعد — أضف أول عميل من النموذج أعلاه</div>';
    return;
  }

  listEl.innerHTML = rows.map(c=>{
    const canManage = isAdmin() || c.user_id === currentUser.id;
    return `
      <div class="client-card">
        <div class="oc-top">
          <div>
            <div class="oc-name"><span translate="no">${esc(c.name)}</span></div>
            <div class="oc-meta"><span translate="no">${esc(c.phone)}</span>${c.business_type ? ' · ' + esc(c.business_type) : ''}</div>
          </div>
        </div>
        <div class="oc-meta">📍 <span translate="no">${esc(clientLocationString(c))}</span></div>
        ${c.notes ? `<div class="oc-meta">📝 <span translate="no">${esc(c.notes)}</span></div>` : ''}
        ${isAdmin() ? `<div class="oc-meta">الموظف: ${c.sales_person_name ? `<span translate="no">${esc(c.sales_person_name)}</span>` : 'غير محدد'}</div>` : ''}
        ${canManage ? `
        <div class="oc-actions">
          <button class="oc-btn edit" onclick="newOrderForClient('${c.id}')">+ طلب جديد</button>
          <button class="oc-btn" onclick="toggleClientDocs('${c.id}')">📎 المستندات</button>
          <button class="oc-btn" onclick="editClient('${c.id}')">تعديل</button>
          <button class="oc-btn delete" onclick="deleteClient('${c.id}')">حذف</button>
        </div>
        <div class="docs-panel" id="docs-${c.id}" style="display:none"></div>` : ''}
      </div>
    `;
  }).join('');
}

window.editClient = function(id){
  const c = clients.find(x=>x.id === id);
  if(!c) return;
  setVal('cfName', c.name || '');
  setVal('cfPhone', c.phone || '');
  setVal('cfBusiness', c.business_type || '');
  setVal('cfCountry', c.country || HOME_COUNTRY);
  toggleCfGovernorate();
  setVal('cfGovernorate', c.governorate || '');
  setVal('cfLocation', c.location_detail || '');
  setVal('cfNotes', c.notes || '');
  editingClientId = c.id;
  setText('cfSaveBtn', 'تحديث العميل');
  const cancel = document.getElementById('cfCancelBtn');
  if(cancel) cancel.style.display = 'block';
  window.scrollTo({top:0, behavior:'smooth'});
};

window.deleteClient = async function(id){
  if(!confirm('هل أنت متأكد من حذف هذا العميل؟ (الطلبات السابقة لن تُحذف)')) return;
  await removeAllClientDocs(id);      // files first (their permission depends on the client row)
  const { error } = await sb.from('clients').delete().eq('id', id);
  if(error){
    console.error(error);
    alert('تعذّر حذف العميل');
    return;
  }
  await loadClients();
};

// "+ new order" button on a client card
window.newOrderForClient = function(id){
  resetOrderForm();
  showTab('order');
  setVal('clientSelect', id);
  applyClientSelection();
  window.scrollTo({top:0, behavior:'smooth'});
};

// ============================================================
// NEW — Delivery location (optional GPS button)
// ============================================================
on('useGpsBtn', 'click', ()=>{
  const btn = document.getElementById('useGpsBtn');
  if(!navigator.geolocation){
    alert('المتصفح لا يدعم تحديد الموقع');
    return;
  }
  const oldText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'جاري تحديد الموقع...';
  navigator.geolocation.getCurrentPosition(pos=>{
    const url = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
    const current = val('deliveryLocation').trim();
    setVal('deliveryLocation', current ? current + ' ' + url : url);
    btn.disabled = false;
    btn.textContent = oldText;
  }, ()=>{
    alert('تعذّر تحديد الموقع، تأكد من السماح للموقع باستخدام GPS');
    btn.disabled = false;
    btn.textContent = oldText;
  }, {enableHighAccuracy:true, timeout:10000});
});

// ============================================================
// NEW — Delivered / Money received toggles
// ============================================================
window.toggleDelivered = async function(id){
  const o = allOrders.find(x=>x.id === id);
  if(!o) return;
  await window.updateOrderStatus(id, o.status === 'delivered' ? 'pending' : 'delivered');
};

// ADMIN ONLY (the database enforces this too).
// Cash-on-delivery: one click = fully received / not received.
// Installments: the admin types the total amount received so far (partial payments allowed).
window.recordPayment = async function(id){
  if(!isAdmin()) return;
  const o = allOrders.find(x=>x.id === id);
  if(!o) return;
  const isInstallment = !!(o.payment && o.payment.method === 'installment');
  let amount;
  if(isInstallment){
    const raw = prompt(`أدخل إجمالي المبلغ المستلم حتى الآن (من 0 إلى ${o.total.toFixed(2)} د.أ)`, String(o.amountPaid || 0));
    if(raw === null) return;
    amount = parseFloat(cleanNumberInput(raw));
    if(isNaN(amount) || amount < 0 || amount > o.total + 0.001){
      alert('المبلغ غير صحيح');
      return;
    }
    amount = Math.round(amount * 100) / 100;
  } else {
    amount = payStatusOf(o) === 'paid' ? 0 : o.total;
  }

  const { data, error } = await sb.from('orders')
    .update({ amount_paid: amount })
    .eq('id', id)
    .select('amount_paid,is_paid,paid_at')
    .single();
  if(error){
    console.error(error);
    alert('تعذّر تسجيل الدفعة، الرجاء المحاولة مرة أخرى');
    return;
  }
  o.amountPaid = parseFloat(data.amount_paid || 0);
  o.isPaid = !!data.is_paid;
  o.paidAt = data.paid_at;
  applyFiltersAndRender();
  updateDashStats();
  refreshTargetCard();
};

function updateDashStats(){
  renderOrdersChart();
  const live = allOrders.filter(o=>o.status !== 'cancelled');
  const collected = live.reduce((s,o)=>s+Math.min(o.amountPaid||0, o.total||0), 0);
  const uncollected = live.reduce((s,o)=>s+Math.max(0, (o.total||0)-(o.amountPaid||0)), 0);
  setText('dashCollected', collected.toFixed(2));
  setText('dashUncollected', uncollected.toFixed(2));
}

// extra dashboard filters: delivered? / paid?
on('deliveredFilter', 'change', applyFiltersAndRender);
on('paidFilter', 'change', applyFiltersAndRender);
on('clearFiltersBtn', 'click', ()=>{
  setVal('deliveredFilter', '');
  setVal('paidFilter', '');
  applyFiltersAndRender();
});


// ============================================================
// NEW — Orders situation chart (doughnut + money bar), no libraries needed
// Shows the signed-in person's orders; the admin sees everyone's.
// ============================================================
function renderOrdersChart(){
  const el = document.getElementById('ordersChart');
  if(!el) return;

  const counts = {};
  ORDER_STATUSES.forEach(s => counts[s] = 0);
  allOrders.forEach(o => counts[o.status || 'pending']++);
  const total = allOrders.length;

  const live = allOrders.filter(o=>o.status !== 'cancelled');
  const paidAmt = live.reduce((s,o)=>s+Math.min(o.amountPaid||0, o.total||0),0);
  const unpaidAmt = live.reduce((s,o)=>s+Math.max(0,(o.total||0)-(o.amountPaid||0)),0);
  const moneyTotal = paidAmt + unpaidAmt;
  const paidPct = moneyTotal ? (paidAmt / moneyTotal) * 100 : 0;
  const deliveredUnpaid = live.filter(o=>o.status === 'delivered' && payStatusOf(o) !== 'paid').length;

  const r = 54, C = 2 * Math.PI * r;
  let offset = 0;
  const arcs = ORDER_STATUSES.map(s=>{
    const len = total ? (counts[s] / total) * C : 0;
    const arc = `<circle cx="70" cy="70" r="${r}" fill="none" stroke-width="18"
      style="stroke:${STATUS_META[s].color}" stroke-dasharray="${len} ${C - len}"
      stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"/>`;
    offset += len;
    return arc;
  }).join('');

  const legend = ORDER_STATUSES.map(s=>`
    <div class="ch-leg"><span class="ch-dot" style="background:${STATUS_META[s].color}"></span>
      ${STATUS_META[s].label} <b>${counts[s]}</b></div>`).join('');

  el.innerHTML = `
    <div class="ch-wrap">
      <div class="ch-donut">
        <svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="حالة الطلبات">
          <circle cx="70" cy="70" r="${r}" fill="none" stroke-width="18" style="stroke:var(--line)"/>
          ${arcs}
          <text x="70" y="68" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">${total}</text>
          <text x="70" y="88" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">طلب</text>
        </svg>
        <div class="ch-legend">${legend}</div>
      </div>
      <div class="ch-money">
        <div class="ch-title">التحصيل المالي</div>
        <div class="ch-bar"><div class="ch-bar-fill" style="width:${paidPct}%"></div></div>
        <div class="ch-money-row"><span>💰 مستلم</span><b>${fmtMoney(paidAmt)} د.أ</b></div>
        <div class="ch-money-row"><span>❌ لم يُستلم</span><b>${fmtMoney(unpaidAmt)} د.أ</b></div>
        ${deliveredUnpaid ? `<div class="ch-alert">⚠️ ${deliveredUnpaid} طلب تم تسليمه ولم يُستلم مبلغه كاملاً</div>` : ''}
      </div>
    </div>`;
}

// ============================================================
// NEW — Sales target: how much is left?
// ============================================================
function monthStartISO(){
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
}
function daysLeftInMonth(){
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
  return last - d.getDate();
}
function periodLabel(){
  return TARGET_PERIOD === 'month'
    ? new Date().toLocaleDateString(localeCode(), {month:'long', year:'numeric'})
    : 'الإجمالي';
}
// works with raw DB rows (snake_case)
function orderCountsToTarget(o){
  if(o.status === 'cancelled') return false;
  if(TARGET_BASIS === 'paid') return parseFloat(o.amount_paid || 0) > 0;
  if(TARGET_BASIS === 'delivered') return o.status === 'delivered';
  return true;
}
function sumForTarget(rows){
  return (rows || []).filter(orderCountsToTarget)
    .reduce((s,o)=>s+parseFloat(TARGET_BASIS === 'paid' ? (o.amount_paid || 0) : (o.total || 0)), 0);
}

function targetCardHtml(title, target, achieved){
  const titleHtml = (typeof title === 'object') ? `<span translate="no">${esc(title.user)}</span>` : esc(title);
  target = parseFloat(target || 0);
  if(!target){
    return `<div class="target-card"><div class="tc-head"><span class="tc-title">${titleHtml}</span></div>
      <div class="tc-empty">لم يتم تحديد هدف بعد — اطلب من المسؤول تحديده</div></div>`;
  }
  const pct = Math.min(100, (achieved / target) * 100);
  const remaining = Math.max(0, target - achieved);
  const reached = achieved >= target;
  const extra = achieved - target;
  const foot = reached
    ? `🎉 تم تحقيق الهدف${extra > 0 ? ` (زيادة ${fmtMoney(extra)} د.أ)` : ''}`
    : `${pct.toFixed(0)}%` + (TARGET_PERIOD === 'month' ? ` · متبقي ${daysLeftInMonth()} يوم في الشهر` : '');
  return `
    <div class="target-card ${reached ? 'reached' : ''}">
      <div class="tc-head">
        <span class="tc-title">${titleHtml}</span>
        <span class="tc-period">${esc(periodLabel())}</span>
      </div>
      <div class="tc-bar"><div class="tc-fill" style="width:${pct}%"></div></div>
      <div class="tc-nums">
        <div><b>${fmtMoney(target)}</b><span>الهدف</span></div>
        <div><b>${fmtMoney(achieved)}</b><span>المحقق</span></div>
        <div><b class="tc-left">${fmtMoney(remaining)}</b><span>المتبقي</span></div>
      </div>
      <div class="tc-foot">${foot}</div>
    </div>`;
}

// draws the signed-in person's own target in every <div class="target-card-slot">
async function refreshTargetCard(){
  const slots = document.querySelectorAll('.target-card-slot');
  if(!slots.length || !currentUser || !currentProfile) return;
  try{
    // re-read the target in case the admin just changed it
    const { data: p } = await sb.from('profiles').select('monthly_target').eq('id', currentUser.id).single();
    if(p) currentProfile.monthly_target = p.monthly_target;

    let q = sb.from('orders').select('total,status,is_paid,amount_paid,created_at').eq('user_id', currentUser.id);
    if(TARGET_PERIOD === 'month') q = q.gte('created_at', monthStartISO());
    const { data, error } = await q;
    if(error) throw error;

    const html = targetCardHtml('هدفك الشهري', currentProfile.monthly_target, sumForTarget(data));
    slots.forEach(s => s.innerHTML = html);
  } catch(err){
    console.error(err);
  }
}

window.saveTarget = async function(userId){
  const input = document.getElementById('tgt-' + userId);
  if(!input) return;
  const value = parseFloat(input.value || '0');
  if(isNaN(value) || value < 0){
    alert('الرجاء إدخال رقم صحيح للهدف');
    return;
  }
  const { error } = await sb.from('profiles').update({ monthly_target: value }).eq('id', userId);
  if(error){
    console.error(error);
    alert('تعذّر حفظ الهدف');
    return;
  }
  await loadUsers();
  refreshTargetCard();
};

// ============================================================
// Users panel (super admin only)
// ============================================================
async function loadUsers(){
  const listEl = document.getElementById('usersList');
  listEl.innerHTML = '<div class="loading-note">جاري التحميل...</div>';
  const { data, error } = await sb.from('profiles').select('*').order('created_at', {ascending:false});
  if(error){ console.error(error); listEl.innerHTML = '<div class="loading-note">تعذّر تحميل المستخدمين</div>'; return; }

  // each sales person's progress (admin sees everybody's orders)
  let q = sb.from('orders').select('user_id,total,status,is_paid,amount_paid,created_at');
  if(TARGET_PERIOD === 'month') q = q.gte('created_at', monthStartISO());
  const { data: ords, error: ordErr } = await q;
  if(ordErr) console.error(ordErr);
  const byUser = {};
  (ords || []).forEach(o=>{
    (byUser[o.user_id] = byUser[o.user_id] || []).push(o);
  });

  listEl.innerHTML = data.map(u=>`
    <div class="user-block">
      <div class="user-card">
        <div>
          <div class="uc-name">${u.name ? `<span translate="no">${esc(u.name)}</span>` : '(بدون اسم)'}</div>
          <div class="uc-phone">${esc(u.phone)}</div>
        </div>
        <select onchange="updateUserRole('${u.id}', this.value)" ${u.id === currentUser.id ? 'disabled' : ''}>
          <option value="user" ${u.role==='user'?'selected':''}>مستخدم</option>
          <option value="super_admin" ${u.role==='super_admin'?'selected':''}>مسؤول عام</option>
        </select>
      </div>
      <div class="user-target">
        ${targetCardHtml({ user: u.name || u.phone }, u.monthly_target, sumForTarget(byUser[u.id]))}
        <div class="target-edit">
          <label>الهدف الشهري (د.أ)</label>
          <input type="number" min="0" step="1" id="tgt-${u.id}" value="${u.monthly_target || 0}">
          <button class="oc-btn edit" onclick="saveTarget('${u.id}')">حفظ الهدف</button>
        </div>
      </div>
    </div>
  `).join('');
}

window.updateUserRole = async function(id, role){
  const { error } = await sb.from('profiles').update({role}).eq('id', id);
  if(error){
    console.error(error);
    alert('تعذّر تحديث صلاحية المستخدم');
  }
  await loadUsers();
};

document.getElementById('refreshUsersBtn').addEventListener('click', loadUsers);

// ============================================================
// Auth
// ============================================================
const authScreen = document.getElementById('authScreen');
const appScreen = document.getElementById('appScreen');
const authError = document.getElementById('authError');

document.querySelectorAll('.auth-tab-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.auth-tab-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('loginPane').style.display = btn.dataset.authTab === 'login' ? 'block' : 'none';
    document.getElementById('signupPane').style.display = btn.dataset.authTab === 'signup' ? 'block' : 'none';
    authError.style.display = 'none';
  });
});

function showAuthError(msg){
  authError.textContent = msg;
  authError.style.display = 'block';
}

document.getElementById('signupBtn').addEventListener('click', async ()=>{
  const name = document.getElementById('signupName').value.trim();
  const phone = document.getElementById('signupPhone').value.trim();
  const password = document.getElementById('signupPassword').value;

  if(!name || !phone || !password){
    showAuthError('الرجاء تعبئة جميع الحقول');
    return;
  }
  if(password.length < 6){
    showAuthError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    return;
  }

  const { data, error } = await sb.auth.signUp({
    email: phoneToEmail(phone),
    password,
    options: { data: { phone, name } }
  });

  if(error){
    console.error(error);
    showAuthError('تعذّر إنشاء الحساب: ' + error.message);
    return;
  }
  authError.style.display = 'none';
  await handleSignedIn(data.user);
});

document.getElementById('loginBtn').addEventListener('click', async ()=>{
  const phone = document.getElementById('loginPhone').value.trim();
  const password = document.getElementById('loginPassword').value;

  if(!phone || !password){
    showAuthError('الرجاء إدخال رقم الهاتف وكلمة المرور');
    return;
  }

  const { data, error } = await sb.auth.signInWithPassword({
    email: phoneToEmail(phone),
    password
  });

  if(error){
    console.error(error);
    showAuthError('رقم الهاتف أو كلمة المرور غير صحيحة');
    return;
  }
  authError.style.display = 'none';
  await handleSignedIn(data.user);
});

document.getElementById('logoutBtn').addEventListener('click', async ()=>{
  await sb.auth.signOut();
  currentUser = null;
  currentProfile = null;
  appScreen.style.display = 'none';
  authScreen.style.display = 'flex';
});

async function handleSignedIn(user){
  currentUser = user;
  const { data: profile, error } = await sb.from('profiles').select('*').eq('id', user.id).single();
  if(error || !profile){
    console.error(error);
    showAuthError('تعذّر تحميل بيانات الحساب، الرجاء المحاولة مرة أخرى');
    return;
  }
  currentProfile = profile;

  document.getElementById('accountName').textContent = profile.name || profile.phone;
  document.getElementById('accountRole').textContent = profile.role === 'super_admin' ? 'مسؤول عام' : 'مستخدم';
  document.getElementById('usersTabBtn').style.display = profile.role === 'super_admin' ? 'flex' : 'none';
  document.getElementById('salesPersonDisplay').value = profile.name || profile.phone;

  authScreen.style.display = 'none';
  appScreen.style.display = 'block';
  showTab('order');
  await releaseInactive();
  await loadClients();
  refreshTargetCard();
  loadNotices();
}

// Restore session on page load (if the user was already logged in)
(async function initSession(){
  const { data:{ session } } = await sb.auth.getSession();
  if(session && session.user){
    await handleSignedIn(session.user);
  } else {
    authScreen.style.display = 'flex';
  }
})();


// ============================================================
// NEW — Payment notices: salesperson tells the admin "the client paid X"
// ============================================================
let notices = [];

async function loadNotices(){
  if(!currentUser) return;
  const { data, error } = await sb.from('payment_notices').select('*')
    .order('created_at', {ascending:false}).limit(500);
  if(error){ console.error(error); notices = []; } else notices = data || [];
  renderNoticesBox();
  updateNoticeBadge();
}

function updateNoticeBadge(){
  const b = document.getElementById('noticeBadge');
  if(!b) return;
  const c = isAdmin() ? notices.filter(n=>n.status === 'pending').length : 0;
  b.textContent = c;
  b.style.display = c ? '' : 'none';
}

function noticeActionsHtml(id){
  return `<span class="notice-actions">
    <button class="oc-btn edit" onclick="confirmNotice('${id}')">تأكيد</button>
    <button class="oc-btn delete" onclick="rejectNotice('${id}')">رفض</button></span>`;
}

// the lines shown inside an order card
function noticeLinesHtml(list){
  if(!list.length) return '';
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  return list.map(n=>{
    const shown = (n.status === 'confirmed' && n.confirmed_amount !== null && n.confirmed_amount !== undefined)
      ? n.confirmed_amount : n.amount;
    const amt = `${fmtMoney(shown)} د.أ`;
    if(n.status === 'pending'){
      return isAdmin()
        ? `<div class="notice-line pending">📩 <span translate="no">${esc(n.sales_person_name)}</span> أبلغ عن دفعة: <b>${amt}</b> ${noticeActionsHtml(n.id)}</div>`
        : `<div class="notice-line pending">⏳ بانتظار تأكيد الإدارة: <b>${amt}</b></div>`;
    }
    if(isAdmin()) return '';                                                   // admin only needs the open ones
    if(new Date(n.resolved_at || n.created_at).getTime() < weekAgo) return ''; // salesperson: last 7 days
    if(n.status === 'confirmed') return `<div class="notice-line ok">✅ أكّدت الإدارة استلام <b>${amt}</b></div>`;
    return `<div class="notice-line no">❌ رفضت الإدارة البلاغ (${amt})${n.admin_note ? ' — السبب: <span translate="no">' + esc(n.admin_note) + '</span>' : ''}</div>`;
  }).join('');
}

// admin: one box at the top of the dashboard with every open notice
function renderNoticesBox(){
  const box = document.getElementById('pendingNoticesBox');
  if(!box) return;
  const list = notices.filter(n=>n.status === 'pending');
  if(!isAdmin() || !list.length){ box.innerHTML = ''; return; }
  box.innerHTML = `<div class="notices-panel"><div class="np-title">📩 دفعات بانتظار تأكيد الإدارة (${list.length})</div>` +
    list.map(n=>{
      const o = allOrders.find(x=>x.id === n.order_id);
      return `<div class="notice-line pending"><span translate="no">${esc(o ? o.name : '')}</span> · <span translate="no">${esc(n.sales_person_name)}</span> أبلغ عن دفعة: <b>${fmtMoney(n.amount)} د.أ</b> ${noticeActionsHtml(n.id)}</div>`;
    }).join('') + '</div>';
}

// salesperson
window.notifyPayment = async function(orderId){
  const o = allOrders.find(x=>x.id === orderId);
  if(!o) return;
  const remaining = Math.max(0, o.total - (o.amountPaid || 0));
  if(remaining <= 0){ alert('هذا الطلب مدفوع بالكامل'); return; }
  const raw = prompt(`أدخل المبلغ الذي دفعه العميل (المتبقي ${remaining.toFixed(2)} د.أ)`);
  if(raw === null) return;
  const amount = Math.round(parseFloat(cleanNumberInput(raw)) * 100) / 100;
  if(isNaN(amount) || amount <= 0 || amount > remaining + 0.001){
    alert('المبلغ غير صحيح');
    return;
  }
  const { error } = await sb.from('payment_notices').insert({ order_id: o.id, amount: amount });
  if(error){
    console.error(error);
    alert('تعذّر إرسال البلاغ، الرجاء المحاولة مرة أخرى');
    return;
  }
  alert('✓ تم إرسال البلاغ إلى الإدارة بانتظار التأكيد');
  await loadNotices();
  applyFiltersAndRender();
};

// admin
window.confirmNotice = async function(id){
  if(!isAdmin()) return;
  const n = notices.find(x=>x.id === id);
  if(!n) return;
  const raw = prompt(`المبلغ الذي أبلغ عنه الموظف: ${Number(n.amount).toFixed(2)} د.أ — أكّد المبلغ المستلم فعلياً أو عدّله`, String(n.amount));
  if(raw === null) return;
  const amount = Math.round(parseFloat(cleanNumberInput(raw)) * 100) / 100;
  if(isNaN(amount) || amount <= 0){ alert('المبلغ غير صحيح'); return; }
  const { data, error } = await sb.rpc('resolve_payment_notice', { p_id: id, p_amount: amount, p_reject: false, p_note: null });
  if(error || !data){
    console.error(error);
    alert('تعذّر معالجة البلاغ، الرجاء المحاولة مرة أخرى');
    return;
  }
  await loadDashboard();
};
window.rejectNotice = async function(id){
  if(!isAdmin()) return;
  const reason = prompt('سبب الرفض (اختياري)', '');
  if(reason === null) return;
  const { data, error } = await sb.rpc('resolve_payment_notice', { p_id: id, p_amount: null, p_reject: true, p_note: reason.trim() || null });
  if(error || !data){
    console.error(error);
    alert('تعذّر معالجة البلاغ، الرجاء المحاولة مرة أخرى');
    return;
  }
  await loadDashboard();
};

// ============================================================
// NEW — Client documents: Commercial Registration certificate + E-Invoice request
//        + the E-Invoice request TEMPLATE (uploaded by the admin, downloaded by everyone)
// ============================================================
const DOC_BUCKET = 'client-docs';
const TEMPLATE_BUCKET = 'templates';
const TEMPLATE_FOLDER = 'einvoice-request';
const MAX_FILE_MB = 10;
const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx';
const MIME_BY_EXT = {
  pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp',
  doc:'application/msword',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls:'application/vnd.ms-excel',
  xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function fileExt(name){ const i = name.lastIndexOf('.'); return i > -1 ? name.slice(i + 1).toLowerCase() : ''; }
function pickFile(id){
  const el = document.getElementById(id);
  return (el && el.files && el.files[0]) ? el.files[0] : null;
}
// returns '' if OK, otherwise the message to show
function validateFile(file){
  if(!MIME_BY_EXT[fileExt(file.name)]) return 'نوع الملف غير مسموح (المسموح: PDF، صور، Word، Excel)';
  if(file.size > MAX_FILE_MB * 1024 * 1024) return 'حجم الملف يجب ألا يتجاوز 10 ميغابايت';
  return '';
}
// storage paths must be plain English letters/numbers
function safeFileName(name){
  const ext = fileExt(name);
  const base = (ext ? name.slice(0, name.length - ext.length - 1) : name)
    .replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'file';
  return `${Date.now()}_${base}.${ext}`;
}
async function uploadFile(bucket, path, file){
  const { error } = await sb.storage.from(bucket).upload(path, file, {
    contentType: MIME_BY_EXT[fileExt(file.name)], upsert: false
  });
  if(error){ console.error(error); return false; }
  return true;
}
async function listFiles(bucket, folder){
  const { data, error } = await sb.storage.from(bucket).list(folder, {
    limit: 100, sortBy: { column: 'created_at', order: 'desc' }
  });
  if(error){ console.error(error); return []; }
  return (data || []).filter(f=>f.id);          // folders have no id
}
async function openStoredFile(bucket, path){
  const w = window.open('', '_blank');          // opened first so phones don't block it
  const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 300);
  if(error || !data){
    console.error(error);
    if(w) w.close();
    alert('تعذّر فتح الملف');
    return;
  }
  if(w) w.location.href = data.signedUrl; else window.location.href = data.signedUrl;
}

async function uploadClientDoc(clientId, type, file){
  const err = validateFile(file);
  if(err){ alert(err); return false; }
  const ok = await uploadFile(DOC_BUCKET, `${clientId}/${type}/${safeFileName(file.name)}`, file);
  if(!ok) alert('تعذّر رفع الملف، الرجاء المحاولة مرة أخرى');
  return ok;
}

async function removeAllClientDocs(clientId){
  try{
    for(const type of ['cr', 'einvoice']){
      const files = await listFiles(DOC_BUCKET, `${clientId}/${type}`);
      if(files.length) await sb.storage.from(DOC_BUCKET).remove(files.map(f=>`${clientId}/${type}/${f.name}`));
    }
  }catch(e){ console.error(e); }
}

function docRowHtml(clientId, type, f){
  const date = f.created_at ? new Date(f.created_at).toLocaleDateString(localeCode()) : '';
  const label = f.name.replace(/^\d+_/, '');
  return `<div class="doc-row">
    <span class="doc-name" translate="no">📄 ${esc(label)} · ${esc(date)}</span>
    <span class="doc-actions">
      <button class="oc-btn edit" onclick="viewClientDoc('${clientId}','${type}','${esc(f.name)}')">عرض</button>
      <button class="oc-btn delete" onclick="deleteClientDoc('${clientId}','${type}','${esc(f.name)}')">حذف</button>
    </span></div>`;
}

async function renderClientDocs(clientId){
  const el = document.getElementById('docs-' + clientId);
  if(!el) return;
  el.innerHTML = '<div class="loading-note">جاري التحميل...</div>';
  const [cr, einv] = await Promise.all([
    listFiles(DOC_BUCKET, `${clientId}/cr`),
    listFiles(DOC_BUCKET, `${clientId}/einvoice`)
  ]);
  const section = (type, title, uploadLabel, files) => `
    <div class="docs-section">
      <div class="docs-title">${title}</div>
      ${files.length ? files.map(f=>docRowHtml(clientId, type, f)).join('') : '<div class="oc-meta">لا توجد ملفات</div>'}
      <label class="upload-btn">${uploadLabel}
        <input type="file" hidden accept="${FILE_ACCEPT}" onchange="uploadFromPanel('${clientId}','${type}',this)">
      </label>
    </div>`;
  el.innerHTML =
    section('cr', 'السجل التجاري', '+ رفع السجل التجاري', cr) +
    section('einvoice', 'طلب الفاتورة الإلكترونية', '+ رفع طلب الفاتورة الإلكترونية', einv);
}

window.toggleClientDocs = async function(clientId){
  const el = document.getElementById('docs-' + clientId);
  if(!el) return;
  if(el.style.display === 'none'){
    el.style.display = 'block';
    await renderClientDocs(clientId);
  } else {
    el.style.display = 'none';
  }
};
window.uploadFromPanel = async function(clientId, type, input){
  const file = input.files && input.files[0];
  if(!file) return;
  const ok = await uploadClientDoc(clientId, type, file);
  input.value = '';
  if(ok) await renderClientDocs(clientId);
};
window.viewClientDoc = function(clientId, type, name){
  openStoredFile(DOC_BUCKET, `${clientId}/${type}/${name}`);
};
window.deleteClientDoc = async function(clientId, type, name){
  if(!confirm('هل أنت متأكد من حذف هذا الملف؟')) return;
  const { data, error } = await sb.storage.from(DOC_BUCKET).remove([`${clientId}/${type}/${name}`]);
  if(error || !data || !data.length){
    console.error(error);
    alert('تعذّر حذف الملف');
    return;
  }
  await renderClientDocs(clientId);
};

// ---- e-invoice request template: admin uploads, everybody downloads ----
async function renderTemplateBox(){
  const el = document.getElementById('einvTemplateBox');
  if(!el) return;
  const files = await listFiles(TEMPLATE_BUCKET, TEMPLATE_FOLDER);
  const file = files[0];
  let html = '<div class="docs-title">نموذج طلب الفاتورة الإلكترونية</div>';
  if(file){
    html += `<div class="doc-row"><span class="doc-name" translate="no">📄 ${esc(file.name.replace(/^\d+_/, ''))}</span>
      <span class="doc-actions"><button class="oc-btn edit" onclick="openTemplate('${esc(file.name)}')">تحميل النموذج</button></span></div>`;
  } else {
    html += '<div class="oc-meta">لم يتم رفع نموذج بعد</div>';
  }
  if(isAdmin()){
    html += `<label class="upload-btn">رفع / استبدال النموذج
      <input type="file" hidden accept="${FILE_ACCEPT}" onchange="uploadTemplate(this)"></label>`;
  }
  el.innerHTML = html;
}
window.openTemplate = function(name){
  openStoredFile(TEMPLATE_BUCKET, `${TEMPLATE_FOLDER}/${name}`);
};
window.uploadTemplate = async function(input){
  if(!isAdmin()) return;
  const file = input.files && input.files[0];
  if(!file) return;
  const err = validateFile(file);
  if(err){ alert(err); input.value = ''; return; }
  const old = await listFiles(TEMPLATE_BUCKET, TEMPLATE_FOLDER);
  const ok = await uploadFile(TEMPLATE_BUCKET, `${TEMPLATE_FOLDER}/${safeFileName(file.name)}`, file);
  input.value = '';
  if(!ok){ alert('تعذّر رفع الملف، الرجاء المحاولة مرة أخرى'); return; }
  if(old.length) await sb.storage.from(TEMPLATE_BUCKET).remove(old.map(f=>`${TEMPLATE_FOLDER}/${f.name}`));
  alert('✓ تم رفع النموذج بنجاح');
  renderTemplateBox();
};
// ============================================================
// Realtime: refresh open views when data changes
// ============================================================
let rtChannel = null;
function subscribeRealtime(){
  if(rtChannel) return;
  rtChannel = sb.channel('app-changes')
    .on('postgres_changes', {event:'*', schema:'public', table:'orders'},
        () => { if(currentTab === 'dashboard') loadDashboard(); refreshTargetCard(); updateDashStats(); })
    .on('postgres_changes', {event:'*', schema:'public', table:'payment_notices'},
        () => { loadNotices(); if(currentTab === 'dashboard') loadDashboard(); })
    .on('postgres_changes', {event:'*', schema:'public', table:'clients'},
        () => { if(currentTab === 'clients') openClientsTab(); })
    .on('postgres_changes', {event:'*', schema:'public', table:'profiles'},
        () => { if(currentTab === 'users' && isAdmin()) loadUsers(); })
    .subscribe();
}
let currentTab = 'order';   // add this line, then change showTab() to set currentTab = tab
// call subscribeRealtime() once, inside handleSignedIn() after loadClients()

// ============================================================
// NEW — redraw when the user changes language (dates, chart, lists)
// ============================================================
window.addEventListener('langchange', ()=>{
  const safe = fn => { try{ fn(); }catch(e){} };
  safe(()=>{ if(typeof allOrders !== 'undefined' && allOrders.length) applyFiltersAndRender(); });
  safe(()=>renderOrdersChart());
  safe(()=>renderClientsList());
  safe(()=>renderNoticesBox());
  safe(()=>renderTemplateBox());
  safe(()=>renderDirectory());
  safe(()=>populateClientSelect());
  safe(()=>refreshTargetCard());
});
