import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Navigation, Play, Pause, Square, MapPin, Compass, Mountain,
  TrendingUp, TrendingDown, Ruler, Clock, Gauge, Save, Download,
  Radio, TriangleAlert, Plus, Check, Trash2, Route as RouteIcon,
  Crosshair, Layers, RefreshCw, Flag, Droplets, Home, Camera, Coffee, ShieldAlert
} from "lucide-react";

import type { GpxPoint, GpxWaypoint, ParsedGpx, StoredGpxImport } from "../../lib/gpx/types";
import { haversineKm, elevationStats, computeBounds, formatCoord, downloadFile, toFileSlug } from "../../lib/gpx/utils";
import { buildGpxFromParsed } from "../../lib/gpx/builder";
import { generateElevationSvg } from "../../lib/gpx/elevation-profile";
import { saveGpxImport, loadGpxImports, deleteGpxImport } from "../../services/gpxService";
import { fmtKm, fmtM, fmtLoss } from "../../lib/utils";
import { ModalShell } from "../ui/ModalShell";
import { StatCard } from "../ui/StatCard";
import { SectionTitle } from "../ui/SectionTitle";
import type { DetailedRoute } from "../../types/route";

interface GpxTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableRoutes?: DetailedRoute[];
  initialRouteId?: string;
  onSaveAsCustomRoute?: (route: any) => void;
}

const STORAGE_RECORDED_KEY = "planina-recorded-gpx-tracks";

// Sample simulated route (Vitosha: Aleko -> Cherni Vrah) for desktop/demo mode
const SIMULATED_TRAIL = [
  { lat: 42.5828, lon: 23.2925, ele: 1810 },
  { lat: 42.5805, lon: 23.2910, ele: 1845 },
  { lat: 42.5780, lon: 23.2892, ele: 1890 },
  { lat: 42.5752, lon: 23.2875, ele: 1940 },
  { lat: 42.5721, lon: 23.2860, ele: 1995 },
  { lat: 42.5690, lon: 23.2845, ele: 2050 },
  { lat: 42.5662, lon: 23.2828, ele: 2110 },
  { lat: 42.5638, lon: 23.2805, ele: 2165 },
  { lat: 42.5615, lon: 23.2780, ele: 2215 },
  { lat: 42.5590, lon: 23.2755, ele: 2250 },
  { lat: 42.5568, lon: 23.2732, ele: 2290 }, // Cherni Vrah Summit
];

