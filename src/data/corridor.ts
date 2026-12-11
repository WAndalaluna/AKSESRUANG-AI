export type LocationId = "terminal-blok-m" | "taman-literasi";

export type AccessNeedId =
  | "bebas-tangga"
  | "jalur-pemandu"
  | "titik-bantuan"
  | "penanda-visual"
  | "jalur-teduh";

export type InclusiveProfileId =
  | "kursi-roda"
  | "tunanetra"
  | "teman-tuli"
  | "lansia-rentan"
  | "kustom";

export type NodeStatus = "bisa-dilalui" | "ada-hambatan" | "tidak-dapat-dilalui";

export type ReportStatus = "menunggu" | "disetujui" | "ditolak" | "selesai";

export interface CorridorNode {
  id: string;
  name: string;
  shortName: string;
  role: "origin" | "destination" | "facility" | "segment" | "gate";
  routeIds: ("rute-a" | "rute-b")[];
  status: NodeStatus;
  description: string;
  conditionNote: string;
  features: AccessNeedId[];
  /** Real-world coordinates (WGS84) sourced from OpenStreetMap */
  lat: number;
  lng: number;
  ariaLabel: string;
}

export interface RouteDefinition {
  id: "rute-a" | "rute-b";
  code: "A" | "B";
  name: string;
  viaLabel: string;
  distanceMeters: number;
  durationMinutes: number;
  slopeInfo: string;
  color: string;
  dashed: boolean;
  /** Walking path geometry [lat, lng] from OSRM foot routing on OpenStreetMap data */
  path: [number, number][];
  nodeOrder: string[];
  features: AccessNeedId[];
  summary: string;
  /** One-line note shown on the compact route card */
  shortNote: string;
  /** Plain-language steps for cognitive / simple-reading mode */
  simpleSteps: string[];
}

export interface AccessibilityReport {
  id: string;
  nodeId: string;
  nodeName: string;
  category: "lift-rusak" | "jalur-terhalang" | "permukaan-licin" | "penerangan" | "petugas";
  categoryLabel: string;
  severity: NodeStatus;
  description: string;
  reporterName: string;
  createdAt: string;
  status: ReportStatus;
  moderatorNote?: string;
  photoDataUrl?: string;
  aiAnalysis?: {
    summary: string;
    confidence: "tinggi" | "sedang" | "rendah";
  };
}

export interface CommunicationCard {
  id: string;
  title: string;
  audience: string;
  message: string;
}

export const LOCATIONS: { id: LocationId; label: string; fullLabel: string }[] = [
  {
    id: "terminal-blok-m",
    label: "Terminal Blok M",
    fullLabel: "Terminal Blok M (Area Transit Terpadu)",
  },
  {
    id: "taman-literasi",
    label: "Taman Literasi",
    fullLabel: "Taman Literasi Martha Christina Tiahahu",
  },
];

export interface InclusiveProfile {
  id: InclusiveProfileId;
  label: string;
  shortLabel: string;
  needs: AccessNeedId[];
  guidance: string;
  recommendedCommCardId?: string;
}

export const INCLUSIVE_PROFILES: InclusiveProfile[] = [
  {
    id: "kursi-roda",
    label: "Kursi Roda & Stroller",
    shortLabel: "Kursi Roda",
    needs: ["bebas-tangga", "titik-bantuan", "jalur-teduh"],
    guidance:
      "Mengutamakan lift aktif, kemiringan landai (1:14), dan selasar lebar tanpa anak tangga.",
    recommendedCommCardId: "kursi-roda",
  },
  {
    id: "tunanetra",
    label: "Teman Netra & Low Vision",
    shortLabel: "Teman Netra",
    needs: ["jalur-pemandu", "titik-bantuan"],
    guidance:
      "Memprioritaskan ubin pemandu (guiding block) utuh tanpa hambatan konstruksi serta panduan suara.",
    recommendedCommCardId: "tunanetra",
  },
  {
    id: "teman-tuli",
    label: "Teman Tuli",
    shortLabel: "Teman Tuli",
    needs: ["penanda-visual", "titik-bantuan"],
    guidance:
      "Memprioritaskan papan petunjuk visual jelas, lampu penyeberangan hitung mundur, dan kartu komunikasi tulis dua arah.",
    recommendedCommCardId: "teman-tuli",
  },
  {
    id: "lansia-rentan",
    label: "Lansia, Ibu Hamil & Mudah Lelah",
    shortLabel: "Lansia & Rentan",
    needs: ["bebas-tangga", "jalur-teduh", "titik-bantuan"],
    guidance:
      "Memprioritaskan jalur beratap teduh, minim tanjakan curam, dan dekat titik istirahat/petugas.",
    recommendedCommCardId: "lansia-istirahat",
  },
  {
    id: "kustom",
    label: "Atur Sendiri",
    shortLabel: "Kustom",
    needs: ["bebas-tangga"],
    guidance: "Pilih kombinasi kebutuhan aksesibilitas sesuai kondisi Anda.",
  },
];

