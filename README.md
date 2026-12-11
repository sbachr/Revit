# Revit — Generator Laporan Revitalisasi Sekolah

> "Revit" di sini singkatan dari **Revitalisasi** sekolah, bukan software Autodesk Revit.

Aplikasi web sederhana (HTML + JavaScript, jalan di browser) untuk menyusun laporan
proyek revitalisasi sekolah (PAUD/TK, SD, SMK) yang dikerjakan swakelola/P2SP.
Semua isian lewat form, hasilnya file Excel dengan **rumus hidup**: kalau satu angka
atau tarif pajak diganti di Excel, sheet lain ikut berubah.

## Hasilnya 4 file Excel

| File | Isi |
|---|---|
| **Laporan Termin 1** | Data proyek, progres mingguan (rencana Kurva S vs realisasi) s/d minggu akhir termin 1, rekap mingguan |
| **Laporan Termin 2** | Sama, sampai minggu terakhir |
| **Dokumen Keuangan** | Nota, rekap nota & pajak, slip upah, borongan, bukti setor pajak, BKU, Buku Bank (BB), Buku Kas Tunai (BKT), Buku Pembantu Pajak (BPP), rekapitulasi |
| **Pengajuan 50%** | Progres mingguan sampai minggu pertama yang tembus >50%, plus nota, upah, BKU, BB, BKT, BPP sampai tanggal itu |

## Input (semua lewat form, bisa diganti)

- Data sekolah: nama, NPSN, alamat, kepala sekolah, ketua P2SP, bendahara, perencana
- Status sekolah **Negeri / Swasta** (Swasta bisa diatur hanya PPh, tanpa PPN)
- Total pagu, tanggal mulai, durasi, hari libur
- Termin: persen, nominal, tanggal cair, minggu akhir (tidak harus 70/30)
- Tarif pajak (PPN, PPh 22, PPh 4(2), batas DPP) dan target pajak % dari pagu
- Daftar toko per kelas pajak: PKP, PPh saja, Non Pajak, UD material alam
- Jumlah pekerja, lalu kolom nama muncul sebanyak itu; upah tukang/kenek
- RAB (bisa ditempel langsung dari Excel) + minggu mulai/selesai tiap item → Kurva S
- Realisasi progres mingguan, minggu yang sudah dilaporkan bisa **dikunci**
- Borongan (DP & pelunasan), nota belanja, pembayaran upah, tarik tunai, tanggal setor pajak & NTPN

## Prinsip penting

- **Nota dan upah diisi dari transaksi asli.** Program tidak membuat nota sendiri dari RAB.
- Dari RAB, program hanya membuat **rencana belanja per minggu** (tab "Rencana belanja"),
  jelas berlabel rencana, untuk ancang-ancang belanja.
- Data tersimpan di browser komputer sendiri (localStorage), tidak dikirim ke server mana pun.
  Simpan cadangan pakai tombol **Simpan data (.json)**.
- Data contoh di repo ini **palsu** semua (nama sekolah, orang, toko).

## Cek otomatis sebelum file bisa diunduh

Kalau ada yang tidak lolos, ditandai merah dan tombol unduh file terkait dikunci:

- Saldo akhir proyek Rp0, saldo bank & kas tunai tidak pernah minus
- Total belanja tidak lewat pagu, jumlah termin = pagu
- Total pajak di rentang target (Negeri, default 4,5–5,5% dari pagu)
- Semua pajak yang dipungut sudah disetor
- Harga nota tidak lewat harga RAB (kalau barisnya dihubungkan ke item RAB)
- Qty bulat, nilai kelipatan Rp100, tidak ada baris ongkir
- Pasir minimal 8 m³ per beli, meubelair dibeli sekali di termin 2
- Tidak ada nota kembar, semua pekerja punya nama

NTPN yang belum diisi ditandai **kuning** di Excel, otomatis jadi **hijau** setelah diganti NTPN asli.

## Cara pakai

1. Download repo ini (tombol hijau **Code → Download ZIP**), lalu ekstrak.
2. Buka `index.html` di Chrome. Butuh internet sekali untuk memuat library Excel (ExcelJS).
3. Klik **Muat data contoh** untuk lihat contohnya, atau **Kosongkan** lalu isi data sendiri per tab.
4. Buka tab **Cek & unduh**, perbaiki yang merah, lalu unduh 4 file.

Untuk developer: `npm install && npm test` membuat 4 file dari data contoh dan mengecek saldo & pajaknya.

## Struktur

```
index.html        tampilan
css/style.css     gaya tampilan
js/engine.js      semua hitungan (jadwal, pajak, buku kas, cek)
js/excel.js       pembuat file Excel (rumus hidup)
js/sample.js      data contoh palsu
js/app.js         form & tab
tests/            tes data contoh
```

## Rencana berikutnya

- Format persis mengikuti contoh laporan dinas (Negeri & Swasta)
- Invoice & surat jalan untuk penyedia
- Impor RAB langsung dari file .xlsx
- Grafik Kurva S di dalam file Excel

## Lisensi

MIT
