/* =========================================================================
   Weather Service — 3-Day Mountain Forecast API for Planina
   Supports Open-Meteo (Free, no API key required) & optional OpenWeather API
   ========================================================================= */

export interface ForecastDay {
  dateIso: string;
  dayName: string;
  formattedDate: string;
  isToday: boolean;
  weatherCode: number;
  description: string;
  conditionCategory: "clear" | "cloudy" | "fog" | "rain" | "snow" | "thunderstorm";
  tempMax: number;
  tempMin: number;
  apparentMax: number;
  precipitationMm: number;
  precipitationProb: number;
  windSpeedKmH: number;
  windGustsKmH: number;
  safetyLevel: "good" | "caution" | "danger";
  safetyWarning?: string;
}

export interface WeatherForecastResult {
  locationName: string;
  elevationM: number;
  lat: number;
  lon: number;
  days: ForecastDay[];
  updatedAt: string;
}

// Region & Peak Coordinates Mapping in Bulgarian Mountains
export function getCoordinatesForRegion(regionName: string, routeName = ""): { lat: number; lon: number; elevationM: number; locationName: string } {
  const normName = (regionName + " " + routeName).toLowerCase();

  // Specific high peaks / landmarks override
  if (normName.includes("мусала")) return { lat: 42.179, lon: 23.585, elevationM: 2925, locationName: "вр. Мусала (Рила)" };
  if (normName.includes("мальовица")) return { lat: 42.175, lon: 23.363, elevationM: 2729, locationName: "вр. Мальовица (Рила)" };
  if (normName.includes("езера") || normName.includes("рилски езера")) return { lat: 42.205, lon: 23.315, elevationM: 2250, locationName: "7-те Рилски Езера" };
  if (normName.includes("вихрен")) return { lat: 41.767, lon: 23.398, elevationM: 2914, locationName: "вр. Вихрен (Пирин)" };
  if (normName.includes("ботев")) return { lat: 42.718, lon: 24.916, elevationM: 2376, locationName: "вр. Ботев (Стара планина)" };
  if (normName.includes("черни връх") || normName.includes("витоша")) return { lat: 42.564, lon: 23.278, elevationM: 2290, locationName: "Черни връх (Витоша)" };
  if (normName.includes("ком")) return { lat: 43.176, lon: 23.088, elevationM: 2016, locationName: "вр. Ком (Берковица)" };
  if (normName.includes("триград") || normName.includes("дяволско")) return { lat: 41.600, lon: 24.380, elevationM: 1200, locationName: "Триградско ждрело (Родопи)" };

  // Regional Fallbacks
  if (normName.includes("рила")) {
    return { lat: 42.18, lon: 23.35, elevationM: 2100, locationName: "Рила (Централен район)" };
  }
  if (normName.includes("пирин")) {
    return { lat: 41.76, lon: 23.41, elevationM: 1950, locationName: "Пирин (Северен район)" };
  }
  if (normName.includes("стара планина") || normName.includes("балкан")) {
    return { lat: 42.72, lon: 24.91, elevationM: 1800, locationName: "Стара планина (Централен Балкан)" };
  }
  if (normName.includes("родопи")) {
    return { lat: 41.65, lon: 24.70, elevationM: 1500, locationName: "Родопи (Перелик / Пампорово)" };
  }
  if (normName.includes("осогово") || normName.includes("средна гора")) {
    return { lat: 42.17, lon: 22.62, elevationM: 1600, locationName: "Осоговска планина / Средна гора" };
  }

  // Default Central Bulgaria
  return { lat: 42.69, lon: 23.32, elevationM: 1200, locationName: regionName || "Български планини" };
}

