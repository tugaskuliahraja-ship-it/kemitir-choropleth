WEBGIS STRATIFIKASI SOSIAL-EKONOMI DESA KEMITIR
===============================================

Proyek Geospasial 2026 — Kelompok V-C
Teknik Geodesi 2023, Universitas Diponegoro
Lokasi: Desa Kemitir, Kecamatan Sumowono, Kabupaten Semarang, Jawa Tengah.

Status penggunaan: versi internal. Paket ini memuat identitas, lokasi rumah asli, dan atribut sosial-ekonomi individu. Data tersebut tidak untuk dipublikasikan secara terbuka tanpa dasar yang sah dan perlindungan data yang sesuai.

1. Deskripsi WebGIS
-------------------

WebGIS Stratifikasi Sosial-Ekonomi Desa Kemitir merupakan sistem informasi geografis berbasis web yang menyajikan hasil survei sosial-ekonomi rumah tangga dalam bentuk peta interaktif dan statistik wilayah. Sistem ini mengintegrasikan data titik sampel rumah dengan data batas RT dan RW serta hasil pengolahan Indeks Sosial-Ekonomi (ISE).

WebGIS bertujuan mempermudah pengguna dalam memahami variasi kondisi sosial-ekonomi antarwilayah, menelusuri informasi hasil survei, dan membandingkan karakteristik wilayah. Informasi yang disajikan dapat digunakan sebagai bahan pendukung perencanaan pembangunan dan penelusuran program sosial oleh perangkat desa, bukan sebagai dasar tunggal penetapan penerima bantuan.

2. Cakupan dan Data Pendukung
-----------------------------

- Luas desa menurut profil pada website (BPS 2025): 3,66 km²
- Jumlah RT: 14
- Jumlah RW: 4
- Populasi KK berdasarkan atribut poligon RT: 539
- Rumah tangga sampel: 93
- Cakupan sampel terhadap populasi KK: 17,25%
- Rata-rata ISE rumah tangga sampel: 3,278

Data bersumber dari hasil survei rumah tangga dan pengolahan data spasial Kelompok V-C tahun 2026. Data yang digunakan untuk menjalankan WebGIS adalah sebagai berikut.

- Cloropleth_RT.geojson: Bentuk data: 14 fitur MultiPolygon; Fungsi: Batas RT, jumlah KK, luas wilayah, nilai ISE, dan kelas stratifikasi RT.
- Cloropleth_RW.geojson: Bentuk data: 4 fitur MultiPolygon; Fungsi: Batas RW, jumlah KK, luas wilayah, nilai ISE, dan kelas stratifikasi RW.
- Titik_Sample.geojson: Bentuk data: 93 fitur Point; Fungsi: Lokasi rumah sampel, identitas rumah, atribut survei, dan hasil pengolahan sosial-ekonomi.
- Statistik_Publik.json: Bentuk data: JSON nonspasial; Fungsi: Ringkasan jumlah sampel, rata-rata ISE, distribusi kelas, dan skor parameter pada tingkat desa dan RW, serta jumlah sampel per RT.

Ketiga GeoJSON menggunakan referensi koordinat geografis OGC CRS84 dengan urutan bujur dan lintang dalam derajat desimal. Atribut EASTING dan NORTHING pada data titik disajikan dalam meter; zona dan datum proyeksi atribut tersebut perlu mengacu pada metadata pengolahan asli karena tidak dirinci dalam paket ini.

Peta dasar menggunakan layanan Esri World Imagery dan OpenStreetMap. Keduanya berfungsi sebagai referensi visual lokasi, bukan sebagai sumber nilai ISE.

3. Dasar Analisis Sosial-Ekonomi
--------------------------------

Analisis menggunakan lima parameter yang menggambarkan kondisi rumah tangga:

- Pendidikan: Karakteristik pendidikan keluarga.
- Penghidupan: Pekerjaan dan kondisi sumber nafkah.
- Hunian: Status kepemilikan dan kondisi tempat tinggal.
- Aset: Kepemilikan aset rumah tangga.
- Infrastruktur dasar: Akses air, listrik, dan sanitasi.

Tahapan pengolahan meliputi survei dan pengambilan koordinat, skoring indikator, penghitungan ISE, pengelompokan strata, serta pemetaan hasil pada tingkat RT dan RW. Hasil pengolahan selanjutnya disimpan dalam GeoJSON dan JSON untuk digunakan oleh WebGIS.

