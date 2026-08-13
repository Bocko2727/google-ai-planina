import { useState, useMemo } from "react";
import {
  Clock, Calendar, Users, Coffee, Footprints, Car, AlertTriangle, Bus, TrainFront,
  Copy, Check, Send, Droplets, Utensils, Shield, PhoneCall, ChevronDown, ChevronUp,
  Sparkles, Navigation, MapPin, Ticket, Download, ExternalLink, Compass, Map, Smartphone, Mountain, Timer
} from "lucide-react";
import { BULGARIAN_HUTS } from "../../data/hutsAndSprings";
import { EMERGENCY } from "../../data/constants";
import { BULGARIAN_CITIES, generateDoorToDoorPlan, FullDoorToDoorPlan } from "../../lib/trip-planner/doorToDoorRouter";
import { buildGpxFromRoute } from "../../lib/gpx/builder";

interface SmartItineraryBuilderProps {
  route: any;
  weatherForecast?: any;
}

export function SmartItineraryBuilder({ route, weatherForecast }: SmartItineraryBuilderProps) {
  const [homeCity, setHomeCity] = useState("София");
  const [customCityInput, setCustomCityInput] = useState("");
  const [travelMode, setTravelMode] = useState<"public" | "car">("public");
  const [startTime, setStartTime] = useState("06:30");
  const [pace, setPace] = useState<number>(1.0); // 0.8 = slow, 1.0 = normal, 1.25 = fast
  const [breakMins, setBreakMins] = useState<number>(15);
  const [groupSize, setGroupSize] = useState<number>(2);
  const [copiedSms, setCopiedSms] = useState(false);
  const [copiedPlan, setCopiedPlan] = useState(false);
  const [showWaterCalc, setShowWaterCalc] = useState(true);

  const activeOriginCity = customCityInput.trim() || homeCity;

  // Generate full door-to-door plan dynamically
  const doorPlan = useMemo<FullDoorToDoorPlan>(() => {
    return generateDoorToDoorPlan(activeOriginCity, route, travelMode, startTime, pace, breakMins);
  }, [activeOriginCity, route, travelMode, startTime, pace, breakMins]);

  // Route & Hiking Metrics
  const distanceKm = route.distanceKm || 10;
  const gainM = route.gainM || 500;
  const lossM = route.lossM || gainM || 500;

  const pureWalkingHours = Math.round((((distanceKm / 4.0) + (gainM / 400.0)) / Math.max(0.5, pace)) * 10) / 10;
  const pureWalkingMins = Math.round(pureWalkingHours * 60);
  const ascentEstHours = Math.round(((gainM / 400.0) / Math.max(0.5, pace)) * 10) / 10;
  const descentEstHours = Math.round((((distanceKm / 4.0) / 2) / Math.max(0.5, pace)) * 10) / 10;

  // Handle downloading GPX file directly for GPS trackers & apps
  const handleDownloadGpx = () => {
    try {
      const gpxData = buildGpxFromRoute(route);
      const blob = new Blob([gpxData], { type: "application/gpx+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeName = (route.name || "marshruta").toLowerCase().replace(/[^a-z0-9а-я0-9]+/gi, "_");
      link.download = `${safeName}_planana.gpx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error exporting GPX:", err);
    }
  };

  // Water & Food Calculations
  const isWarm = weatherForecast?.days?.[0]?.tempMax > 20;
  const hikeHours = doorPlan.hikeDurationHours;
  const baseWaterPerPerson = (hikeHours * 0.5) + (gainM > 600 ? 0.5 : 0) + (isWarm ? 0.5 : 0);
  const totalWaterPerson = Math.max(1.5, Math.round(baseWaterPerPerson * 10) / 10);
  const totalGroupWater = Math.round(totalWaterPerson * groupSize * 10) / 10;
  const caloriesPerPerson = Math.round(hikeHours * 380);

  // Find relevant Huts
  const relevantHuts = useMemo(() => {
    const reg = (route.region || "").toLowerCase();
    const name = (route.name || "").toLowerCase();
    return BULGARIAN_HUTS.filter((h) => {
      const hName = h.name.toLowerCase();
      return name.includes(hName) || reg.includes(h.mountain.toLowerCase()) || (route.huts || []).some((rh: any) => rh.name?.toLowerCase().includes(hName));
    }).slice(0, 3);
  }, [route]);

  // Formatted SMS for Family
  const lastStepTime = doorPlan.returnSteps[doorPlan.returnSteps.length - 1]?.arrivalTime || "20:00";
  const smsText = `Здравей! Тръгвам на преход "От Вкъщи до Вкъщи": "${route.name}". Изходен град: ${activeOriginCity}. Очакван край и у дома: ~${lastStepTime} ч. Ако нямам обхват и не се обадя до ${doorPlan.emergencyDeadlineTime} ч., звънете на ПСС (1470 или 0887100237).`;

  const copySmsToClipboard = () => {
    navigator.clipboard.writeText(smsText);
    setCopiedSms(true);
    setTimeout(() => setCopiedSms(false), 2500);
  };

  const copyFullPlanToClipboard = () => {
    const outwardText = doorPlan.outwardSteps.map(s => `  • ${s.departureTime}–${s.arrivalTime} ч. | ${s.title}\n    Подробности: ${s.scheduleDetails}`).join("\n");
    const returnText = doorPlan.returnSteps.map(s => `  • ${s.departureTime}–${s.arrivalTime} ч. | ${s.title}\n    Подробности: ${s.scheduleDetails}`).join("\n");

    const fullPlanText = `📋 ПЪЛЕН ДВУПОСОЧЕН ПЛАН "ОТ ВКЪЩИ ДО ВКЪЩИ":
🏡 Изходен град: ${activeOriginCity} ➔ 🏔️ Маршрут: ${route.name} (${route.region || "България"})
🚌 Транспорт: ${travelMode === "public" ? "Обществен (Влак/Автобус/Лифт)" : "Личен Автомобил"}
📅 Дата: ${new Date().toLocaleDateString("bg-BG")} | 👥 Група: ${groupSize} души
💰 Очаквани разходи: ~${doorPlan.estimatedCostBgn} лв. общо

🏁 ПЪТУВАНЕ НАОТИВАНЕ И ПРЕХОД:
${outwardText}

🏠 ОБРАТЕН ПЪТ КЪМ ВКЪЩИ:
${returnText}

💧 РЕСУРСИ ЗА ГРУПАТА:
• Вода: ${totalWaterPerson}L/човек (Общо ${totalGroupWater}L za ${groupSize} души)
• Храна: ~${caloriesPerPerson} kcal/човек

🚨 СПЕШНИ КОНТАКТИ:
• ПСС (Планинска Спасителна Служба): 1470 / 0887 100 237
• Спешен номер: 112`;

    navigator.clipboard.writeText(fullPlanText);
    setCopiedPlan(true);
    setTimeout(() => setCopiedPlan(false), 2500);
  };

  return (
    <div className="bg-gradient-to-br from-emerald-900/10 via-stone-50 to-amber-900/10 border border-stone-200 rounded-2xl p-4 sm:p-6 shadow-xs mb-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-800">
            <Sparkles size={15} className="text-amber-500 animate-pulse" />
            Автоматичен Интелигентен План "От Вкъщи до Вкъщи"
          </div>
          <h3 className="text-lg font-bold text-stone-900 mt-0.5">
            Пълна логистика и график за пътуването от всеки град в България
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={copyFullPlanToClipboard}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-emerald-800 text-white hover:bg-emerald-900 transition-colors flex items-center gap-1.5 shadow-xs"
          >
            {copiedPlan ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
            {copiedPlan ? "Копирано!" : "Копирай Пълния План"}
          </button>
        </div>
      </div>

      {/* Origin City & Travel Mode Selector */}
      <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-xs space-y-3">
        <div className="text-xs font-black text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
          <Navigation size={14} className="text-emerald-700" /> Изберете Вашето Населено Място и Вид Транспорт
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {/* Home City Dropdown / Input */}
          <div>
            <label className="block text-[11px] font-bold text-stone-500 mb-1 flex items-center gap-1">
              <MapPin size={12} className="text-rose-600" /> Тръгвате от:
            </label>
            <select
              value={homeCity}
              onChange={(e) => {
                setHomeCity(e.target.value);
                setCustomCityInput("");
              }}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 font-bold text-stone-900 focus:outline-none focus:border-emerald-600"
            >
              {BULGARIAN_CITIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.region})
                </option>
              ))}
            </select>
          </div>

          {/* Custom City fallback */}
          <div>
            <label className="block text-[11px] font-bold text-stone-500 mb-1 flex items-center gap-1">
              Или друг град / село:
            </label>
            <input
              type="text"
              placeholder="напр. Трявна, Елена..."
              value={customCityInput}
              onChange={(e) => setCustomCityInput(e.target.value)}
              className="w-full bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-600"
            />
          </div>

          {/* Public vs Car Switch */}
          <div>
            <label className="block text-[11px] font-bold text-stone-500 mb-1 flex items-center gap-1">
              Вид придвижване:
            </label>
            <div className="flex gap-1.5 bg-stone-100 p-1 rounded-lg border border-stone-200">
              <button
                onClick={() => setTravelMode("public")}
                className={`flex-1 py-1 rounded-md font-extrabold text-[11px] flex items-center justify-center gap-1 transition-all ${
                  travelMode === "public"
                    ? "bg-emerald-800 text-white shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Bus size={13} /> Обществен
              </button>
              <button
                onClick={() => setTravelMode("car")}
                className={`flex-1 py-1 rounded-md font-extrabold text-[11px] flex items-center justify-center gap-1 transition-all ${
                  travelMode === "car"
                    ? "bg-emerald-800 text-white shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Car size={13} /> Лична Кола
              </button>
            </div>
          </div>
        </div>

        {/* Tweak Start Time & Group parameters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-stone-100 text-xs">
          <div>
            <span className="text-[10.5px] font-bold text-stone-500">Час на тръгване:</span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-stone-50 border border-stone-300 rounded-md px-2 py-1 font-bold text-stone-900 mt-0.5"
            />
          </div>
          <div>
            <span className="text-[10.5px] font-bold text-stone-500">Темпо:</span>
            <select
              value={pace}
              onChange={(e) => setPace(parseFloat(e.target.value))}
              className="w-full bg-stone-50 border border-stone-300 rounded-md px-2 py-1 font-bold text-stone-900 mt-0.5"
            >
              <option value={0.8}>🐢 Умерено (0.8x)</option>
              <option value={1.0}>🥾 Стандартно (1.0x)</option>
              <option value={1.25}>🏃 Бързо (1.25x)</option>
            </select>
          </div>
          <div>
            <span className="text-[10.5px] font-bold text-stone-500">Почивка:</span>
            <select
              value={breakMins}
              onChange={(e) => setBreakMins(parseInt(e.target.value))}
              className="w-full bg-stone-50 border border-stone-300 rounded-md px-2 py-1 font-bold text-stone-900 mt-0.5"
            >
              <option value={10}>10 мин</option>
              <option value={15}>15 мин</option>
              <option value={25}>25 мин</option>
            </select>
          </div>
          <div>
            <span className="text-[10.5px] font-bold text-stone-500">Хора в групата:</span>
            <input
              type="number"
              min={1}
              max={20}
              value={groupSize}
              onChange={(e) => setGroupSize(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full bg-stone-50 border border-stone-300 rounded-md px-2 py-1 font-bold text-stone-900 mt-0.5"
            />
          </div>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-2.5">
          <div className="text-[10.5px] font-bold text-emerald-800 uppercase">Общо Пътуване</div>
          <div className="text-sm font-black text-emerald-950 mt-0.5">
            ~{Math.round((doorPlan.totalTravelTimeMinutes / 60) * 10) / 10} часа
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-2.5">
          <div className="text-[10.5px] font-bold text-amber-800 uppercase">Пешеходен Преход</div>
          <div className="text-sm font-black text-amber-950 mt-0.5">
            {doorPlan.hikeDurationHours} ч. ({distanceKm} км)
          </div>
        </div>
        <div className="bg-sky-50 border border-sky-200/80 rounded-xl p-2.5">
          <div className="text-[10.5px] font-bold text-sky-800 uppercase">Прогнозни Разходи</div>
          <div className="text-sm font-black text-sky-950 mt-0.5">
            ~{doorPlan.estimatedCostBgn} лв / човек
          </div>
        </div>
        <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-2.5">
          <div className="text-[10.5px] font-bold text-rose-800 uppercase">Последно Заминаване</div>
          <div className="text-sm font-black text-rose-950 mt-0.5">
            {doorPlan.lastPossibleReturnDeparture}
          </div>
        </div>
      </div>

      {/* Step-by-Step Outward & Hike Timeline */}
      <div className="space-y-3">
        <div className="text-xs font-black uppercase text-stone-800 tracking-wider flex items-center gap-1.5">
          <TrainFront size={14} className="text-emerald-700" /> Етап 1: Отиване от {activeOriginCity} до Планината
        </div>

        <div className="relative border-l-2 border-emerald-600/50 ml-3 pl-4 space-y-3 py-1">
          {doorPlan.outwardSteps.map((step) => {
            const isHike = step.type === "hike_start";
            const isLift = step.type === "cable_car";
            return (
              <div key={step.stepNumber} className="relative">
                <div className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full ring-4 ${
                  isHike ? "bg-amber-500 ring-amber-100" : isLift ? "bg-sky-500 ring-sky-100" : "bg-emerald-600 ring-emerald-100"
                }`} />
                <div className={`p-3 rounded-xl border shadow-2xs ${
                  isHike ? "bg-amber-50/70 border-amber-200" : "bg-white border-stone-200"
                }`}>
                  <div className="flex items-center justify-between text-xs font-extrabold text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} className="text-stone-500" /> {step.departureTime} – {step.arrivalTime} ч.
                    </span>
                    {step.costEstimateBgN ? (
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-0.5">
                        <Ticket size={10} /> ~{step.costEstimateBgN} лв.
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1">{step.title}</div>
                  <div className="text-xs text-stone-600 mt-0.5 font-medium">{step.from} ➔ {step.to}</div>

                  {(step.operatorCompany || step.lineNumber) && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      {step.operatorCompany && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                          🏢 Превозвач: {step.operatorCompany}
                        </span>
                      )}
                      {step.lineNumber && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                          🚌 Курс/Линия: {step.lineNumber}
                        </span>
                      )}
                    </div>
                  )}

                  {isHike && (
                    <div className="mt-2.5 p-3 rounded-lg bg-amber-100/60 border border-amber-200/80 space-y-2 text-xs">
                      <div className="font-extrabold text-amber-950 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Footprints size={14} className="text-amber-700" /> Приблизителни часове на ходене
                        </span>
                        <span className="bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-md text-[10.5px] font-bold">
                          Общо прозорец: ~{doorPlan.hikeDurationHours} ч.
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                        <div className="bg-white/90 p-2 rounded-md border border-amber-200 text-amber-950">
                          <div className="text-[10px] text-amber-800 font-bold uppercase flex items-center gap-1">
                            <Timer size={11} /> Чисто ходене
                          </div>
                          <div className="font-extrabold text-xs mt-0.5">
                            ~{pureWalkingHours} ч. ({Math.floor(pureWalkingMins / 60)}ч {pureWalkingMins % 60}м)
                          </div>
                        </div>

                        <div className="bg-white/90 p-2 rounded-md border border-amber-200 text-amber-950">
                          <div className="text-[10px] text-amber-800 font-bold uppercase flex items-center gap-1">
                            <Coffee size={11} /> Почивки
                          </div>
                          <div className="font-extrabold text-xs mt-0.5">
                            +{breakMins} минути
                          </div>
                        </div>

                        <div className="bg-white/90 p-2 rounded-md border border-amber-200 text-amber-950">
                          <div className="text-[10px] text-amber-800 font-bold uppercase flex items-center gap-1">
                            <Mountain size={11} /> Изкачване
                          </div>
                          <div className="font-extrabold text-xs mt-0.5">
                            ~{ascentEstHours} ч. (+{gainM}м)
                          </div>
                        </div>

                        <div className="bg-white/90 p-2 rounded-md border border-amber-200 text-amber-950">
                          <div className="text-[10px] text-amber-800 font-bold uppercase flex items-center gap-1">
                            <Footprints size={11} /> Слизане
                          </div>
                          <div className="font-extrabold text-xs mt-0.5">
                            ~{descentEstHours} ч. (-{lossM}м)
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <p className="text-[11.5px] text-stone-500 mt-1.5 bg-stone-50 p-2 rounded-lg border border-stone-100">
                    {step.scheduleDetails}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GPS & GPX Navigation & Mobile Apps Card */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-stone-900 text-white rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-700/60 pb-2.5">
          <div>
            <div className="flex items-center gap-1.5 font-black text-xs uppercase tracking-wider text-emerald-300">
              <Compass size={16} className="text-amber-400 animate-spin-slow" />
              GPS & GPX Навигация и Тракер
            </div>
            <p className="text-[11px] text-stone-300 mt-0.5">
              Отвори с 1 клик в любимата си апликация или изтегли .gpx трак файл
            </p>
          </div>

          <button
            onClick={handleDownloadGpx}
            className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-black text-xs px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} /> Изтегли GPX Файл за GPS Тракер
          </button>
        </div>

        {/* Quick Launch Buttons for Apps */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {/* Mapy.cz / Mapy.com */}
          <a
            href={`https://mapy.cz/turisticka?q=${encodeURIComponent((route.name || "") + " " + (route.region || "България"))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg p-2.5 flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-amber-300 flex items-center gap-1">
                <Map size={13} /> Mapy.cz
              </span>
              <ExternalLink size={12} className="text-stone-300 group-hover:text-white" />
            </div>
            <span className="text-[10px] text-stone-300 mt-1">Отвори в Mapy.com (Карта)</span>
          </a>

          {/* OsmAnd */}
          <a
            href={`https://osmand.net/map/?query=${encodeURIComponent((route.name || "") + " " + (route.region || ""))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg p-2.5 flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-emerald-300 flex items-center gap-1">
                <Smartphone size={13} /> OsmAnd
              </span>
              <ExternalLink size={12} className="text-stone-300 group-hover:text-white" />
            </div>
            <span className="text-[10px] text-stone-300 mt-1">Отвори / Зареди в OsmAnd</span>
          </a>

          {/* AllTrails */}
          <a
            href={`https://www.alltrails.com/search?q=${encodeURIComponent(route.name || "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg p-2.5 flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-lime-300 flex items-center gap-1">
                <Footprints size={13} /> AllTrails
              </span>
              <ExternalLink size={12} className="text-stone-300 group-hover:text-white" />
            </div>
            <span className="text-[10px] text-stone-300 mt-1">Търси в AllTrails</span>
          </a>

          {/* Komoot */}
          <a
            href={`https://www.komoot.com/discover?q=${encodeURIComponent(route.name || "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg p-2.5 flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-orange-300 flex items-center gap-1">
                <Compass size={13} /> Komoot
              </span>
              <ExternalLink size={12} className="text-stone-300 group-hover:text-white" />
            </div>
            <span className="text-[10px] text-stone-300 mt-1">Преглед в Komoot</span>
          </a>
        </div>

        {/* Trailhead GPS directions */}
        <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-300 border-t border-emerald-800/80">
          <span className="flex items-center gap-1 text-emerald-200">
            <MapPin size={12} className="text-rose-400" /> Изходен пункт / Начало: <strong className="text-white">{route.from || route.name}</strong>
          </span>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((route.from || route.name) + " " + (route.region || "България"))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 transition-colors"
          >
            <Navigation size={11} /> Google Maps навигация до началото ➔
          </a>
        </div>
      </div>

      {/* Step-by-Step Return Journey Timeline */}
      <div className="space-y-3">
        <div className="text-xs font-black uppercase text-stone-800 tracking-wider flex items-center gap-1.5">
          <Car size={14} className="text-indigo-700" /> Етап 2: Обратен Път от Планината към {activeOriginCity}
        </div>

        <div className="relative border-l-2 border-indigo-500/50 ml-3 pl-4 space-y-3 py-1">
          {doorPlan.returnSteps.map((step, idx) => (
            <div key={idx} className="relative">
              <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-indigo-100" />
              <div className="p-3 rounded-xl border border-stone-200 bg-white shadow-2xs">
                <div className="flex items-center justify-between text-xs font-extrabold text-stone-900">
                  <span className="flex items-center gap-1.5">
                    <Clock size={12} className="text-indigo-600" /> {step.departureTime} – {step.arrivalTime} ч.
                  </span>
                  {step.costEstimateBgN ? (
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      ~{step.costEstimateBgN} лв.
                    </span>
                  ) : null}
                </div>
                <div className="text-sm font-bold text-stone-900 mt-1">{step.title}</div>
                <div className="text-xs text-stone-600 mt-0.5">{step.from} ➔ {step.to}</div>

                {(step.operatorCompany || step.lineNumber) && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {step.operatorCompany && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                        🏢 Превозвач: {step.operatorCompany}
                      </span>
                    )}
                    {step.lineNumber && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                        🚌 Курс/Линия: {step.lineNumber}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-[11.5px] text-stone-500 mt-1.5 bg-stone-50 p-2 rounded-lg border border-stone-100">
                  {step.scheduleDetails}
                </p>
                {step.criticalNotice && (
                  <div className="mt-2 text-[11px] font-bold text-rose-800 bg-rose-50 p-2 rounded-lg border border-rose-200 flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-rose-600 shrink-0" />
                    {step.criticalNotice}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Resource & Water Calculator */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold text-stone-900">
            <Droplets size={16} className="text-sky-500" /> Нужни Ресурси (Калкулатор за Вода и Храна)
          </div>
          <button
            onClick={() => setShowWaterCalc(!showWaterCalc)}
            className="text-stone-400 hover:text-stone-700"
          >
            {showWaterCalc ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {showWaterCalc && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-3">
              <div className="font-extrabold text-sky-950 flex items-center gap-1.5 mb-1">
                <Droplets size={14} className="text-sky-600" /> Препоръчителна Вода
              </div>
              <div className="text-base font-black text-sky-900">
                {totalWaterPerson}L <span className="text-xs font-normal text-sky-700">на човек</span>
              </div>
              <div className="text-[11px] text-sky-800 mt-1">
                За цялата група от {groupSize} души: <strong className="font-bold">{totalGroupWater}L общо</strong>.
              </div>
            </div>

            <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3">
              <div className="font-extrabold text-amber-950 flex items-center gap-1.5 mb-1">
                <Utensils size={14} className="text-amber-600" /> Препоръчителни Калории
              </div>
              <div className="text-base font-black text-amber-900">
                ~{caloriesPerPerson} kcal <span className="text-xs font-normal text-amber-700">на човек</span>
              </div>
              <div className="text-[11px] text-amber-800 mt-1">
                3-4 протеинови блокчета, ядки, сушени плодове и сандвич.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Relevant Huts Directory */}
      {relevantHuts.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-2">
          <div className="text-xs font-extrabold text-stone-900 flex items-center gap-2">
            <PhoneCall size={15} className="text-emerald-700" /> Хижи и Заслони по Маршрута (Директно Избиране)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
            {relevantHuts.map((hut) => (
              <div key={hut.id} className="p-2.5 rounded-lg border border-stone-100 bg-stone-50/80 flex items-center justify-between">
                <div>
                  <div className="font-bold text-stone-900">{hut.name} ({hut.elevationM}м)</div>
                  <div className="text-[10.5px] text-stone-500">Вода: {hut.waterAvailable ? "✅ Има извор/чешма" : "⚠️ Носете си вода"}</div>
                </div>
                {hut.phone ? (
                  <a
                    href={`tel:${hut.phone.replace(/\s+/g, "")}`}
                    className="px-2.5 py-1 rounded-md bg-emerald-800 text-white font-bold text-[11px] hover:bg-emerald-900 flex items-center gap-1 shadow-2xs"
                  >
                    <PhoneCall size={12} /> {hut.phone}
                  </a>
                ) : (
                  <span className="text-[10px] text-stone-400">Няма тел.</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safety SMS Generator Card */}
      <div className="bg-rose-50/80 border border-rose-200/80 rounded-xl p-4 text-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="font-extrabold text-rose-950 flex items-center gap-1.5">
            <Shield size={15} className="text-rose-600" /> Изпрати SMS за Безопасност на Близки (Преди Губене на Обхват)
          </div>
          <button
            onClick={copySmsToClipboard}
            className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-white font-bold text-[11px] hover:bg-rose-800 flex items-center gap-1 transition-colors shadow-2xs"
          >
            {copiedSms ? <Check size={13} /> : <Send size={13} />}
            {copiedSms ? "Копирано!" : "Копирай SMS"}
          </button>
        </div>
        <p className="text-[11px] text-rose-900/80 italic bg-white/80 p-2.5 rounded-lg border border-rose-200/60 font-mono">
          "{smsText}"
        </p>
      </div>
    </div>
  );
}
