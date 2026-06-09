const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, PageBreak, Header, Footer, PageNumber,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  LevelFormat, TabStopType, TabStopPosition,
} = require("docx");
const fs = require("fs");

// ── Palette: GO-1 (Graphite Orange - proposals, PRD) ──
const P = {
  primary: "1A2330",
  body: "2C3E50",
  secondary: "607080",
  accent: "DC2626",  // Red for Pemadam Kelaparan
  surface: "F8F0EB",
  white: "FFFFFF",
  cover: { bg: "1A2330", titleColor: "FFFFFF", subtitleColor: "B0B8C0", metaColor: "90989F", accent: "DC2626" },
  table: { headerBg: "DC2626", headerText: "FFFFFF", accentLine: "DC2626", innerLine: "DDD0C8", surface: "F8F0EB" },
};

const c = (hex) => hex.replace("#", "");

// ── Cover ──
function buildCover() {
  const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: allNoBorders,
      rows: [
        new TableRow({
          height: { value: 16838, rule: "exact" },
          children: [
            new TableCell({
              width: { size: 100, type: WidthType.PERCENTAGE },
              borders: allNoBorders,
              shading: { type: ShadingType.CLEAR, fill: c(P.cover.bg) },
              verticalAlign: "top",
              children: [
                new Paragraph({ spacing: { before: 3000 }, children: [] }),
                // Accent line
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 400 },
                  children: [
                    new TextRun({ text: "\u{1F525}", size: 72, font: { ascii: "Segoe UI Emoji" } }),
                  ],
                }),
                // Title
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({ text: "SISTEM POS", size: 56, bold: true, color: c(P.cover.accent), font: { ascii: "Calibri", eastAsia: "SimHei" } }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 200 },
                  children: [
                    new TextRun({ text: "Stand Kantin", size: 48, bold: true, color: c(P.cover.titleColor), font: { ascii: "Calibri", eastAsia: "SimHei" } }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 600 },
                  children: [
                    new TextRun({ text: "\u201CPemadam Kelaparan\u201D", size: 44, bold: true, color: c(P.cover.accent), font: { ascii: "Calibri", eastAsia: "SimHei" } }),
                  ],
                }),
                // Divider
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 400 },
                  children: [
                    new TextRun({ text: "\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500", size: 20, color: c(P.cover.accent) }),
                  ],
                }),
                // Subtitle
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({ text: "Point of Sale System", size: 28, color: c(P.cover.subtitleColor), font: { ascii: "Calibri" } }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 100 },
                  children: [
                    new TextRun({ text: "Dokumentasi Presentasi Proyek", size: 24, color: c(P.cover.metaColor), font: { ascii: "Calibri" } }),
                  ],
                }),
                // Meta
                new Paragraph({ spacing: { before: 2000 }, children: [] }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: "Tech Stack: MongoDB \u2022 Express.js \u2022 React.js \u2022 Node.js", size: 20, color: c(P.cover.metaColor), font: { ascii: "Calibri" } }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: "2025", size: 20, color: c(P.cover.metaColor), font: { ascii: "Calibri" } }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ];
}

// ── Helpers ──
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: c(P.primary), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: c(P.primary), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 100, line: 312 },
    children: [new TextRun({ text, bold: true, size: 24, color: c(P.accent), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
  });
}

function body(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 420 },
    spacing: { line: 312, after: 80 },
    children: [new TextRun({ text, size: 22, color: c(P.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })],
  });
}

function bodyNoIndent(text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 312, after: 80 },
    children: [new TextRun({ text, size: 22, color: c(P.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })],
  });
}

function bulletItem(text, ref = "bullet-list") {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    spacing: { line: 312, after: 60 },
    children: [new TextRun({ text, size: 22, color: c(P.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })],
  });
}

function boldBulletItem(label, desc, ref = "bullet-list") {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    spacing: { line: 312, after: 60 },
    children: [
      new TextRun({ text: label, bold: true, size: 22, color: c(P.primary), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } }),
      new TextRun({ text: desc, size: 22, color: c(P.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } }),
    ],
  });
}