export const ACCESS_NEEDS: {
  id: AccessNeedId;
  label: string;
  description: string;
}[] = [
  {
    id: "bebas-tangga",
    label: "Bebas tangga",
    description: "Mengutamakan lift, ramp landai, dan selasar tanpa anak tangga.",
  },
  {
    id: "jalur-pemandu",
    label: "Jalur pemandu",
    description: "Memprioritaskan segmen dengan ubin pemandu (guiding block) utuh.",
  },
  {
    id: "titik-bantuan",
    label: "Titik bantuan",
    description: "Menampilkan ketersediaan pos petugas atau titik panggil bantuan.",
  },
  {
    id: "penanda-visual",
    label: "Penanda visual jelas",
    description: "Papan arah kontras tinggi, indikator lantai lift visual, & lampu penyeberangan.",
  },
  {
    id: "jalur-teduh",
    label: "Jalur teduh & istirahat",
    description: "Selasar beratap dan area berhenti aman bagi lansia, ibu hamil, atau mudah lelah.",
  },
];

export const INITIAL_NODES: CorridorNode[] = [
  {
    id: "terminal-blok-m",
    name: "Terminal Blok M",
    shortName: "Terminal Blok M",
    role: "origin",
    routeIds: ["rute-a", "rute-b"],
    status: "bisa-dilalui",
    description: "Simpul transit utama bus Transjakarta & akses MRT Blok M BCA.",
    conditionNote: "Area tunggu datar, tersedia petugas jaga di pintu barat dan timur.",
    features: ["bebas-tangga", "jalur-pemandu", "titik-bantuan", "penanda-visual", "jalur-teduh"],
    lat: -6.243652,
    lng: 106.802565,
    ariaLabel: "Titik awal. Terminal Blok M, lihat ruas terminal",
  },
  {
    id: "lift-plaza-barat",
    name: "Lift Plaza Barat",
    shortName: "Lift Plaza Barat",
    role: "facility",
    routeIds: ["rute-a"],
    status: "bisa-dilalui",
    description: "Lift penghubung antara area terminal dan selasar Plaza Barat.",
    conditionNote: "Beroperasi normal. Tombol braille, layar indikator lantai visual, dan suara aktif.",
    features: ["bebas-tangga", "jalur-pemandu", "titik-bantuan", "penanda-visual", "jalur-teduh"],
    lat: -6.2428,
    lng: 106.800793,
    ariaLabel: "Lihat kondisi Lift Plaza Barat",
  },
  {
    id: "selasar-plaza-barat",
    name: "Selasar Plaza Barat",
    shortName: "Selasar Plaza Barat",
    role: "segment",
    routeIds: ["rute-a"],
    status: "bisa-dilalui",
    description: "Jalur pedestrian beratap dengan lebar ±3,2 meter dan ubin pemandu.",
    conditionNote: "Permukaan rata, kering, beratap teduh, bebas pedagang atau penghalang sementara.",
    features: ["bebas-tangga", "jalur-pemandu", "penanda-visual", "jalur-teduh"],
    lat: -6.24237,
    lng: 106.79985,
    ariaLabel: "Selasar Plaza Barat",
  },
  {
    id: "pintu-barat",
    name: "Pintu Barat Taman Literasi",
    shortName: "Pintu Barat",
    role: "gate",
    routeIds: ["rute-a"],
    status: "bisa-dilalui",
    description: "Akses masuk sisi barat Taman Literasi dengan bidang miring landai.",
    conditionNote: "Pos keamanan taman berjarak 10 meter dari pintu masuk; papan arah kontras jelas.",
    features: ["bebas-tangga", "jalur-pemandu", "titik-bantuan", "penanda-visual"],
    lat: -6.242396,
    lng: 106.798825,
    ariaLabel: "Pintu Barat Taman Literasi",
  },
  {
    id: "ramp-pelataran-timur",
    name: "Ramp Pelataran Timur",
    shortName: "Ramp Pelataran Timur",
    role: "facility",
    routeIds: ["rute-b"],
    status: "ada-hambatan",
    description: "Jalur ramp terbuka menuju penyeberangan sisi timur Blok M.",
    conditionNote: "Perbaikan sebagian ubin pemandu di sisi selatan; jalur tetap bisa dilewati dengan pendampingan.",
    features: ["bebas-tangga"],
    lat: -6.24324,
    lng: 106.800437,
    ariaLabel: "Lihat kondisi Ramp Pelataran Timur",
  },
  {
    id: "penyeberangan-timur",
    name: "Penyeberangan Timur",
    shortName: "Penyeberangan Timur",
    role: "segment",
    routeIds: ["rute-b"],
    status: "bisa-dilalui",
    description: "Zebra cross dengan lampu penyeberangan (pelican crossing) dan ramp trotoar.",
    conditionNote: "Lampu penyeberangan aktif; layar hitung mundur visual dan suara penanda nyala.",
    features: ["bebas-tangga", "titik-bantuan", "penanda-visual"],
    lat: -6.243096,
    lng: 106.7994,
    ariaLabel: "Penyeberangan Timur",
  },
  {
    id: "pintu-timur",
    name: "Pintu Timur Taman Literasi",
    shortName: "Pintu Timur",
    role: "gate",
    routeIds: ["rute-b"],
    status: "bisa-dilalui",
    description: "Akses masuk sisi timur berdekatan dengan area amfiteater taman.",
    conditionNote: "Akses datar, cukup ramai pada sore hari.",
    features: ["bebas-tangga", "titik-bantuan"],
    lat: -6.2428,
    lng: 106.799,
    ariaLabel: "Pintu Timur Taman Literasi",
  },
  {
    id: "taman-literasi",
    name: "Taman Literasi Martha Christina Tiahahu",
    shortName: "Taman Literasi",
    role: "destination",
    routeIds: ["rute-a", "rute-b"],
    status: "bisa-dilalui",
    description: "Ruang publik terpadu dengan perpustakaan, lift taman, dan toilet aksesibel.",
    conditionNote: "Fasilitas ramah disabilitas (toilet aksesibel, bangku teduh, lift taman) tersedia.",
    features: ["bebas-tangga", "jalur-pemandu", "titik-bantuan", "penanda-visual", "jalur-teduh"],
    lat: -6.2435015,
    lng: 106.798874,
    ariaLabel: "Tujuan. Taman Literasi Martha Christina Tiahahu, lihat pintu taman",
  },
];

