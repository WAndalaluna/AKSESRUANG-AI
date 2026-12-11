# AksesRuang — Perencana Perjalanan & Pemantauan Aksesibilitas Koridor Blok M

**AksesRuang** adalah aplikasi web berbasis **Next.js** yang membantu pejalan kaki—khususnya penyandang disabilitas, lansia, dan pengguna dengan kebutuhan akses khusus—membandingkan jalur serta memeriksa kondisi fasilitas aksesibilitas sebelum berangkat di **Koridor Blok M, Jakarta Selatan** (*Terminal Blok M ↔ Taman Literasi Martha Christina Tiahahu*).

Proyek ini dikembangkan oleh **Kelompok 44 · AI4SDGs Lab Indonesia (2026)** untuk mendukung ruang publik dan mobilitas kota yang inklusif (**SDG 10** & **SDG 11**).

---

## Fitur Utama

### 1. Perencana Perjalanan Inklusif (`#perencana`)
- **Profil Perjalanan Inklusif Satu Sentuhan**: Preset instan untuk *Kursi Roda & Stroller*, *Teman Netra & Low Vision*, *Teman Tuli*, *Lansia & Rentan*, atau *Kustom* yang otomatis menyesuaikan filter kebutuhan dan rekomendasi Kartu Komunikasi.
- **Bilah Kenyamanan Baca Cepat**: Akses instan di bagian atas halaman untuk *Huruf Besar*, *Bahasa Sederhana*, dan *Kontras Tinggi* tanpa harus mencari menu tersembunyi.
- **5 Dimensi Kebutuhan Akses**: *Bebas tangga*, *Jalur pemandu*, *Titik bantuan*, *Penanda visual jelas* (ramah Teman Tuli), serta *Jalur teduh & istirahat* (ramah lansia, ibu hamil, dan mudah lelah), lengkap dengan indikator kebutuhan yang belum terpenuhi pada tiap rute.
- **Suara penjelasan berbahasa Indonesia (`id-ID`)**: Pembacaan audio otomatis berbasis *Web Speech API* pada kartu rute dan panel rincian ruas (menyesuaikan mode ringkas jika *Bahasa Sederhana* aktif).
- **Kartu komunikasi inklusif dua arah**: Dilengkapi tombol **Bacakan pesan** (TTS), **Dikte suara** (Speech-to-Text), mode **Perbesar layar baca**, serta **kolom balasan tertulis petugas** untuk interaksi dua arah ramah Teman Tuli.
- **Direktori Fasilitas Ramah Disabilitas**: Ringkasan fasilitas inklusif koridor Blok M (Lift Braille/Audio/Visual, Toilet Aksesibel Taman Literasi, Pelican Crossing Audio-Visual, dan Pos Petugas).
- **Pemantauan Cuaca Mikro & Kepadatan Real-Time (`Open-Meteo API`)**: Mengambil cuaca *live* koordinat Blok M (`-6.2435, 106.8007`) serta arus jam komuter transit WIB untuk memprioritaskan selasar beratap (Rute A) secara otomatis saat hujan/terik dan memberi peringatan risiko ramp terbuka licin.

### 2. Peta Koridor OpenStreetMap & Mode Daftar
- **Peta interaktif OpenStreetMap**: Menggunakan **Leaflet** & **React-Leaflet** dengan koordinat lokasi nyata serta geometri jalur jalan kaki dari data OpenStreetMap (OSRM *foot profile*).
- **8 simpul fasilitas & segmen interaktif**: Klik titik pada peta untuk melihat deskripsi fasilitas, catatan kondisi terkini, ketersediaan fitur akses, serta penanda dinamis **Awal** dan **Tujuan** yang mengikuti pertukaran arah perjalanan.
- **Mode Daftar**: Tampilan tekstual terstruktur dari seluruh titik koridor yang ramah pembaca layar (*screen reader*) dan navigasi papan ketik.

