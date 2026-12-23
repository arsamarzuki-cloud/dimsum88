# Dimsum 88@ · Lubuklinggau

Web pemesanan untuk tugas E-Business. Next.js App Router, React, TypeScript, Tailwind CSS, Zustand, Motion, GSAP, ScrollTrigger, Lenis, Supabase opsional dan Gemini.

## Mulai di laptop

1. Ekstrak ZIP. Buka folder dimsum88 (yang berisi package.json) di VS Code. Gunakan Node.js 22 atau 24.
2. Buka Terminal → New Terminal, lalu jalankan

    Copy-Item .env.example .env.local

   Perintah di atas untuk PowerShell pada folder baru. Jika sudah punya .env.local, pertahankan file itu. Isi ADMIN_PASSWORD dengan kata sandi pribadi yang panjang dan unik sebelum menjalankan perintah berikut.

    npm ci
    npm run dev

3. Buka http://localhost:3000 untuk pelanggan dan http://localhost:3000/admin untuk pengelola. Gunakan nilai ADMIN_PASSWORD di .env.local untuk login admin. Ganti sebelum dibagikan atau dipublikasikan.
4. Untuk keluar dari server tekan Ctrl+C. Sesudah mengubah .env.local, jalankan kembali npm run dev. Untuk memeriksa versi produksi gunakan npm run build lalu npm start.

Peringatan HMR untuk 192.168.56.1 sudah diantisipasi di next.config.ts. Jika memakai IP LAN lain saat pengembangan, tambahkan alamat itu ke allowedDevOrigins dan mulai ulang dev server.

## Menu dan stok

Pada instalasi baru, stok awal 100 buah per menu. Ubah lewat Admin → Produk → Edit. Satu paket isi 6 mengurangi stok sebanyak 6 buah. Stok menipis berarti sisa kurang dari dua paket terkecil. Untuk data lama tanpa varian, gunakan Tambahkan menu poster di halaman Produk. Fitur ini mempertahankan pesanan dan produk lama. Periksa menu lama sebelum menghapusnya.

## Ganti foto tanpa mengubah kode

Masukkan file ke public/images sesuai tabel. Nama harus persis, termasuk huruf kecil dan ekstensi. Tambahkan gambar sebelum build atau mulai ulang server setelah menambah file. Jika tampilan belum berubah, tekan Ctrl+F5.

| Lokasi relatif terhadap public/images | Kegunaan |
| --- | --- |
| products/goreng-original.jpg | Goreng Original |
| products/goreng-keju.jpg | Goreng Keju |
| products/mentai-cheese.jpg | Mentai Cheese |
| products/mentai-noriko.jpg | Mentai Noriko |
| products/mentai-lava.jpg | Mentai Lava |
| banners/utama.jpg | Bagian kanan banner, tanpa teks |
| logo.png | Logo di kiri atas |
| dimi.png | Maskot chat |
| qris.png | Kode QRIS asli milik toko |

Gunakan foto persegi, objek di tengah. Logo dan maskot disarankan PNG transparan. Foto bawaan merupakan ilustrasi. Lima produk dan 15 pilihan harga mengikuti poster. Deskripsi, stok dan ongkir Rp5.000 adalah data contoh. Ganti sesuai kondisi usaha. Banner mengutamakan Mentai Noriko selama tersedia. Foto banner khusus sebaiknya netral.

Produk baru bisa ditambahkan lewat Admin → Produk. Gunakan alamat /images/products/nama.jpg atau URL HTTPS. Ganti gambar lokal sebelum deployment. File pada public tidak diunggah otomatis oleh dashboard.

## Demo tanpa akun pelanggan

