import { useEffect, useMemo, useState } from "react";
import { Calendar, Users, Clock, MapPin, Mountain, Phone, Package, Save, ArrowLeft, Ruler, Bus, Home, Check, Navigation } from "lucide-react";

import type { DetailedRoute } from "../../types/route";
import type { TransportLeg, TripInput, TripPlan } from "../../lib/trip-planner/types";
import { buildTripPlan } from "../../lib/trip-planner/planner";
import { saveTrip } from "../../services/tripService";
import { todayISO } from "../../lib/utils";
import { ModalShell } from "../ui/ModalShell";
import { DifficultyBadge } from "../ui/DifficultyBadge";
import { SectionTitle } from "../ui/SectionTitle";
import { SmartItineraryBuilder } from "./SmartItineraryBuilder";

interface TripPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  routes: DetailedRoute[];
  initialRouteId?: string;
}

function defaultInput(routes: DetailedRoute[], routeId?: string): TripInput {
  const route = routes.find((r) => r.id === routeId) || routes[0];
  return {
    routeId: route?.id || "",
    startDate: /^\d{4}-\d{2}-\d{2}$/.test(route?.dateStart || "") ? route.dateStart : todayISO(),
    groupSize: 2,
    departureTime: "06:30",
    returnTime: "18:00",
    notes: "",
  };
}

export function TripPlannerModal({ isOpen, onClose, routes, initialRouteId }: TripPlannerModalProps) {
  const [input, setInput] = useState<TripInput>(() => defaultInput(routes, initialRouteId));
  const [planGenerated, setPlanGenerated] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setInput(defaultInput(routes, initialRouteId));
    setPlanGenerated(false);
  }, [isOpen, initialRouteId, routes]);

  const selectedRoute = useMemo(() => routes.find((r) => r.id === input.routeId) || routes[0], [routes, input.routeId]);

  if (!isOpen) return null;

  const update = <K extends keyof TripInput>(key: K, value: TripInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const title = selectedRoute ? `План "От Вкъщи до Вкъщи": ${selectedRoute.name}` : "Планирай преход";

  return (
    <ModalShell title={title} icon={Navigation} onClose={onClose} wide>
      <div className="space-y-4">
        {/* Route Picker */}
        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5 space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wide text-stone-600">
            Изберете Маршрут за Планиране:
          </label>
          <select
            value={input.routeId}
            onChange={(e) => update("routeId", e.target.value)}
            className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm font-bold bg-white focus:outline-none focus:border-emerald-600"
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.region || "България"}) — {r.difficulty || "Средна"}
              </option>
            ))}
          </select>
          {selectedRoute && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 pt-1">
              <DifficultyBadge difficulty={selectedRoute.difficulty} />
              <span>{selectedRoute.distanceKm ? `${selectedRoute.distanceKm} км` : "дистанция: N/A"}</span>
              <span>·</span>
              <span>Денивелация: +{selectedRoute.gainM || 0}м</span>
              <span>·</span>
              <span>Изходен пункт: {selectedRoute.from || "Планината"}</span>
            </div>
          )}
        </div>

        {/* Embedded Smart Itinerary Builder */}
        {selectedRoute && (
          <SmartItineraryBuilder route={selectedRoute} />
        )}
      </div>
    </ModalShell>
  );
}