Klasifikasi disajikan dalam lima kelas relatif, dengan palet warna berikut.

- Sangat Rendah: Warna: Kuning muda; Kode warna: #FFFFCC
- Rendah: Warna: Hijau muda; Kode warna: #A1DAB4
- Sedang: Warna: Biru kehijauan; Kode warna: #41B6C4
- Tinggi: Warna: Biru; Kode warna: #2C7FB8
- Sangat Tinggi: Warna: Biru tua; Kode warna: #253494

Rincian rumus ISE, bobot, metode sampling, dan batas numerik kelas mengikuti dokumen pengolahan tim. Informasi tersebut tidak dirinci dalam paket kode. WebGIS menggunakan nilai indeks dan kelas yang sudah tersedia, tanpa melakukan penghitungan ulang ISE atau klasifikasi baru.

4. Teknologi Pengembangan
-------------------------

- HTML5: Menyusun struktur halaman, navigasi, dan komponen informasi.
- CSS3: Mengatur tata letak, warna, tipografi, simbol, pop-up, dan tampilan responsif.
- JavaScript: Membaca data, mengendalikan interaksi pengguna, menyajikan statistik, dan mengatur layer peta.
- Leaflet 1.9.4: Menampilkan peta, GeoJSON, peta dasar, marker, pop-up, dan kontrol pemetaan.
- GeoJSON dan JSON: Menyimpan geometri, atribut spasial, serta ringkasan statistik.
- SVG dan elemen HTML/CSS: Membentuk simbol rumah, pratinjau peta, dan grafik batang tanpa pustaka grafik tambahan.
- Visual Studio Code dan Live Server: Sarana pengembangan dan menjalankan website secara lokal.

WebGIS menggunakan arsitektur sisi klien (client-side). Paket tidak memerlukan instalasi Node.js, npm, server basis data, atau proses build. Leaflet dan peta dasar dimuat dari layanan daring sehingga koneksi internet diperlukan untuk menjalankan halaman peta secara lengkap.

5. Struktur Direktori
---------------------

kemitir-choropleth-main/
├── index.html
├── style.css
├── app.js
├── overview.js
├── assets/
│   ├── Logo_Universitas_Diponegoro.png
│   └── bg-kemitir.jpeg
├── data/
│   ├── Cloropleth_RT.geojson
│   ├── Cloropleth_RW.geojson
│   ├── Titik_Sample.geojson
│   └── Statistik_Publik.json
└── README.md                     (ditambahkan sebagai dokumentasi)

index.html memuat tiga halaman dalam satu dokumen, yaitu Overview, Peta, dan Metodologi. style.css mengatur tampilan antarmuka. app.js menangani navigasi, inisialisasi Leaflet, pemuatan layer, legenda, pencarian, dan pop-up. overview.js mengelola statistik, filter wilayah, grafik, dan pratinjau peta. Folder assets menyimpan logo dan foto latar; folder data menyimpan sumber data yang dibaca oleh JavaScript.

6. Cara Kerja WebGIS
--------------------

Survei sosial-ekonomi dan pengambilan koordinat rumah
                         |
                         v
Skoring, penghitungan ISE, agregasi wilayah dan klasifikasi
                         |
                         v
           GeoJSON spasial + JSON statistik
                         |
             +-----------+-----------+
             v                       v
        overview.js                app.js
     Statistik dan grafik     Leaflet dan layer peta
             |                       |
             +-----------+-----------+
                         v
         Overview | Peta | Metodologi

1. Pemuatan halaman dan data. Peramban membaca index.html, style.css, dan kedua skrip JavaScript. Overview menjadi halaman awal. JavaScript menggunakan fetch() untuk membaca file pada folder data melalui HTTP. Pada halaman peta, sumber poligon RT, poligon RW, titik rumah, dan statistik dimuat secara independen sehingga kegagalan satu sumber tidak harus menghentikan pemuatan sumber lainnya.