/** Map center & bounds for the Blok M corridor */
export const MAP_CENTER: [number, number] = [-6.24305, 106.80072];
export const MAP_BOUNDS: [[number, number], [number, number]] = [
  [-6.2442, 106.7982],
  [-6.2420, 106.8031],
];

// Walking geometries generated from OpenStreetMap via OSRM foot profile
// (routing.openstreetmap.de). © OpenStreetMap contributors, ODbL.
const SHARED_START: [number, number][] = [
  [-6.243652, 106.802565], [-6.243734, 106.80253], [-6.243761, 106.802513],
  [-6.243832, 106.80244], [-6.243853, 106.802443], [-6.243865, 106.802461],
  [-6.243864, 106.80248], [-6.243823, 106.802501], [-6.243795, 106.802527],
  [-6.243754, 106.802584], [-6.243659, 106.80272], [-6.243607, 106.802809],
  [-6.243593, 106.802843], [-6.243505, 106.802782], [-6.243473, 106.80276],
  [-6.243426, 106.802719], [-6.243391, 106.802692], [-6.243375, 106.802679],
  [-6.243367, 106.802671], [-6.243333, 106.802642], [-6.243291, 106.802578],
  [-6.243275, 106.802547], [-6.243263, 106.802523], [-6.243248, 106.802492],
  [-6.243241, 106.802465], [-6.243229, 106.802418], [-6.243209, 106.802354],
  [-6.243191, 106.802309], [-6.243174, 106.802267], [-6.243195, 106.802225],
  [-6.243198, 106.802167], [-6.243204, 106.802028], [-6.243195, 106.801687],
  [-6.243195, 106.801616], [-6.243194, 106.801562], [-6.243197, 106.801184],
  [-6.243191, 106.800877], [-6.243191, 106.800829], [-6.243191, 106.80078],
];