### 3. Laporan Kondisi Akses & Deteksi Gemini Vision (`#laporan`)
- **Deteksi Foto Hambatan Otomatis (*Gemini Vision AI*)**: Cukup unggah/potret 1 foto kondisi jalur—sistem Computer Vision (`/api/analyze-obstacle`) otomatis mengenali jenis hambatan, memilih kategori, menentukan tingkat bahaya, mengisi draf deskripsi, dan memberi label *AI Triage* untuk Moderator.
- **Formulir laporan inklusif**: Dilengkapi **Dikte suara (tanpa ketik)** berbasis *Web Speech Recognition* (`id-ID`) bagi pengguna dengan keterbatasan motorik/penglihatan, serta deteksi **Titik terdekat (GPS)**.
- **Riwayat & filter laporan**: Menampilkan daftar laporan warga lengkap dengan foto lampiran, status verifikasi (*Menunggu*, *Disetujui*, *Selesai*), serta catatan moderator.

### 4. Panel Moderator (`#moderator`)
- **Antrean verifikasi reaktif**: Moderator dapat menyaring antrean berdasarkan status, menulis catatan verifikasi lapangan, lalu menyetujui laporan (*Setujui & perbarui rute*), menolak, atau menandai kendala selesai (*Tandai selesai*). Setiap perubahan tersimpan otomatis di `localStorage` dan langsung memperbarui status rute di halaman **Perencana**.
- **Kontrol simulasi & reset**: Pengaturan cepat status ke-8 titik koridor serta tombol **Reset data simulasi** untuk mengembalikan kondisi awal saat demonstrasi.

### 5. Pengaturan Aksesibilitas & Inklusivitas Multi-Sensorik (WCAG)
- **Mode Bahasa Sederhana & Ringkas**: Menyajikan panduan perjalanan dalam 3 langkah singkat yang mudah dipahami lansia, pengguna neurodivergen, atau saat berada di keramaian.
- **Spasi Ramah Disleksia**: Melonggarkan jarak antarhuruf, antarkata, dan tinggi baris baca.
- **Palet Ramah Buta Warna & Simbol**: Palet Okabe-Ito (*biru–oranye–vermilion*) disertai penanda simbol bentuk (`✓`, `▲`, `✕`) pada peta dan lencana status.
- **Pengumuman Pembaca Layar (`aria-live="polite"`)**: Setiap pergantian tab, profil, arah perjalanan, dan verifikasi laporan diumumkan secara otomatis ke *screen reader* (NVDA, TalkBack, VoiceOver).
- **Deteksi Preferensi Sistem Operasi**: Otomatis menghormati `prefers-reduced-motion` dan `prefers-contrast` dari perangkat pengguna, disertai *focus trap* penuh pada modal dan area sentuh ramah motorik.

### 6. Chatbot Asisten AI Inklusif (Gemini API)
- **Terhubung ke status koridor *real-time***: Asisten AI membaca arah perjalanan, profil inklusif aktif, status Rute A & Rute B, kondisi 8 titik fasilitas terkini, serta laporan warga terbaru sebelum menjawab.
- **Tanya dengan suara & baca jawaban otomatis**: Mendukung dikte pertanyaan lewat mikrofon (*Speech-to-Text* `id-ID`), pembacaan balasan AI dengan suara (*Text-to-Speech* `id-ID`) baik per pesan maupun mode *suara otomatis*, serta saran pertanyaan cepat.
- **Keamanan API Key**: Pemanggilan Gemini API berjalan di sisi server melalui Next.js Route Handler (`src/app/api/chat/route.ts`) dengan mekanisme *fallback* model otomatis sehingga API key di `.env` tidak pernah terekspos ke browser.

---

