Pembukuan Keuangan Pribadi (SPA)

Aplikasi web sederhana untuk pembukuan keuangan pribadi dengan kolom:
- Tanggal, Uraian, Kategori, Metode, Qty, Keterangan, Total

Fitur utama:
- Tambah, edit, hapus entri
- Filter (pencarian teks, kategori, rentang tanggal) dan urutkan
- Ringkasan jumlah Qty dan Total di bagian bawah tabel
- Ekspor CSV dan impor CSV
- Cetak (tampilan ramah print)
- Penyimpanan data lokal menggunakan IndexedDB (database di browser)
 - Menu Investasi: tabel terpisah (Tanggal, Investasi, Jumlah, Total) dengan opsi Tabungan Bank, Emas, Crypto, dan totalnya terintegrasi dalam Ringkasan Gabungan

Struktur
- `index.html` — UI utama
- `style.css` — gaya tampilan
- `db.js` — wrapper IndexedDB (database)
- `app.js` — logika aplikasi dan interaksi UI

Database
- Nama DB: `pembukuan-db`
- Store: `entries` (keyPath: `id`)
- Store: `investasi` (keyPath: `id`)
- Index: `tanggal`, `kategori`, `uraian`
 - Investasi Index: `tanggal`, `tipe`

IndexedDB adalah database bawaan browser sehingga tidak perlu server. Data tersimpan hanya di perangkat dan browser yang sama.

Menjalankan
- Buka `aplikasi pembukuan/index.html` di browser modern (Chrome, Edge, Firefox). Tidak perlu instalasi.

Catatan Nilai Total
- Gunakan angka negatif untuk pengeluaran.
- Gunakan angka positif untuk pemasukan.

Impor/Ekspor CSV
- Kolom CSV: `tanggal,uraian,kategori,metode,qty,keterangan,total`
- Gunakan tombol Impor CSV untuk memilih file dan memuat data.
- Gunakan tombol Ekspor CSV untuk menyimpan data yang sedang difilter.

Reset Semua Data
- Tombol "Hapus Semua" akan menghapus semua data di database (tidak dapat dibatalkan).