2. Penyajian statistik. overview.js membaca ringkasan sampel dari Statistik_Publik.json dan atribut poligon RT/RW. Jumlah populasi dihitung dari atribut JUMLAH_KK poligon RT terpilih, sedangkan persentase cakupan dihitung dengan membagi jumlah sampel dengan jumlah populasi KK, kemudian dikalikan 100%. Filter wilayah memperbarui statistik, grafik, dan pratinjau peta. Pada tingkat desa dan RW ditampilkan rata-rata ISE sampel; pada tingkat RT ditampilkan nilai ISE asli poligon. Rincian distribusi strata dan profil parameter hanya tersedia pada tingkat desa dan RW.

3. Visualisasi data spasial. app.js membentuk peta Leaflet dan membaca geometri melalui L.geoJSON(). Warna poligon ditentukan berdasarkan atribut Kelas ISE RT atau Kelas ISE RW. Titik rumah ditampilkan dengan ikon rumah merah berbasis SVG. Esri Satellite digunakan sebagai peta dasar awal, dengan OpenStreetMap sebagai alternatif.

4. Interaksi pengguna. Checkbox memungkinkan layer RT, RW, dan titik rumah diaktifkan secara independen. Apabila RT dan RW aktif bersamaan, warna isian menunjukkan strata RT dan batas RW ditampilkan sebagai garis kuning putus-putus. Pencarian wilayah mengarahkan peta ke RT/RW yang sesuai, sedangkan klik pada objek membuka pop-up berdasarkan atribut objek tersebut. Legenda pada menu atas mengikuti layer yang sedang aktif.

5. Integrasi informasi. Tombol pembuka wilayah pada Overview mengarahkan pengguna ke halaman Peta sesuai pilihan RT/RW. Halaman Metodologi memberikan konteks analisis, tahapan pengolahan, keterkaitan dengan SDGs, dan batasan penggunaan data.

7. Fitur dan Panduan Penggunaan
-------------------------------

7.1 Overview
------------

Halaman Overview menampilkan profil desa, ringkasan jumlah sampel, populasi KK, cakupan sampel, serta nilai ISE. Pengguna dapat memilih RW atau RT melalui filter, membaca grafik distribusi lima strata, membandingkan nilai ISE antarwilayah, dan membandingkan skor lima parameter dengan wilayah pembanding. Klik poligon pada pratinjau peta atau batang perbandingan ISE untuk memilih wilayah. Gunakan tombol Reset untuk mengembalikan tampilan seluruh desa, atau tombol Buka wilayah terpilih di peta untuk melanjutkan eksplorasi.

7.2 Peta
--------

- Pilihan layer: Buka tombol menu layer, kemudian centang RT, RW, atau Titik Sampel Rumah sesuai kebutuhan. Secara awal, RT dan titik rumah aktif apabila data berhasil dimuat.
- Peta dasar: Pilih Esri Satellite atau OpenStreetMap pada menu basemap.
- Transparansi poligon: Geser pengaturan transparansi dari 0–90%; nilai awal 28%.
- Pencarian wilayah: Ketik RW 02 atau RT 03 RW 02, lalu tekan Enter.
- Pop-up RT/RW: Klik poligon untuk melihat jumlah KK, jumlah sampel, cakupan, luas, ISE, dan kelas wilayah. Distribusi strata sampel tersedia pada pop-up RW.
- Pop-up rumah: Klik ikon rumah untuk melihat ID rumah, pemilik, RT, RW, dusun, easting, dan northing (khusus akses internal).
- Legenda: Klik tombol legenda di bagian atas untuk membaca warna kelas dan simbol layer aktif.
- Kontrol peta: Gunakan zoom, skala jarak, arah utara, tombol kembali ke seluruh desa, serta layar penuh jika didukung peramban.

7.3 Metodologi
--------------

Halaman Metodologi berisi penjelasan dasar analisis, lima parameter sosial-ekonomi, tahapan pengolahan, serta kaitannya dengan SDG 10 Target 10.2 (Berkurangnya Kesenjangan) dan SDG 1 Target 1.3 (Tanpa Kemiskinan). Pemetaan ini berfungsi sebagai informasi pendukung dan tidak mengukur capaian indikator SDGs secara langsung.

8. Cara Menjalankan WebGIS
--------------------------

Persiapan: siapkan Visual Studio Code, ekstensi Live Server, peramban web, dan koneksi internet.

