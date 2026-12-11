/*
 * excel.js — bikin 4 file Excel dengan RUMUS HIDUP (masih bisa diedit di Excel).
 * Butuh ExcelJS (browser: dari CDN, Node: require('exceljs')).
 * File: T1 = Termin 1, T2 = Termin 2, DK = Dokumen Keuangan, P50 = Pengajuan 50%.
 */
(function (root) {
  'use strict';
  const E = root.Engine || (typeof require !== 'undefined' ? require('./engine.js') : null);

  const RP = '#,##0;[Red]-#,##0';
  const PCT = '0.00';
  const DT = 'dd/mm/yyyy';
  const KUNING = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  const HIJAU = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } };
  const HEAD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
  const TIPIS = { style: 'thin', color: { argb: 'FF999999' } };
  const BORDER = { top: TIPIS, left: TIPIS, bottom: TIPIS, right: TIPIS };
  const d = (s) => (s ? new Date(s + 'T00:00:00Z') : null);
  const F = (f, r) => ({ formula: f, result: r });
  const S = (name) => "'" + name + "'";

  // Alamat setelan di sheet Data Proyek (dipakai rumus di sheet lain)
  const DP = S('Data Proyek');
  const R = {
    pagu: DP + '!$B$12', ppnAktif: DP + '!$B$21', ppn: DP + '!$B$22', pph22: DP + '!$B$23', pph42: DP + '!$B$24', batas: DP + '!$B$25',
    termin: (i) => DP + '!$C$' + (15 + i),
  };

  function setup(ws, landscape) {
    ws.pageSetup = { paperSize: 9, orientation: landscape === false ? 'portrait' : 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
  }

  function title(ws, lines, ncol) {
    lines.forEach((t, i) => {
      const r = ws.getRow(i + 1);
      r.getCell(1).value = t;
      r.getCell(1).font = { bold: true, size: i === 0 ? 13 : 11 };
      r.getCell(1).alignment = { horizontal: 'center' };
      ws.mergeCells(i + 1, 1, i + 1, ncol);
    });
  }

  // Tulis tabel. cols: [{h, w, fmt}] ; rows: array of arrays (value | {formula,result} | Date)
  function table(ws, start, cols, rows) {
    const hr = ws.getRow(start);
    cols.forEach((c, i) => {
      const cell = hr.getCell(i + 1);
      cell.value = c.h; cell.font = { bold: true }; cell.fill = HEAD; cell.border = BORDER;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      if (c.w) ws.getColumn(i + 1).width = c.w;
    });
    rows.forEach((vals, ri) => {
      const row = ws.getRow(start + 1 + ri);
      vals.forEach((v, ci) => {
        const cell = row.getCell(ci + 1);
        cell.value = v == null ? null : v;
        cell.border = BORDER;
        const fm = cols[ci] && cols[ci].fmt;
        if (fm) cell.numFmt = fm;
        if (cols[ci] && cols[ci].wrap) cell.alignment = { wrapText: true, vertical: 'top' };
      });
    });
    return start + rows.length; // baris terakhir data
  }

  function ttd(ws, row, st, col) {
    const c = col || 1;
    const P = st.proyek;
    const blok = [['Mengetahui,', 'Kepala Sekolah', P.kepsek], ['', 'Ketua P2SP', P.ketua], ['', 'Bendahara P2SP', P.bendahara]];
    blok.forEach((b, i) => {
      const cc = c + i * 2;
      ws.getCell(row, cc).value = b[0];
      ws.getCell(row + 1, cc).value = b[1];
      ws.getCell(row + 5, cc).value = b[2];
      ws.getCell(row + 5, cc).font = { bold: true, underline: true };
    });
  }

  /* ---------- Sheet: Data Proyek (setelan + tarif yang dipakai rumus) ---------- */
  function sheetProyek(wb, st, judul) {
    const ws = wb.addWorksheet('Data Proyek');
    setup(ws, false);
    const P = st.proyek, T = st.pajak;
    title(ws, [judul, P.pekerjaan + ' — ' + P.nama], 3);
    ws.getColumn(1).width = 34; ws.getColumn(2).width = 36; ws.getColumn(3).width = 18;
    const rows = [
      ['Nama sekolah', P.nama], ['NPSN', P.npsn], ['Alamat', P.alamat], ['Kabupaten', P.kabupaten], ['Status sekolah', P.jenis],
      ['Kepala sekolah', P.kepsek], ['Ketua P2SP', P.ketua], ['Bendahara P2SP', P.bendahara], ['Perencana', P.perencana],
    ];
    rows.forEach((r, i) => { ws.getCell(3 + i, 1).value = r[0]; ws.getCell(3 + i, 2).value = r[1]; });
    ws.getCell('A12').value = 'Total pagu (Rp)'; ws.getCell('B12').value = E.num(P.pagu); ws.getCell('B12').numFmt = RP;
    ws.getCell('A13').value = 'Tanggal mulai'; ws.getCell('B13').value = d(P.mulai); ws.getCell('B13').numFmt = DT;
    ws.getCell('A14').value = 'Termin'; ws.getCell('B14').value = 'Tanggal cair'; ws.getCell('C14').value = 'Nominal (Rp)';
    st.termin.forEach((t, i) => {
      ws.getCell(15 + i, 1).value = (t.nama || 'Termin ' + (i + 1)) + ' (' + E.num(t.persen) + '%)';
      ws.getCell(15 + i, 2).value = d(t.tanggal); ws.getCell(15 + i, 2).numFmt = DT;
      ws.getCell(15 + i, 3).value = E.terminNominal(st, i); ws.getCell(15 + i, 3).numFmt = RP;
    });
    ws.getCell('A20').value = 'SETELAN PAJAK (ubah di sini, semua sheet ikut)'; ws.getCell('A20').font = { bold: true };
    const tarif = [['PPN dipungut? (1 = ya, 0 = tidak)', E.ppnAktif(st) ? 1 : 0], ['Tarif PPN (%)', E.num(T.ppn)], ['Tarif PPh 22 (%)', E.num(T.pph22)], ['Tarif PPh 4(2) borongan (%)', E.num(T.pph42)], ['Batas DPP kena pajak (Rp)', E.num(T.batasDpp)]];
    tarif.forEach((r, i) => { ws.getCell(21 + i, 1).value = r[0]; const c = ws.getCell(21 + i, 2); c.value = r[1]; c.fill = KUNING; if (i === 4) c.numFmt = RP; });
    ws.getCell('A27').value = 'Kelas toko: PKP = PPN + PPh 22, PPH = PPh 22 saja, NON = Non Pajak, ALAM = UD material alam (non pajak).';
    ws.getCell('A28').value = 'Sel kuning = setelan yang boleh diganti.';
    return ws;
  }

  /* ---------- Progres mingguan + rekap ---------- */
  function sheetProgres(wb, st, upTo) {
    const ws = wb.addWorksheet('Progres Mingguan');
    setup(ws);
    const W = E.weeks(st).slice(0, upTo);
    const ren = E.rencana(st);
    const real = E.realisasi(st);
    const nW = W.length, c0 = 8; // kolom minggu mulai di H
    title(ws, ['PROGRES MINGGUAN (RENCANA KURVA S & REALISASI)', st.proyek.pekerjaan + ' — ' + st.proyek.nama], c0 + nW);
    const cols = [{ h: 'No', w: 6 }, { h: 'Uraian pekerjaan', w: 34, wrap: true }, { h: 'Vol', w: 8 }, { h: 'Sat', w: 6 }, { h: 'Harga satuan', w: 14, fmt: RP }, { h: 'Jumlah harga', w: 15, fmt: RP }, { h: 'Bobot %', w: 9, fmt: PCT }]
      .concat(W.map((w) => ({ h: 'M' + w.minggu + '\n' + w.mulai.slice(8, 10) + '/' + w.mulai.slice(5, 7), w: 8, fmt: PCT })));
    const start = 4, first = start + 1, n = ren.items.length, last = start + n;
    const total = E.rabTotal(st) || 1;
    const rows = ren.items.map((it, i) => {
      const r = first + i;
      return [it.kode || i + 1, it.uraian, E.num(it.vol), it.sat, E.num(it.harga), F('C' + r + '*E' + r, it.nilai), F('IFERROR(F' + r + '/$F$' + (last + 1) + '*100,0)', (it.nilai / total) * 100)]
        .concat(W.map((_, k) => (it.perMinggu[k] ? F('$G' + r + '*' + (it.perMinggu[k] / (it.bobot || 1)).toFixed(10), it.perMinggu[k]) : null)));
    });
    table(ws, start, cols, rows);
    const col = (k) => ws.getColumn(c0 + k).letter;
    const rT = last + 1, rR = last + 2, rK = last + 3, rA = last + 4, rD = last + 5;
    const lab = (r, t) => { ws.getCell(r, 2).value = t; ws.getCell(r, 2).font = { bold: true }; };
    lab(rT, 'TOTAL'); ws.getCell(rT, 6).value = F('SUM(F' + first + ':F' + last + ')', E.rabTotal(st)); ws.getCell(rT, 6).numFmt = RP;
    ws.getCell(rT, 7).value = F('SUM(G' + first + ':G' + last + ')', 100); ws.getCell(rT, 7).numFmt = PCT;
    lab(rR, 'Rencana minggu ini (%)'); lab(rK, 'Rencana kumulatif (%)'); lab(rA, 'Realisasi kumulatif (%)'); lab(rD, 'Deviasi (%)');
    W.forEach((_, k) => {
      const L = col(k), P = k ? col(k - 1) : null;
      const c = (r) => { const x = ws.getCell(r, c0 + k); x.numFmt = PCT; x.border = BORDER; return x; };
      c(rR).value = F('SUM(' + L + first + ':' + L + last + ')', ren.perMinggu[k]);
      c(rK).value = F(P ? P + rK + '+' + L + rR : L + rR, ren.kumulatif[k]);
      const a = c(rA); a.value = real[k]; a.fill = KUNING;
      c(rD).value = F('IF(' + L + rA + '="","",' + L + rA + '-' + L + rK + ')', real[k] == null ? '' : real[k] - ren.kumulatif[k]);
    });
    ws.getCell(rA + 7, 2).value = 'Sel kuning = realisasi kumulatif, isi dari laporan lapangan.';
    ws.views = [{ state: 'frozen', xSplit: 2, ySplit: start }];
    sheetRekapMingguan(wb, st, W, { rR, rK, rA, c0 });
    return ws;
  }

  function sheetRekapMingguan(wb, st, W, p) {
    const ws = wb.addWorksheet('Rekap Mingguan');
    setup(ws, false);
    title(ws, ['REKAP PROGRES MINGGUAN', st.proyek.nama], 8);
    const PG = S('Progres Mingguan');
    const ren = E.rencana(st), real = E.realisasi(st);
    const cols = [{ h: 'Minggu', w: 8 }, { h: 'Mulai', w: 12, fmt: DT }, { h: 'Selesai', w: 12, fmt: DT }, { h: 'Rencana minggu ini %', w: 12, fmt: PCT }, { h: 'Rencana kumulatif %', w: 12, fmt: PCT }, { h: 'Realisasi kumulatif %', w: 12, fmt: PCT }, { h: 'Realisasi minggu ini %', w: 12, fmt: PCT }, { h: 'Deviasi %', w: 10, fmt: PCT }];
    const rows = W.map((w, k) => {
      const L = wb.getWorksheet('Progres Mingguan').getColumn(p.c0 + k).letter;
      const r = 5 + k;
      const prev = k ? 'F' + (r - 1) : '0';
      const rk = real[k], rp = k ? real[k - 1] : 0;
      return [w.minggu, d(w.mulai), d(w.selesai), F(PG + '!' + L + p.rR, ren.perMinggu[k]), F(PG + '!' + L + p.rK, ren.kumulatif[k]), F('IF(' + PG + '!' + L + p.rA + '="","",' + PG + '!' + L + p.rA + ')', rk == null ? '' : rk),
        F('IF(F' + r + '="","",F' + r + '-IF(' + prev + '="",0,' + prev + '))', rk == null ? '' : rk - (rp || 0)), F('IF(F' + r + '="","",F' + r + '-E' + r + ')', rk == null ? '' : rk - ren.kumulatif[k])];
    });
    const last = table(ws, 4, cols, rows);
    ttd(ws, last + 3, st);
    return ws;
  }

  /* ---------- Keuangan ---------- */
  function sheetsKeuangan(wb, st, cutoff) {
    const ok = (t) => t && (!cutoff || t <= cutoff);
    const notas = E.notaList(st).filter((n) => ok(n.tanggal));
    const slips = E.slipList(st).filter((s) => ok(s.tanggal));
    const brg = E.boronganList(st).filter((b) => ok(b.tanggal));
    const setor = E.setoran(st).filter((s) => ok(s.tanggal));
    const ref = { nota: {}, slip: {}, brg: {}, setor: {} };

    // Nota (rinci)
    let ws = wb.addWorksheet('Nota');
    setup(ws);
    title(ws, ['NOTA PEMBELIAN BAHAN (dari transaksi asli)', st.proyek.nama], 9);
    let rows = [];
    notas.forEach((n) => n.lines.forEach((l) => { const r = 5 + rows.length; rows.push([n.no, d(n.tanggal), n.toko.nama, n.kelas, l.uraian, E.num(l.qty), l.sat, E.num(l.harga), F('F' + r + '*H' + r, l.jumlah)]); }));
    table(ws, 4, [{ h: 'No nota', w: 11 }, { h: 'Tanggal', w: 11, fmt: DT }, { h: 'Toko', w: 24 }, { h: 'Kelas', w: 7 }, { h: 'Uraian barang', w: 30 }, { h: 'Qty', w: 7 }, { h: 'Sat', w: 7 }, { h: 'Harga satuan', w: 13, fmt: RP }, { h: 'Jumlah', w: 14, fmt: RP }], rows);

    // Rekap Nota + pajak (rumus ikut tarif di Data Proyek)
    ws = wb.addWorksheet('Rekap Nota');
    setup(ws);
    title(ws, ['REKAP NOTA & PAJAK', st.proyek.nama], 9);
    rows = notas.map((n, i) => {
      const r = 5 + i;
      ref.nota[n.no] = r;
      return [n.no, d(n.tanggal), n.toko.nama, n.kelas, F('SUMIF(Nota!$A:$A,A' + r + ',Nota!$I:$I)', n.total),
        F('IF(D' + r + '="PKP",ROUND(E' + r + '*100/(100+' + R.ppn + '),0),E' + r + ')', n.dpp),
        F('IF(AND(D' + r + '="PKP",F' + r + '>' + R.batas + '),ROUND(F' + r + '*' + R.ppn + '/100,0)*' + R.ppnAktif + ',0)', n.ppn),
        F('IF(AND(OR(D' + r + '="PKP",D' + r + '="PPH"),F' + r + '>' + R.batas + '),ROUND(F' + r + '*' + R.pph22 + '/100,0),0)', n.pph22),
        F('G' + r + '+H' + r, n.ppn + n.pph22)];
    });
    let last = table(ws, 4, [{ h: 'No nota', w: 11 }, { h: 'Tanggal', w: 11, fmt: DT }, { h: 'Toko', w: 24 }, { h: 'Kelas', w: 7 }, { h: 'Total nota', w: 14, fmt: RP }, { h: 'DPP', w: 14, fmt: RP }, { h: 'PPN', w: 12, fmt: RP }, { h: 'PPh 22', w: 12, fmt: RP }, { h: 'Total pajak', w: 12, fmt: RP }], rows);
    totalRow(ws, last + 1, 5, 9, 5, last);

    // Upah
    ws = wb.addWorksheet('Upah');
    setup(ws);
    title(ws, ['SLIP GAJI / UPAH HARIAN (PPh 21 upah harian Rp0)', st.proyek.nama], 9);
    rows = [];
    slips.forEach((s) => s.rows.forEach((w) => { const r = 5 + rows.length; rows.push([s.no, d(s.tanggal), s.periode, w.nama, w.jabatan, w.hok, w.upah, F('F' + r + '*G' + r, w.jumlah), 0]); }));
    table(ws, 4, [{ h: 'No slip', w: 11 }, { h: 'Tanggal bayar', w: 12, fmt: DT }, { h: 'Periode', w: 13 }, { h: 'Nama', w: 22 }, { h: 'Jabatan', w: 9 }, { h: 'HOK (hari)', w: 9 }, { h: 'Upah/hari', w: 12, fmt: RP }, { h: 'Jumlah', w: 14, fmt: RP }, { h: 'PPh 21', w: 9, fmt: RP }], rows);

    ws = wb.addWorksheet('Rekap Upah');
    setup(ws, false);
    title(ws, ['REKAP PEMBAYARAN UPAH', st.proyek.nama], 5);
    rows = slips.map((s, i) => { const r = 5 + i; ref.slip[s.no] = r; return [s.no, d(s.tanggal), s.periode, F('COUNTIF(Upah!$A:$A,A' + r + ')', s.rows.length), F('SUMIF(Upah!$A:$A,A' + r + ',Upah!$H:$H)', s.total)]; });
    last = table(ws, 4, [{ h: 'No slip', w: 11 }, { h: 'Tanggal', w: 12, fmt: DT }, { h: 'Periode', w: 14 }, { h: 'Jumlah pekerja', w: 10 }, { h: 'Total upah', w: 15, fmt: RP }], rows);
    totalRow(ws, last + 1, 5, 5, 5, last);

    // Borongan
    ws = wb.addWorksheet('Borongan');
    setup(ws, false);
    title(ws, ['PEMBAYARAN BORONGAN', st.proyek.nama], 6);
    rows = brg.map((b, i) => { const r = 5 + i; ref.brg[b.no] = r; return [b.no, d(b.tanggal), b.cv, b.uraian, b.jumlah, F('ROUND(E' + r + '*' + R.pph42 + '/100,0)', b.pph42)]; });
    last = table(ws, 4, [{ h: 'No bukti', w: 12 }, { h: 'Tanggal', w: 12, fmt: DT }, { h: 'CV / penyedia', w: 22 }, { h: 'Uraian', w: 34 }, { h: 'Jumlah', w: 14, fmt: RP }, { h: 'PPh 4(2)', w: 12, fmt: RP }], rows);
    totalRow(ws, last + 1, 5, 6, 5, last);

    // Bukti Setor Pajak (NTPN dummy kuning -> hijau kalau diganti)
    ws = wb.addWorksheet('Bukti Setor Pajak');
    setup(ws, false);
    title(ws, ['BUKTI SETOR PAJAK (isi NTPN asli di kolom kuning)', st.proyek.nama], 7);
    const RN = S('Rekap Nota'), BR = 'Borongan';
    rows = setor.map((s, i) => {
      const r = 5 + i;
      ref.setor[s.no] = r;
      const src = s.jenis === 'PPN' ? [RN, 'G'] : s.jenis === 'PPh 22' ? [RN, 'H'] : [BR, 'F'];
      const dummy = 'DUMMY-' + s.no;
      return [s.no, d(s.tanggal), s.dari === '0000-00-00' ? 0 : d(s.dari), s.jenis,
        F('SUMIFS(' + src[0] + '!$' + src[1] + ':$' + src[1] + ',' + src[0] + '!$B:$B,">"&C' + r + ',' + src[0] + '!$B:$B,"<="&B' + r + ')', s.jumlah),
        s.ntpn || dummy, dummy];
    });
    last = table(ws, 4, [{ h: 'No bukti', w: 11 }, { h: 'Tanggal setor', w: 12, fmt: DT }, { h: 'Pungutan sejak (tgl)', w: 13, fmt: DT }, { h: 'Jenis', w: 10 }, { h: 'Jumlah setor', w: 14, fmt: RP }, { h: 'NTPN', w: 24 }, { h: 'dummy', w: 4 }], rows);
    ws.getColumn(7).hidden = true;
    if (rows.length) {
      ws.addConditionalFormatting({ ref: 'F5:F' + last, rules: [
        { type: 'expression', priority: 1, formulae: ['F5=$G5'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFFFFF00' } } } },
        { type: 'expression', priority: 2, formulae: ['F5<>$G5'], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFC6EFCE' } } } },
      ] });
    }

    // Buku-buku
    const ev = E.events(st, cutoff);
    const link = (e) => {
      if (e.jenis === 'cair') return F(R.termin(+e.no.split('-')[1] - 1), e.bank);
      if (e.jenis === 'belanja') return F(RN + '!E' + ref.nota[e.no], -e.tunai);
      if (e.jenis === 'pungut') return ref.nota[e.no] ? F(RN + '!I' + ref.nota[e.no], e.tunai) : F(BR + '!F' + ref.brg[e.no], e.tunai);
      if (e.jenis === 'upah') return F(S('Rekap Upah') + '!E' + ref.slip[e.no], -e.tunai);
      if (e.jenis === 'borongan') return F(BR + '!E' + ref.brg[e.no], -e.tunai);
      if (e.jenis === 'setor') return F(S('Bukti Setor Pajak') + '!E' + ref.setor[e.no], -e.tunai);
      return Math.abs(e.tunai);
    };
    const bukuCols = [{ h: 'Tanggal', w: 11, fmt: DT }, { h: 'No bukti', w: 11 }, { h: 'Uraian', w: 46, wrap: true }, { h: 'Penerimaan', w: 15, fmt: RP }, { h: 'Pengeluaran', w: 15, fmt: RP }, { h: 'Saldo', w: 15, fmt: RP }];
    const buku = (name, judul, lines) => {
      const w = wb.addWorksheet(name);
      setup(w);
      title(w, [judul, st.proyek.nama + ' — ' + st.proyek.pekerjaan], 6);
      let saldo = 0;
      const rs = lines.map((l, i) => {
        const r = 5 + i;
        saldo += (l.in ? l.in.result : 0) - (l.out ? l.out.result : 0);
        return [d(l.tanggal), l.no, l.uraian, l.in || null, l.out || null, F((i ? 'F' + (r - 1) : '0') + '+N(D' + r + ')-N(E' + r + ')', saldo)];
      });
      const lr = table(w, 4, bukuCols, rs);
      const t = lr + 1;
      w.getCell(t, 3).value = 'JUMLAH'; w.getCell(t, 3).font = { bold: true };
      w.getCell(t, 4).value = F('SUM(D5:D' + lr + ')', lines.reduce((s, l) => s + (l.in ? l.in.result : 0), 0));
      w.getCell(t, 5).value = F('SUM(E5:E' + lr + ')', lines.reduce((s, l) => s + (l.out ? l.out.result : 0), 0));
      w.getCell(t, 6).value = F('D' + t + '-E' + t, saldo);
      [4, 5, 6].forEach((c) => { w.getCell(t, c).numFmt = RP; w.getCell(t, c).font = { bold: true }; });
      w.getCell(t + 2, 1).value = 'Pada hari ini buku ditutup dengan saldo akhir sebesar:';
      w.getCell(t + 2, 6).value = F('F' + t, saldo); w.getCell(t + 2, 6).numFmt = RP;
      ttd(w, t + 4, st);
      return { ws: w, total: t };
    };
    const asIn = (e, f) => ({ tanggal: e.tanggal, no: e.no, uraian: e.uraian, in: f });
    const asOut = (e, f) => ({ tanggal: e.tanggal, no: e.no, uraian: e.uraian, out: f });

    const bku = [];
    ev.forEach((e) => {
      if (e.jenis === 'tarik') {
        bku.push({ tanggal: e.tanggal, no: e.no, uraian: 'Penarikan dari rekening bank', out: F(String(e.tunai), e.tunai) });
        bku.push({ tanggal: e.tanggal, no: e.no, uraian: 'Penerimaan tunai hasil penarikan bank', in: F(String(e.tunai), e.tunai) });
      } else if (e.jenis === 'cair' || e.jenis === 'pungut') bku.push(asIn(e, link(e)));
      else bku.push(asOut(e, link(e)));
    });
    const BKU = buku('BKU', 'BUKU KAS UMUM', bku);
    const BB = buku('BB', 'BUKU BANK', ev.filter((e) => e.bank).map((e) => (e.jenis === 'cair' ? asIn(e, link(e)) : asOut({ ...e, uraian: 'Penarikan tunai' }, F(String(-e.bank), -e.bank)))));
    const BKT = buku('BKT', 'BUKU KAS TUNAI', ev.filter((e) => e.tunai).map((e) => (e.jenis === 'tarik' ? asIn({ ...e, uraian: 'Penerimaan tunai dari bank' }, F(String(e.tunai), e.tunai)) : e.jenis === 'pungut' ? asIn(e, link(e)) : asOut(e, link(e)))));

    // BPP (Buku Pembantu Pajak) per jenis
    ws = wb.addWorksheet('BPP');
    setup(ws);
    title(ws, ['BUKU PEMBANTU PAJAK', st.proyek.nama], 8);
    const pung = E.pungutan(st).filter((p) => ok(p.tanggal));
    const bpp = pung.map((p) => ({ ...p, tipe: 'pungut' })).concat(setor.map((s) => ({ ...s, tipe: 'setor' })))
      .sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.tipe === 'pungut' ? -1 : 1));
    let sal = 0;
    rows = bpp.map((p, i) => {
      const r = 5 + i;
      if (p.tipe === 'pungut') {
        sal += p.jumlah;
        const f = ref.nota[p.ref] ? F(RN + '!' + (p.jenis === 'PPN' ? 'G' : 'H') + ref.nota[p.ref], p.jumlah) : F(BR + '!F' + ref.brg[p.ref], p.jumlah);
        return [d(p.tanggal), p.ref, 'Pungut ' + p.jenis + ' ' + p.ref, p.jenis, '', f, null, F((i ? 'H' + (r - 1) : '0') + '+N(F' + r + ')-N(G' + r + ')', sal)];
      }
      sal -= p.jumlah;
      const sr = ref.setor[p.no];
      const bs = S('Bukti Setor Pajak');
      return [d(p.tanggal), p.no, 'Setor ' + p.jenis, p.jenis, F('IF(' + bs + '!F' + sr + '="","",' + bs + '!F' + sr + ')', p.ntpn || 'DUMMY-' + p.no), null, F(bs + '!E' + sr, p.jumlah), F((i ? 'H' + (r - 1) : '0') + '+N(F' + r + ')-N(G' + r + ')', sal)];
    });
    last = table(ws, 4, [{ h: 'Tanggal', w: 11, fmt: DT }, { h: 'No bukti', w: 11 }, { h: 'Uraian', w: 30 }, { h: 'Jenis', w: 9 }, { h: 'NTPN', w: 22 }, { h: 'Penerimaan (pungut)', w: 14, fmt: RP }, { h: 'Pengeluaran (setor)', w: 14, fmt: RP }, { h: 'Saldo', w: 13, fmt: RP }], rows);
    totalRow(ws, last + 1, 6, 7, 5, last);
    ttd(ws, last + 4, st);

    // Rekapitulasi + cek sinkron
    ws = wb.addWorksheet('Rekapitulasi');
    setup(ws, false);
    title(ws, ['REKAPITULASI & CEK SINKRON', st.proyek.nama], 3);
    ws.getColumn(1).width = 48; ws.getColumn(2).width = 18; ws.getColumn(3).width = 14;
    const rk = E.ringkasan(st, cutoff);
    const lines = [
      ['Total penerimaan dana (Buku Bank)', F('BB!D' + BB.total, rk.penerimaan)],
      ['Total belanja bahan (Rekap Nota)', F(S('Rekap Nota') + '!E' + (5 + notas.length), rk.belanja)],
      ['Total upah (Rekap Upah)', F(S('Rekap Upah') + '!E' + (5 + slips.length), rk.upah)],
      ['Total borongan', F('Borongan!E' + (5 + brg.length), rk.borongan)],
      ['Total pajak dipungut', F('BPP!F' + (5 + bpp.length), rk.pajakTotal)],
      ['Pajak % dari pagu', F('IFERROR(B7/' + R.pagu + '*100,0)', rk.pajakPersen)],
      ['Saldo akhir BKU', F('BKU!F' + BKU.total, rk.saldo)],
      ['Saldo Buku Bank + Kas Tunai', F('BB!F' + BB.total + '+BKT!F' + BKT.total, rk.saldoBank + rk.saldoTunai)],
      ['Perbedaan BKU vs (BB + BKT) — harus 0', F('B9-B10', 0)],
      ['Sisa dana = penerimaan − belanja − upah − borongan', F('B3-B4-B5-B6', rk.penerimaan - rk.pengeluaran)],
    ];
    lines.forEach((l, i) => { ws.getCell(3 + i, 1).value = l[0]; const c = ws.getCell(3 + i, 2); c.value = l[1]; c.numFmt = i === 5 ? PCT : RP; c.border = BORDER; });
    ws.getCell(14, 1).value = 'Catatan: nota & upah berasal dari transaksi asli yang diinput, bukan dibuat dari RAB.';
    ttd(ws, 16, st);
  }

  function totalRow(ws, r, c1, c2, first, last) {
    ws.getCell(r, c1 - 1 > 0 ? c1 - 1 : 1).value = 'TOTAL';
    for (let c = c1; c <= c2; c++) {
      const L = ws.getColumn(c).letter;
      const cell = ws.getCell(r, c);
      let res = 0;
      for (let k = first; k <= last; k++) { const v = ws.getCell(k, c).value; res += v && typeof v === 'object' && 'result' in v ? +v.result || 0 : typeof v === 'number' ? v : 0; }
      cell.value = F('SUM(' + L + first + ':' + L + last + ')', res);
      cell.numFmt = RP; cell.font = { bold: true }; cell.border = BORDER;
    }
  }

  /* ---------- Rakit 4 file ---------- */
  const NAMA = { T1: 'Laporan Termin 1', T2: 'Laporan Termin 2', DK: 'Dokumen Keuangan', P50: 'Pengajuan 50%' };

  function build(ExcelJS, st, file) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Generator Laporan Revitalisasi';
    wb.calcProperties = { fullCalcOnLoad: true };
    const W = E.weeks(st);
    const m50 = E.minggu50(st);
    if (file === 'T1') {
      sheetProyek(wb, st, 'LAPORAN TERMIN 1');
      sheetProgres(wb, st, E.mingguAkhirT1(st));
    } else if (file === 'T2') {
      sheetProyek(wb, st, 'LAPORAN TERMIN 2');
      sheetProgres(wb, st, W.length);
    } else if (file === 'DK') {
      sheetProyek(wb, st, 'DOKUMEN KEUANGAN');
      sheetsKeuangan(wb, st, null);
    } else if (file === 'P50') {
      sheetProyek(wb, st, 'PENGAJUAN 50% (s/d minggu ' + m50.minggu + ', dasar ' + m50.sumber + ')');
      sheetProgres(wb, st, m50.minggu);
      sheetsKeuangan(wb, st, W[m50.minggu - 1].selesai);
    }
    return wb;
  }

  function fileName(st, file) {
    const safe = String(st.proyek.nama || 'Proyek').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
    return NAMA[file].replace('%', ' persen').replace(/ +/g, '_') + '_' + safe + '.xlsx';
  }

  const Excel = { build, fileName, NAMA };
  if (typeof module !== 'undefined' && module.exports) module.exports = Excel;
  else root.Excel = Excel;
})(typeof window !== 'undefined' ? window : globalThis);