const SHARED_END: [number, number][] = [
  [-6.242484, 106.798753], [-6.242514, 106.798697], [-6.242533, 106.798663],
  [-6.242557, 106.79862], [-6.242574, 106.798611], [-6.242624, 106.798634],
  [-6.242672, 106.798649], [-6.24273, 106.798657], [-6.243122, 106.798668],
  [-6.243128, 106.798733], [-6.243155, 106.798792], [-6.243199, 106.798839],
  [-6.243256, 106.79887], [-6.24332, 106.79888], [-6.243383, 106.798869],
  [-6.24344, 106.798838], [-6.243452, 106.798825],
];

export const ROUTE_A_PATH: [number, number][] = [
  ...SHARED_START,
  [-6.243122, 106.800782], [-6.242992, 106.800787], [-6.2428, 106.800793],
  [-6.242732, 106.800795], [-6.24254, 106.800797], [-6.242485, 106.800786],
  [-6.242451, 106.80077], [-6.242411, 106.800742], [-6.242388, 106.800717],
  [-6.242372, 106.800676], [-6.242366, 106.800504], [-6.24237, 106.800215],
  [-6.242369, 106.799612], [-6.242359, 106.799547], [-6.242363, 106.799228],
  [-6.242366, 106.799053], [-6.242378, 106.799021], [-6.242391, 106.798985],
  [-6.242397, 106.798945], [-6.242396, 106.798825], [-6.242395, 106.798767],
  [-6.242405, 106.798742], [-6.242427, 106.798731], [-6.242451, 106.798733],
  ...SHARED_END,
];

export const ROUTE_B_PATH: [number, number][] = [
  ...SHARED_START,
  [-6.243236, 106.800775], [-6.24324, 106.800437], [-6.243236, 106.800002],
  [-6.243236, 106.799949], [-6.243213, 106.799732], [-6.243177, 106.799566],
  [-6.243096, 106.7994], [-6.243001, 106.799236], [-6.242935, 106.799139],
  [-6.2428, 106.799], [-6.242765, 106.798992],
  ...SHARED_END,
];

export const ROUTES: RouteDefinition[] = [
  {
    id: "rute-a",
    code: "A",
    name: "Rute A",
    viaLabel: "Via Plaza Barat",
    distanceMeters: 783,
    durationMinutes: 10,
    slopeInfo: "Landai (1:14)",
    color: "#134E3A",
    dashed: false,
    path: ROUTE_A_PATH,
    nodeOrder: [
      "terminal-blok-m",
      "lift-plaza-barat",
      "selasar-plaza-barat",
      "pintu-barat",
      "taman-literasi",
    ],
    features: [
      "bebas-tangga",
      "jalur-pemandu",
      "titik-bantuan",
      "penanda-visual",
      "jalur-teduh",
    ],
    summary:
      "Jalur teduh melalui Lift Plaza Barat dan selasar barat dengan ubin pemandu menerus.",
    shortNote: "Lift beroperasi di Plaza Barat.",
    simpleSteps: [
      "Dari Terminal Blok M, naik Lift Plaza Barat.",
      "Ikuti Selasar Plaza Barat yang teduh dan rata.",
      "Masuk melalui Pintu Barat Taman Literasi.",
    ],
  },
  {
    id: "rute-b",
    code: "B",
    name: "Rute B",
    viaLabel: "Via Pelataran Timur",
    distanceMeters: 722,
    durationMinutes: 11,
    slopeInfo: "Sedang (1:10)",
    color: "#5B46C6",
    dashed: true,
    path: ROUTE_B_PATH,
    nodeOrder: [
      "terminal-blok-m",
      "ramp-pelataran-timur",
      "penyeberangan-timur",
      "pintu-timur",
      "taman-literasi",
    ],
    features: ["bebas-tangga", "titik-bantuan", "penanda-visual"],
    summary:
      "Jalur lebih pendek lewat Pelataran Timur dan pelican crossing, namun terdapat pekerjaan ubin.",
    shortNote: "Ramp cukup panjang. Ada bordes datar untuk beristirahat.",
    simpleSteps: [
      "Dari Terminal Blok M, lewati Ramp Pelataran Timur (hati-hati perbaikan ubin).",
      "Seberangi jalan di Penyeberangan Timur dengan tombol lampu.",
      "Masuk melalui Pintu Timur Taman Literasi.",
    ],
  },
];

