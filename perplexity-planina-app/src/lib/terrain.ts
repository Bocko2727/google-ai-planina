/* =========================================================================
   Terrain Classification & Filtering Utility for Planina Routes
   Extracts and classifies terrain types from route metadata.
   ========================================================================= */

export type TerrainCategory = "forest" | "alpine" | "rocky" | "trail";

export interface TerrainOption {
  id: "all" | TerrainCategory;
  label: string;
  icon: string;
  description: string;
}

export const TERRAIN_OPTIONS: TerrainOption[] = [
  { id: "all", label: "Всички", icon: "🏞️", description: "Всички видове терен" },
  { id: "forest", label: "Горски", icon: "🌲", description: "Сенчести горски пътеки и букови/иглолистни гори" },
  { id: "alpine", label: "Алпийски", icon: "🏔️", description: "Високопланински бира, клекове и открити плата" },
  { id: "rocky", label: "Скалист", icon: "🪨", description: "Скалисти ръбове, сипеи, карст и технични участъци" },
  { id: "trail", label: "Пътека / Път", icon: "🥾", description: "Добре утъпкани пътеки, почвени и коларски пътища" },
];

/**
 * Returns array of matching TerrainCategory for a given route based on its metadata.
 */
export function getRouteTerrainCategories(route: any): TerrainCategory[] {
  const categories = new Set<TerrainCategory>();

  const explicitTerrain = (route.terrain || "").toLowerCase();
  const name = (route.name || "").toLowerCase();
  const region = (route.region || "").toLowerCase();
  const routeLine = (route.routeLine || "").toLowerCase();
  const suitedFor = (route.suitedFor || "").toLowerCase();
  const notes = (route.notesDefault || route.kmNote || route.assessment || "").toLowerCase();
  const difficulty = (route.difficulty || "").toLowerCase();
  const risksText = Array.isArray(route.risk?.points) 
    ? route.risk.points.join(" ").toLowerCase()
    : (route.risks || "").toLowerCase();

  const fullText = `${explicitTerrain} ${name} ${region} ${routeLine} ${suitedFor} ${notes} ${risksText} ${difficulty}`;

  // 1. Forest / Горски
  if (
    explicitTerrain.includes("гор") ||
    explicitTerrain.includes("лес") ||
    explicitTerrain.includes("сенч") ||
    explicitTerrain.includes("бук") ||
    fullText.includes("горски") ||
    fullText.includes("гора") ||
    fullText.includes("буков") ||
    fullText.includes("иглолистен") ||
    fullText.includes("сенчест") ||
    fullText.includes("каньон") ||
    fullText.includes("водопад") ||
    fullText.includes("река") ||
    region.includes("родопи") ||
    region.includes("средна гора") ||
    region.includes("странджа")
  ) {
    categories.add("forest");
  }

  // 2. Alpine / Алпийски
  if (
    explicitTerrain.includes("алпийск") ||
    explicitTerrain.includes("клек") ||
    explicitTerrain.includes("било") ||
    explicitTerrain.includes("високо") ||
    fullText.includes("алпийски") ||
    fullText.includes("било") ||
    fullText.includes("клеков") ||
    fullText.includes("клек") ||
    fullText.includes("връх") ||
    fullText.includes("вр.") ||
    fullText.includes("плато") ||
    fullText.includes("села") ||
    fullText.includes("мусала") ||
    fullText.includes("вихрен") ||
    fullText.includes("ботев") ||
    fullText.includes("мальовица") ||
    fullText.includes("безбог") ||
    fullText.includes("тевно") ||
    (route.gainM && route.gainM >= 700) ||
    region.includes("рила") ||
    region.includes("пирин") ||
    region.includes("стара планина")
  ) {
    categories.add("alpine");
  }

  // 3. Rocky / Скалист
  if (
    explicitTerrain.includes("скал") ||
    explicitTerrain.includes("сипе") ||
    explicitTerrain.includes("кам") ||
    explicitTerrain.includes("карст") ||
    explicitTerrain.includes("ръб") ||
    fullText.includes("скалист") ||
    fullText.includes("скали") ||
    fullText.includes("сипей") ||
    fullText.includes("сипеи") ||
    fullText.includes("каменист") ||
    fullText.includes("карст") ||
    fullText.includes("ръб") ||
    fullText.includes("траверс") ||
    fullText.includes("кончето") ||
    fullText.includes("стражите") ||
    difficulty.includes("висока") ||
    difficulty.includes("екстремна")
  ) {
    categories.add("rocky");
  }

  // 4. Trail & Dirt Road / Пътека и път
  if (
    explicitTerrain.includes("път") ||
    explicitTerrain.includes("кола") ||
    explicitTerrain.includes("пътек") ||
    explicitTerrain.includes("асфалт") ||
    explicitTerrain.includes("макадам") ||
    fullText.includes("пътека") ||
    fullText.includes("коларски") ||
    fullText.includes("почвен път") ||
    fullText.includes("черен път") ||
    fullText.includes("асфалт") ||
    fullText.includes("широк път") ||
    difficulty.includes("лесна") ||
    difficulty.includes("лесен")
  ) {
    categories.add("trail");
  }

  // Fallback defaults
  if (categories.size === 0) {
    categories.add("trail");
    if ((route.gainM && route.gainM > 600) || region.includes("рила") || region.includes("пирин")) {
      categories.add("alpine");
    } else {
      categories.add("forest");
    }
  }

  return Array.from(categories);
}

/**
 * Checks if a route matches a given terrain filter ('all' or 'forest'|'alpine'|'rocky'|'trail')
 */
export function matchesTerrainFilter(route: any, filter: string): boolean {
  if (!filter || filter === "all") return true;
  const routeTerrains = getRouteTerrainCategories(route);
  return routeTerrains.includes(filter as TerrainCategory);
}
