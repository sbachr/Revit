/*
 * engine.js — semua hitungan (tanpa tampilan).
 * Bisa dipakai di browser (window.Engine) dan di Node (require).
 * Prinsip: nota & upah HANYA dari transaksi asli yang diinput.
 * Dari RAB, program cuma bikin RENCANA belanja (bukan nota).
 */
(function (root) {
  'use strict';

  const DAY = 86400000;
  const KELAS = { PKP: 'PKP', PPH: 'PPh saja', NON: 'Non Pajak', ALAM: 'UD Material Alam' };

  const toDate = (s) => new Date(s + 'T00:00:00Z');
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (s, n) => iso(new Date(toDate(s).getTime() + n * DAY));
  const num = (v) => (v === '' || v == null || isNaN(+v) ? 0 : +v);
  const rp = (v) => Math.round(num(v));
  const words = (s) => String(s || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  const has = (text, list) => list.some((w) => String(text || '').toLowerCase().includes(w));

  /* ---------- Minggu & jadwal ---------- */
  function weeks(st) {
    const n = Math.max(1, num(st.proyek.durasiMinggu));
    const out = [];
    for (let k = 1; k <= n; k++) {
      const mulai = addDays(st.proyek.mulai, 7 * (k - 1));
      out.push({ minggu: k, mulai, selesai: addDays(mulai, 6) });
    }
    return out;
  }

  function weekOf(st, date) {
    const d = Math.floor((toDate(date) - toDate(st.proyek.mulai)) / DAY);
    return Math.floor(d / 7) + 1;
  }

  function rabTotal(st) {
    return st.rab.reduce((s, r) => s + num(r.vol) * num(r.harga), 0);
  }

  // Bobot rencana per item per minggu (dibagi rata dari minggu mulai s/d selesai)
  function rencana(st) {
    const W = weeks(st).length;
    const total = rabTotal(st) || 1;
    const items = st.rab.map((r) => {
      const nilai = num(r.vol) * num(r.harga);
      const a = Math.min(Math.max(1, num(r.mulai) || 1), W);
      const b = Math.min(Math.max(a, num(r.selesai) || a), W);
      const n = b - a + 1;
      const bobot = (nilai / total) * 100;
      const perMinggu = new Array(W).fill(0);
      for (let k = a; k <= b; k++) perMinggu[k - 1] = bobot / n;
      return { ...r, nilai, bobot, perMinggu, a, b };
    });
    const perMinggu = new Array(W).fill(0).map((_, i) => items.reduce((s, it) => s + it.perMinggu[i], 0));
    let c = 0;
    const kumulatif = perMinggu.map((v) => (c += v));
    return { items, perMinggu, kumulatif };
  }

  // Realisasi kumulatif per minggu (dari form). null = belum diisi.
  function realisasi(st) {
    const W = weeks(st).length;
    const out = new Array(W).fill(null);
    (st.realisasi || []).forEach((r) => {
      const k = num(r.minggu);
      if (k >= 1 && k <= W && r.kumulatif !== '' && r.kumulatif != null) out[k - 1] = num(r.kumulatif);
    });
    return out;
  }

  // Minggu pertama progres kumulatif > 50% (pakai realisasi; kalau belum tembus, pakai rencana)
  function minggu50(st) {
    const real = realisasi(st);
    for (let i = 0; i < real.length; i++) if (real[i] != null && real[i] > 50) return { minggu: i + 1, sumber: 'realisasi' };
    const ren = rencana(st).kumulatif;
    for (let i = 0; i < ren.length; i++) if (ren[i] > 50) return { minggu: i + 1, sumber: 'rencana' };
    return { minggu: ren.length, sumber: 'rencana' };
  }

  // Minggu akhir termin 1: dari form, atau otomatis saat rencana kumulatif >= % termin 1
  function mingguAkhirT1(st) {
    const t1 = st.termin[0] || {};
    if (num(t1.mingguAkhir) > 0) return num(t1.mingguAkhir);
    const ren = rencana(st).kumulatif;
    const p = num(t1.persen);
    for (let i = 0; i < ren.length; i++) if (ren[i] >= p - 1e-9) return i + 1;
    return ren.length;
  }

  function terminNominal(st, i) {
    const t = st.termin[i] || {};
    if (num(t.nominal) > 0) return rp(t.nominal);
    if (i === st.termin.length - 1) {
      const before = st.termin.slice(0, i).reduce((s, _, j) => s + terminNominal(st, j), 0);
      return rp(num(st.proyek.pagu) - before);
    }
    return rp((num(st.proyek.pagu) * num(t.persen)) / 100);
  }

  /* ---------- Pajak ---------- */
  function ppnAktif(st) {
    return !(st.proyek.jenis === 'Swasta' && st.pajak.swastaHanyaPph);
  }

  function pajakNota(st, kelas, total) {
    const p = st.pajak;
    const batas = num(p.batasDpp);
    let dpp = total, ppn = 0, pph22 = 0, catatan = '';
    if (kelas === 'PKP') {
      dpp = rp((total * 100) / (100 + num(p.ppn)));
      if (dpp > batas) {
        ppn = ppnAktif(st) ? rp((dpp * num(p.ppn)) / 100) : 0;
        pph22 = rp((dpp * num(p.pph22)) / 100);
      } else if (total > batas) catatan = 'Pita PKP: DPP di bawah batas setelah PPN dikeluarkan, jadi tidak dipungut';
    } else if (kelas === 'PPH') {
      if (total > batas) pph22 = rp((total * num(p.pph22)) / 100);
    }
    return { dpp, ppn, pph22, catatan };
  }

  /* ---------- Transaksi asli ---------- */
  function tokoById(st, id) {
    return st.toko.find((t) => t.id === id) || { nama: '(toko belum dipilih)', kelas: 'NON' };
  }

  function notaList(st) {
    const map = new Map();
    st.nota.forEach((l, idx) => {
      const key = l.no || 'TANPA-NO-' + idx;
      if (!map.has(key)) map.set(key, { no: key, tanggal: l.tanggal, tokoId: l.tokoId, lines: [] });
      map.get(key).lines.push({ ...l, jumlah: rp(num(l.qty) * num(l.harga)) });
    });
    return [...map.values()]
      .map((n) => {
        const toko = tokoById(st, n.tokoId);
        const total = n.lines.reduce((s, l) => s + l.jumlah, 0);
        return { ...n, toko, kelas: toko.kelas, total, ...pajakNota(st, toko.kelas, total) };
      })
      .sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
  }

  function slipList(st) {
    const P = st.pekerja.list || [];
    return (st.gaji || [])
      .map((g, gi) => {
        const rows = P.map((w, wi) => {
          const hok = num((g.hok || {})[wi]);
          const upah = num(w.upah) || (w.jabatan === 'Tukang' ? num(st.pekerja.upahTukang) : num(st.pekerja.upahKenek));
          return { nama: w.nama, jabatan: w.jabatan, hok, upah, jumlah: rp(hok * upah) };
        }).filter((r) => r.hok > 0);
        return { no: g.no || 'SG-' + String(gi + 1).padStart(3, '0'), tanggal: g.tanggal, periode: g.periode || '', rows, total: rows.reduce((s, r) => s + r.jumlah, 0) };
      })
      .sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  }

  function boronganList(st) {
    const out = [];
    (st.borongan || []).forEach((b, i) => {
      const nilai = rp(b.nilai);
      const dp = rp((nilai * num(b.dpPersen)) / 100);
      const rate = num(st.pajak.pph42);
      if (b.tglDp) out.push({ no: 'BRG-' + (i + 1) + '-DP', tanggal: b.tglDp, cv: b.cv, uraian: 'DP ' + num(b.dpPersen) + '% ' + b.pekerjaan, jumlah: dp, pph42: rp((dp * rate) / 100) });
      if (b.tglLunas) out.push({ no: 'BRG-' + (i + 1) + '-LNS', tanggal: b.tglLunas, cv: b.cv, uraian: 'Pelunasan ' + b.pekerjaan, jumlah: nilai - dp, pph42: rp(((nilai - dp) * rate) / 100) });
    });
    return out.sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  }

  // Pungutan pajak (dari nota & borongan)
  function pungutan(st) {
    const out = [];
    notaList(st).forEach((n) => {
      if (n.ppn) out.push({ tanggal: n.tanggal, jenis: 'PPN', jumlah: n.ppn, ref: n.no });
      if (n.pph22) out.push({ tanggal: n.tanggal, jenis: 'PPh 22', jumlah: n.pph22, ref: n.no });
    });
    boronganList(st).forEach((b) => b.pph42 && out.push({ tanggal: b.tanggal, jenis: 'PPh 4(2)', jumlah: b.pph42, ref: b.no }));
    return out.sort((a, b) => (a.tanggal < b.tanggal ? -1 : 1));
  }

  // Setoran: tiap tanggal setor menyetor semua pungutan s/d tanggal itu, per jenis
  function setoran(st) {
    const dates = (st.setor || []).map((s) => s.tanggal).filter(Boolean).sort();
    const pung = pungutan(st);
    const out = [];
    let prev = '0000-00-00', n = 0;
    dates.forEach((d) => {
      ['PPN', 'PPh 22', 'PPh 4(2)'].forEach((jenis) => {
        const jml = pung.filter((p) => p.jenis === jenis && p.tanggal > prev && p.tanggal <= d).reduce((s, p) => s + p.jumlah, 0);
        if (jml > 0) {
          n++;
          const src = (st.setor || []).find((s) => s.tanggal === d) || {};
          out.push({ no: 'BPN-' + String(n).padStart(3, '0'), tanggal: d, dari: prev, jenis, jumlah: jml, ntpn: (src.ntpn || {})[jenis] || '' });
        }
      });
      prev = d;
    });
    return out;
  }

  /* ---------- Buku ---------- */
  // Semua kejadian kas, urut tanggal. akun: bank / tunai
  function events(st, cutoff) {
    const ev = [];
    const ok = (d) => !cutoff || d <= cutoff;
    st.termin.forEach((t, i) => t.tanggal && ok(t.tanggal) && ev.push({ tanggal: t.tanggal, no: 'BBU-' + (i + 1), uraian: 'Penerimaan dana ' + (t.nama || 'Termin ' + (i + 1)), bank: +terminNominal(st, i), tunai: 0, jenis: 'cair', urut: 0 }));
    (st.tarik || []).forEach((t, i) => t.tanggal && ok(t.tanggal) && ev.push({ tanggal: t.tanggal, no: 'TT-' + String(i + 1).padStart(2, '0'), uraian: 'Penarikan tunai dari bank', bank: -rp(t.nominal), tunai: rp(t.nominal), jenis: 'tarik', urut: 1 }));
    notaList(st).forEach((n) => {
      if (!ok(n.tanggal)) return;
      ev.push({ tanggal: n.tanggal, no: n.no, uraian: 'Belanja ' + n.lines.map((l) => l.uraian).slice(0, 3).join(', ') + (n.lines.length > 3 ? ', dll' : '') + ' (' + n.toko.nama + ')', bank: 0, tunai: -n.total, jenis: 'belanja', urut: 2 });
      if (n.ppn + n.pph22 > 0) ev.push({ tanggal: n.tanggal, no: n.no, uraian: 'Pungut pajak ' + [n.ppn && 'PPN', n.pph22 && 'PPh 22'].filter(Boolean).join(' & ') + ' ' + n.no, bank: 0, tunai: n.ppn + n.pph22, jenis: 'pungut', urut: 3 });
    });
    slipList(st).forEach((s) => ok(s.tanggal) && ev.push({ tanggal: s.tanggal, no: s.no, uraian: 'Pembayaran upah ' + (s.periode || s.no), bank: 0, tunai: -s.total, jenis: 'upah', urut: 2 }));
    boronganList(st).forEach((b) => {
      if (!ok(b.tanggal)) return;
      ev.push({ tanggal: b.tanggal, no: b.no, uraian: b.uraian + ' (' + b.cv + ')', bank: 0, tunai: -b.jumlah, jenis: 'borongan', urut: 2 });
      if (b.pph42) ev.push({ tanggal: b.tanggal, no: b.no, uraian: 'Pungut PPh 4(2) ' + b.no, bank: 0, tunai: b.pph42, jenis: 'pungut', urut: 3 });
    });
    setoran(st).forEach((s) => ok(s.tanggal) && ev.push({ tanggal: s.tanggal, no: s.no, uraian: 'Setor ' + s.jenis, bank: 0, tunai: -s.jumlah, jenis: 'setor', urut: 4 }));
    return ev.sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.urut - b.urut));
  }

  function saldoAkhir(evs) {
    return evs.reduce((s, e) => s + e.bank + e.tunai, 0);
  }

  function ringkasan(st, cutoff) {
    const ev = events(st, cutoff);
    const sum = (j, akun) => ev.filter((e) => e.jenis === j).reduce((s, e) => s + e[akun], 0);
    const belanja = -sum('belanja', 'tunai'), upah = -sum('upah', 'tunai'), borongan = -sum('borongan', 'tunai');
    const pajakTotal = pungutan(st).filter((p) => !cutoff || p.tanggal <= cutoff).reduce((s, p) => s + p.jumlah, 0);
    let bank = 0, tunai = 0, minBank = 0, minTunai = 0;
    ev.forEach((e) => { bank += e.bank; tunai += e.tunai; minBank = Math.min(minBank, bank); minTunai = Math.min(minTunai, tunai); });
    return { penerimaan: sum('cair', 'bank'), belanja, upah, borongan, pengeluaran: belanja + upah + borongan, pajakTotal, pajakPersen: num(st.proyek.pagu) ? (pajakTotal / num(st.proyek.pagu)) * 100 : 0, saldoBank: bank, saldoTunai: tunai, saldo: bank + tunai, minBank, minTunai };
  }

  /* ---------- Rencana belanja (BUKAN nota) ---------- */
  function rencanaBelanja(st) {
    const ren = rencana(st);
    return weeks(st).map((w, i) => ({
      ...w,
      items: ren.items.filter((it) => it.perMinggu[i] > 0).map((it) => ({ uraian: it.uraian, kategori: it.kategori, nilai: rp((it.nilai * it.perMinggu[i]) / (it.bobot || 1)) })),
    }));
  }

  /* ---------- Cek otomatis ---------- */
  // file: daftar file yang diblok kalau cek ini gagal (T1, T2, DK, P50)
  function cek(st) {
    const A = st.aturan, out = [];
    const add = (ok, pesan, file, warn) => out.push({ ok, pesan, file: file || [], warn: !!warn });
    const notas = notaList(st);
    const pagu = num(st.proyek.pagu);
    const W = weeks(st);
    const end = W[W.length - 1].selesai;
    const t1End = W[Math.min(mingguAkhirT1(st), W.length) - 1].selesai;
    const m50 = minggu50(st);
    const m50End = W[m50.minggu - 1].selesai;

    // Data dasar
    add(pagu > 0, 'Total pagu sudah diisi', ['T1', 'T2', 'DK', 'P50']);
    add(st.rab.length > 0, 'RAB sudah diisi', ['T1', 'T2', 'DK', 'P50']);
    const rt = rabTotal(st);
    add(!pagu || rt <= pagu + 1, 'Total RAB (' + fmt(rt) + ') tidak lewat pagu (' + fmt(pagu) + ')', ['T1', 'T2', 'DK', 'P50']);
    const sumTermin = st.termin.reduce((s, _, i) => s + terminNominal(st, i), 0);
    add(sumTermin === rp(pagu), 'Jumlah termin (' + fmt(sumTermin) + ') sama dengan pagu', ['DK', 'T2']);
    const kosong = (st.pekerja.list || []).filter((w) => !String(w.nama || '').trim()).length;
    add(kosong === 0, kosong ? kosong + ' pekerja belum diberi nama' : 'Semua pekerja sudah punya nama', ['DK', 'P50']);

    // Realisasi
    const real = realisasi(st);
    let prev = 0, mono = true, over = false;
    real.forEach((v) => { if (v == null) return; if (v < prev - 1e-9) mono = false; if (v > 100 + 1e-9) over = true; prev = v; });
    add(mono && !over, 'Progres realisasi kumulatif tidak turun dan tidak lewat 100%', ['T1', 'T2', 'P50']);

    // Nota
    const dilarang = words(A.kataDilarang);
    notas.forEach((n) => {
      add(!!n.tanggal, n.no + ': tanggal nota diisi', ['DK', 'P50']);
      add(!!n.tokoId, n.no + ': toko dipilih', ['DK', 'P50']);
      if (n.catatan) add(false, n.no + ': ' + n.catatan + ' (cek qty atau gabung nota)', [], true);
      n.lines.forEach((l) => {
        const nm = n.no + ' "' + l.uraian + '"';
        if (!Number.isInteger(num(l.qty))) add(false, nm + ': qty harus bulat (pakai satuan toko)', ['DK', 'P50']);
        const kel = num(A.kelipatan) || 1;
        if (rp(l.harga) % kel !== 0 || l.jumlah % kel !== 0) add(false, nm + ': harga & jumlah harus kelipatan Rp' + kel, ['DK', 'P50']);
        if (has(l.uraian, dilarang)) add(false, nm + ': ada kata terlarang (' + A.kataDilarang + ')', ['DK', 'P50']);
        if (has(l.uraian, words(A.kataPasir)) && num(l.qty) < num(A.pasirMin)) add(false, nm + ': pasir minimal ' + A.pasirMin + ' m³ per beli', ['DK', 'P50']);
        if (l.rabId) {
          const r = st.rab.find((x) => x.id === l.rabId);
          if (r && num(l.harga) > num(r.harga)) add(false, nm + ': harga satuan lewat harga RAB (' + fmt(r.harga) + ')', ['DK', 'P50']);
        }
        if (has(l.uraian, words(A.kataMeubel)) && n.tanggal && n.tanggal <= t1End && num(A.terminMeubel) === 2) add(false, nm + ': meubelair harusnya dibeli sekali di termin 2', ['DK', 'P50']);
      });
    });
    const meubelNota = new Set(notas.filter((n) => n.lines.some((l) => has(l.uraian, words(A.kataMeubel)))).map((n) => n.no));
    if (meubelNota.size > 1) add(false, 'Meubelair dibeli di ' + meubelNota.size + ' nota, harusnya sekali', ['DK', 'P50']);
    const sameDay = {};
    notas.forEach((n) => { const k = n.tanggal + '|' + n.tokoId + '|' + n.total; sameDay[k] = (sameDay[k] || 0) + 1; });
    Object.entries(sameDay).forEach(([k, c]) => c > 1 && add(false, 'Ada ' + c + ' nota kembar (tanggal, toko, nilai sama): ' + k.split('|')[0], ['DK', 'P50']));

    // Tarik tunai
    (st.tarik || []).forEach((t) => {
      const b = num(A.bulatTarik) || 1;
      if (rp(t.nominal) % b !== 0) add(false, 'Tarik tunai ' + t.tanggal + ': nominal dibulatkan ke Rp' + fmt(b), ['DK', 'P50']);
    });

    // Saldo & kas
    const rAll = ringkasan(st);
    add(rAll.minBank >= 0, 'Saldo bank tidak pernah minus', ['DK', 'P50', 'T2']);
    add(rAll.minTunai >= 0, 'Kas tunai tidak pernah minus (tarik tunai cukup)', ['DK', 'P50', 'T2']);
    add(rAll.pengeluaran <= pagu, 'Total belanja + upah + borongan (' + fmt(rAll.pengeluaran) + ') tidak lewat pagu', ['DK', 'P50', 'T2']);
    add(rAll.saldo === 0, 'Saldo akhir proyek Rp0 (sekarang ' + fmt(rAll.saldo) + ')', ['DK', 'T2']);
    const r1 = ringkasan(st, t1End);
    add(r1.saldo >= 0, 'Saldo akhir termin 1 tidak minus', ['T1']);
    const r50 = ringkasan(st, m50End);
    add(r50.saldo >= 0, 'Saldo saat pengajuan 50% tidak minus', ['P50']);

    // Pajak
    if (st.proyek.jenis === 'Negeri') {
      const p = rAll.pajakPersen;
      add(p >= num(st.pajak.targetMin) - 1e-9 && p <= num(st.pajak.targetMax) + 1e-9, 'Total pajak ' + p.toFixed(2) + '% dari pagu (target ' + st.pajak.targetMin + '–' + st.pajak.targetMax + '%)', ['DK']);
    }
    const sudahSetor = setoran(st).reduce((s, x) => s + x.jumlah, 0);
    add(sudahSetor === rAll.pajakTotal, 'Semua pajak yang dipungut sudah disetor (sisa ' + fmt(rAll.pajakTotal - sudahSetor) + ')', ['DK', 'T2']);
    const dummy = setoran(st).filter((s) => !s.ntpn).length;
    if (dummy) add(false, dummy + ' setoran pajak masih pakai NTPN dummy (kuning di Excel)', [], true);

    void end;
    return out;
  }

  function blocked(checks, file) {
    return checks.filter((c) => !c.ok && !c.warn && c.file.includes(file));
  }

  function fmt(v) {
    return 'Rp' + Math.round(num(v)).toLocaleString('id-ID');
  }

  const Engine = { KELAS, weeks, weekOf, rencana, realisasi, minggu50, mingguAkhirT1, terminNominal, ppnAktif, pajakNota, notaList, slipList, boronganList, pungutan, setoran, events, saldoAkhir, ringkasan, rencanaBelanja, cek, blocked, rabTotal, fmt, num, rp, addDays, tokoById };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
