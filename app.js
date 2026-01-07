// Aplikasi Pembukuan Keuangan Pribadi
(function(){
  const el = (id) => document.getElementById(id);
  const fmtRp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  let entries = [];
  let editId = null;
  let investEntries = [];
  let investEditId = null;
  let ledgerSumTotal = 0;
  let investSumTotal = 0;

  function uuid() {
    if (crypto?.randomUUID) return crypto.randomUUID();
    return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  }

  function fmtNumber(n) {
    const v = Number(n) || 0;
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(v);
  }

  function readForm() {
    return {
      jenis: el('jenis').value,
      tanggal: el('tanggal').value,
      uraian: el('uraian').value.trim(),
      kategori: el('kategori').value.trim(),
      metode: el('metode').value,
      qty: parseFloat(el('qty').value||'0')||0,
      keterangan: el('keterangan').value.trim(),
      total: parseFloat(el('total').value||'0')||0,
    };
  }

  function resetForm() {
    el('jenis').value = 'pemasukan';
    el('tanggal').value = new Date().toISOString().slice(0,10);
    el('uraian').value = '';
    el('kategori').value = '';
    el('metode').value = 'Tunai';
    el('qty').value = '1';
    el('keterangan').value = '';
    el('total').value = '';
    editId = null;
    el('editInfo').style.display = 'none';
    el('simpanBtn').textContent = 'Simpan';
  }

  function fillForm(e) {
    el('jenis').value = e.jenis || (Number(e.total)<0 ? 'pengeluaran' : 'pemasukan');
    el('tanggal').value = e.tanggal || '';
    el('uraian').value = e.uraian || '';
    el('kategori').value = e.kategori || '';
    el('metode').value = e.metode || 'Tunai';
    el('qty').value = e.qty ?? '';
    el('keterangan').value = e.keterangan || '';
    el('total').value = e.total ?? '';
  }

  function uniqueCategories() {
    const set = new Set(entries.map(e => (e.kategori||'').trim()).filter(Boolean));
    return Array.from(set).sort((a,b)=>a.localeCompare(b));
  }

  function refreshCategoryInputs() {
    const list = el('kategori-list');
    list.innerHTML = '';
    for (const k of uniqueCategories()) {
      const o = document.createElement('option');
      o.value = k; list.appendChild(o);
    }
    const sel = el('kategoriFilter');
    const cur = sel.value;
    sel.innerHTML = '<option value="">Semua Kategori</option>' + uniqueCategories().map(k=>`<option>${k}</option>`).join('');
    if (Array.from(sel.options).some(o=>o.value===cur)) sel.value = cur;
  }

  function applyFilters(list) {
    const q = el('search').value.trim().toLowerCase();
    const k = el('kategoriFilter').value;
    const m = el('metodeFilter').value;
    const dari = el('dari').value;
    const sampai = el('sampai').value;
    let filtered = list;
    if (q) filtered = filtered.filter(e => (e.uraian+" "+(e.keterangan||'')).toLowerCase().includes(q));
    if (k) filtered = filtered.filter(e => (e.kategori||'') === k);
    if (m) filtered = filtered.filter(e => (e.metode||'') === m);
    if (dari) filtered = filtered.filter(e => (e.tanggal||'') >= dari);
    if (sampai) filtered = filtered.filter(e => (e.tanggal||'') <= sampai);
    const urut = el('urut').value;
    filtered.sort((a,b)=> urut==='terbaru' ? (b.tanggal||'').localeCompare(a.tanggal||'') : (a.tanggal||'').localeCompare(b.tanggal||''));
    return filtered;
  }

  function render() {
    const data = applyFilters(entries.slice());
    const tbody = el('tbody');
    tbody.innerHTML = '';
    let sumQty = 0; let sumTotal = 0;
    data.forEach((e, idx) => {
      const tr = document.createElement('tr');
      sumQty += Number(e.qty) || 0;
      sumTotal += Number(e.total) || 0;
      tr.innerHTML = `
        <td class="num">${idx+1}</td>
        <td class="nowrap">${e.tanggal||''}</td>
        <td class="wraptext">${escapeHtml(e.uraian||'')}</td>
        <td class="nowrap">${escapeHtml(e.kategori||'')}</td>
        <td class="nowrap">${escapeHtml(e.metode||'')}</td>
        <td class="num">${fmtNumber(e.qty)}</td>
        <td class="wraptext">${escapeHtml(e.keterangan||'')}</td>
        <td class="num">${fmtRp.format(Number(e.total)||0)}</td>
        <td class="no-print">
          <button data-act="edit" data-id="${e.id}">Edit</button>
          <button data-act="del" data-id="${e.id}" class="btn-danger">Hapus</button>
        </td>`;
      tbody.appendChild(tr);
    });
    el('sumQty').textContent = fmtNumber(sumQty);
    el('sumTotal').textContent = fmtRp.format(sumTotal);
    ledgerSumTotal = sumTotal;
    const sp = document.getElementById('sumPembukuanText');
    const sg = document.getElementById('sumGrandText');
    if (sp) sp.textContent = fmtRp.format(ledgerSumTotal);
    if (sg) sg.textContent = fmtRp.format(ledgerSumTotal + investSumTotal);
    refreshCategoryInputs();
  }

  async function loadAll() {
    entries = await PembukuanDB.getAll();
    render();
  }

  async function addOrUpdate() {
    const v = readForm();
    if (!v.tanggal || !v.uraian) { alert('Tanggal dan Uraian wajib diisi'); return; }
    // Terapkan tanda berdasarkan jenis
    v.total = v.jenis === 'pengeluaran' ? -Math.abs(v.total) : Math.abs(v.total);
    if (editId) {
      const i = entries.findIndex(x => x.id === editId);
      if (i !== -1) entries[i] = { ...entries[i], ...v };
      await PembukuanDB.put(entries[i]);
    } else {
      const row = { id: uuid(), ...v };
      entries.push(row);
      await PembukuanDB.put(row);
    }
    render();
    resetForm();
  }

  async function removeById(id) {
    const i = entries.findIndex(e => e.id === id);
    if (i !== -1) { entries.splice(i,1); await PembukuanDB.remove(id); render(); }
  }

  // CSV helpers
  function toCsv(rows) {
    const header = ['tanggal','uraian','kategori','metode','qty','keterangan','total'];
    const escapeCell = (v) => {
      const s = String(v ?? '');
      if (/[",\n]/.test(s)) return '"' + s.replace(/"/g,'""') + '"';
      return s;
    };
    const lines = [header.join(',')];
    for (const r of rows) lines.push(header.map(k => escapeCell(r[k])).join(','));
    return lines.join('\n');
  }

  function download(filename, content, mime='text/plain') {
    const blob = new Blob([content], { type: mime+';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }

  // ===== Analisa Pensiun (Anuitas) =====
  function toRate(v) { return (Number(v)||0)/100; }
  function realRate(nominal, infl) { return (1+nominal)/(1+infl) - 1; }
  function monthlyRate(r) { return Math.pow(1+r, 1/12) - 1; }
  function annuityPV(pmt, r, n) {
    if (n <= 0) return 0;
    if (Math.abs(r) < 1e-12) return pmt * n;
    return pmt * (1 - Math.pow(1+r, -n)) / r;
  }
  function fv(current, contrib, r, n) {
    if (n <= 0) return current;
    if (Math.abs(r) < 1e-12) return current + contrib * n;
    return current * Math.pow(1+r, n) + contrib * ( (Math.pow(1+r, n) - 1) / r );
  }
  function solveContrib(target, current, r, n) {
    if (n <= 0) return Math.max(0, target - current);
    if (Math.abs(r) < 1e-12) return Math.max(0, (target - current) / n);
    const a = Math.pow(1+r, n);
    const numer = target - current * a;
    const denom = (a - 1) / r;
    return Math.max(0, numer / denom);
  }
  function calcPension() {
    const curAge = Number(document.getElementById('an_curAge')?.value||0);
    const retAge = Number(document.getElementById('an_retAge')?.value||40);
    const yearsRet = Number(document.getElementById('an_retYears')?.value||40);
    const expMin = Number(document.getElementById('an_expMin')?.value||0);
    const expMax = Number(document.getElementById('an_expMax')?.value||0);
    const retNom = toRate(document.getElementById('an_return')?.value||0);
    const infl = toRate(document.getElementById('an_infl')?.value||0);
    const now = Number(document.getElementById('an_now')?.value||0);
    const contrib = Number(document.getElementById('an_contrib')?.value||0);

    const rReal = realRate(retNom, infl);
    const rm = monthlyRate(rReal);
    const nMonths = Math.max(0, Math.round((retAge - curAge) * 12));
    const mRet = Math.max(1, Math.round(yearsRet * 12));

    const needMin = annuityPV(expMin, rm, mRet);
    const needMax = annuityPV(expMax, rm, mRet);
    const future = fv(now, contrib, rm, nMonths);
    const gapMin = future - needMin;
    const gapMax = future - needMax;
    const reqContribMin = solveContrib(needMin, now, rm, nMonths);
    const reqContribMax = solveContrib(needMax, now, rm, nMonths);

    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = fmtRp.format(Math.round(v)); };
    set('an_neededMin', needMin);
    set('an_neededMax', needMax);
    set('an_future', future);
    set('an_gapMin', gapMin);
    set('an_gapMax', gapMax);
    set('an_reqContribMin', reqContribMin);
    set('an_reqContribMax', reqContribMax);
  }

  // ===== Investasi helpers and UI =====
  function invReadForm() {
    return {
      tanggal: el('inv_tanggal')?.value || '',
      segmen: el('inv_segmen')?.value || 'Tabungan',
      jenis: el('inv_jenis')?.value.trim() || '',
      qtyAsset: parseFloat(el('inv_qty')?.value||'0')||0,
      hargaPerUnit: parseFloat(el('inv_harga')?.value||'0')||0,
      jumlah: parseFloat(el('inv_jumlah')?.value||'0')||0,
      total: parseFloat(el('inv_total')?.value||'0')||0,
    };
  }
  function invResetForm() {
    if (el('inv_tanggal')) el('inv_tanggal').value = new Date().toISOString().slice(0,10);
    if (el('inv_segmen')) el('inv_segmen').value = 'Tabungan';
    if (el('inv_jenis')) el('inv_jenis').value = '';
    if (el('inv_qty')) el('inv_qty').value = '';
    if (el('inv_harga')) el('inv_harga').value = '';
    if (el('inv_jumlah')) el('inv_jumlah').value = '';
    if (el('inv_total')) el('inv_total').value = '';
    investEditId = null;
    if (el('inv_editInfo')) el('inv_editInfo').style.display = 'none';
    if (el('inv_simpanBtn')) el('inv_simpanBtn').textContent = 'Simpan Investasi';
  }
  function invFillForm(e) {
    if (el('inv_tanggal')) el('inv_tanggal').value = e.tanggal || '';
    if (el('inv_segmen')) el('inv_segmen').value = e.segmen || 'Tabungan';
    if (el('inv_jenis')) el('inv_jenis').value = e.jenis || '';
    if (el('inv_qty')) el('inv_qty').value = e.qtyAsset ?? '';
    if (el('inv_harga')) el('inv_harga').value = e.hargaPerUnit ?? '';
    if (el('inv_jumlah')) el('inv_jumlah').value = e.jumlah ?? '';
    if (el('inv_total')) el('inv_total').value = e.total ?? '';
  }
  function invRender() {
    const tbody = el('inv_tbody'); if (!tbody) return;
    tbody.innerHTML = '';
    let sumQty = 0; let sumTot = 0;
    const data = investEntries.slice().sort((a,b)=> (b.tanggal||'').localeCompare(a.tanggal||''));
    data.forEach((e, idx) => {
      sumQty += Number(e.qtyAsset)||0;
      sumTot += Number(e.total)||0;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="num">${idx+1}</td>
        <td class="nowrap">${e.id}</td>
        <td class="nowrap">${e.tanggal||''}</td>
        <td class="nowrap">${escapeHtml(e.segmen||'')}</td>
        <td class="nowrap">${escapeHtml(e.jenis||'')}</td>
        <td class="num">${fmtNumber(e.qtyAsset)}</td>
        <td class="num">${fmtRp.format(Number(e.hargaPerUnit)||0)}</td>
        <td class="num">${fmtRp.format(Number(e.jumlah)||0)}</td>
        <td class="num">${fmtRp.format(Number(e.total)||0)}</td>
        <td class="no-print">
          <button data-act="inv_edit" data-id="${e.id}">Edit</button>
          <button data-act="inv_del" data-id="${e.id}" class="btn-danger">Hapus</button>
        </td>`;
      tbody.appendChild(tr);
    });
    investSumTotal = sumTot;
    if (el('inv_sumQty')) el('inv_sumQty').textContent = fmtNumber(sumQty);
    if (el('inv_sumTotal')) el('inv_sumTotal').textContent = fmtRp.format(investSumTotal);
    const si = document.getElementById('sumInvestText'); if (si) si.textContent = fmtRp.format(investSumTotal);
    const sg = document.getElementById('sumGrandText'); if (sg) sg.textContent = fmtRp.format(ledgerSumTotal + investSumTotal);
  }
  async function loadInvestAll() {
    if (!('PembukuanDB' in window) || !PembukuanDB.investGetAll) return;
    investEntries = await PembukuanDB.investGetAll();
    invRender();
  }
  async function invAddOrUpdate() {
    const v = invReadForm();
    if (!v.tanggal) { alert('Tanggal investasi wajib diisi'); return; }
    // Hitung jumlah/total bila belum terisi
    if (!v.jumlah) v.jumlah = v.qtyAsset * v.hargaPerUnit;
    if (!v.total) v.total = v.jumlah;
    if (investEditId) {
      const i = investEntries.findIndex(x => x.id === investEditId);
      if (i !== -1) investEntries[i] = { ...investEntries[i], ...v };
      await PembukuanDB.investPut(investEntries[i]);
    } else {
      const row = { id: uuid(), ...v };
      investEntries.push(row);
      await PembukuanDB.investPut(row);
    }
    invRender();
    invResetForm();
  }
  async function invRemoveById(id) {
    const i = investEntries.findIndex(e => e.id === id);
    if (i !== -1) { investEntries.splice(i,1); await PembukuanDB.investRemove(id); invRender(); }
  }

  function parseCsv(text) {
    const rows = [];
    let i=0, field='', row=[]; let inQuotes=false;
    while (i < text.length) {
      const c = text[i++];
      if (inQuotes) {
        if (c === '"') {
          if (text[i] === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else field += c;
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(field); field=''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && text[i] === '\n') i++; // CRLF
          row.push(field); field=''; if (row.length) rows.push(row); row=[];
        } else field += c;
      }
    }
    if (field.length>0 || row.length>0) { row.push(field); rows.push(row); }
    return rows;
  }

  async function importCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) return;
    const header = rows[0].map(h=>h.trim().toLowerCase());
    const idx = (name) => header.indexOf(name);
    const out = [];
    for (let r=1; r<rows.length; r++) {
      const line = rows[r]; if (!line || line.every(c=>!c)) continue;
      const obj = {
        id: uuid(),
        tanggal: (line[idx('tanggal')]||'').trim(),
        uraian: (line[idx('uraian')]||'').trim(),
        kategori: (line[idx('kategori')]||'').trim(),
        metode: (idx('metode')>-1 ? (line[idx('metode')]||'').trim() : 'Tunai') || 'Tunai',
        qty: parseFloat(line[idx('qty')]||'0')||0,
        keterangan: (line[idx('keterangan')]||'').trim(),
        total: parseFloat(line[idx('total')]||'0')||0,
      };
      obj.jenis = obj.total < 0 ? 'pengeluaran' : 'pemasukan';
      out.push(obj);
    }
    if (out.length) {
      await PembukuanDB.bulkAdd(out);
      entries.push(...out);
      render();
    }
  }

  function attachEvents() {
    el('simpanBtn').addEventListener('click', addOrUpdate);
    el('resetFormBtn').addEventListener('click', resetForm);
    el('tbody').addEventListener('click', (ev) => {
      const btn = ev.target.closest('button'); if (!btn) return;
      const id = btn.getAttribute('data-id');
      const act = btn.getAttribute('data-act');
      const obj = entries.find(e => e.id === id);
      if (!obj) return;
      if (act === 'edit') {
        editId = id; fillForm(obj);
        el('editInfo').style.display = '';
        el('simpanBtn').textContent = 'Perbarui';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (act === 'del') {
        if (confirm('Hapus entri ini?')) removeById(id);
      }
    });
    // Invest events
    if (el('inv_simpanBtn')) el('inv_simpanBtn').addEventListener('click', invAddOrUpdate);
    if (el('inv_resetBtn')) el('inv_resetBtn').addEventListener('click', invResetForm);
    const invBody = el('inv_tbody');
    if (invBody) invBody.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button'); if (!btn) return;
      const id = btn.getAttribute('data-id');
      const act = btn.getAttribute('data-act');
      const obj = investEntries.find(e => e.id === id);
      if (!obj) return;
      if (act === 'inv_edit') {
        investEditId = id; invFillForm(obj);
        if (el('inv_editInfo')) el('inv_editInfo').style.display = '';
        if (el('inv_simpanBtn')) el('inv_simpanBtn').textContent = 'Perbarui Investasi';
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      } else if (act === 'inv_del') {
        if (confirm('Hapus entri investasi ini?')) invRemoveById(id);
      }
    });
    ['search','kategoriFilter','dari','sampai','urut'].forEach(id => el(id).addEventListener('input', render));
    el('exportBtn').addEventListener('click', () => {
      const csv = toCsv(applyFilters(entries.slice()));
      const today = new Date().toISOString().slice(0,10);
      download(`pembukuan_${today}.csv`, csv, 'text/csv');
    });
    el('importFile').addEventListener('change', (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => importCsv(String(reader.result||''));
      reader.readAsText(f);
      e.target.value = '';
    });
    el('printBtn').addEventListener('click', () => window.print());
    el('hapusSemuaBtn').addEventListener('click', async () => {
      if (!entries.length) return;
      if (confirm('Yakin hapus semua data? Tindakan ini tidak bisa dibatalkan.')) {
        await PembukuanDB.clear();
        entries = []; render(); resetForm();
      }
    });

    // Analisa Pensiun events
    document.getElementById('an_calcBtn')?.addEventListener('click', calcPension);
    document.getElementById('an_resetBtn')?.addEventListener('click', () => {
      document.getElementById('an_curAge').value = '';
      document.getElementById('an_retAge').value = '40';
      document.getElementById('an_retYears').value = '40';
      document.getElementById('an_expMin').value = '5000000';
      document.getElementById('an_expMax').value = '10000000';
      document.getElementById('an_return').value = '10';
      document.getElementById('an_infl').value = '4';
      document.getElementById('an_now').value = '0';
      document.getElementById('an_contrib').value = '0';
      calcPension();
    });

    // Auto-calc investasi jumlah/total
    const recalc = () => {
      const qty = parseFloat(el('inv_qty')?.value||'0')||0;
      const hpu = parseFloat(el('inv_harga')?.value||'0')||0;
      const jml = qty * hpu;
      if (el('inv_jumlah')) el('inv_jumlah').value = jml ? String(jml) : '';
      if (el('inv_total')) el('inv_total').value = jml ? String(jml) : '';
    };
    ['inv_qty','inv_harga'].forEach(id => el(id)?.addEventListener('input', recalc));
    // Update harga realtime
    el('inv_updatePriceBtn')?.addEventListener('click', updateRealtimePrice);
    el('inv_segmen')?.addEventListener('change', async () => { await updateRealtimePrice(); recalc(); });
  }

  async function init() {
    attachEvents();
    if (!el('tanggal').value) el('tanggal').value = new Date().toISOString().slice(0,10);
    if (el('inv_tanggal') && !el('inv_tanggal').value) el('inv_tanggal').value = new Date().toISOString().slice(0,10);
    await PembukuanDB.openDB();
    await loadAll();
    await loadInvestAll();
    // Set jenis untuk data lama yang belum punya field jenis
    let changed = false;
    for (const e of entries) {
      if (!('jenis' in e)) { e.jenis = Number(e.total) < 0 ? 'pengeluaran' : 'pemasukan'; changed = true; }
      if (!('metode' in e)) { e.metode = 'Tunai'; changed = true; }
      if (changed) await PembukuanDB.put(e);
    }
    if (changed) render();
    // Try preload realtime price for default segmen
    updateRealtimePrice().catch(()=>{});
    // initial calc for pension analysis
    calcPension();
  }

  // ======= Realtime price fetching =======
  async function fetchUsdIdr() {
    // USDT ~ USD; get USD->IDR rate
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const json = await res.json();
    if (json && json.result === 'success' && json.rates && json.rates.IDR) return Number(json.rates.IDR);
    if (json && json.rates && json.rates.IDR) return Number(json.rates.IDR);
    throw new Error('Gagal ambil kurs USD/IDR');
  }
  async function fetchGoldUsdPerOunce() {
    // Try metals.live (no key). Response shape can vary; parse first number found.
    const res = await fetch('https://api.metals.live/v1/spot/gold');
    const json = await res.json();
    // Look for first numeric value
    let price = null;
    if (Array.isArray(json)) {
      for (const item of json) {
        if (typeof item === 'number') { price = item; break; }
        if (typeof item === 'object' && item) {
          const v = Object.values(item)[0];
          if (typeof v === 'number') { price = v; break; }
          if (Array.isArray(item) && typeof item[1] === 'number') { price = item[1]; break; }
        }
      }
    }
    if (!price) throw new Error('Harga emas tidak tersedia');
    return Number(price);
  }
  async function updateRealtimePrice() {
    const seg = el('inv_segmen')?.value;
    if (!seg) return;
    try {
      if (seg === 'USDT Crypto') {
        const idr = await fetchUsdIdr();
        if (el('inv_harga')) el('inv_harga').value = String(Math.round(idr));
      } else if (seg === 'Emas') {
        const [ozUsd, usdIdr] = await Promise.all([fetchGoldUsdPerOunce(), fetchUsdIdr()]);
        const gramUsd = ozUsd / 31.1034768;
        const gramIdr = gramUsd * usdIdr;
        if (el('inv_harga')) el('inv_harga').value = String(Math.round(gramIdr));
      }
    } catch (e) {
      console.warn('Gagal memperbarui harga realtime:', e);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