1. Ekstrak ZIP proyek ke folder penyimpanan lokal.
2. Buka Visual Studio Code, pilih File > Open Folder, kemudian pilih folder yang memuat index.html.
3. Buka menu Extensions dan pasang Live Server apabila belum tersedia.
4. Klik kanan index.html, pilih Open with Live Server, atau klik Go Live.
5. Buka halaman yang muncul pada peramban. Alamat yang umum digunakan adalah http://127.0.0.1:5500/index.html, tetapi port dapat berbeda.
6. Pilih Overview, Peta, atau Metodologi untuk mengakses informasi yang diperlukan.

Alternatif apabila Python 3 tersedia: buka terminal pada folder proyek dan jalankan python -m http.server 8000, kemudian buka http://localhost:8000/ di peramban. Jalankan hanya pada lingkungan yang diizinkan; untuk membatasi server Python ke komputer sendiri gunakan python -m http.server 8000 --bind 127.0.0.1.

Jangan membuka index.html langsung melalui skema file:// karena pembacaan data melalui fetch() dapat terhambat oleh kebijakan keamanan peramban.

Pemecahan masalah
-----------------

- Jika Overview tidak muncul, periksa keberadaan Statistik_Publik.json dan kedua GeoJSON poligon serta jalankan melalui server lokal.
- Jika pilihan Titik Sampel Rumah tidak dapat dicentang, periksa nama dan lokasi data/Titik_Sample.geojson, validitas geometri Point, serta atribut ID_RUMAH, PEMILIK, RT, RW, DUSUN, EASTING, dan NORTHING. Kode juga dapat membaca nama alternatif Titik_Rumah_Asli.geojson jika memenuhi persyaratan data.
- Jika peta dasar atau Leaflet gagal dimuat, periksa koneksi internet dan akses ke layanan daring.
- Setelah mengubah file, simpan perubahan dan muat ulang peramban (Ctrl+F5). Gunakan Console dan Network pada Developer Tools untuk melihat pesan kesalahan.

9. Pemeliharaan dan Pembaruan Data
----------------------------------

Apabila hasil survei atau analisis diperbarui, sesuaikan GeoJSON titik, GeoJSON RT/RW, dan Statistik_Publik.json secara bersamaan. Pertahankan nama atribut dan kode wilayah yang digunakan oleh JavaScript, termasuk KODE RT dan KODE RW pada poligon serta kunci wilayah dalam JSON statistik. Periksa kembali kesesuaian jumlah sampel, populasi, nilai ISE, kelas, dan geometri sebelum menampilkan hasil terbaru.

File JSON statistik merupakan ringkasan yang sudah diolah. Perubahan pada GeoJSON titik saja tidak otomatis memperbarui statistik Overview. Nilai profil desa seperti luas wilayah dan jumlah RT/RW pada banner profil ditulis dalam HTML sehingga perlu disesuaikan secara manual apabila berubah.

10. Batasan dan Ketentuan Penggunaan Data
-----------------------------------------

- Data mencakup 93 rumah tangga sampel, bukan sensus seluruh rumah tangga. Statistik menggambarkan sampel dan tidak secara otomatis menjadi estimasi populasi desa.
- Kelas sosial-ekonomi bersifat relatif dan tidak sama dengan status kemiskinan resmi. Nilai ISE poligon dan rata-rata ISE sampel merupakan informasi yang perlu dibedakan.
- WebGIS menyajikan hasil pengolahan yang tersedia dan bukan alat untuk melakukan skoring atau klasifikasi ulang.
- Versi ini memuat informasi identitas, koordinat, dan kondisi sosial-ekonomi rumah tangga di dalam GeoJSON titik. Tidak terdapat sistem autentikasi dalam paket kode. Pembatasan informasi pada pop-up saja tidak mencegah pengunduhan atribut mentah. Untuk publikasi terbuka, buat versi terpisah yang tidak menyertakan data individu dan gunakan statistik agregat yang telah ditinjau risiko pengungkapannya. Simpan data asli pada lingkungan dengan akses terbatas.

11. Pengembang
--------------

© 2026 Kelompok V-C · Proyek Geospasial · Teknik Geodesi 2023
Universitas Diponegoro.

Dokumentasi teknis ini disusun berdasarkan struktur kode dan data dalam paket kemitir-choropleth-main.zip. Rincian metodologi dan sumber data yang tidak tercantum dalam paket perlu merujuk pada dokumen pengolahan tim.