const WAYPOINT_TYPES = [
  { id: "water", label: "Чешма / Извор", icon: Droplets, color: "text-sky-600 bg-sky-50 border-sky-200" },
  { id: "hut", label: "Хижа / Заслон", icon: Home, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "summit", label: "Връх / Гледка", icon: Mountain, color: "text-purple-600 bg-purple-50 border-purple-200" },
  { id: "rest", label: "Почивка / Лагер", icon: Coffee, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  { id: "photo", label: "Забележителност", icon: Camera, color: "text-indigo-600 bg-indigo-50 border-indigo-200" },
  { id: "hazard", label: "Опасност / Внимание", icon: ShieldAlert, color: "text-rose-600 bg-rose-50 border-rose-200" },
];

export function GpxTrackerModal({
  isOpen,
  onClose,
  availableRoutes = [],
  initialRouteId,
  onSaveAsCustomRoute,
}: GpxTrackerModalProps) {
  const [activeTab, setActiveTab] = useState<"live" | "profile" | "waypoints" | "history">("live");

  // Tracking state
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // Stats & recorded data
  const [recordedPoints, setRecordedPoints] = useState<GpxPoint[]>([]);
  const [waypoints, setWaypoints] = useState<GpxWaypoint[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);

  // Selected reference route to display on canvas
  const [selectedRefRouteId, setSelectedRefRouteId] = useState<string>(initialRouteId || "");

  // Modal for dropping waypoint
  const [showWptModal, setShowWptModal] = useState(false);
  const [wptType, setWptType] = useState("water");
  const [wptName, setWptName] = useState("");
  const [wptDesc, setWptDesc] = useState("");

  // Track Save Modal
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [trackName, setTrackName] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Saved Tracks History
  const [savedTracks, setSavedTracks] = useState<StoredGpxImport[]>([]);

  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const simIndexRef = useRef<number>(0);
  const simTimerRef = useRef<number | null>(null);

  // Load saved recorded tracks from storage
  const refreshHistory = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_RECORDED_KEY);
      if (raw) {
        setSavedTracks(JSON.parse(raw));
      } else {
        setSavedTracks([]);
      }
    } catch {
      setSavedTracks([]);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      refreshHistory();
    }
  }, [isOpen, refreshHistory]);

  // Timer loop for tracking duration
  useEffect(() => {
    if (isTracking && !isPaused) {
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTracking, isPaused]);

  // Add position point with noise suppression and stats update
  const addRecordedPoint = useCallback((pt: GpxPoint, accuracy?: number, speedMps?: number | null) => {
    setGpsAccuracy(accuracy ?? null);
    if (typeof speedMps === "number" && speedMps >= 0) {
      setCurrentSpeed(Math.round(speedMps * 3.6 * 10) / 10);
    }

    setRecordedPoints((prev) => {
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        const distKm = haversineKm(last.lat, last.lon, pt.lat, pt.lon);
        // Ignore noise micro-movement (< 2 meters) to prevent distance inflation
        if (distKm < 0.002) {
          return prev;
        }
      }
      return [...prev, pt];
    });
  }, []);

  // Real GPS Geolocation Watcher
  const startRealGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsError("Геолокацията не се поддържа от вашия браузър.");
      return;
    }
    setGpsError(null);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, altitude, accuracy, speed } = pos.coords;
        const pt: GpxPoint = {
          lat: latitude,
          lon: longitude,
          ele: altitude ?? undefined,
          time: new Date(pos.timestamp).toISOString(),
        };
        addRecordedPoint(pt, accuracy, speed);
      },
      (err) => {
        let msg = "Грешка при прихващане на GPS сигнал.";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "Достъпът до геолокация бе отказан. Моля, разрешете GPS в настройките.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = "GPS сигналът е недостъпен в момента.";
        } else if (err.code === err.TIMEOUT) {
          msg = "Изтече времето за търсене на GPS сигнал.";
        }
        setGpsError(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 2000,
      }
    );
  }, [addRecordedPoint]);

  // Stop GPS watcher
  const stopGps = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simTimerRef.current !== null) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
  }, []);

  // Start / Pause / Stop controls
  const handleStartTracking = (simulation = false) => {
    setIsSimulating(simulation);
    setIsTracking(true);
    setIsPaused(false);
    setGpsError(null);

    if (simulation) {
      simIndexRef.current = 0;
      simTimerRef.current = window.setInterval(() => {
        if (simIndexRef.current < SIMULATED_TRAIL.length) {
          const step = SIMULATED_TRAIL[simIndexRef.current];
          // Add subtle random noise to simulate real GPS movement
          const noiseLat = (Math.random() - 0.5) * 0.0001;
          const noiseLon = (Math.random() - 0.5) * 0.0001;
          const pt: GpxPoint = {
            lat: step.lat + noiseLat,
            lon: step.lon + noiseLon,
            ele: step.ele + Math.round((Math.random() - 0.5) * 4),
            time: new Date().toISOString(),
          };
          addRecordedPoint(pt, 4.5, 1.25); // ~4.5 km/h walking speed
          simIndexRef.current += 1;
        } else {
          // Loop back or continue slight progress
          simIndexRef.current = 0;
        }
      }, 1500);
    } else {
      startRealGps();
    }
  };

  const handlePauseToggle = () => {
    setIsPaused((p) => !p);
  };

  const handleStopTracking = () => {
    stopGps();
    setIsTracking(false);
    setIsPaused(false);
    if (recordedPoints.length > 0) {
      setTrackName(`Преход - ${new Date().toLocaleDateString("bg-BG")} ${new Date().toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" })}`);
      setShowSaveModal(true);
    }
  };

  const handleReset = () => {
    stopGps();
    setIsTracking(false);
    setIsPaused(false);
    setIsSimulating(false);
    setRecordedPoints([]);
    setWaypoints([]);
    setElapsedSeconds(0);
    setGpsError(null);
    setGpsAccuracy(null);
    setCurrentSpeed(null);
  };

  // Add Waypoint
  const handleSaveWaypoint = () => {
    if (recordedPoints.length === 0) return;
    const lastPt = recordedPoints[recordedPoints.length - 1];
    const typeObj = WAYPOINT_TYPES.find((t) => t.id === wptType) || WAYPOINT_TYPES[0];

    const newWpt: GpxWaypoint = {
      lat: lastPt.lat,
      lon: lastPt.lon,
      ele: lastPt.ele,
      time: new Date().toISOString(),
      name: wptName.trim() || typeObj.label,
      desc: wptDesc.trim() || undefined,
      sym: wptType,
      type: wptType,
    };

    setWaypoints((prev) => [...prev, newWpt]);
    setShowWptModal(false);
    setWptName("");
    setWptDesc("");
  };

  // Calculate live stats
  const totalDistKm = useMemo(() => {
    let sum = 0;
    for (let i = 1; i < recordedPoints.length; i++) {
      sum += haversineKm(recordedPoints[i - 1].lat, recordedPoints[i - 1].lon, recordedPoints[i].lat, recordedPoints[i].lon);
    }
    return sum;
  }, [recordedPoints]);

  const eleStats = useMemo(() => elevationStats(recordedPoints), [recordedPoints]);

  const avgSpeedKmH = useMemo(() => {
    if (elapsedSeconds <= 0 || totalDistKm <= 0) return 0;
    const hours = elapsedSeconds / 3600;
    return Math.round((totalDistKm / hours) * 10) / 10;
  }, [elapsedSeconds, totalDistKm]);

  const currentElevation = useMemo(() => {
    if (recordedPoints.length === 0) return null;
    return recordedPoints[recordedPoints.length - 1].ele ?? null;
  }, [recordedPoints]);

  const currentCoords = useMemo(() => {
    if (recordedPoints.length === 0) return null;
    return recordedPoints[recordedPoints.length - 1];
  }, [recordedPoints]);

  // Format Elapsed Time
  const formattedTime = useMemo(() => {
    const hrs = Math.floor(elapsedSeconds / 3600);
    const mins = Math.floor((elapsedSeconds % 3600) / 60);
    const secs = elapsedSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, "0");
    if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(mins)}:${pad(secs)}`;
  }, [elapsedSeconds]);

  // Elevation SVG
  const profileSvg = useMemo(() => {
    if (recordedPoints.length < 2) return null;
    return generateElevationSvg(recordedPoints, 640, 180);
  }, [recordedPoints]);

  // Save Recorded Track
  const handleSaveTrack = () => {
    if (recordedPoints.length === 0) return;
    const nameToSave = trackName.trim() || "Записана GPX следа";

    const parsedGpx: ParsedGpx = {
      metadata: {
        name: nameToSave,
        desc: `Записано чрез ПЛАНИНА GPX Тракер на ${new Date().toLocaleDateString("bg-BG")}`,
        time: new Date().toISOString(),
      },
      waypoints: waypoints,
      tracks: [
        {
          name: nameToSave,
          segments: [{ points: recordedPoints }],
        },
      ],
      routes: [],
      stats: {
        totalDistanceKm: totalDistKm,
        totalElevationGainM: eleStats.gainM,
        totalElevationLossM: eleStats.lossM,
        minElevationM: eleStats.minM,
        maxElevationM: eleStats.maxM,
        pointCount: recordedPoints.length,
        waypointCount: waypoints.length,
        trackCount: 1,
        bounds: computeBounds(recordedPoints),
      },
    };

    // Save to imports & recorded tracks
    saveGpxImport(nameToSave, parsedGpx);

    // Persist to recorded tracks localStorage key
    const entry: StoredGpxImport = {
      name: nameToSave,
      data: parsedGpx,
      savedAt: Date.now(),
    };
    try {
      const existingRaw = localStorage.getItem(STORAGE_RECORDED_KEY);
      const existing: StoredGpxImport[] = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [entry, ...existing.filter((e) => e.name !== nameToSave)];
      localStorage.setItem(STORAGE_RECORDED_KEY, JSON.stringify(updated));
    } catch {
      // quota fallback
    }

    // Optionally export to Custom Routes if callback provided
    if (onSaveAsCustomRoute) {
      onSaveAsCustomRoute({
        id: `rec-${Date.now()}`,
        name: nameToSave,
        kind: "custom",
        region: "GPX Тракер",
        difficulty: eleStats.gainM > 600 ? "Висока" : eleStats.gainM > 300 ? "Средна" : "Лесна",
        distanceKm: Math.round(totalDistKm * 10) / 10,
        gainM: eleStats.gainM,
        lossM: eleStats.lossM,
        notes: `Продължителност: ${formattedTime}. Точки: ${recordedPoints.length}.`,
      });
    }

    refreshHistory();
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setShowSaveModal(false);
    }, 1500);
  };

  const handleExportGpxFile = (trackData?: ParsedGpx, customName?: string) => {
    const dataToExport = trackData || {
      metadata: { name: trackName || "planina-recorded-track", time: new Date().toISOString() },
      waypoints,
      tracks: [{ name: trackName || "planina-track", segments: [{ points: recordedPoints }] }],
      routes: [],
      stats: {
        totalDistanceKm: totalDistKm,
        totalElevationGainM: eleStats.gainM,
        totalElevationLossM: eleStats.lossM,
        minElevationM: eleStats.minM,
        maxElevationM: eleStats.maxM,
        pointCount: recordedPoints.length,
        waypointCount: waypoints.length,
        trackCount: 1,
        bounds: computeBounds(recordedPoints),
      },
    };

    const xml = buildGpxFromParsed(dataToExport);
    const slug = toFileSlug(customName || trackName || "planina-track");
    downloadFile(`${slug}.gpx`, xml, "application/gpx+xml");
  };

  const handleDeleteHistoryTrack = (name: string) => {
    deleteGpxImport(name);
    try {
      const existingRaw = localStorage.getItem(STORAGE_RECORDED_KEY);
      if (existingRaw) {
        const existing: StoredGpxImport[] = JSON.parse(existingRaw);
        const filtered = existing.filter((e) => e.name !== name);
        localStorage.setItem(STORAGE_RECORDED_KEY, JSON.stringify(filtered));
      }
    } catch {
      /* ignore */
    }
    refreshHistory();
  };

  if (!isOpen) return null;

  return (
    <ModalShell
      title="GPX Тракер & Навигация"
      icon={Navigation}
      onClose={() => {
        stopGps();
        onClose();
      }}
      wide
    >
      {/* Top Banner / Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-900 text-white p-4 rounded-xl mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isTracking ? (isPaused ? "bg-amber-400 animate-pulse" : "bg-emerald-400 animate-ping") : "bg-stone-500"}`} />
          <div>
            <div className="text-xs uppercase font-extrabold tracking-wider text-stone-400">
              {isTracking ? (isPaused ? "Пауза" : isSimulating ? "Симулация на живо" : "Записване на GPS следа") : "Готов за запис"}
            </div>
            <div className="text-xl font-mono font-bold tracking-tight">{formattedTime}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isTracking ? (
            <>
              <button
                onClick={() => handleStartTracking(false)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors shadow-sm"
              >
                <Play size={16} fill="currentColor" /> Старт (Реален GPS)
              </button>
              <button
                onClick={() => handleStartTracking(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white font-semibold text-xs transition-colors"
                title="Тествай GPS проследяване без да излизаш навън"
              >
                <RefreshCw size={14} /> Тестов режим (Симулация)
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handlePauseToggle}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-sm transition-colors ${
                  isPaused ? "bg-amber-600 hover:bg-amber-500 text-white" : "bg-stone-800 hover:bg-stone-700 text-amber-300"
                }`}
              >
                {isPaused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
                {isPaused ? "Продължи" : "Пауза"}
              </button>

              <button
                onClick={() => setShowWptModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-bold text-sm transition-colors"
              >
                <Plus size={15} /> Точка / POI
              </button>

              <button
                onClick={handleStopTracking}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors"
              >
                <Square size={15} fill="currentColor" /> Спри & Запази
              </button>
            </>
          )}

          {recordedPoints.length > 0 && !isTracking && (
            <button
              onClick={handleReset}
              className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold"
            >
              Нов запис
            </button>
          )}
        </div>
      </div>

      {/* GPS Signal Warning */}
      {gpsError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-3 mb-4 text-xs flex items-center gap-2">
          <TriangleAlert size={16} className="shrink-0 text-rose-600" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* Main Stats HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <StatCard icon={Ruler} label="Дистанция" value={fmtKm(totalDistKm)} />
        <StatCard
          icon={TrendingUp}
          label="Изкачване"
          value={fmtM(eleStats.gainM)}
          accent="bg-amber-50 text-amber-700"
        />
        <StatCard
          icon={Gauge}
          label="Скорост"
          value={currentSpeed !== null ? `${currentSpeed} км/ч` : `${avgSpeedKmH} км/ч (ср)`}
          accent="bg-sky-50 text-sky-700"
        />
        <StatCard
          icon={Mountain}
          label="Н.в. (Алтиметър)"
          value={currentElevation !== null ? `${Math.round(currentElevation)} м` : "—"}
          accent="bg-emerald-50 text-emerald-800"
        />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone-200 mb-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab("live")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-bold border-b-2 transition-colors ${
            activeTab === "live"
              ? "border-emerald-700 text-emerald-800 bg-emerald-50/50"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Compass size={16} /> Карта & GPS
        </button>
        <button
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-bold border-b-2 transition-colors ${
            activeTab === "profile"
              ? "border-emerald-700 text-emerald-800 bg-emerald-50/50"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Mountain size={16} /> Профил ({recordedPoints.length} т.)
        </button>
        <button
          onClick={() => setActiveTab("waypoints")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-bold border-b-2 transition-colors ${
            activeTab === "waypoints"
              ? "border-emerald-700 text-emerald-800 bg-emerald-50/50"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <MapPin size={16} /> Точки ({waypoints.length})
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-bold border-b-2 transition-colors ${
            activeTab === "history"
              ? "border-emerald-700 text-emerald-800 bg-emerald-50/50"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <RouteIcon size={16} /> Записани следи ({savedTracks.length})
        </button>
      </div>

      {/* TAB CONTENT: LIVE CANVAS MAP */}
      {activeTab === "live" && (
        <div className="space-y-4">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 text-white relative min-h-[320px] flex flex-col justify-between overflow-hidden">
            {/* Visual Canvas Representation */}
            <TrackerCanvas
              points={recordedPoints}
              waypoints={waypoints}
              isTracking={isTracking}
              currentPos={currentCoords}
            />

            {/* Overlay Info Header */}
            <div className="relative z-10 flex items-center justify-between bg-black/40 backdrop-blur-md px-3 py-2 rounded-lg border border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <Radio size={14} className={isTracking ? "text-emerald-400 animate-pulse" : "text-stone-400"} />
                <span className="font-semibold">
                  {currentCoords ? formatCoord(currentCoords.lat, currentCoords.lon) : "Няма прихванат GPS сигнал"}
                </span>
              </div>
              {gpsAccuracy && (
                <div className="text-[11px] text-stone-300">
                  Точност: <span className="text-emerald-300 font-bold">±{Math.round(gpsAccuracy)}m</span>
                </div>
              )}
            </div>

            {/* Bottom HUD bar on canvas */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mt-auto pt-3 bg-black/40 backdrop-blur-md px-3 py-2 rounded-lg border border-white/10 text-xs">
              <div>
                <span className="text-stone-400">Точки:</span> <span className="font-bold">{recordedPoints.length}</span>
              </div>
              <div>
                <span className="text-stone-400">Слизане:</span> <span className="font-bold text-sky-300">{fmtLoss(eleStats.lossM)}</span>
              </div>
              <div>
                <span className="text-stone-400">Средна скорост:</span> <span className="font-bold text-amber-300">{avgSpeedKmH} км/ч</span>
              </div>
            </div>
          </div>

          {/* Additional details */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
            <div className="flex items-center gap-2">
              <Radio size={14} className="text-emerald-600" />
              <span>
                <strong>GPS проследяване:</strong> Използва стандартния WGS84 протокол. Данните се записват локално на вашето устройство.
              </span>
            </div>
            {recordedPoints.length > 0 && (
              <button
                onClick={() => handleExportGpxFile()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
              >
                <Download size={13} /> Изтегли текущ GPX
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: ELEVATION PROFILE */}
      {activeTab === "profile" && (
        <div className="space-y-4">
          <div className="bg-stone-50 rounded-xl p-4 border border-stone-200">
            <SectionTitle icon={Mountain}>Динамичен профил на височината</SectionTitle>
            {profileSvg ? (
              <div className="w-full my-2" dangerouslySetInnerHTML={{ __html: profileSvg }} />
            ) : (
              <div className="py-12 text-center text-sm text-stone-400 italic">
                Все още няма записани достатъчно точки за изчертаване на профила. Стартирайте записа и направете няколко стъпки.
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-stone-200 text-xs">
              <div>
                <span className="text-stone-400 block">Минимална н.в.:</span>
                <span className="font-bold text-stone-800">{eleStats.minM !== null ? `${Math.round(eleStats.minM)} м` : "—"}</span>
              </div>
              <div>
                <span className="text-stone-400 block">Максимална н.в.:</span>
                <span className="font-bold text-stone-800">{eleStats.maxM !== null ? `${Math.round(eleStats.maxM)} м` : "—"}</span>
              </div>
              <div>
                <span className="text-stone-400 block">Общо изкачване:</span>
                <span className="font-bold text-amber-700">+{eleStats.gainM} м</span>
              </div>
              <div>
                <span className="text-stone-400 block">Общо слизане:</span>
                <span className="font-bold text-sky-700">-{eleStats.lossM} м</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: WAYPOINTS */}
      {activeTab === "waypoints" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <SectionTitle icon={MapPin}>Маркирани точки ({waypoints.length})</SectionTitle>
            <button
              onClick={() => setShowWptModal(true)}
              disabled={recordedPoints.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-50"
            >
              <Plus size={14} /> Добави точка сега
            </button>
          </div>

          {waypoints.length === 0 ? (
            <div className="text-center py-8 text-stone-400 text-sm bg-stone-50 border border-dashed border-stone-200 rounded-xl">
              Няма добавени точки към този преход. Можете да добавяте чешми, хижи, върхове или критични места по време на записа.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {waypoints.map((wpt, idx) => {
                const typeObj = WAYPOINT_TYPES.find((t) => t.id === wpt.type) || WAYPOINT_TYPES[0];
                const Icon = typeObj.icon;
                return (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-white border border-stone-200 rounded-xl shadow-xs">
                    <div className={`p-2 rounded-lg ${typeObj.color}`}>
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-stone-800">{wpt.name}</div>
                      <div className="text-xs text-stone-500">
                        {formatCoord(wpt.lat, wpt.lon)}
                        {typeof wpt.ele === "number" ? ` · ${Math.round(wpt.ele)} м` : ""}
                      </div>
                      {wpt.desc && <div className="text-xs text-stone-600 mt-1 italic">{wpt.desc}</div>}
                    </div>
                    <button
                      onClick={() => setWaypoints((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-stone-400 hover:text-rose-600 p-1"
                      title="Изтрий точката"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: HISTORY OF RECORDED TRACKS */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <SectionTitle icon={RouteIcon}>Архив на вашите записани преходи</SectionTitle>

          {savedTracks.length === 0 ? (
            <div className="text-center py-10 text-stone-400 text-sm bg-stone-50 border border-dashed border-stone-200 rounded-xl">
              Нямате запазени GPS записи все още. Стартирайте тракера и запазете своя първи преход!
            </div>
          ) : (
            <div className="space-y-3">
              {savedTracks.map((item) => (
                <div key={item.name} className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white border border-stone-200 rounded-xl hover:border-emerald-300 transition-colors">
                  <div>
                    <div className="text-sm font-bold text-stone-800">{item.name}</div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      {fmtKm(item.data.stats.totalDistanceKm)} · +{fmtM(item.data.stats.totalElevationGainM)} ·{" "}
                      {new Date(item.savedAt).toLocaleDateString("bg-BG")} {new Date(item.savedAt).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleExportGpxFile(item.data, item.name)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-800 text-white text-xs font-bold hover:bg-stone-700"
                    >
                      <Download size={13} /> Свали GPX
                    </button>

                    <button
                      onClick={() => handleDeleteHistoryTrack(item.name)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      title="Изтрий запис"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: DROP WAYPOINT */}
      {showWptModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-extrabold text-stone-900 flex items-center gap-2">
                <MapPin size={18} className="text-emerald-700" /> Маркирай точка (POI)
              </h3>
              <button onClick={() => setShowWptModal(false)} className="text-stone-400 hover:text-stone-600">
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">Категория</label>
              <div className="grid grid-cols-2 gap-2">
                {WAYPOINT_TYPES.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setWptType(t.id)}
                      className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold border transition-colors ${
                        wptType === t.id ? "bg-emerald-50 border-emerald-600 text-emerald-900 ring-1 ring-emerald-500" : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <Icon size={16} /> {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">Име на точката</label>
              <input
                value={wptName}
                onChange={(e) => setWptName(e.target.value)}
                placeholder="напр. Чешма до пътеката, Заслон Ботeв"
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">Бележка (незадължително)</label>
              <textarea
                value={wptDesc}
                onChange={(e) => setWptDesc(e.target.value)}
                placeholder="Допълнителни детайли (водата питейна ли е, състояние...)"
                className="w-full border border-stone-300 rounded-lg p-2 text-sm h-20 resize-none focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t">
              <button
                onClick={handleSaveWaypoint}
                className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white py-2 rounded-lg font-bold text-sm"
              >
                Запази точка
              </button>
              <button
                onClick={() => setShowWptModal(false)}
                className="px-4 py-2 border border-stone-300 rounded-lg text-sm text-stone-600 font-semibold"
              >
                Отказ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SAVE TRACK */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-extrabold text-stone-900 flex items-center gap-2">
                <Save size={18} className="text-emerald-700" /> Запази записания преход
              </h3>
              <button onClick={() => setShowSaveModal(false)} className="text-stone-400 hover:text-stone-600">
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">Име на прехода</label>
              <input
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-stone-500">Изминато разстояние:</span>
                <span className="font-bold">{fmtKm(totalDistKm)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Денивелация:</span>
                <span className="font-bold text-amber-700">+{eleStats.gainM} м / -{eleStats.lossM} м</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Време:</span>
                <span className="font-bold">{formattedTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Точки на следата:</span>
                <span className="font-bold">{recordedPoints.length}</span>
              </div>
            </div>

            {savedSuccess ? (
              <div className="bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg p-3 text-center text-sm font-bold flex items-center justify-center gap-2">
                <Check size={18} /> Успешно запазено!
              </div>
            ) : (
              <div className="flex gap-2 pt-2 border-t">
                <button
                  onClick={handleSaveTrack}
                  className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white py-2 rounded-lg font-bold text-sm"
                >
                  Запази в ПЛАНИНА
                </button>
                <button
                  onClick={() => handleExportGpxFile()}
                  className="flex-1 bg-stone-800 hover:bg-stone-700 text-white py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-1"
                >
                  <Download size={14} /> Свали GPX
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

/* =========================================================================
   Interactive Tracker Canvas SVG Component
   ========================================================================= */
function TrackerCanvas({
  points,
  waypoints,
  isTracking,
  currentPos,
}: {
  points: GpxPoint[];
  waypoints: GpxWaypoint[];
  isTracking: boolean;
  currentPos: GpxPoint | null;
}) {
  const bounds = useMemo(() => computeBounds(points), [points]);

  if (points.length < 2) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-stone-400">
        <Compass size={48} className="mb-2 opacity-40 animate-pulse text-emerald-400" />
        <div className="font-bold text-sm text-stone-300">Очакване на GPS сигнал...</div>
        <div className="text-xs text-stone-500 mt-1 max-w-xs">
          Стартирайте записа или пуснете симулация, за да видите вашата следа на живата карта.
        </div>
      </div>
    );
  }

  const width = 600;
  const height = 260;
  const padding = 35;

  const minLat = bounds?.minLat ?? 0;
  const maxLat = bounds?.maxLat ?? 1;
  const minLon = bounds?.minLon ?? 0;
  const maxLon = bounds?.maxLon ?? 1;

  const latSpan = maxLat - minLat || 0.0001;
  const lonSpan = maxLon - minLon || 0.0001;

  const project = (lat: number, lon: number) => {
    const x = padding + ((lon - minLon) / lonSpan) * (width - 2 * padding);
    const y = height - padding - ((lat - minLat) / latSpan) * (height - 2 * padding);
    return { x, y };
  };

  const pathD = points
    .map((p, i) => {
      const { x, y } = project(p.lat, p.lon);
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  const lastPt = currentPos || points[points.length - 1];
  const currentScreen = project(lastPt.lat, lastPt.lon);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full rounded-xl">
      <defs>
        <radialGradient id="gpsPulse" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#059669" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Grid background lines */}
      <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="#334155" strokeWidth="0.5" strokeDasharray="4,4" />
      <line x1={width / 2} y1="0" x2={width / 2} y2={height} stroke="#334155" strokeWidth="0.5" strokeDasharray="4,4" />

      {/* Track line glow */}
      <path d={pathD} fill="none" stroke="#10b981" strokeWidth="6" strokeOpacity="0.3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Main Track line */}
      <path d={pathD} fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

      {/* Start Point Marker */}
      {points.length > 0 && (() => {
        const start = project(points[0].lat, points[0].lon);
        return (
          <g transform={`translate(${start.x}, ${start.y})`}>
            <circle r="6" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
            <text y="-10" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontWeight="bold">СТАРТ</text>
          </g>
        );
      })()}

      {/* Waypoints */}
      {waypoints.map((wpt, i) => {
        const { x, y } = project(wpt.lat, wpt.lon);
        return (
          <g key={i} transform={`translate(${x}, ${y})`}>
            <circle r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
            <text y="-8" textAnchor="middle" fill="#fde68a" fontSize="9" fontWeight="600">{wpt.name}</text>
          </g>
        );
      })}

      {/* Current Position Marker with Pulse Effect */}
      <g transform={`translate(${currentScreen.x}, ${currentScreen.y})`}>
        <circle r="16" fill="url(#gpsPulse)">
          <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0.2;0.8" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle r="6" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
        <circle r="2" fill="#ffffff" />
      </g>
    </svg>
  );
}
