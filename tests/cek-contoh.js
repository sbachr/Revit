// Tes sederhana: data contoh harus lolos semua cek dan menghasilkan 4 file Excel.
// Jalankan: npm install && npm test
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
global.Engine = require('../js/engine.js');
const Excel = require('../js/excel.js');
const SAMPLE = require('../js/sample.js');
const E = global.Engine;

let gagal = 0;
const cek = (ok, pesan) => { console.log((ok ? 'OK   ' : 'GAGAL') + ' ' + pesan); if (!ok) gagal++; };

const r = E.ringkasan(SAMPLE);
cek(r.saldo === 0, 'Saldo akhir data contoh = Rp0 (' + r.saldo + ')');
cek(r.pajakPersen >= 4.5 && r.pajakPersen <= 5.5, 'Pajak ' + r.pajakPersen.toFixed(2) + '% dari pagu');
const merah = E.cek(SAMPLE).filter((c) => !c.ok && !c.warn);
cek(merah.length === 0, 'Tidak ada cek merah' + (merah.length ? ': ' + merah.map((c) => c.pesan).join('; ') : ''));

(async () => {
  const out = path.join(__dirname, '..', 'out');
  fs.mkdirSync(out, { recursive: true });
  for (const f of ['T1', 'T2', 'DK', 'P50']) {
    const wb = Excel.build(ExcelJS, SAMPLE, f);
    const file = path.join(out, Excel.fileName(SAMPLE, f));
    await wb.xlsx.writeFile(file);
    cek(fs.statSync(file).size > 0, 'File ' + path.basename(file) + ' (' + wb.worksheets.length + ' sheet)');
  }
  process.exit(gagal ? 1 : 0);
})();
