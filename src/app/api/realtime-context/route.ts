import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface RealtimeContextResponse {
  temperatureC: number;
  precipitationMm: number;
  weatherCode: number;
  weatherLabel: string;
  isRaining: boolean;
  isHot: boolean;
  isDay: boolean;
  crowdLevel: "lengang" | "sedang" | "padat";
  crowdLabel: string;
  preferShadedRoute: boolean;
  openRampRiskNote: string | null;
  lightingNote: string | null;
  advisoryTitle: string;
  advisoryDetail: string;
  updatedAtWib: string;
  source: "open-meteo-live" | "fallback-wib";
}

function describeWmoCode(code: number): { label: string; wet: boolean } {
  if (code === 0) return { label: "Cerah", wet: false };
  if (code <= 3) return { label: "Cerah berawan", wet: false };
  if (code === 45 || code === 48) return { label: "Berkabut", wet: false };
  if (code >= 51 && code <= 57) return { label: "Gerimis", wet: true };
  if (code >= 61 && code <= 67) return { label: "Hujan", wet: true };
  if (code >= 80 && code <= 82) return { label: "Hujan lokal", wet: true };
  if (code >= 95) return { label: "Hujan petir", wet: true };
  return { label: "Berawan", wet: false };
}

function getJakartaTimeInfo(): {
  hour: number;
  isWeekend: boolean;
  formattedWib: string;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  }).formatToParts(now);

  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
  const minStr = parts.find((p) => p.type === "minute")?.value ?? "00";
  const weekday = (
    parts.find((p) => p.type === "weekday")?.value ?? ""
  ).toLowerCase();

  const hour = Number.parseInt(hourStr, 10) || 0;
  const isWeekend = weekday.includes("sab") || weekday.includes("min");

  return {
    hour,
    isWeekend,
    formattedWib: `${hourStr}.${minStr} WIB`,
  };
}

function computeCrowd(
  hour: number,
  isWeekend: boolean
): { level: "lengang" | "sedang" | "padat"; label: string } {
  if (!isWeekend && ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19))) {
    return {
      level: "padat",
      label: "Padat (jam komuter MRT & Transjakarta)",
    };
  }
  if (isWeekend && hour >= 16 && hour <= 20) {
    return {
      level: "padat",
      label: "Ramai pengunjung Taman Literasi",
    };
  }
  if (hour >= 10 && hour <= 21) {
    return {
      level: "sedang",
      label: "Kepadatan normal",
    };
  }
  return {
    level: "lengang",
    label: "Lengang",
  };
}

export async function GET() {
  const { hour, isWeekend, formattedWib } = getJakartaTimeInfo();
  const crowd = computeCrowd(hour, isWeekend);

  let temperatureC = 28;
  let precipitationMm = 0;
  let weatherCode = 2;
  let isDay = hour >= 6 && hour < 18;
  let source: RealtimeContextResponse["source"] = "fallback-wib";

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=-6.2435&longitude=106.8007&current=temperature_2m,precipitation,rain,weather_code,is_day&timezone=Asia%2FJakarta";

    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const cur = json?.current;
      if (cur) {
        temperatureC =
          typeof cur.temperature_2m === "number"
            ? Math.round(cur.temperature_2m * 10) / 10
            : temperatureC;
        precipitationMm =
          typeof cur.precipitation === "number"
            ? cur.precipitation
            : typeof cur.rain === "number"
            ? cur.rain
            : 0;
        weatherCode =
          typeof cur.weather_code === "number" ? cur.weather_code : weatherCode;
        isDay = cur.is_day === 1;
        source = "open-meteo-live";
      }
    }
  } catch {
    // Fallback gracefully to Jakarta time heuristics
  }

  const wmo = describeWmoCode(weatherCode);
  const isRaining = wmo.wet || precipitationMm > 0;
  const isHot = isDay && temperatureC >= 32;
  const preferShadedRoute = isRaining || isHot;

  const openRampRiskNote = isRaining
    ? `Cuaca ${wmo.label.toLowerCase()} di Blok M (${precipitationMm} mm): Ramp Pelataran Timur terbuka & berisiko licin bagi kursi roda/tongkat.`
    : isHot
    ? `Suhu terik ${temperatureC}°C di Blok M: Rute B terbuka tanpa atap peneduh, utamakan selasar teduh Rute A.`
    : null;

  const lightingNote = !isDay
    ? "Kondisi malam hari: utamakan Selasar Plaza Barat (Rute A) yang memiliki pencahayaan penuh sepanjang koridor."
    : null;

  let advisoryTitle = "Kondisi lingkungan kondusif";
  let advisoryDetail =
    "Cuaca bersahabat di Koridor Blok M. Tetap perhatikan status fasilitas terkini pada masing-masing titik.";

  if (isRaining) {
    advisoryTitle = `Peringatan cuaca real-time: ${wmo.label} (${temperatureC}°C)`;
    advisoryDetail =
      "Rute A (Via Plaza Barat) otomatis diprioritaskan karena memiliki selasar beratap dan lift tertutup sehingga lebih aman dari permukaan ramp licin.";
  } else if (isHot) {
    advisoryTitle = `Cuaca terik di Blok M (${temperatureC}°C)`;
    advisoryDetail =
      "Disarankan memilih Rute A (Selasar Plaza Barat) yang teduh bagi lansia, ibu hamil, dan pengguna yang mudah lelah.";
  } else if (crowd.level === "padat") {
    advisoryTitle = "Jam padat pergerakan transit Blok M";
    advisoryDetail =
      "Arus pejalan kaki sedang tinggi. Pengguna kursi roda dan sensitivitas sensorik disarankan memanfaatkan Lift Plaza Barat atau Kartu Komunikasi petugas.";
  } else if (!isDay) {
    advisoryTitle = `Pemantauan malam hari (${temperatureC}°C · ${wmo.label})`;
    advisoryDetail =
      "Koridor dalam kondisi lengang. Utamakan jalur dengan penerangan terang dan dekat pos petugas jaga di Pintu Barat.";
  }

  const payload: RealtimeContextResponse = {
    temperatureC,
    precipitationMm,
    weatherCode,
    weatherLabel: wmo.label,
    isRaining,
    isHot,
    isDay,
    crowdLevel: crowd.level,
    crowdLabel: crowd.label,
    preferShadedRoute,
    openRampRiskNote,
    lightingNote,
    advisoryTitle,
    advisoryDetail,
    updatedAtWib: formattedWib,
    source,
  };

  return NextResponse.json(payload);
}