- Menu utama berurutan Cari, Beranda, Pesanan. Gulir turun 80 px agar navbar mengecil, gulir naik 12 px atau klik ikon aktif untuk membuka lagi. Halaman pendek tidak selalu bisa di-scroll.
- Klik foto atau tombol + untuk memilih ukuran paket dan menulis catatan. Produk yang sama digabung, memakai catatan terakhir yang tidak kosong. Keranjang disimpan di browser.
- Saat checkout pilih Ambil atau Kirim, isi nama dan nomor WhatsApp. Untuk Kirim, pembeli wajib mengisi alamat tujuan, lalu pilih Tunai atau QRIS. Pembayaran manual. Jika qris.png belum disediakan tidak ada kode pembayaran. Pesan via WhatsApp menyimpan pesanan dan memotong stok sebelum membuka draf ke 0895 4247 70300. Pembeli harus menekan Kirim di WhatsApp. Jika draf gagal terbuka, buka detail di Pesanan dan klik Konfirmasi via WhatsApp. Periksa pesanan yang belum dikonfirmasi sebelum menyiapkannya.
- Pelanggan dapat membuka /pesanan di browser yang sama. Cookie tamu berlaku 180 hari sejak pemesanan terakhir. Menghapus cookie atau pindah perangkat membuat riwayat tidak dapat diakses dari browser itu. Gunakan data contoh untuk demo.
- Buka /admin/pesanan di tab lain. Verifikasi hanya setelah dana diterima. Klik Diproses → Siap → Selesai. Pesanan yang belum dibayar bisa dibatalkan dan stok dikembalikan. Halaman status pelanggan memperbarui data setiap 6 detik, admin setiap 12 detik. Laporan menghitung transaksi lunas berdasarkan tanggal pesan WIB termasuk ongkir, dan dapat diunduh dalam CSV.
- Mode lokal berjalan dengan satu proses Next.js dan menyimpan perubahan di .data/shop.json. Cadangkan lalu pindahkan file ini saat server mati bila ingin mengulang demo dari awal. Jangan mengunggah folder .data atau .env.local ke GitHub.

## Dimi dan Gemini

Buat kunci sendiri di https://aistudio.google.com/apikey dan isi GEMINI_API_KEY di .env.local. GEMINI_MODEL dapat diganti dengan model teks yang mendukung generateContentStream untuk akunmu. Mulai ulang server dan klik maskot kanan atas. Tanpa kunci, Dimi memberi tahu bahwa AI belum aktif. Tidak ada jawaban AI palsu.

Riwayat chat tersimpan di sessionStorage per tab. Hingga empat pasangan percakapan terakhir, pertanyaan baru dan daftar menu beserta stok dikirim ke Gemini. Data checkout tidak disertakan. Hindari mengetik data pribadi di chat. Tombol hapus membersihkan riwayat lokal.

## Supabase dan Vercel

1. Untuk demo lokal biarkan SUPABASE_URL dan SUPABASE_SECRET_KEY kosong. Untuk penyimpanan online, buat proyek Supabase khusus dan jalankan supabase/schema.sql di SQL Editor.
2. Isi kedua variabel tersebut dengan Project URL dan secret key server Supabase. Jangan tambahkan awalan NEXT_PUBLIC_ pada kunci. Jalankan ulang aplikasi. Data lokal tidak dipindahkan otomatis.
3. Untuk Vercel, atur variabel di Project Settings → Environment Variables sesuai .env.example, termasuk password admin baru yang kuat dan Supabase. Deploy ulang. Jika hosting HTTPS sendiri, tambahkan COOKIE_SECURE=true. Jangan publikasi password demo atau ZIP yang sudah diisi kunci.
4. Desain tugas memakai satu tabel dimsum_store dengan kolom JSONB produk dan pesanan serta pemeriksaan versi saat perubahan stok. Akses dilakukan melalui server. Ditujukan untuk demo skala kecil. Sebelum pemakaian bisnis, gunakan tabel transaksi terpisah, akun admin individual, kebijakan retensi, backup, batas permintaan terdistribusi dan pengujian beban. Pembatas permintaan saat ini berlaku per proses.

## Letak kode

- src/app/[[...slug]]/page.tsx memilih layar pelanggan atau admin.
- src/components/Shop.tsx memuat katalog, pencarian, keranjang, checkout dan pesanan.
- src/components/Navigation.tsx mengatur animasi, navbar, gambar dan jumlah produk.
- src/components/Dimi.tsx dan src/lib/chat.ts mengatur chat fullscreen dan Gemini.
- src/components/Admin.tsx dan src/components/Overview.tsx mengatur pengelolaan toko.
- src/app/globals.css dan src/app/design.css mengatur font, warna, ukuran dan tampilan responsif.
- src/app/api/[...path]/route.ts menangani API, akses admin dan validasi pesanan.
- src/lib/model.ts berisi contoh menu awal. Sesudah data tersimpan, ubah melalui dashboard.
- src/lib/contact.ts mengatur nomor dan format draf WhatsApp.
- src/lib/db.ts mengatur penyimpanan lokal dan Supabase.