## Teknologi yang Digunakan

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **UI Library**: [React 19](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Peta & Geospasial**: [Leaflet](https://leafletjs.com/), [React-Leaflet](https://react-leaflet.js.org/), dan data peta [OpenStreetMap](https://www.openstreetmap.org/)
- **Ikon**: [Lucide React](https://lucide.dev/)
- **Audio Aksesibilitas**: Browser *Web Speech API* (`window.speechSynthesis`)

---

## Struktur Direktori

```text
AKSESRUANG-AI/
├── src/
│   ├── app/
│   │   ├── globals.css              # Konfigurasi Tailwind v4, aturan skala teks/kontras, & gaya Leaflet
│   │   ├── layout.tsx               # Root layout berbahasa Indonesia & AksesRuangProvider
│   │   └── page.tsx                 # Halaman utama (sinkronisasi tab #perencana, #laporan, #moderator)
│   ├── components/
│   │   ├── CorridorMap.tsx          # Peta interaktif OpenStreetMap (client-only via next/dynamic)
│   │   ├── Footer.tsx               # Footer identitas proyek
│   │   ├── Header.tsx               # Navigasi utama, indikator antrean moderator, & tombol aksesibilitas
│   │   ├── LaporanView.tsx          # Formulir & daftar laporan kondisi akses warga
│   │   ├── Modals.tsx               # Dialog aksesibilitas, panduan demo, arti status, & kartu komunikasi
│   │   ├── ModeratorView.tsx        # Panel verifikasi laporan & kontrol simulasi status titik
│   │   ├── PerencanaView.tsx        # Tampilan utama pengaturan perjalanan & peta/daftar koridor
│   │   └── RouteOptionsSection.tsx  # Kartu perbandingan rute, rincian ruas, & fitur suara penjelasan
│   ├── context/
│   │   └── AksesRuangContext.tsx    # State terpadu rute, laporan, moderasi, & preferensi aksesibilitas
│   └── data/
│       └── corridor.ts              # Data lokasi, 8 simpul koridor, geometri rute OSM, & laporan awal
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

---

## Menjalankan Proyek secara Lokal

### Prasyarat
- **Node.js** versi `18.18+` atau `20+`
- **npm** versi `9+`

### Langkah Instalasi

1. Masuk ke direktori proyek:
   ```bash
   cd AKSESRUANG-AI
   ```

2. Pasang seluruh dependensi:
   ```bash
   npm install
   ```

3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```

4. Buka [http://localhost:3000](http://localhost:3000) di browser.

### Perintah Lainnya

```bash
# Membuat build produksi & memeriksa validitas tipe TypeScript
npm run build

# Menjalankan hasil build produksi secara lokal
npm run start

# Menjalankan pemeriksaan ESLint
npm run lint
```

---

## Panduan Deploy ke Vercel

Proyek ini sudah dikonfigurasi agar langsung kompatibel dengan **Vercel** tanpa pengaturan tambahan:

1. Push repositori ini ke GitHub (`https://github.com/WAndalaluna/AKSESRUANG-AI.git`).
2. Buka [Vercel Dashboard](https://vercel.com/new) lalu pilih **Import Git Repository**.
3. Pilih repositori **AKSESRUANG-AI** (Vercel akan otomatis mendeteksi preset **Next.js** dengan perintah build `next build`).
4. Pada bagian **Environment Variables**, tambahkan variabel `Gemini_API_KEY` sesuai nilai di file `.env` lokal Anda agar fitur **Chatbot Asisten AksesRuang** aktif di produksi.
5. Klik **Deploy**.

Atau melalui **Vercel CLI**:
```bash
npx vercel
```

---

## Catatan Data & Atribusi

- **Data Simulasi**: Status operasional fasilitas mikro (seperti kondisi lift, perbaikan ubin pemandu, dan laporan warga) pada aplikasi ini merupakan **data simulasi** untuk keperluan purwarupa dan demonstrasi alur kerja *Perencana → Laporan → Moderator*, bukan panduan navigasi resmi di lapangan.
- **Atribusi Peta**: Geometri jalur jalan kaki dan tile peta bersumber dari **© [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors** (ODbL).

---

**AksesRuang / Kelompok 44** · AI4SDGs Lab Indonesia · 2026
