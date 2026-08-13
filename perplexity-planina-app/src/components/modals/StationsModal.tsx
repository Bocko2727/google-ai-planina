import { useState, useMemo } from "react";
import {
  TrainFront, Bus, MapPin, Copy, Check, ExternalLink, Navigation, Search,
  Filter, PhoneCall, Compass, Mountain, ArrowRight, Info, ChevronDown, ChevronUp, Ticket
} from "lucide-react";

import { BULGARIAN_STATIONS, TransitStation, TrailheadLink } from "../../data/stations";
import { ModalShell } from "../ui/ModalShell";

interface StationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStationForPlan?: (cityNameOrStation: string) => void;
  onAskAIForDirections?: (query: string) => void;
}

export function StationsModal({
  isOpen,
  onClose,
  onSelectStationForPlan,
  onAskAIForDirections,
}: StationsModalProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedStationId, setExpandedStationId] = useState<string | null>(null);

  const q = search.trim().toLowerCase();

  const filteredStations = useMemo(() => {
    return BULGARIAN_STATIONS.filter((station) => {
      // Type filter
      if (typeFilter !== "all" && station.type !== typeFilter) {
        return false;
      }

      // Region filter
      if (regionFilter !== "all" && station.region !== regionFilter) {
        return false;
      }

      // Search query
      if (!q) return true;

      const nameMatch = station.name.toLowerCase().includes(q);
      const cityMatch = station.city.toLowerCase().includes(q);
      const regionMatch = station.region.toLowerCase().includes(q);
      const linesMatch = (station.operatingLines || []).some((l) => l.toLowerCase().includes(q));
      const trailheadMatch = station.linkedTrailheads.some(
        (th) =>
          th.trailheadName.toLowerCase().includes(q) ||
          th.mountainRegion.toLowerCase().includes(q) ||
          th.directionsNote.toLowerCase().includes(q)
      );

      return nameMatch || cityMatch || regionMatch || linesMatch || trailheadMatch;
    });
  }, [q, typeFilter, regionFilter]);

  if (!isOpen) return null;

  const copyCoordsToClipboard = (station: TransitStation) => {
    const coordsStr = `${station.coordinates.lat.toFixed(4)}, ${station.coordinates.lng.toFixed(4)}`;
    navigator.clipboard.writeText(coordsStr);
    setCopiedId(station.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStationTypeBadge = (type: TransitStation["type"]) => {
    switch (type) {
      case "train":
        return {
          label: "ЖП Гара",
          bg: "bg-amber-100 text-amber-900 border-amber-300",
          icon: TrainFront,
        };
      case "bus":
        return {
          label: "Автогара",
          bg: "bg-sky-100 text-sky-900 border-sky-300",
          icon: Bus,
        };
      case "lift":
        return {
          label: "Лифт / Вълчена",
          bg: "bg-emerald-100 text-emerald-900 border-emerald-300",
          icon: Compass,
        };
      case "multimodal":
        return {
          label: "ЖП & Автогара",
          bg: "bg-purple-100 text-purple-900 border-purple-300",
          icon: Navigation,
        };
    }
  };

  return (
    <ModalShell title="Транспортни Гари и Координати" icon={Navigation} onClose={onClose} wide>
      <div className="space-y-4">
        {/* Intro banner */}
        <div className="bg-emerald-900/10 border border-emerald-800/20 rounded-xl p-3 text-xs text-stone-700 flex items-start gap-2.5">
          <Info size={16} className="text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold text-emerald-950">База данни с координати на гари и автогари в България:</strong>{" "}
            Всички координати са точни за GPS навигация. Гарите са директно свързани с изходните пунктове на планинските преходи в Рила, Пирин, Стара планина, Родопи и Витоша.
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white border border-stone-200 rounded-xl p-3 space-y-3 shadow-xs">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Търси гара, град, регион (напр. Дупница, София, Рилски езера, Мальовица, Вихрен)..."
              className="w-full pl-9 pr-3 py-2 text-xs font-semibold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {/* Type filters */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-[11px] font-bold text-stone-500 uppercase mr-1">Тип:</span>
              {[
                { id: "all", label: "Всички" },
                { id: "train", label: "🚆 ЖП Гари" },
                { id: "bus", label: "🚌 Автогари" },
                { id: "lift", label: "🚡 Лифтове" },
                { id: "multimodal", label: "🚉 Мултимодални" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTypeFilter(t.id)}
                  className={`px-2.5 py-1 rounded-md font-bold text-[11px] border transition-all ${
                    typeFilter === t.id
                      ? "bg-emerald-800 border-emerald-900 text-white shadow-xs"
                      : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Region dropdown */}
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="text-[11px] font-bold text-stone-500 uppercase">Регион:</span>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="bg-stone-50 border border-stone-300 rounded-md px-2 py-1 text-xs font-bold text-stone-800 focus:outline-none focus:border-emerald-600"
              >
                <option value="all">Всички Региони</option>
                <option value="София-град">София-град</option>
                <option value="Рила">Рила</option>
                <option value="Пирин">Пирин</option>
                <option value="Стара планина">Стара планина</option>
                <option value="Родопи">Родопи</option>
                <option value="Витоша">Витоша</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="text-xs font-bold text-stone-500 px-1 flex items-center justify-between">
          <span>
            Намерени <strong className="text-stone-900">{filteredStations.length}</strong> транспортни точки
          </span>
          {search && (
            <button
              onClick={() => {
                setSearch("");
                setTypeFilter("all");
                setRegionFilter("all");
              }}
              className="text-emerald-700 hover:underline"
            >
              Изчисти филтрите
            </button>
          )}
        </div>

        {/* Station Cards List */}
        <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
          {filteredStations.length === 0 ? (
            <div className="p-8 text-center bg-stone-50 border border-dashed border-stone-300 rounded-xl space-y-2">
              <Navigation size={24} className="mx-auto text-stone-400" />
              <div className="font-bold text-stone-700">Няма намерени гари по избраните критерии</div>
              <p className="text-xs text-stone-500">Опитайте с друго име на град или изчистете филтрите.</p>
            </div>
          ) : (
            filteredStations.map((station) => {
              const badge = getStationTypeBadge(station.type);
              const BadgeIcon = badge.icon;
              const isExpanded = expandedStationId === station.id;
              const mapsUrl = `https://www.google.com/maps?q=${station.coordinates.lat},${station.coordinates.lng}`;

              return (
                <div
                  key={station.id}
                  className="bg-white border border-stone-200/90 rounded-xl p-4 space-y-3 hover:border-emerald-300 transition-all shadow-xs"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${badge.bg}`}
                        >
                          <BadgeIcon size={12} /> {badge.label}
                        </span>
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {station.region}
                        </span>
                        {station.elevationM && (
                          <span className="text-xs text-stone-500 font-medium flex items-center gap-0.5">
                            <Mountain size={11} className="text-stone-400" /> {station.elevationM}м надм. вис.
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold text-stone-900 mt-1">{station.name}</h4>
                      <p className="text-xs text-stone-600 font-medium">{station.city} · {station.addressOrLocation}</p>
                    </div>

                    {/* Quick GPS Action buttons */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => copyCoordsToClipboard(station)}
                        title="Копирай GPS координати"
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center gap-1 transition-colors"
                      >
                        {copiedId === station.id ? (
                          <>
                            <Check size={13} className="text-emerald-600" />
                            <span className="text-emerald-700">Копирано!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>GPS</span>
                          </>
                        )}
                      </button>

                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center gap-1 transition-colors"
                      >
                        <ExternalLink size={13} />
                        <span>Карта</span>
                      </a>
                    </div>
                  </div>

                  {/* Coordinates & Info bar */}
                  <div className="bg-stone-50 rounded-lg p-2.5 border border-stone-100 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-stone-700 font-mono text-[11.5px]">
                      <MapPin size={13} className="text-rose-600" />
                      <span>
                        Lat: <strong>{station.coordinates.lat.toFixed(4)}</strong>, Lng: <strong>{station.coordinates.lng.toFixed(4)}</strong>
                      </span>
                    </div>

                    {station.contactsOrInfo && (
                      <span className="text-[11px] text-stone-500 italic font-medium">
                        {station.contactsOrInfo}
                      </span>
                    )}
                  </div>

                  {/* Operating Lines */}
                  {station.operatingLines && station.operatingLines.length > 0 && (
                    <div className="text-xs space-y-1">
                      <div className="text-[10.5px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                        <Ticket size={12} className="text-amber-600" /> Линии и Разписания:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {station.operatingLines.map((line, idx) => (
                          <span
                            key={idx}
                            className="bg-amber-50 text-amber-950 border border-amber-200/80 px-2 py-0.5 rounded-md text-[11px] font-medium"
                          >
                            {line}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linked Trailheads Section */}
                  <div className="pt-1 space-y-2 border-t border-stone-100">
                    <div className="text-xs font-black text-stone-900 uppercase tracking-wider flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Compass size={14} className="text-emerald-700" />
                        Свързани Начални Пунктове ({station.linkedTrailheads.length}):
                      </span>
                      <button
                        onClick={() =>
                          setExpandedStationId(isExpanded ? null : station.id)
                        }
                        className="text-[11px] font-bold text-emerald-800 hover:underline flex items-center gap-0.5"
                      >
                        {isExpanded ? "Скрий детайли" : "Покажи детайли"}
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {station.linkedTrailheads.slice(0, isExpanded ? undefined : 2).map((th, thIdx) => (
                        <div
                          key={thIdx}
                          className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-bold text-stone-900">
                            <span className="text-emerald-950 flex items-center gap-1">
                              <Mountain size={13} className="text-emerald-700" />
                              {th.trailheadName} ({th.mountainRegion})
                            </span>
                            <span className="text-[11px] text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                              ~{th.distanceFromStationKm} км · {th.travelTimeMins} мин
                            </span>
                          </div>

                          <p className="text-[11.5px] text-stone-600 font-medium">
                            {th.directionsNote}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Modal Bottom Actions for this station */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      {onSelectStationForPlan && (
                        <button
                          onClick={() => {
                            onSelectStationForPlan(station.city);
                            onClose();
                          }}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-800 text-white hover:bg-emerald-900 transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Navigation size={13} /> План от тази гара ({station.city})
                        </button>
                      )}

                      {onAskAIForDirections && (
                        <button
                          onClick={() => {
                            onAskAIForDirections(`Как да стигна от ${station.name} (${station.city}) до най-близкия планински преход?`);
                            onClose();
                          }}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-800 text-white hover:bg-amber-900 transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <span>Попитай AI Асистент</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}