function accentLine() {
  return new Paragraph({
    spacing: { before: 100, after: 100 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: c(P.accent), space: 8 } },
    children: [],
  });
}

function spacer(twips = 200) {
  return new Paragraph({ spacing: { before: twips }, children: [] });
}

// ── Table builder ──
function makeTable(headers, rows) {
  const t = P.table;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 2, color: c(t.accentLine) },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: c(t.accentLine) },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: c(t.innerLine) },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map(h =>
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, color: c(t.headerText), font: { ascii: "Calibri", eastAsia: "SimHei" } })] })],
            shading: { type: ShadingType.CLEAR, fill: c(t.headerBg) },
            margins: { top: 60, bottom: 60, left: 120, right: 120 },
          })
        ),
      }),
      ...rows.map((row, i) =>
        new TableRow({
          cantSplit: true,
          children: row.map(cell =>
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20, color: c(P.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })] })],
              shading: i % 2 === 0 ? { type: ShadingType.CLEAR, fill: c(t.surface) } : undefined,
              margins: { top: 60, bottom: 60, left: 120, right: 120 },
            })
          ),
        })
      ),
    ],
  });
}

// ── Build Document ──
const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" }, size: 22, color: c(P.body) },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: { run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 32, bold: true, color: c(P.primary) } },
      heading2: { run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 28, bold: true, color: c(P.primary) } },
      heading3: { run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 24, bold: true, color: c(P.accent) } },
    },
  },
  numbering: {
    config: [
      { reference: "bullet-list", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "bullet-list-2", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "bullet-list-3", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "bullet-list-4", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "bullet-list-5", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "bullet-list-6", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "num-list-1", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "num-list-2", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [
    // ── COVER ──
    {
      properties: { page: { margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: buildCover(),
    },
    // ── BODY ──
    {
      properties: {
        page: {
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
          pageNumbers: { start: 1 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "POS Pemadam Kelaparan \u2014 Dokumentasi Presentasi", size: 16, color: c(P.secondary), font: { ascii: "Calibri" } })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "Halaman ", size: 16, color: c(P.secondary) }),
              new TextRun({ children: [PageNumber.CURRENT], size: 16, color: c(P.secondary) }),
            ],
          })],
        }),
      },
      children: [
        // ═══════════════════════════════════════
        // BAGIAN 1: PENDAHULUAN
        // ═══════════════════════════════════════
        h1("1. Pendahuluan"),
        accentLine(),

        h2("1.1 Latar Belakang"),
        body("Kantin sekolah merupakan salah satu fasilitas penting yang mendukung kegiatan belajar mengajar di lingkungan sekolah. Proses transaksi penjualan di kantin yang masih menggunakan cara manual seperti mencatat di buku atau mengandalkan ingatan seringkali menimbulkan berbagai permasalahan, seperti kesalahan perhitungan kembalian, stok barang yang tidak terkontrol, serta tidak adanya catatan transaksi yang terstruktur. Permasalahan ini mendorong kebutuhan akan sistem digital yang mampu mengotomatisasi proses penjualan, mengelola inventaris, serta menyediakan laporan penjualan secara akurat dan real-time."),
        body("Seiring dengan perkembangan teknologi informasi, sistem Point of Sale (POS) menjadi solusi yang efektif untuk mengatasi permasalahan tersebut. Sistem POS tidak hanya mempercepat proses transaksi, tetapi juga memberikan data analitik yang dapat digunakan untuk pengambilan keputusan bisnis yang lebih baik, seperti menentukan menu mana yang paling laris, kapan waktu penjualan puncak, dan kapan stok perlu diisi ulang."),

        h2("1.2 Tujuan Proyek"),
        body("Proyek ini bertujuan untuk membangun sebuah aplikasi web Sistem POS (Point of Sale) yang komprehensif untuk Stand Kantin \u201CPemadam Kelaparan\u201D. Sistem ini dirancang untuk memenuhi kebutuhan operasional kantin sekolah dengan fitur-fitur yang meliputi manajemen produk, transaksi penjualan, pelaporan stok dan penjualan, serta dashboard analitik yang informatif. Tujuan spesifik dari proyek ini meliputi:"),
        bulletItem("Mengotomatisasi proses transaksi penjualan dengan perhitungan yang akurat dan otomatis", "bullet-list"),
        bulletItem("Menyediakan sistem manajemen inventaris barang yang terstruktur dan real-time", "bullet-list"),
        bulletItem("Membuat laporan penjualan dan stok yang dapat diekspor ke format PDF", "bullet-list"),
        bulletItem("Mengimplementasikan autentikasi berbasis role (Admin dan Kasir) untuk keamanan data", "bullet-list"),
        bulletItem("Membangun dashboard analitik yang menampilkan statistik dan grafik penjualan", "bullet-list"),
        bulletItem("Mengembangkan antarmuka yang responsif dan user-friendly dengan fitur Dark Mode", "bullet-list"),

        h2("1.3 Ruang Lingkup"),
        body("Sistem POS ini mencakup dua peran pengguna utama, yaitu Admin yang bertanggung jawab atas pengelolaan data produk, monitoring stok, dan analisis laporan penjualan, serta Kasir yang bertugas melakukan transaksi penjualan sehari-hari. Ruang lingkup aplikasi meliputi fitur autentikasi, manajemen data barang, transaksi penjualan, laporan stok, laporan penjualan, dan dashboard statistik. Sistem ini dibangun menggunakan arsitektur web modern dengan database MongoDB yang memungkinkan penyimpanan data secara cloud."),

        // ═══════════════════════════════════════
        // BAGIAN 2: ANALISIS SISTEM
        // ═══════════════════════════════════════
        h1("2. Analisis Sistem"),
        accentLine(),

        h2("2.1 Deskripsi Sistem"),
        body("Sistem POS Stand Kantin \u201CPemadam Kelaparan\u201D adalah aplikasi web berbasis Single Page Application (SPA) yang dirancang untuk mengelola seluruh operasional kantin sekolah secara digital. Sistem ini menggunakan arsitektur client-server di mana frontend berkomunikasi dengan backend melalui RESTful API. Setiap pengguna harus melakukan autentikasi terlebih dahulu sebelum mengakses fitur-fitur sistem, dan hak akses ditentukan berdasarkan role masing-masing pengguna. Admin memiliki akses penuh terhadap semua fitur, sementara Kasir hanya dapat mengakses dashboard personal dan melakukan transaksi penjualan."),

        h2("2.2 Spesifikasi Kebutuhan"),
        h3("Kebutuhan Fungsional"),
        makeTable(
          ["ID", "Kebutuhan", "Prioritas"],
          [
            ["KF-01", "Autentikasi pengguna dengan JWT berdasarkan role", "Tinggi"],
            ["KF-02", "CRUD data produk dengan upload gambar", "Tinggi"],
            ["KF-03", "Transaksi penjualan dengan perhitungan otomatis", "Tinggi"],
            ["KF-04", "Pengurangan stok otomatis setelah transaksi", "Tinggi"],
            ["KF-05", "Cetak struk transaksi", "Tinggi"],
            ["KF-06", "Dashboard statistik penjualan harian/total", "Tinggi"],
            ["KF-07", "Grafik penjualan menggunakan Recharts", "Sedang"],
            ["KF-08", "Laporan stok barang dengan search dan filter", "Sedang"],
            ["KF-09", "Laporan penjualan dengan filter tanggal", "Sedang"],
            ["KF-10", "Export PDF laporan stok dan penjualan", "Sedang"],
            ["KF-11", "Dark Mode toggle", "Rendah"],
            ["KF-12", "Responsive mobile-friendly UI", "Sedang"],
          ]
        ),

        h3("Kebutuhan Non-Fungsional"),
        bulletItem("Keamanan: Password di-hash menggunakan bcrypt, autentikasi menggunakan JWT dengan masa berlaku 24 jam", "bullet-list-2"),
        bulletItem("Performa: Database MongoDB dengan koneksi pooling dan caching untuk response time optimal", "bullet-list-2"),
        bulletItem("Usability: Antarmuka responsif menggunakan Tailwind CSS dengan navigasi yang intuitif", "bullet-list-2"),
        bulletItem("Reliability: Transaksi menggunakan Mongoose session untuk menjamin atomicity", "bullet-list-2"),
        bulletItem("Portability: Dapat di-deploy ke platform cloud seperti Vercel dengan MongoDB Atlas", "bullet-list-2"),

        // ═══════════════════════════════════════
        // BAGIAN 3: DESAIN SISTEM
        // ═══════════════════════════════════════
        h1("3. Desain Sistem"),
        accentLine(),

        h2("3.1 Arsitektur Sistem"),
        body("Sistem ini dibangun menggunakan arsitektur three-tier yang terdiri dari Presentation Layer (frontend), Business Logic Layer (backend API), dan Data Layer (database). Frontend berjalan di browser sebagai Single Page Application menggunakan React.js yang di-render oleh Next.js. Backend API dibangun menggunakan Next.js API Routes yang menangani seluruh logika bisnis dan validasi data. Database menggunakan MongoDB Atlas yang disimpan di cloud, sehingga data dapat diakses dari mana saja. Komunikasi antara frontend dan backend dilakukan melalui RESTful API dengan format JSON, dan keamanan komunikasi dijaga melalui JWT token yang dikirim pada setiap request."),

        h2("3.2 Tech Stack"),
        makeTable(
          ["Komponen", "Teknologi", "Versi/Keterangan"],
          [
            ["Frontend Framework", "Next.js (React.js)", "v16 dengan App Router"],
            ["Bahasa Pemrograman", "TypeScript", "v5"],
            ["Styling", "Tailwind CSS 4", "Dengan shadcn/ui components"],
            ["State Management", "Zustand", "Client-side state"],
            ["Database", "MongoDB Atlas", "Cloud database via Mongoose"],
            ["Backend Framework", "Next.js API Routes", "App Router"],
            ["ORM/ODM", "Mongoose", "v9"],
            ["Autentikasi", "JWT + bcryptjs", "24h token expiry"],
            ["Chart Library", "Recharts", "BarChart, LineChart"],
            ["PDF Export", "jsPDF + jspdf-autotable", "Laporan & Struk"],
            ["Animasi", "Framer Motion", "Transisi halaman & komponen"],
            ["Dark Mode", "next-themes", "Toggle light/dark"],
            ["Ikon", "Lucide React", "500+ ikon SVG"],
            ["Toast Notification", "Sonner", "Notifikasi real-time"],
          ]
        ),

        h2("3.3 Skema Database"),
        body("Sistem menggunakan MongoDB dengan empat koleksi utama yang dirancang menggunakan Mongoose ODM. Setiap koleksi memiliki schema yang terstruktur dengan validasi dan relasi yang jelas antar dokumen. Berikut adalah deskripsi lengkap dari setiap koleksi:"),

        h3("Koleksi Users"),
        makeTable(
          ["Field", "Tipe Data", "Keterangan"],
          [
            ["_id", "ObjectId", "Primary key (auto)"],
            ["username", "String", "Unique, required"],
            ["password", "String", "Hash bcrypt, required"],
            ["role", "String", "Enum: admin / kasir"],
            ["createdAt", "Date", "Auto generated"],
            ["updatedAt", "Date", "Auto generated"],
          ]
        ),

        h3("Koleksi Products"),
        makeTable(
          ["Field", "Tipe Data", "Keterangan"],
          [
            ["_id", "ObjectId", "Primary key (auto)"],
            ["name", "String", "Nama produk, required"],
            ["price", "Number", "Harga dalam Rupiah, required"],
            ["stock", "Number", "Jumlah stok, default 0"],
            ["image", "String", "URL gambar / base64"],
            ["category", "String", "Kategori: Makanan/Minuman"],
            ["createdAt", "Date", "Auto generated"],
            ["updatedAt", "Date", "Auto generated"],
          ]
        ),

        h3("Koleksi Transactions"),
        makeTable(
          ["Field", "Tipe Data", "Keterangan"],
          [
            ["_id", "ObjectId", "Primary key (auto)"],
            ["kasirId", "ObjectId", "Ref ke Users"],
            ["totalPrice", "Number", "Total harga transaksi"],
            ["payment", "Number", "Jumlah pembayaran"],
            ["change", "Number", "Jumlah kembalian"],
            ["createdAt", "Date", "Auto generated"],
            ["updatedAt", "Date", "Auto generated"],
          ]
        ),

        h3("Koleksi TransactionDetails"),
        makeTable(
          ["Field", "Tipe Data", "Keterangan"],
          [
            ["_id", "ObjectId", "Primary key (auto)"],
            ["transactionId", "ObjectId", "Ref ke Transactions"],
            ["productId", "ObjectId", "Ref ke Products"],
            ["quantity", "Number", "Jumlah item"],
            ["subtotal", "Number", "Harga x jumlah"],
            ["createdAt", "Date", "Auto generated"],
            ["updatedAt", "Date", "Auto generated"],
          ]
        ),

        // ═══════════════════════════════════════
        // BAGIAN 4: IMPLEMENTASI
        // ═══════════════════════════════════════
        h1("4. Implementasi"),
        accentLine(),

        h2("4.1 Autentikasi dan Autorisasi"),
        body("Sistem autentikasi menggunakan JSON Web Token (JWT) dengan masa berlaku 24 jam. Saat pengguna login, server memverifikasi kredensial yang diinputkan dengan data di database menggunakan bcrypt comparison. Jika valid, server menghasilkan token JWT yang berisi ID pengguna, username, dan role. Token ini disimpan di localStorage pada sisi klien dan dikirimkan pada setiap request API melalui header Authorization dengan format Bearer Token. Middleware autentikasi pada setiap API route memverifikasi token sebelum memproses request, dan autorisasi dilakukan berdasarkan role pengguna yang terdecode dari token."),

        h2("4.2 Halaman dan Fitur"),
        h3("4.2.1 Login Page"),
        body("Halaman login merupakan pintu masuk ke sistem dengan desain bertema api merah yang mencerminkan identitas \u201CPemadam Kelaparan\u201D. Halaman ini menampilkan form login dengan validasi input, tombol Seed Database untuk inisialisasi data awal, serta informasi kredensial default. Animasi fade-in dan scale menggunakan Framer Motion memberikan pengalaman visual yang menarik saat halaman dimuat."),

        h3("4.2.2 Dashboard Admin"),
        body("Dashboard admin menampilkan empat kartu statistik utama: Total Penjualan, Jumlah Transaksi, Total Produk, dan Stok Menipis. Setiap kartu dilengkapi dengan sub-statistik harian. Di bawah kartu, terdapat grafik batang penjualan 7 hari terakhir menggunakan Recharts yang memvisualisasikan tren penjualan secara interaktif. Data diambil secara real-time dari API dan diperbarui setiap kali halaman dibuka."),

        h3("4.2.3 Dashboard Kasir"),
        body("Dashboard kasir menampilkan statistik personal yang hanya mencakup transaksi yang dilakukan oleh kasir tersebut. Empat kartu statistik menampilkan: Total Transaksi Saya, Total Penjualan Saya, Transaksi Hari Ini, dan Penjualan Hari Ini. Desain yang mirip dengan dashboard admin namun dengan scope data yang lebih terbatas sesuai dengan role kasir."),

        h3("4.2.4 Manajemen Data Barang"),
        body("Halaman manajemen barang menyediakan fitur CRUD lengkap untuk mengelola produk kantin. Admin dapat menambah produk baru dengan upload gambar, mengedit informasi produk, menghapus produk, serta menambah stok secara cepat melalui tombol khusus. Tabel produk dilengkapi dengan fitur pencarian berdasarkan nama dan filter berdasarkan kategori (Makanan/Minuman). Pada tampilan mobile, tabel otomatis berubah menjadi card layout yang lebih mudah diakses."),

        h3("4.2.5 Transaksi Penjualan (POS Terminal)"),
        body("Halaman POS Terminal merupakan fitur inti sistem dengan tampilan split-view: panel kiri menampilkan grid produk dengan filter kategori, dan panel kanan menampilkan keranjang belanja. Kasir dapat menambah produk ke keranjang dengan klik tombol, mengatur jumlah dengan tombol plus/minus, dan melihat perhitungan subtotal serta total secara otomatis. Input pembayaran akan menghitung kembalian secara real-time menggunakan JavaScript. Setelah pembayaran berhasil, dialog struk ditampilkan dengan detail lengkap transaksi beserta tombol untuk mencetak struk dalam format PDF thermal receipt."),

        h3("4.2.6 Laporan Stok"),
        body("Halaman laporan stok menampilkan seluruh produk dengan informasi sisa stok yang dikodekan dengan warna: hijau untuk stok aman (di atas 10), oranye untuk stok menipis (5-10), dan merah untuk stok kritis (di bawah 5). Fitur pencarian, filter kategori, dan pengurutan berdasarkan stok tersedia untuk memudahkan monitoring. Tombol Export PDF memungkinkan admin untuk mengunduh laporan dalam format dokumen yang rapi menggunakan jsPDF dan jspdf-autotable."),

        h3("4.2.7 Laporan Penjualan"),
        body("Halaman laporan penjualan menyajikan riwayat transaksi dalam format tabel yang dapat di-expand untuk melihat detail item. Admin dapat memfilter berdasarkan rentang tanggal dan mencari berdasarkan nama kasir. Ringkasan statistik menampilkan Total Pendapatan, Total Transaksi, dan Rata-rata per Transaksi. Fitur pagination memastikan performa tetap optimal meskipun data transaksi sudah banyak, dan Export PDF tersedia untuk dokumentasi."),

        // ═══════════════════════════════════════
        // BAGIAN 5: FITUR BONUS
        // ═══════════════════════════════════════
        h1("5. Fitur Bonus"),
        accentLine(),
        body("Selain fitur utama yang wajib diimplementasikan, sistem ini juga dilengkapi dengan fitur-fitur bonus yang meningkatkan pengalaman pengguna dan fungsionalitas sistem secara keseluruhan. Berikut adalah daftar fitur bonus yang telah diimplementasikan:"),

        makeTable(
          ["No", "Fitur Bonus", "Teknologi", "Keterangan"],
          [
            ["1", "Export PDF Laporan", "jsPDF + jspdf-autotable", "Laporan Stok & Penjualan dapat diunduh sebagai file PDF"],
            ["2", "Grafik Penjualan", "Recharts", "BarChart 7 hari terakhir di Dashboard Admin"],
            ["3", "Upload Gambar Produk", "Base64 Data URL", "Gambar tersimpan di MongoDB, kompatibel dengan Vercel"],
            ["4", "Dark Mode", "next-themes", "Toggle light/dark di navbar dengan transisi halus"],
            ["5", "Responsive Mobile", "Tailwind CSS", "Mobile-first design, hamburger menu, card layout"],
            ["6", "Cetak Struk Otomatis", "jsPDF", "Struk thermal-style 80mm setelah transaksi"],
            ["7", "Search dan Filter Data", "Custom + Mongoose $regex", "Di semua tabel: produk, stok, dan laporan"],
            ["8", "Dashboard Statistik", "Recharts + Zustand", "Kartu ringkasan + grafik real-time"],
          ]
        ),

        // ═══════════════════════════════════════
        // BAGIAN 6: PENGUJIAN
        // ═══════════════════════════════════════
        h1("6. Pengujian"),
        accentLine(),

        h2("6.1 Skenario Pengujian"),
        body("Pengujian sistem dilakukan secara menyeluruh menggunakan Agent Browser untuk memverifikasi setiap fitur dan alur kerja aplikasi. Berikut adalah hasil pengujian berdasarkan skenario yang telah ditetapkan:"),

        makeTable(
          ["No", "Skenario Pengujian", "Hasil"],
          [
            ["1", "Login Admin dengan kredensial valid", "PASS - Redirect ke Dashboard Admin"],
            ["2", "Login Kasir dengan kredensial valid", "PASS - Redirect ke Dashboard Kasir"],
            ["3", "Login dengan kredensial salah", "PASS - Error message ditampilkan"],
            ["4", "Seed Database", "PASS - Data users & produk berhasil dibuat"],
            ["5", "Dashboard Admin: Statistik & Grafik", "PASS - 4 kartu + BarChart tampil"],
            ["6", "CRUD Produk oleh Admin", "PASS - Tambah, edit, hapus, +stok berhasil"],
            ["7", "Transaksi Penjualan oleh Kasir", "PASS - Cart, bayar, kembalian otomatis"],
            ["8", "Pengurangan stok setelah transaksi", "PASS - Stok berkurang sesuai qty"],
            ["9", "Cetak Struk setelah transaksi", "PASS - PDF receipt berhasil diunduh"],
            ["10", "Laporan Stok dengan search & filter", "PASS - Data tampil dengan filter aktif"],
            ["11", "Laporan Penjualan dengan filter tanggal", "PASS - Data tampil sesuai filter"],
            ["12", "Export PDF Laporan", "PASS - File PDF berhasil diunduh"],
            ["13", "Dark Mode Toggle", "PASS - Tema berubah ke dark/light"],
            ["14", "Responsive Mobile", "PASS - Layout menyesuaikan di mobile"],
            ["15", "Role-based Navigation", "PASS - Kasir hanya lihat 2 menu"],
          ]
        ),

        h2("6.2 Akun Pengujian"),
        makeTable(
          ["Role", "Username", "Password", "Akses"],
          [
            ["Admin", "admin", "admin123", "Dashboard, Kelola Barang, Laporan Stok, Laporan Penjualan"],
            ["Kasir", "kasir", "kasir123", "Dashboard, Transaksi Baru"],
          ]
        ),

        // ═══════════════════════════════════════
        // BAGIAN 7: DAFTAR MENU
        // ═══════════════════════════════════════
        h1("7. Daftar Menu Kantin"),
        accentLine(),
        body("Berikut adalah daftar menu yang tersedia di Stand Kantin \u201CPemadam Kelaparan\u201D beserta harga dan informasi stok awal yang di-seed ke dalam sistem:"),

        makeTable(
          ["No", "Nama Menu", "Harga", "Stok Awal", "Kategori"],
          [
            ["1", "Es Teh", "Rp 5.000", "50", "Minuman"],
            ["2", "Es Milo", "Rp 6.000", "40", "Minuman"],
            ["3", "Dimsum Mentai", "Rp 15.000", "30", "Makanan"],
            ["4", "Roti Bakar Selai Coklat", "Rp 6.000", "25", "Makanan"],
            ["5", "Roti Bakar Selai Taro", "Rp 6.000", "25", "Makanan"],
            ["6", "Roti Bakar Selai Vanila", "Rp 6.000", "25", "Makanan"],
            ["7", "Roti Bakar Selai Keju", "Rp 6.000", "25", "Makanan"],
          ]
        ),

        // ═══════════════════════════════════════
        // BAGIAN 8: DEPLOYMENT
        // ═══════════════════════════════════════
        h1("8. Deployment"),
        accentLine(),

        h2("8.1 Arsitektur Deployment"),
        body("Aplikasi ini dirancang untuk dapat di-deploy ke platform cloud Vercel yang mendukung serverless functions. Database MongoDB Atlas digunakan sebagai data store yang berjalan terpisah dari aplikasi, memungkinkan skalabilitas dan ketersediaan tinggi. Koneksi antara aplikasi dan database dilakukan melalui connection string yang dikonfigurasi melalui environment variable. Gambar produk disimpan sebagai base64 data URL di MongoDB untuk kompatibilitas dengan filesystem Vercel yang bersifat read-only."),

        h2("8.2 Konfigurasi Environment"),
        body("Berikut adalah environment variables yang diperlukan untuk menjalankan aplikasi:"),
        makeTable(
          ["Variable", "Keterangan", "Contoh"],
          [
            ["MONGODB_URI", "Connection string MongoDB Atlas", "mongodb+srv://..."],
            ["JWT_SECRET", "Secret key untuk JWT", "pemadam_kelaparan_secret_key_2024"],
          ]
        ),

        h2("8.3 Langkah Deployment ke Vercel"),
        body("Untuk melakukan deployment ke Vercel, ikuti langkah-langkah berikut:"),
        bulletItem("Push kode ke repository GitHub", "bullet-list-5"),
        bulletItem("Buka vercel.com dan login dengan akun GitHub", "bullet-list-5"),
        bulletItem("Import repository yang berisi kode aplikasi", "bullet-list-5"),
        bulletItem("Tambahkan environment variables (MONGODB_URI dan JWT_SECRET) di Settings", "bullet-list-5"),
        bulletItem("Klik Deploy dan tunggu proses build selesai", "bullet-list-5"),
        bulletItem("Pastikan IP whitelist MongoDB Atlas diatur ke 0.0.0.0/0 (Allow Access from Anywhere)", "bullet-list-5"),
        bulletItem("Aplikasi siap digunakan melalui URL yang diberikan Vercel", "bullet-list-5"),

        // ═══════════════════════════════════════
        // BAGIAN 9: KESIMPULAN
        // ═══════════════════════════════════════
        h1("9. Kesimpulan"),
        accentLine(),
        body("Sistem POS Stand Kantin \u201CPemadam Kelaparan\u201D telah berhasil dibangun dengan menggunakan tech stack MERN (MongoDB, Express.js/Next.js, React.js, Node.js) yang modern dan terstruktur. Sistem ini menyediakan solusi komprehensif untuk mengelola operasional kantin sekolah, mulai dari manajemen produk, transaksi penjualan, hingga pelaporan dan analisis data penjualan."),
        body("Seluruh fitur wajib telah diimplementasikan dan diuji dengan baik, termasuk autentikasi JWT berbasis role, CRUD produk dengan upload gambar, transaksi penjualan dengan perhitungan otomatis, cetak struk, dashboard statistik dengan grafik, serta laporan stok dan penjualan dengan kemampuan search, filter, dan export PDF. Selain itu, delapan fitur bonus juga telah berhasil diimplementasikan, yaitu export PDF, grafik penjualan, upload gambar, dark mode, responsive mobile, cetak struk otomatis, search dan filter data, serta dashboard statistik."),
        body("Dengan arsitektur yang modular dan menggunakan best practices seperti async/await, error handling yang komprehensif, serta component-based UI, sistem ini siap untuk dikembangkan lebih lanjut dan di-deploy ke production environment menggunakan platform cloud seperti Vercel dengan database MongoDB Atlas."),

        spacer(400),
      ],
    },
  ],
});

// ── Generate ──
const OUTPUT = "/home/z/my-project/download/Presentasi-POS-Pemadam-Kelaparan.docx";
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUTPUT, buf);
  console.log("Document generated:", OUTPUT);
});
