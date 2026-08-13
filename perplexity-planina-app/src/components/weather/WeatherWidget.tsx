import { useEffect, useState, useCallback } from "react";
import {
  Sun, CloudSun, Cloud, CloudFog, CloudRain, CloudSnow,
  CloudLightning, Wind, Droplets, RefreshCw, TriangleAlert,
  ExternalLink, Mountain, ShieldCheck, Thermometer
} from "lucide-react";
import { fetchWeatherForecast, type WeatherForecastResult, type ForecastDay } from "../../services/weatherService";

interface WeatherWidgetProps {
  region: string;
  routeName?: string;
  forecastLink?: string;
}

export function WeatherWidget({ region, routeName, forecastLink }: WeatherWidgetProps) {
  const [data, setData] = useState<WeatherForecastResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWeatherForecast(region, routeName);
      setData(res);
    } catch (e: any) {
      setError(e?.message || "Грешка при зареждане на прогнозата.");
    } finally {
      setLoading(false);
    }
  }, [region, routeName]);

  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  const renderConditionIcon = (category: ForecastDay["conditionCategory"]) => {
    switch (category) {
      case "clear":
        return <Sun size={28} className="text-amber-500 animate-spin-slow" />;
      case "cloudy":
        return <CloudSun size={28} className="text-amber-400" />;
      case "fog":
        return <CloudFog size={28} className="text-stone-400" />;
      case "rain":
        return <CloudRain size={28} className="text-sky-500" />;
      case "snow":
        return <CloudSnow size={28} className="text-indigo-400" />;
      case "thunderstorm":
        return <CloudLightning size={28} className="text-rose-500 animate-pulse" />;
      default:
        return <Cloud size={28} className="text-stone-400" />;
    }
  };

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs mb-6">
      {/* Widget Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
            <CloudSun size={15} /> 3-Дневна Планинска Прогноза
          </div>
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2 mt-0.5">
            {data?.locationName || region}
            {data?.elevationM && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 flex items-center gap-1">
                <Mountain size={12} /> ~{data.elevationM} м н.в.
              </span>
            )}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {forecastLink && (
            <a
              href={forecastLink}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors flex items-center gap-1"
            >
              Windy Карта <ExternalLink size={12} />
            </a>
          )}
          <button
            onClick={loadForecast}
            disabled={loading}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            title="Обнови прогнозата"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-emerald-600" : ""} />
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-stone-100 rounded-xl p-4 h-36 flex flex-col justify-between" />
          ))}
        </div>
      )}

      {/* Error View */}
      {error && !loading && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 p-3.5 rounded-xl text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadForecast} className="font-bold underline ml-2">Опитай пак</button>
        </div>
      )}

      {/* Forecast Grid */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {data.days.map((day) => {
            const isDanger = day.safetyLevel === "danger";
            const isCaution = day.safetyLevel === "caution";

            return (
              <div
                key={day.dateIso}
                className={`rounded-xl p-3.5 border transition-all flex flex-col justify-between ${
                  isDanger
                    ? "bg-rose-50/60 border-rose-200 text-rose-950"
                    : isCaution
                    ? "bg-amber-50/50 border-amber-200 text-amber-950"
                    : "bg-stone-50/80 border-stone-200 text-stone-800 hover:bg-white hover:shadow-xs"
                }`}
              >
                {/* Day title & weather icon */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider text-stone-500">
                        {day.dayName}
                      </div>
                      <div className="text-[11px] text-stone-400 font-medium">{day.formattedDate}</div>
                    </div>
                    <div>{renderConditionIcon(day.conditionCategory)}</div>
                  </div>

                  <div className="text-xs font-bold text-stone-800 mb-3 line-clamp-1">
                    {day.description}
                  </div>

                  {/* Temp stats */}
                  <div className="flex items-baseline justify-between mb-3 bg-white/70 backdrop-blur-xs p-2 rounded-lg border border-stone-200/60 text-xs">
                    <span className="text-stone-500 text-[11px]">Температура:</span>
                    <div className="font-extrabold text-stone-900 flex items-center gap-1">
                      <Thermometer size={13} className="text-amber-600" />
                      <span className="text-amber-700">+{day.tempMax}°</span>
                      <span className="text-stone-400 font-normal">/</span>
                      <span className="text-sky-700">{day.tempMin >= 0 ? `+${day.tempMin}` : day.tempMin}°C</span>
                    </div>
                  </div>

                  {/* Wind & Rain stats */}
                  <div className="space-y-1.5 text-xs text-stone-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[11px] text-stone-500">
                        <Wind size={12} className="text-stone-400" /> Вятър:
                      </span>
                      <span className="font-semibold text-stone-800">
                        {day.windSpeedKmH} км/ч <span className="text-stone-400 text-[10px]">(пориви {day.windGustsKmH})</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[11px] text-stone-500">
                        <Droplets size={12} className="text-sky-500" /> Валежи:
                      </span>
                      <span className="font-semibold text-stone-800">
                        {day.precipitationProb}% <span className="text-stone-400 text-[10px]">({day.precipitationMm} мм)</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Safety Pill */}
                {day.safetyWarning ? (
                  <div
                    className={`mt-3 pt-2 border-t text-[11px] font-bold flex items-center gap-1.5 ${
                      isDanger ? "border-rose-200 text-rose-700" : "border-amber-200 text-amber-800"
                    }`}
                  >
                    <TriangleAlert size={14} className="shrink-0" />
                    <span>{day.safetyWarning}</span>
                  </div>
                ) : (
                  <div className="mt-3 pt-2 border-t border-emerald-100 text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <ShieldCheck size={13} /> Подходящо за преход
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer attribution */}
      <div className="mt-3 text-[10px] text-stone-400 flex items-center justify-between">
        <span>Прогнозата е базирана на метеорологичен модел за планински височини (Open-Meteo API)</span>
        {data?.updatedAt && <span>Обновено в {data.updatedAt} ч.</span>}
      </div>
    </div>
  );
}
