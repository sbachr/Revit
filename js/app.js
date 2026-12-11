/*
 * app.js — tampilan form. Semua isian disimpan otomatis di browser (localStorage).
 */
(function () {
  'use strict';
  const E = window.Engine, X = window.Excel;
  const KEY = 'revit-data-v1';
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => Math.random().toString(36).slice(2, 8);
  const rp = (v) => E.fmt(v);

  // Angka gaya Indonesia: "1.250.000" atau "2,5" -> number
  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = String(s || '').trim().replace(/^rp\.?\s*/i, '').replace(/\s/g, '');
    if (s === '') return '';
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    const n = Number(s);
    return isNaN(n) ? '' : n;
  }

  function blank() {
    const s = clone(window.SAMPLE);
    Object.assign(s.proyek, { nama: '', npsn: '', alamat: '', kabupaten: '', kepsek: '', ketua: '', bendahara: '', perencana: '', pekerjaan: 'Revitalisasi Sekolah', pagu: '' });
    s.termin.forEach((t) => { t.tanggal = ''; t.nominal = ''; t.mingguAkhir = ''; });
    s.toko = []; s.rab = []; s.realisasi = []; s.borongan = []; s.nota = []; s.gaji = []; s.tarik = []; s.setor = [];
    s.pekerja.list = [];
    return s;
  }

  let st = load();
  let tab = 'proyek';

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.proyek) return s; } catch (e) { /* kosong */ }
    return clone(window.SAMPLE);
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(st));
    $('#saved').textContent = 'Tersimpan ' + new Date().toLocaleTimeString('id-ID');
  }

  /* ---------- Komponen form ---------- */
  function field(label, obj, key, type, opts) {
    const id = 'f' + uid();
    const v = obj[key];
    let input;
    if (type === 'select') input = '<select id="' + id + '">' + opts.map((o) => '<option ' + (String(o) === String(v) ? 'selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
    else if (type === 'checkbox') input = '<input type="checkbox" id="' + id + '" ' + (v ? 'checked' : '') + '>';
    else input = '<input id="' + id + '" type="' + (type === 'date' ? 'date' : 'text') + '" value="' + esc(type === 'number' && v !== '' && v != null ? String(v) : v) + '">';
    setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        obj[key] = type === 'checkbox' ? el.checked : type === 'number' ? parseNum(el.value) : el.value;
        save(); refreshTabs(); if (opts && opts.rerender) render();
      });
    });
    return '<label>' + esc(label) + input + '</label>';
  }

  // Tabel yang bisa diedit. cols: {key, label, type, options, w}
  function editTable(rows, cols, o) {
    o = o || {};
    const id = 't' + uid();
    const head = '<tr>' + cols.map((c) => '<th class="' + (c.type === 'number' || c.type === 'calc' ? 'num' : '') + '">' + esc(c.label) + '</th>').join('') + (o.noDelete ? '' : '<th></th>') + '</tr>';
    const body = rows.map((r, i) => {
      const locked = o.lockedIf && o.lockedIf(r);
      return '<tr class="' + (locked ? 'locked' : '') + '">' + cols.map((c) => {
        if (c.type === 'calc') return '<td class="num">' + esc(c.calc(r, i)) + '</td>';
        const dis = locked && !c.alwaysEdit ? ' disabled' : '';
        const v = r[c.key];
        const st_ = c.w ? ' style="min-width:' + c.w + 'px"' : '';
        if (c.type === 'select') {
          const op = typeof c.options === 'function' ? c.options() : c.options;
          return '<td><select data-i="' + i + '" data-k="' + c.key + '"' + dis + st_ + '>' + op.map((x) => { const val = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(val) + '" ' + (String(val) === String(v) ? 'selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select></td>';
        }
        if (c.type === 'checkbox') return '<td><input type="checkbox" data-i="' + i + '" data-k="' + c.key + '" data-t="checkbox" ' + (v ? 'checked' : '') + (c.alwaysEdit ? '' : dis) + '></td>';
        return '<td><input data-i="' + i + '" data-k="' + c.key + '" data-t="' + (c.type || 'text') + '" type="' + (c.type === 'date' ? 'date' : 'text') + '" value="' + esc(v == null ? '' : v) + '"' + dis + st_ + '></td>';
      }).join('') + (o.noDelete ? '' : '<td><button class="small danger" data-del="' + i + '"' + (locked ? ' disabled' : '') + '>hapus</button></td>') + '</tr>';
    }).join('');
    setTimeout(() => {
      const t = document.getElementById(id);
      if (!t) return;
      t.addEventListener('change', (ev) => {
        const el = ev.target, i = +el.dataset.i, k = el.dataset.k;
        if (k == null || isNaN(i)) return;
        const typ = el.dataset.t;
        const val = typ === 'checkbox' ? el.checked : typ === 'number' ? parseNum(el.value) : el.value;
        if (o.set) o.set(rows[i], k, val); else rows[i][k] = val;
        save(); if (o.rerender !== false) render(); else refreshTabs();
      });
      t.addEventListener('click', (ev) => {
        const d = ev.target.dataset.del;
        if (d == null) return;
        rows.splice(+d, 1); save(); render();
      });
    });
    return '<div class="tbl-wrap"><table id="' + id + '">' + head + body + '</table></div>';
  }

  function addBtn(label, fn) {
    const id = 'b' + uid();
    setTimeout(() => { const b = document.getElementById(id); if (b) b.onclick = () => { fn(); save(); render(); }; });
    return '<button id="' + id + '">+ ' + esc(label) + '</button>';
  }
  function onClick(id, fn) { setTimeout(() => { const b = document.getElementById(id); if (b) b.onclick = fn; }); }

  /* ---------- Halaman ---------- */
  const PAGES = {
    proyek: ['Proyek', () => {
      const P = st.proyek;
      return '<h2>Data proyek & sekolah</h2><p class="help">Isi data sekolah. Nama-nama ini muncul di kop dan tanda tangan semua file.</p><div class="grid">' +
        field('Nama sekolah', P, 'nama') + field('NPSN', P, 'npsn') + field('Alamat', P, 'alamat') + field('Kabupaten', P, 'kabupaten') +
        field('Nama pekerjaan', P, 'pekerjaan') + field('Status sekolah', P, 'jenis', 'select', ['Negeri', 'Swasta']) +
        field('Kepala sekolah', P, 'kepsek') + field('Ketua P2SP', P, 'ketua') + field('Bendahara P2SP', P, 'bendahara') + field('Perencana / pengawas', P, 'perencana') +
        '</div><h2>Dana & jadwal</h2><div class="grid">' +
        field('Total pagu (Rp)', P, 'pagu', 'number') + field('Tanggal mulai', P, 'mulai', 'date') + field('Durasi (minggu)', P, 'durasiMinggu', 'number', { rerender: true }) +
        field('Hari libur (pisah koma, contoh 2026-12-25)', P, 'libur') + '</div>' +
        '<p class="muted">Pagu sekarang: <b>' + rp(P.pagu) + '</b> · Total RAB: <b>' + rp(E.rabTotal(st)) + '</b></p>';
    }],

    termin: ['Termin', () => {
      const cols = [{ key: 'nama', label: 'Nama' }, { key: 'persen', label: 'Persen %', type: 'number' }, { key: 'nominal', label: 'Nominal (kosong = otomatis dari %)', type: 'number' },
        { type: 'calc', label: 'Nominal dipakai', calc: (r, i) => rp(E.terminNominal(st, i)) }, { key: 'tanggal', label: 'Tanggal cair', type: 'date' },
        { key: 'mingguAkhir', label: 'Minggu terakhir yang dilaporkan', type: 'number' }];
      return '<h2>Termin pencairan</h2><p class="help">Persen bisa diatur bebas (tidak harus 70/30). Termin terakhir otomatis = sisa pagu kalau nominal dikosongkan. "Minggu terakhir" termin 1 dikosongkan = otomatis saat rencana kumulatif mencapai persen termin 1.</p>' +
        editTable(st.termin, cols) + addBtn('Tambah termin', () => st.termin.push({ nama: 'Termin ' + (st.termin.length + 1), persen: 0, nominal: '', tanggal: '', mingguAkhir: '' })) +
        '<p class="muted">Termin 1 dilaporkan s/d minggu ' + E.mingguAkhirT1(st) + '.</p>';
    }],

    pajak: ['Pajak & aturan', () => {
      const T = st.pajak, A = st.aturan;
      return '<h2>Tarif pajak</h2><p class="help">Negeri: PKP kena PPN + PPh 22, toko "PPh saja" kena PPh 22. Swasta: kalau dicentang, hanya PPh (tanpa PPN). Pajak dihitung dari DPP di atas batas.</p><div class="grid">' +
        field('PPN (%)', T, 'ppn', 'number') + field('PPh 22 (%)', T, 'pph22', 'number') + field('PPh 4(2) borongan (%)', T, 'pph42', 'number') + field('PPh 23 sewa (%)', T, 'pph23', 'number') +
        field('Batas DPP kena pajak (Rp)', T, 'batasDpp', 'number') + field('Target pajak minimal (% pagu, Negeri)', T, 'targetMin', 'number') + field('Target pajak maksimal (% pagu, Negeri)', T, 'targetMax', 'number') +
        field('Swasta: hitung PPh saja (tanpa PPN)', T, 'swastaHanyaPph', 'checkbox') + '</div>' +
        '<h2>Aturan cek otomatis</h2><div class="grid">' +
        field('Nilai harus kelipatan (Rp)', A, 'kelipatan', 'number') + field('Kata terlarang di nota (pisah koma)', A, 'kataDilarang') +
        field('Pasir minimal per beli (m³)', A, 'pasirMin', 'number') + field('Kata kunci pasir', A, 'kataPasir') +
        field('Kata kunci meubelair', A, 'kataMeubel') + field('Meubelair dibeli di termin ke-', A, 'terminMeubel', 'number') +
        field('Tarik tunai lagi kalau kas tinggal (Rp, min)', A, 'kasMin', 'number') + field('… sampai (Rp, maks)', A, 'kasMax', 'number') + field('Tarik tunai dibulatkan ke (Rp)', A, 'bulatTarik', 'number') + '</div>';
    }],

    toko: ['Toko', () => {
      const cols = [{ key: 'nama', label: 'Nama toko', w: 200 }, { key: 'kelas', label: 'Kelas pajak', type: 'select', options: Object.entries(E.KELAS) }, { key: 'alamat', label: 'Alamat' }, { key: 'npwp', label: 'NPWP' }];
      return '<h2>Daftar toko / pemasok</h2><p class="help">Tiap toko punya kelas pajak: PKP (PPN + PPh 22), PPh saja, Non Pajak, atau UD material alam (pasir, batu, tanah; non pajak).</p>' +
        editTable(st.toko, cols) + addBtn('Tambah toko', () => st.toko.push({ id: uid(), nama: '', kelas: 'PKP', alamat: '', npwp: '' }));
    }],

    pekerja: ['Pekerja', () => {
      const K = st.pekerja;
      const jumlah = { n: K.list.length };
      setTimeout(() => {
        const el = document.getElementById('jml-pekerja');
        if (el) el.onchange = () => {
          const n = Math.max(0, Math.min(200, parseInt(el.value, 10) || 0));
          while (K.list.length < n) K.list.push({ nama: '', jabatan: K.list.length % 3 === 0 ? 'Tukang' : 'Kenek', upah: '' });
          K.list.length = n; save(); render();
        };
      });
      const cols = [{ type: 'calc', label: 'No', calc: (r, i) => i + 1 }, { key: 'nama', label: 'Nama pekerja', w: 200 }, { key: 'jabatan', label: 'Jabatan', type: 'select', options: ['Tukang', 'Kenek', 'Mandor'] },
        { key: 'upah', label: 'Upah/hari khusus (kosong = default)', type: 'number' }];
      return '<h2>Pekerja</h2><p class="help">Isi jumlah pekerja, nanti muncul kolom nama sebanyak itu.</p><div class="grid">' +
        '<label>Jumlah pekerja<input id="jml-pekerja" type="text" value="' + jumlah.n + '"></label>' +
        field('Upah tukang / hari (Rp)', K, 'upahTukang', 'number') + field('Upah kenek / hari (Rp)', K, 'upahKenek', 'number') +
        field('Siklus gaji (hari)', K, 'siklusHari', 'select', ['7', '14']) + '</div>' + editTable(K.list, cols, { rerender: false, noDelete: false });
    }],

    rab: ['RAB & Kurva S', () => {
      const cols = [{ key: 'kode', label: 'Kode', w: 50 }, { key: 'uraian', label: 'Uraian pekerjaan', w: 220 }, { key: 'vol', label: 'Vol', type: 'number' }, { key: 'sat', label: 'Sat', w: 50 },
        { key: 'harga', label: 'Harga satuan', type: 'number' }, { type: 'calc', label: 'Jumlah', calc: (r) => rp(E.num(r.vol) * E.num(r.harga)) },
        { key: 'kategori', label: 'Kategori', w: 90 }, { key: 'mulai', label: 'Minggu mulai', type: 'number' }, { key: 'selesai', label: 'Minggu selesai', type: 'number' }];
      onClick('btn-paste', () => {
        const txt = $('#paste-rab').value.trim();
        if (!txt) return;
        let n = 0;
        txt.split(/\r?\n/).forEach((line) => {
          const c = line.split('\t');
          if (c.length < 5) return;
          const vol = parseNum(c[2]), harga = parseNum(c[4]);
          if (vol === '' || harga === '') return;
          st.rab.push({ id: uid(), kode: c[0], uraian: c[1], vol, sat: c[3], harga, kategori: c[5] || '', mulai: parseNum(c[6]) || 1, selesai: parseNum(c[7]) || parseNum(c[6]) || 1 }); n++;
        });
        save(); render(); alertMsg(n + ' baris RAB ditambahkan');
      });
      return '<h2>RAB & jadwal (Kurva S)</h2><p class="help">Tiap item RAB diberi minggu mulai & selesai; bobotnya dibagi rata di minggu itu dan jadi Kurva S rencana.</p>' +
        editTable(st.rab, cols) + addBtn('Tambah item', () => st.rab.push({ id: uid(), kode: '', uraian: '', vol: 1, sat: 'ls', harga: 0, kategori: '', mulai: 1, selesai: 1 })) +
        '<p class="muted">Total RAB: <b>' + rp(E.rabTotal(st)) + '</b> · Pagu: <b>' + rp(st.proyek.pagu) + '</b></p>' +
        '<details><summary>Tempel dari Excel</summary><p class="help">Copy baris dari Excel dengan urutan kolom: Kode · Uraian · Vol · Sat · Harga satuan · Kategori · Minggu mulai · Minggu selesai, lalu tempel di sini.</p><textarea id="paste-rab"></textarea><div class="row"><button id="btn-paste">Tambahkan ke RAB</button></div></details>' +
        '<h2 style="margin-top:16px">Kurva S</h2>' + kurva();
    }],

    realisasi: ['Realisasi', () => {
      const W = E.weeks(st), ren = E.rencana(st);
      W.forEach((w) => { if (!st.realisasi.find((r) => +r.minggu === w.minggu)) st.realisasi.push({ minggu: w.minggu, kumulatif: '', kunci: false }); });
      st.realisasi = st.realisasi.filter((r) => +r.minggu <= W.length).sort((a, b) => a.minggu - b.minggu);
      const cols = [{ type: 'calc', label: 'Minggu', calc: (r) => r.minggu }, { type: 'calc', label: 'Tanggal', calc: (r) => { const w = W[r.minggu - 1]; return w ? w.mulai + ' s/d ' + w.selesai : ''; } },
        { type: 'calc', label: 'Rencana kumulatif %', calc: (r) => (ren.kumulatif[r.minggu - 1] || 0).toFixed(2) }, { key: 'kumulatif', label: 'Realisasi kumulatif %', type: 'number' },
        { key: 'kunci', label: 'Kunci (sudah dilaporkan)', type: 'checkbox', alwaysEdit: true }];
      const m = E.minggu50(st);
      return '<h2>Realisasi progres mingguan</h2><p class="help">Isi progres kumulatif dari lapangan. Centang "Kunci" kalau minggu itu sudah dilaporkan supaya tidak berubah.</p>' +
        editTable(st.realisasi, cols, { noDelete: true, lockedIf: (r) => r.kunci }) +
        '<p>Pengajuan 50%: s/d <b>minggu ' + m.minggu + '</b> (dasar ' + m.sumber + ').</p>' + kurva();
    }],

    borongan: ['Borongan', () => {
      const cols = [{ key: 'cv', label: 'CV / penyedia', w: 160 }, { key: 'pekerjaan', label: 'Pekerjaan', w: 180 }, { key: 'nilai', label: 'Nilai kontrak (Rp)', type: 'number' },
        { key: 'dpPersen', label: 'DP %', type: 'number' }, { key: 'tglDp', label: 'Tanggal DP', type: 'date' }, { key: 'tglLunas', label: 'Tanggal pelunasan', type: 'date' }];
      return '<h2>Borongan (atap, kusen, dll)</h2><p class="help">Dibayar DP lalu pelunasan, kena PPh 4(2) sesuai tarif di tab Pajak.</p>' +
        editTable(st.borongan, cols) + addBtn('Tambah borongan', () => st.borongan.push({ cv: '', pekerjaan: '', nilai: 0, dpPersen: 50, tglDp: '', tglLunas: '' }));
    }],

    nota: ['Nota', () => {
      const tokoOpt = () => [['', '(pilih toko)']].concat(st.toko.map((t) => [t.id, t.nama + ' (' + t.kelas + ')']));
      const rabOpt = () => [['', '(tidak dicek)']].concat(st.rab.map((r) => [r.id, (r.kode || '') + ' ' + r.uraian]));
      const cols = [{ key: 'no', label: 'No nota', w: 80 }, { key: 'tanggal', label: 'Tanggal', type: 'date' }, { key: 'tokoId', label: 'Toko', type: 'select', options: tokoOpt },
        { key: 'uraian', label: 'Nama barang', w: 170 }, { key: 'qty', label: 'Qty', type: 'number' }, { key: 'sat', label: 'Sat', w: 50 }, { key: 'harga', label: 'Harga satuan', type: 'number' },
        { type: 'calc', label: 'Jumlah', calc: (r) => rp(E.num(r.qty) * E.num(r.harga)) }, { key: 'rabId', label: 'Cek harga vs item RAB', type: 'select', options: rabOpt }];
      const notas = E.notaList(st);
      const lockDate = lockedUntil();
      return '<h2>Nota pembelian (dari belanja asli)</h2><p class="help">Satu baris = satu barang. Baris dengan No nota yang sama digabung jadi satu nota. Pajak dihitung otomatis dari kelas toko.' + (lockDate ? ' Nota sampai ' + lockDate + ' terkunci karena minggunya sudah dilaporkan.' : '') + '</p>' +
        editTable(st.nota, cols, { lockedIf: (r) => lockDate && r.tanggal && r.tanggal <= lockDate }) +
        addBtn('Tambah baris', () => { const l = st.nota[st.nota.length - 1] || {}; st.nota.push({ no: l.no || '', tanggal: l.tanggal || '', tokoId: l.tokoId || '', uraian: '', qty: 1, sat: '', harga: 0, rabId: '' }); }) +
        '<h2 style="margin-top:16px">Ringkasan per nota</h2>' + plainTable(['No', 'Tanggal', 'Toko', 'Kelas', 'Total', 'PPN', 'PPh 22', 'Catatan'],
          notas.map((n) => [n.no, n.tanggal, n.toko.nama, n.kelas, rp(n.total), rp(n.ppn), rp(n.pph22), n.catatan]));
    }],

    upah: ['Upah', () => {
      const P = st.pekerja.list;
      st.gaji.forEach((g) => { g.hok = g.hok || {}; });
      const cols = [{ key: 'no', label: 'No slip', w: 80 }, { key: 'tanggal', label: 'Tanggal bayar', type: 'date' }, { key: 'periode', label: 'Periode', w: 100 }]
        .concat(P.map((w, wi) => ({ key: 'h' + wi, label: (w.nama || 'Pekerja ' + (wi + 1)) + ' (' + w.jabatan + ')', type: 'number', w: 60 })))
        .concat([{ type: 'calc', label: 'Total upah', calc: (r) => rp(E.slipList({ ...st, gaji: [r] })[0].total) }]);
      const rows = st.gaji;
      rows.forEach((g) => P.forEach((_, wi) => { g['h' + wi] = g.hok[wi] == null ? '' : g.hok[wi]; }));
      const lockDate = lockedUntil();
      return '<h2>Upah (HOK per pekerja per pembayaran)</h2><p class="help">Satu baris = satu kali bayar upah. Isi jumlah hari kerja tiap pekerja. Upah = HOK × upah harian (tab Pekerja).</p>' +
        (P.length ? '' : '<p class="err">Isi dulu daftar pekerja di tab Pekerja.</p>') +
        editTable(rows, cols, { set: (r, k, v) => { if (k[0] === 'h' && k !== 'hok') { r.hok[k.slice(1)] = v; r[k] = v; } else r[k] = v; }, lockedIf: (r) => lockDate && r.tanggal && r.tanggal <= lockDate }) +
        addBtn('Tambah pembayaran', () => st.gaji.push({ no: 'SG-' + String(st.gaji.length + 1).padStart(3, '0'), tanggal: '', periode: '', hok: {} }));
    }],

    kas: ['Kas & setor pajak', () => {
      const r = E.ringkasan(st);
      const colsT = [{ key: 'tanggal', label: 'Tanggal tarik', type: 'date' }, { key: 'nominal', label: 'Nominal (Rp)', type: 'number' }];
      st.setor.forEach((s) => { s.ntpn = s.ntpn || {}; s.n1 = s.ntpn.PPN || ''; s.n2 = s.ntpn['PPh 22'] || ''; s.n3 = s.ntpn['PPh 4(2)'] || ''; });
      const colsS = [{ key: 'tanggal', label: 'Tanggal setor', type: 'date' }, { key: 'n1', label: 'NTPN PPN' }, { key: 'n2', label: 'NTPN PPh 22' }, { key: 'n3', label: 'NTPN PPh 4(2)' }];
      const setNtpn = (row, k, v) => { const m = { n1: 'PPN', n2: 'PPh 22', n3: 'PPh 4(2)' }; if (m[k]) { row.ntpn[m[k]] = v; row[k] = v; } else row[k] = v; };
      return '<h2>Penarikan tunai</h2><p class="help">Tarik lagi kalau kas tinggal ' + rp(st.aturan.kasMin) + '–' + rp(st.aturan.kasMax) + '. Nominal dibulatkan ke ' + rp(st.aturan.bulatTarik) + '.</p>' +
        editTable(st.tarik, colsT) + addBtn('Tambah tarik tunai', () => st.tarik.push({ tanggal: '', nominal: 0 })) + saranTarik() +
        '<h2 style="margin-top:16px">Setor pajak</h2><p class="help">Tiap tanggal setor menyetor semua pajak yang dipungut sejak setoran sebelumnya. NTPN kosong = dummy (kuning di Excel).</p>' +
        editTable(st.setor, colsS, { set: setNtpn }) + addBtn('Tambah tanggal setor', () => st.setor.push({ tanggal: '', ntpn: {} })) +
        plainTable(['Tanggal', 'No', 'Jenis', 'Jumlah', 'NTPN'], E.setoran(st).map((s) => [s.tanggal, s.no, s.jenis, rp(s.jumlah), s.ntpn || '(dummy)'])) +
        '<div class="cards">' + card('Saldo bank', r.saldoBank) + card('Kas tunai', r.saldoTunai) + card('Total pajak', r.pajakTotal, r.pajakPersen.toFixed(2) + '% pagu') + card('Saldo akhir', r.saldo) + '</div>';
    }],

    rencana: ['Rencana belanja', () => {
      const RB = E.rencanaBelanja(st);
      return '<div class="rencana"><h2>RENCANA belanja per minggu (bukan nota)</h2><p class="help">Ini hanya perkiraan nilai pekerjaan per minggu dari RAB & jadwal, buat ancang-ancang belanja. Nota tetap diisi dari pembelian asli di tab Nota.</p>' +
        RB.map((w) => '<h3>Minggu ' + w.minggu + ' <span class="muted">(' + w.mulai + ' s/d ' + w.selesai + ')</span></h3>' +
          (w.items.length ? plainTable(['Pekerjaan', 'Kategori', 'Perkiraan nilai'], w.items.map((i) => [i.uraian, i.kategori, rp(i.nilai)])) : '<p class="muted">Tidak ada pekerjaan.</p>')).join('') + '</div>';
    }],

    unduh: ['Cek & unduh', () => {
      const checks = E.cek(st);
      const r = E.ringkasan(st);
      const btn = (f) => {
        const b = E.blocked(checks, f);
        onClick('dl-' + f, () => download(f));
        return '<div class="card"><span>' + X.NAMA[f] + '</span><b>' + (b.length ? '<span class="err">' + b.length + ' masalah</span>' : '<span class="ok">Siap</span>') + '</b>' +
          '<button class="primary" id="dl-' + f + '" ' + (b.length ? 'disabled' : '') + '>Unduh .xlsx</button></div>';
      };
      const li = checks.map((c) => '<li class="' + (c.ok ? '' : c.warn ? 'warn' : 'err') + '">' + (c.ok ? '✔ ' : c.warn ? '⚠ ' : '✖ ') + esc(c.pesan) +
        (c.ok || c.warn ? '' : c.file.map((f) => '<span class="badge">' + f + '</span>').join('')) + '</li>');
      return '<h2>Ringkasan</h2><div class="cards">' + card('Dana masuk', r.penerimaan) + card('Belanja bahan', r.belanja) + card('Upah', r.upah) + card('Borongan', r.borongan) +
        card('Pajak dipungut', r.pajakTotal, r.pajakPersen.toFixed(2) + '% pagu') + card('Saldo akhir', r.saldo) + '</div>' +
        '<h2>Unduh 4 file</h2><div class="cards">' + ['T1', 'T2', 'DK', 'P50'].map(btn).join('') + '</div>' +
        '<p class="help">File yang masih ada masalah merah belum bisa diunduh. Kode: T1 = Termin 1, T2 = Termin 2, DK = Dokumen Keuangan, P50 = Pengajuan 50%.</p>' +
        '<h2>Hasil cek</h2><ul class="cek">' + li.join('') + '</ul>';
    }],
  };

  function lockedUntil() {
    const W = E.weeks(st);
    let last = 0;
    (st.realisasi || []).forEach((r) => { if (r.kunci && +r.minggu > last) last = +r.minggu; });
    return last ? W[Math.min(last, W.length) - 1].selesai : '';
  }

  function card(label, v, sub) {
    return '<div class="card">' + esc(label) + '<b class="' + (v < 0 ? 'err' : '') + '">' + rp(v) + '</b>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function plainTable(head, rows) {
    return '<div class="tbl-wrap"><table><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
  }

  function saranTarik() {
    const ev = E.events(st);
    let tunai = 0;
    const out = [];
    ev.forEach((e) => {
      tunai += e.tunai;
      if (tunai < 0) out.push(e.tanggal + ': kas minus ' + rp(tunai) + ' setelah ' + e.no + ', perlu tarik tunai sebelumnya');
    });
    return out.length ? '<ul class="cek">' + out.slice(0, 8).map((x) => '<li class="err">' + esc(x) + '</li>').join('') + '</ul>' : '<p class="ok">Kas tunai cukup di semua tanggal.</p>';
  }

  function kurva() {
    const ren = E.rencana(st).kumulatif, real = E.realisasi(st);
    const W = ren.length || 1, w = 800, h = 260, pl = 40, pb = 30;
    const x = (i) => pl + ((w - pl - 10) * (i + 1)) / W, y = (v) => h - pb - ((h - pb - 10) * v) / 100;
    const line = (arr) => arr.map((v, i) => (v == null ? null : x(i) + ',' + y(v))).filter(Boolean).join(' ');
    let g = '';
    for (let p = 0; p <= 100; p += 25) g += '<line x1="' + pl + '" x2="' + (w - 10) + '" y1="' + y(p) + '" y2="' + y(p) + '" stroke="#e3e8ee"/><text x="4" y="' + (y(p) + 4) + '" font-size="11" fill="#777">' + p + '%</text>';
    ren.forEach((_, i) => { g += '<text x="' + (x(i) - 8) + '" y="' + (h - 10) + '" font-size="11" fill="#777">M' + (i + 1) + '</text>'; });
    g += '<line x1="' + pl + '" x2="' + (w - 10) + '" y1="' + y(50) + '" y2="' + y(50) + '" stroke="#e0a000" stroke-dasharray="4 4"/>';
    return '<svg class="kurva" viewBox="0 0 ' + w + ' ' + h + '">' + g +
      '<polyline fill="none" stroke="#1f4e79" stroke-width="2.5" points="' + pl + ',' + y(0) + ' ' + line(ren) + '"/>' +
      '<polyline fill="none" stroke="#2e7d32" stroke-width="2.5" points="' + line(real) + '"/>' +
      '<text x="' + (pl + 10) + '" y="22" font-size="12" fill="#1f4e79">— Rencana</text><text x="' + (pl + 100) + '" y="22" font-size="12" fill="#2e7d32">— Realisasi</text></svg>';
  }

  async function download(f) {
    if (!window.ExcelJS) { alertMsg('Library Excel belum termuat (butuh internet sekali untuk memuat). Coba muat ulang halaman.'); return; }
    const wb = X.build(window.ExcelJS, st, f);
    const buf = await wb.xlsx.writeBuffer();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = X.fileName(st, f);
    document.body.appendChild(a); a.click(); a.remove();
  }

  function alertMsg(t) { $('#saved').textContent = t; }

  /* ---------- Tab & render ---------- */
  function refreshTabs() {
    const checks = E.cek(st);
    const bad = checks.filter((c) => !c.ok && !c.warn).length;
    $('#tabs').innerHTML = Object.entries(PAGES).map(([k, p]) => '<button data-tab="' + k + '" class="' + (k === tab ? 'active' : '') + '">' + esc(p[0]) + (k === 'unduh' ? '<span class="dot ' + (bad ? 'err' : '') + '"></span>' : '') + '</button>').join('');
  }

  function render() {
    refreshTabs();
    $('#panel').innerHTML = PAGES[tab][1]();
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; render(); } });
    $('#btn-contoh').onclick = () => { if (confirmReplace()) { st = clone(window.SAMPLE); save(); render(); } };
    $('#btn-kosong').onclick = () => { if (confirmReplace()) { st = blank(); save(); render(); } };
    $('#btn-ekspor').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' }));
      a.download = 'data_' + (st.proyek.nama || 'proyek').replace(/\W+/g, '_') + '.json';
      a.click();
    };
    $('#file-impor').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { const s = JSON.parse(await f.text()); if (!s.proyek) throw new Error(); st = s; save(); render(); } catch (err) { alertMsg('File .json tidak bisa dibaca'); }
      e.target.value = '';
    };
    render();
  });

  // Ganti data? Pakai tombol konfirmasi dua kali klik supaya tidak ada popup.
  let armed = 0;
  function confirmReplace() {
    const now = Date.now();
    if (now - armed < 4000) { armed = 0; return true; }
    armed = now;
    alertMsg('Klik sekali lagi untuk mengganti semua isian (data sekarang akan hilang).');
    return false;
  }
})();