export const INITIAL_REPORTS: AccessibilityReport[] = [
  {
    id: "lap-001",
    nodeId: "ramp-pelataran-timur",
    nodeName: "Ramp Pelataran Timur",
    category: "jalur-terhalang",
    categoryLabel: "Perbaikan / jalur menyempit",
    severity: "ada-hambatan",
    description:
      "Sebagian ubin pemandu di sisi selatan ramp sedang diperbaiki dan dipasang pembatas kerucut oranye.",
    reporterName: "Rina K.",
    createdAt: "10 menit lalu",
    status: "disetujui",
    moderatorNote: "Terverifikasi petugas koridor; lebar jalur tersisa ±1,4 m.",
  },
  {
    id: "lap-002",
    nodeId: "lift-plaza-barat",
    nodeName: "Lift Plaza Barat",
    category: "lift-rusak",
    categoryLabel: "Status lift / fasilitas",
    severity: "bisa-dilalui",
    description:
      "Lift berfungsi normal, antrean lancar, tombol audio lantai terdengar jelas.",
    reporterName: "Dimas P.",
    createdAt: "32 menit lalu",
    status: "disetujui",
    moderatorNote: "Kondisi baik sesuai pemantauan pagi.",
  },
  {
    id: "lap-003",
    nodeId: "penyeberangan-timur",
    nodeName: "Penyeberangan Timur",
    category: "permukaan-licin",
    categoryLabel: "Permukaan licin / genangan",
    severity: "ada-hambatan",
    description:
      "Ada genangan air kecil di bibir ramp trotoar sisi barat setelah penyiraman jalan.",
    reporterName: "Sari W.",
    createdAt: "5 menit lalu",
    status: "menunggu",
  },
  {
    id: "lap-004",
    nodeId: "selasar-plaza-barat",
    nodeName: "Selasar Plaza Barat",
    category: "penerangan",
    categoryLabel: "Penerangan / penanda",
    severity: "bisa-dilalui",
    description:
      "Lampu selasar sudah menyala terang dan papan petunjuk arah ke Taman Literasi terbaca jelas.",
    reporterName: "Budi S.",
    createdAt: "2 menit lalu",
    status: "menunggu",
  },
];

export const COMMUNICATION_CARDS: CommunicationCard[] = [
  {
    id: "kursi-roda",
    title: "Kursi Roda",
    audience: "Untuk ditunjukkan kepada petugas atau warga",
    message:
      "Halo, saya menggunakan kursi roda. Mohon bantu tunjukkan arah ke lift atau ramp bebas tangga terdekat menuju Taman Literasi / Terminal Blok M.",
  },
  {
    id: "tunanetra",
    title: "Teman Netra",
    audience: "Untuk ditunjukkan atau dibacakan kepada petugas",
    message:
      "Halo, saya memiliki keterbatasan penglihatan. Mohon bantu arahkan saya secara lisan ke jalur pemandu (guiding block) yang aman dan bebas hambatan.",
  },
  {
    id: "teman-tuli",
    title: "Teman Tuli",
    audience: "Komunikasi visual & tertulis dua arah",
    message:
      "Halo, saya Tuli. Mohon tunjukkan arah dengan isyarat visual atau ketik balasan singkat Anda pada kolom teks di layar ini.",
  },
  {
    id: "lansia-istirahat",
    title: "Lansia / Mudah Lelah",
    audience: "Untuk meminta jalur teduh atau tempat duduk",
    message:
      "Halo, saya tidak dapat berjalan jauh atau menanjak lama. Mohon tunjukkan jalur paling landai/teduh atau bangku istirahat terdekat.",
  },
  {
    id: "sensorik-tenang",
    title: "Butuh Ruang Tenang",
    audience: "Pendampingan ramah neurodivergen / kecemasan sensorik",
    message:
      "Halo, saya sedang mengalami kelelahan sensorik di keramaian. Mohon beri saya sedikit waktu tenang dan arahkan ke area tunggu yang lebih sepi.",
  },
];

