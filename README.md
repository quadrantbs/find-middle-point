# Find Middle Point

Cari tempat ketemuan dari dua lokasi atau lebih. Aplikasi menghitung titik tengah geografis dan membandingkan jarak garis lurus tiap orang ke kafe, restoran, tempat makan cepat saji, mal, atau bioskop.

## Jalankan secara lokal

Gunakan Node.js 22.13+ pada seri 22 atau Node.js 24 dan npm. Pengembangan ini diuji di Node.js 22.16.0.

```sh
npm ci
npm run dev
```

Buka URL lokal yang dicetak Vite. Pilih **Coba contoh Bandung** untuk mencoba Gedung Sate dan Alun-Alun Bandung. Peta, alamat, dan rekomendasi memerlukan internet.

- Ketik nama tempat, tekan Enter atau **Cari**, lalu pilih hasilnya. Alternatifnya, klik peta untuk menaruh pin dan geser pin untuk mengoreksinya.
- Setelah ada dua lokasi, pin oranye menandai titik tengah. Garis putus-putus menghubungkan pin awal ke titik itu.
- Pilih kategori, lalu klik nama tempat untuk memusatkan peta. Nomor di samping jarak mengacu pada nomor pin awal. Gunakan tautan Google Maps untuk memeriksa rute sebenarnya.
- **Dekat titik tengah** mengurutkan tempat dari pusat geografis. **Jarak terjauh terkecil** membandingkan jarak terpanjang dari semua pin ke setiap tempat. Misalnya, tempat dengan jarak 1 km dan 2 km akan muncul sebelum tempat dengan jarak 500 m dan 3 km. Jika sama, tempat yang lebih dekat ke pusat muncul dahulu.
- Pilih radius otomatis atau tetapkan 500 m, 1 km, 2 km, 3 km, atau 5 km dari titik tengah. Pilihan tetap berlaku saat pin digeser. **Atur ulang** mengembalikan pengaturan awal.
- **Salin titik tengah** dan **Salin tautan** menghasilkan tautan Google Maps yang hanya memuat koordinat tujuan. Kamu bisa menyalin titik tengah meskipun layanan rekomendasi sedang gagal. Jika browser menolak akses papan klip, salin langsung dari kolom yang muncul.
- Di HP, gunakan panah pada panel untuk memperluas peta atau membuka kembali daftar.

## Tema dan sesi

Gunakan ikon matahari, bulan, atau monitor pada peta untuk memilih **Terang**, **Gelap**, atau **Ikuti sistem**. Pilihan awal mengikuti sistem. Tema gelap mewarnai ulang ubin OpenStreetMap di browser tanpa mengganti penyedia peta.

Browser menyimpan tema, nama dan koordinat pin, kategori, radius, urutan hasil, dan pilihan lapisan di `localStorage` untuk situs ini. Saat halaman dibuka kembali di browser dan alamat situs yang sama, aplikasi memulihkan sesi dan mencari rekomendasi terbaru jika ada minimal dua pin. Teks yang sedang diketik dan daftar hasil tidak disimpan. Pin yang alamatnya belum selesai dicari memakai koordinat sebagai label.

Pada perangkat bersama, pilih **Atur ulang** untuk menghapus sesi dari browser setelah selesai. Tema tetap tersimpan. Jika penyimpanan diblokir atau penuh, perubahan masih berlaku selama halaman terbuka. Periksa peringatan karena sesi lama bisa tetap ada.

## Cara kerja

React dan React Leaflet menampilkan peta OpenStreetMap. Vite dan Tailwind CSS menangani build dan tampilan. Tidak ada akun atau database aplikasi.

Titik tengah diperoleh dari rata-rata vektor satuan koordinat di permukaan bola. Tiap titik berbobot sama. Untuk titik yang saling berlawanan dan tidak memiliki arah rata-rata, geser satu pin. Jarak memakai rumus Haversine dan tidak memperhitungkan jalan, lalu lintas, atau waktu tempuh.

Pencarian otomatis mulai dari 400 m, lalu 800 m, 1,6 km, 3,2 km, hingga 5 km. Pencarian berhenti saat menemukan sedikitnya lima tempat bernama atau mencapai batas radius. Radius tetap hanya menjalankan satu pencarian. Aplikasi memfilter dan mengurutkan seluruh hasil dalam radius terakhir sebelum menampilkan maksimal sepuluh tempat. Ketersediaan dan kelengkapan data mengikuti OpenStreetMap.

## Layanan luar dan privasi

Gunakan lokasi publik dan hindari alamat pribadi. Aplikasi lokal ini tidak membutuhkan API key. Layanan publik bisa lambat atau menolak permintaan. Jika rekomendasi gagal, titik tengah tetap bisa dilihat dan tombol **Coba lagi** tersedia.

| Layanan | Data yang diterima |
| --- | --- |
| [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Ubin peta untuk area yang ditampilkan |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | Teks pencarian setelah dikirim, atau koordinat pin yang ditempatkan dan digeser |
| [Overpass VK Maps](https://wiki.openstreetmap.org/wiki/Overpass_API#Instances_with_global_data_coverage) | Batas area di sekitar titik tengah dan jenis tempat. Di dekat kutub atau garis tanggal, koordinat tengah dan radius |
| Google Maps | Koordinat tujuan saat tautan dibuka |

**Batas Nominatim publik** berlaku untuk seluruh aplikasi, maksimal satu permintaan per detik dan tanpa autocomplete. Antrean dan cache di memori hanya mengatur satu halaman. Untuk penggunaan banyak pengguna, sediakan layanan yang sesuai atau proxy dengan pembatasan global dan cache sebelum merilis aplikasi. Baca kebijakan setiap penyedia terlebih dahulu.

Untuk mengganti penyedia, buat `.env.local` di akar repo, isi variabel yang diperlukan dengan endpoint yang kompatibel, lalu jalankan ulang Vite. Untuk build statis, lakukan build ulang. Variabel berawalan `VITE_` terlihat oleh browser. Jangan masukkan kredensial.

```dotenv
VITE_GEOCODER_URL=https://nominatim.openstreetmap.org
VITE_OVERPASS_URL=https://maps.vk.com/osm/tools/overpass/api/interpreter
```

Geocoder harus mendukung `/search` dan `/reverse` dalam format jsonv2. Overpass harus menerima POST form dengan parameter `data`. Keduanya perlu mengizinkan akses dari origin aplikasi.

## Validasi

```sh
npm test
npm run lint
npm run build
npm run preview
```

Tes Node.js memeriksa koordinat, jarak, peringkat tempat, radius, dan kondisi gagal tanpa menghubungi layanan luar. Untuk pengujian browser, coba contoh Bandung, filter kategori, geser pin, lalu hapus satu lokasi. Rekomendasi harus hilang ketika lokasi tersisa satu.

Data peta © [kontributor OpenStreetMap](https://www.openstreetmap.org/copyright).