// Map WMO Weather Codes to Bulgarian Description and Categories
function parseWmoWeatherCode(code: number): {
  description: string;
  category: ForecastDay["conditionCategory"];
} {
  switch (code) {
    case 0:
      return { description: "Ясно и слънчево", category: "clear" };
    case 1:
      return { description: "Предимно слънчево", category: "clear" };
    case 2:
      return { description: "Частична облачност", category: "cloudy" };
    case 3:
      return { description: "Значителна облачност", category: "cloudy" };
    case 45:
    case 48:
      return { description: "Планинска мъгла", category: "fog" };
    case 51:
    case 53:
    case 55:
      return { description: "Слаб ситен дъжд", category: "rain" };
    case 61:
      return { description: "Слаб дъжд", category: "rain" };
    case 63:
      return { description: "Умерен дъжд", category: "rain" };
    case 65:
      return { description: "Силен планински дъжд", category: "rain" };
    case 71:
    case 73:
      return { description: "Снеговалеж", category: "snow" };
    case 75:
    case 77:
      return { description: "Силен снеговалеж / Виелица", category: "snow" };
    case 80:
    case 81:
    case 82:
      return { description: "Краткотрайни пороен дъжд", category: "rain" };
    case 85:
    case 86:
      return { description: "Снежни превалявания", category: "snow" };
    case 95:
      return { description: "Гръмотевична буря", category: "thunderstorm" };
    case 96:
    case 99:
      return { description: "Буря с градушка и силен вятър", category: "thunderstorm" };
    default:
      return { description: "Променливо време", category: "cloudy" };
  }
}

const BG_DAYS = ["Неделя", "Понеделник", "Вторник", "Сряда", "Четвъртък", "Петък", "Събота"];

// Fetch 3-day forecast from Open-Meteo
export async function fetchWeatherForecast(regionName: string, routeName = ""): Promise<WeatherForecastResult> {
  const loc = getCoordinatesForRegion(regionName, routeName);

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max&timezone=Europe%2FSofia`;

  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Грешка при зареждане на прогнозата (${resp.status})`);
  }

  const data = await resp.json();
  const daily = data.daily;

  const days: ForecastDay[] = [];
  const todayIso = new Date().toISOString().split("T")[0];

  for (let i = 0; i < Math.min(3, daily.time.length); i++) {
    const dateStr = daily.time[i];
    const d = new Date(dateStr);
    const dayName = BG_DAYS[d.getDay()];
    const formattedDate = `${d.getDate()} ${d.toLocaleDateString("bg-BG", { month: "short" })}`;

    const code = daily.weather_code[i] ?? 0;
    const { description, category } = parseWmoWeatherCode(code);

    const tempMax = Math.round(daily.temperature_2m_max[i] ?? 0);
    const tempMin = Math.round(daily.temperature_2m_min[i] ?? 0);
    const apparentMax = Math.round(daily.apparent_temperature_max[i] ?? tempMax);
    const precipMm = Math.round((daily.precipitation_sum[i] ?? 0) * 10) / 10;
    const precipProb = Math.round(daily.precipitation_probability_max[i] ?? 0);
    const windKmH = Math.round(daily.wind_speed_10m_max[i] ?? 0);
    const gustsKmH = Math.round(daily.wind_gusts_10m_max[i] ?? 0);

    // Evaluate Mountain Safety
    let safetyLevel: ForecastDay["safetyLevel"] = "good";
    let safetyWarning: string | undefined = undefined;

    if (category === "thunderstorm") {
      safetyLevel = "danger";
      safetyWarning = "Опасност от гръмотевичен удар по билата!";
    } else if (gustsKmH >= 55) {
      safetyLevel = "danger";
      safetyWarning = `Ураганен вятър (пориви до ${gustsKmH} км/ч)!`;
    } else if (gustsKmH >= 40 || precipProb >= 70 || category === "fog") {
      safetyLevel = "caution";
      if (gustsKmH >= 40) safetyWarning = `Силен вятър (${gustsKmH} км/ч)`;
      else if (precipProb >= 70) safetyWarning = `Висока вероятност за валежи (${precipProb}%)`;
      else if (category === "fog") safetyWarning = "Ниска видимост поради мъгла";
    }

    days.push({
      dateIso: dateStr,
      dayName: i === 0 ? "Днес" : i === 1 ? "Утре" : dayName,
      formattedDate,
      isToday: dateStr === todayIso || i === 0,
      weatherCode: code,
      description,
      conditionCategory: category,
      tempMax,
      tempMin,
      apparentMax,
      precipitationMm: precipMm,
      precipitationProb: precipProb,
      windSpeedKmH: windKmH,
      windGustsKmH: gustsKmH,
      safetyLevel,
      safetyWarning,
    });
  }

  return {
    locationName: loc.locationName,
    elevationM: loc.elevationM,
    lat: loc.lat,
    lon: loc.lon,
    days,
    updatedAt: new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" }),
  };
}