export const INCLUSIVE_FACILITIES: {
  title: string;
  location: string;
  detail: string;
}[] = [
  {
    title: "Lift Braille, Suara & Indikator Visual",
    location: "Plaza Barat (Rute A)",
    detail: "Pintu lebar ≥90 cm, tombol tinggi kursi roda, audio lantai & layar nomor lantai.",
  },
  {
    title: "Toilet Aksesibel & Ruang Laktasi",
    location: "Taman Literasi Lantai Dasar",
    detail: "Dilengkapi pegangan rambat (grab bar), pintu geser ringan, dan wastafel rendah.",
  },
  {
    title: "Pelican Crossing Audio-Visual",
    location: "Penyeberangan Timur (Rute B)",
    detail: "Tombol panggil rendah dengan bunyi penanda serta layar hitung mundur kontras.",
  },
  {
    title: "Pos Bantuan Petugas Transit",
    location: "Terminal Blok M & Pintu Barat Taman",
    detail: "Petugas siap mendampingi pengguna kursi roda, Teman Netra, Teman Tuli, dan lansia.",
  },
];

export function computeRouteStatus(
  route: RouteDefinition,
  nodes: CorridorNode[]
): NodeStatus {
  const routeNodes = route.nodeOrder
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n): n is CorridorNode => Boolean(n));

  if (routeNodes.some((n) => n.status === "tidak-dapat-dilalui")) {
    return "tidak-dapat-dilalui";
  }
  if (routeNodes.some((n) => n.status === "ada-hambatan")) {
    return "ada-hambatan";
  }
  return "bisa-dilalui";
}

export const STATUS_META: Record<
  NodeStatus,
  {
    label: string;
    shortLabel: string;
    symbol: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    cbBgClass: string;
    cbTextClass: string;
    cbBorderClass: string;
    dotColor: string;
    cbDotColor: string;
    description: string;
  }
> = {
  "bisa-dilalui": {
    label: "Bisa dilalui",
    shortLabel: "Bisa dilalui",
    symbol: "✓",
    bgClass: "bg-[#E7F4EC]",
    textClass: "text-[#134E3A]",
    borderClass: "border-[#B8DEC7]",
    cbBgClass: "bg-[#E6F2FA]",
    cbTextClass: "text-[#005A8D]",
    cbBorderClass: "border-[#7FB8DF]",
    dotColor: "#15803D",
    cbDotColor: "#0072B2",
    description:
      "Seluruh segmen dan fasilitas akses pada jalur ini beroperasi normal dan aman dilalui.",
  },
  "ada-hambatan": {
    label: "Ada hambatan",
    shortLabel: "Ada hambatan",
    symbol: "▲",
    bgClass: "bg-[#FEF3C7]",
    textClass: "text-[#92400E]",
    borderClass: "border-[#FCD34D]",
    cbBgClass: "bg-[#FFF4DC]",
    cbTextClass: "text-[#7C4D00]",
    cbBorderClass: "border-[#E69F00]",
    dotColor: "#D97706",
    cbDotColor: "#E69F00",
    description:
      "Terdapat kendala ringan/sementara (misalnya penyempitan jalur atau permukaan licin). Jalur masih bisa dilalui dengan kehati-hatian.",
  },
  "tidak-dapat-dilalui": {
    label: "Tidak dapat dilalui",
    shortLabel: "Tutup sementara",
    symbol: "✕",
    bgClass: "bg-[#FEE2E2]",
    textClass: "text-[#991B1B]",
    borderClass: "border-[#FCA5A5]",
    cbBgClass: "bg-[#FCE8E3]",
    cbTextClass: "text-[#8F1D07]",
    cbBorderClass: "border-[#CC3311]",
    dotColor: "#DC2626",
    cbDotColor: "#CC3311",
    description:
      "Fasilitas utama (seperti lift atau ramp satu-satunya) tidak berfungsi atau jalur ditutup sementara. Gunakan rute alternatif.",
  },
};

