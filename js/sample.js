/*
 * sample.js — DATA CONTOH PALSU untuk latihan.
 * Semua nama sekolah, orang, toko, NPSN di sini karangan, bukan data asli.
 * Ganti semuanya lewat form di aplikasi.
 */
(function (root) {
  'use strict';
  const S = {
    versi: 1,
    proyek: {
      nama: 'SD Negeri Contoh Sejahtera', npsn: '00000000', alamat: 'Jl. Contoh No. 1, Desa Contoh, Kec. Contoh',
      kabupaten: 'Kabupaten Contoh', kepsek: 'Nama Kepala Sekolah (contoh)', nipKepsek: '-', ketua: 'Nama Ketua P2SP (contoh)',
      bendahara: 'Nama Bendahara (contoh)', perencana: 'CV Perencana Contoh', pekerjaan: 'Revitalisasi Ruang Kelas',
      tahun: 2026, jenis: 'Negeri', pagu: 150000000, mulai: '2026-09-07', durasiMinggu: 10, libur: '2026-12-25',
    },
    termin: [
      { nama: 'Termin 1', persen: 70, nominal: '', tanggal: '2026-09-07', mingguAkhir: 6 },
      { nama: 'Termin 2', persen: 30, nominal: '', tanggal: '2026-10-19', mingguAkhir: '' },
    ],
    pajak: { ppn: 11, pph22: 1.5, pph23: 2, pph42: 1.75, batasDpp: 2000000, targetMin: 4.5, targetMax: 5.5, swastaHanyaPph: true },
    aturan: { kelipatan: 100, kataDilarang: 'ongkir,ongkos kirim', pasirMin: 8, kataPasir: 'pasir', kataMeubel: 'meubel,mebel,meja,kursi siswa', terminMeubel: 2, kasMin: 10000000, kasMax: 15000000, bulatTarik: 1000000 },
    toko: [
      { id: 't1', nama: 'PT Bangun Jaya Contoh', kelas: 'PKP', alamat: 'Kota Contoh', npwp: '00.000.000.0-000.000' },
      { id: 't2', nama: 'TB Maju Contoh', kelas: 'PPH', alamat: 'Kec. Contoh', npwp: '' },
      { id: 't3', nama: 'Toko Besi Contoh', kelas: 'NON', alamat: 'Desa Contoh', npwp: '' },
      { id: 't4', nama: 'UD Pasir Contoh', kelas: 'ALAM', alamat: 'Desa Contoh', npwp: '' },
      { id: 't5', nama: 'PT Meubel Contoh', kelas: 'PKP', alamat: 'Kota Contoh', npwp: '00.000.000.0-000.001' },
    ],
    pekerja: {
      upahTukang: 150000, upahKenek: 110000, siklusHari: 14,
      list: [
        { nama: 'Tukang Contoh 1', jabatan: 'Tukang', upah: '' },
        { nama: 'Tukang Contoh 2', jabatan: 'Tukang', upah: '' },
        { nama: 'Kenek Contoh 1', jabatan: 'Kenek', upah: '' },
        { nama: 'Kenek Contoh 2', jabatan: 'Kenek', upah: '' },
        { nama: 'Kenek Contoh 3', jabatan: 'Kenek', upah: '' },
      ],
    },
    rab: [
      { id: 'r1', kode: 'I.1', uraian: 'Pembongkaran & pembersihan', vol: 1, sat: 'ls', harga: 6000000, kategori: 'Persiapan', mulai: 1, selesai: 1 },
      { id: 'r2', kode: 'II.1', uraian: 'Pasangan bata & plesteran', vol: 120, sat: 'm2', harga: 250000, kategori: 'Dinding', mulai: 2, selesai: 4 },
      { id: 'r3', kode: 'II.2', uraian: 'Beton kolom & ring balok', vol: 4, sat: 'm3', harga: 4500000, kategori: 'Struktur', mulai: 2, selesai: 3 },
      { id: 'r4', kode: 'III.1', uraian: 'Rangka atap baja ringan (borongan)', vol: 140, sat: 'm2', harga: 200000, kategori: 'Atap', mulai: 4, selesai: 6 },
      { id: 'r5', kode: 'IV.1', uraian: 'Lantai keramik 40x40', vol: 120, sat: 'm2', harga: 175000, kategori: 'Lantai', mulai: 5, selesai: 7 },
      { id: 'r6', kode: 'V.1', uraian: 'Kusen, pintu & jendela (borongan)', vol: 1, sat: 'ls', harga: 12000000, kategori: 'Kusen', mulai: 6, selesai: 8 },
      { id: 'r7', kode: 'VI.1', uraian: 'Pengecatan', vol: 300, sat: 'm2', harga: 35000, kategori: 'Finishing', mulai: 8, selesai: 9 },
      { id: 'r8', kode: 'VI.2', uraian: 'Instalasi listrik', vol: 1, sat: 'ls', harga: 9000000, kategori: 'Listrik', mulai: 7, selesai: 9 },
      { id: 'r9', kode: 'VII.1', uraian: 'Meubelair (meja & kursi siswa)', vol: 1, sat: 'ls', harga: 11000000, kategori: 'Meubelair', mulai: 9, selesai: 10 },
      { id: 'r10', kode: 'VIII.1', uraian: 'Jasa perencanaan, pengawasan & pengelolaan', vol: 1, sat: 'ls', harga: 4500000, kategori: 'Jasa', mulai: 1, selesai: 10 },
    ],
    realisasi: [
      { minggu: 1, kumulatif: 6.5, kunci: true }, { minggu: 2, kumulatif: 15.2, kunci: true }, { minggu: 3, kumulatif: 27.0, kunci: true },
      { minggu: 4, kumulatif: 39.8, kunci: true }, { minggu: 5, kumulatif: 51.3, kunci: true }, { minggu: 6, kumulatif: 63.0, kunci: false },
    ],
    borongan: [
      { cv: 'CV Atap Contoh', pekerjaan: 'Rangka atap baja ringan', nilai: 24330000, dpPersen: 50, tglDp: '2026-09-28', tglLunas: '2026-10-16' },
      { cv: 'CV Kusen Contoh', pekerjaan: 'Kusen, pintu & jendela', nilai: 11800000, dpPersen: 50, tglDp: '2026-10-12', tglLunas: '2026-10-30' },
    ],
    nota: [],
    gaji: [],
    tarik: [],
    setor: [],
  };

  // Nota contoh (baris per item; baris dengan No yang sama = satu nota)
  const N = (no, tanggal, tokoId, uraian, qty, sat, harga, rabId) => S.nota.push({ no, tanggal, tokoId, uraian, qty, sat, harga, rabId: rabId || '' });
  N('NB-1-01', '2026-09-09', 't1', 'Semen 50 kg', 120, 'zak', 72000);
  N('NB-1-01', '2026-09-09', 't1', 'Bata merah', 7000, 'bh', 900);
  N('NB-1-02', '2026-09-10', 't4', 'Pasir pasang', 12, 'm3', 280000);
  N('NB-1-02', '2026-09-10', 't4', 'Batu split', 8, 'm3', 300000);
  N('NB-1-03', '2026-09-14', 't1', 'Besi beton 10 mm', 90, 'btg', 85000);
  N('NB-1-03', '2026-09-14', 't1', 'Besi beton 8 mm', 60, 'btg', 55000);
  N('NB-1-04', '2026-09-15', 't3', 'Kawat bendrat', 10, 'kg', 25000);
  N('NB-1-04', '2026-09-15', 't3', 'Paku campur', 15, 'kg', 22000);
  N('NB-1-05', '2026-09-16', 't2', 'Kayu bekisting', 40, 'lbr', 95000);
  N('NB-1-06', '2026-10-01', 't1', 'Keramik 40x40', 85, 'dus', 68000);
  N('NB-1-06', '2026-10-01', 't1', 'Semen 50 kg', 60, 'zak', 72000);
  N('NB-1-07', '2026-10-05', 't2', 'Nat keramik', 30, 'bks', 15000);
  N('NB-1-07', '2026-10-05', 't2', 'Pipa & fitting', 1, 'ls', 1450000);
  N('NB-2-01', '2026-10-20', 't1', 'Kabel NYM 3x2,5', 4, 'roll', 1250000);
  N('NB-2-01', '2026-10-20', 't1', 'Saklar, stop kontak & MCB', 1, 'ls', 1850000);
  N('NB-2-01', '2026-10-20', 't1', 'Lampu LED 18 W', 16, 'bh', 85000);
  N('NB-2-02', '2026-10-26', 't1', 'Cat tembok 25 kg', 12, 'pail', 650000);
  N('NB-2-02', '2026-10-26', 't1', 'Cat dasar 20 kg', 6, 'pail', 480000);
  N('NB-2-03', '2026-11-02', 't5', 'Meubel meja & kursi siswa', 14, 'set', 785000);

  // Upah: HOK per pekerja (index 0..4) per pembayaran
  S.gaji = [
    { no: 'SG-1-001', tanggal: '2026-09-19', periode: 'Minggu 1-2', hok: { 0: 12, 1: 12, 2: 12, 3: 12, 4: 10 } },
    { no: 'SG-1-002', tanggal: '2026-10-03', periode: 'Minggu 3-4', hok: { 0: 12, 1: 12, 2: 12, 3: 12, 4: 12 } },
    { no: 'SG-1-003', tanggal: '2026-10-17', periode: 'Minggu 5-6', hok: { 0: 12, 1: 12, 2: 12, 3: 12, 4: 12 } },
    { no: 'SG-2-001', tanggal: '2026-10-31', periode: 'Minggu 7-8', hok: { 0: 12, 1: 12, 2: 12, 3: 12, 4: 8 } },
    { no: 'SG-2-002', tanggal: '2026-11-14', periode: 'Minggu 9-10', hok: { 0: 12, 1: 10, 2: 12, 3: 10, 4: 6 } },
  ];

  S.tarik = [
    { tanggal: '2026-09-08', nominal: 30000000 },
    { tanggal: '2026-09-14', nominal: 22000000 },
    { tanggal: '2026-09-28', nominal: 20000000 },
    { tanggal: '2026-10-01', nominal: 15000000 },
    { tanggal: '2026-10-12', nominal: 18000000 },
    { tanggal: '2026-10-20', nominal: 20000000 },
    { tanggal: '2026-10-30', nominal: 15000000 },
    { tanggal: '2026-11-02', nominal: 10000000 },
  ];

  S.setor = [
    { tanggal: '2026-09-30', ntpn: {} },
    { tanggal: '2026-10-31', ntpn: {} },
    { tanggal: '2026-11-14', ntpn: {} },
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.SAMPLE = S;
})(typeof window !== 'undefined' ? window : globalThis);
