/* =========================================================================
   Bulgaria Door-to-Door Mountain Transport & Itinerary Engine
   Calculates complete journey from any home city in Bulgaria to any trailhead,
   including BDZ trains, Intercity buses, local mountain shuttles, cable cars,
   and return connection deadlines.
   ========================================================================= */

export interface CityLocation {
  id: string;
  name: string;
  region: string;
  majorStation: string;
}

export const BULGARIAN_CITIES: CityLocation[] = [
  { id: "sofia", name: "София", region: "София-град", majorStation: "Централна гара София / ЦА София" },
  { id: "plovdiv", name: "Пловдив", region: "Пловдив", majorStation: "ЖП гара Пловдив / Автогара Юг / Родопи" },
  { id: "varna", name: "Варна", region: "Варна", majorStation: "ЖП гара Варна / Автогара Варна" },
  { id: "burgas", name: "Бургас", region: "Бургас", majorStation: "ЖП гара Бургас / Автогара Юг" },
  { id: "ruse", name: "Русе", region: "Русе", majorStation: "ЖП гара Русе / Автогара Русе" },
  { id: "stara-zagora", name: "Стара Загора", region: "Стара Загора", majorStation: "ЖП гара Стара Загора" },
  { id: "pleven", name: "Плевен", region: "Плевен", majorStation: "ЖП гара Плевен" },
  { id: "blagoevgrad", name: "Благоевград", region: "Благоевград", majorStation: "ЖП гара / Автогара Благоевград" },
  { id: "veliko-tarnovo", name: "Велико Търново", region: "Велико Търново", majorStation: "ЖП гара Г. Оряховица / В. Търново" },
  { id: "pazardzhik", name: "Пазарджик", region: "Пазарджик", majorStation: "ЖП гара Пазарджик" },
  { id: "pernik", name: "Перник", region: "Перник", majorStation: "ЖП гара Перник" },
  { id: "vratsa", name: "Враца", region: "Враца", majorStation: "ЖП гара Враца" },
  { id: "gabrovo", name: "Габрово", region: "Габрово", majorStation: "Автогара / ЖП гара Габрово" },
  { id: "sliven", name: "Сливен", region: "Сливен", majorStation: "ЖП гара Сливен" },
  { id: "dupnitsa", name: "Дупница", region: "Кюстендил", majorStation: "ЖП / Автогара Дупница" },
  { id: "samokov", name: "Самоков", region: "Софийска", majorStation: "Автогара Самоков" },
  { id: "bansko", name: "Банско", region: "Благоевград", majorStation: "ЖП / Автогара Банско" },
  { id: "smolyan", name: "Смолян", region: "Смолян", majorStation: "Автогара Смолян" },
  { id: "kazanlak", name: "Казанлък", region: "Стара Загора", majorStation: "ЖП гара Казанлък" },
  { id: "karlovo", name: "Карлово", region: "Пловдив", majorStation: "ЖП гара Карлово" },
  { id: "kyustendil", name: "Кюстендил", region: "Кюстендил", majorStation: "ЖП гара Кюстендил" },
  { id: "troyan", name: "Троян", region: "Ловеч", majorStation: "ЖП / Автогара Троян" },
  { id: "montana", name: "Монтана", region: "Монтана", majorStation: "ЖП гара Монтана" },
  { id: "dobrich", name: "Добрич", region: "Добрич", majorStation: "Автогара Добрич" },
  { id: "shumen", name: "Шумен", region: "Шумен", majorStation: "ЖП гара Шумен" },
  { id: "yambol", name: "Ямбол", region: "Ямбол", majorStation: "ЖП гара Ямбол" },
  { id: "kardzhali", name: "Кърджали", region: "Кърджали", majorStation: "Автогара Кърджали" },
];

export interface DoorToDoorStep {
  stepNumber: number;
  type: "home_departure" | "intercity_transit" | "local_shuttle" | "cable_car" | "hike_start" | "hike_descent" | "return_shuttle" | "return_intercity" | "home_arrival";
  mode: "train" | "bus" | "shuttle" | "car" | "lift" | "foot";
  title: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  durationMins: number;
  distanceKm?: number;
  scheduleDetails: string;
  costEstimateBgN?: number;
  operatorCompany?: string;
  lineNumber?: string;
  criticalNotice?: string;
}

export interface FullDoorToDoorPlan {
  originCity: string;
  destinationRoute: string;
  mountainRegion: string;
  travelModePreference: "public" | "car";
  outwardSteps: DoorToDoorStep[];
  hikeDurationHours: number;
  returnSteps: DoorToDoorStep[];
  totalTravelTimeMinutes: number;
  totalDistanceKm: number;
  estimatedCostBgn: number;
  lastPossibleReturnDeparture: string;
  emergencyDeadlineTime: string;
}

/**
 * Route-specific Bulgarian mountain transport guide helper
 */
export function generateDoorToDoorPlan(
  originCityName: string,
  route: any,
  preferredMode: "public" | "car" = "public",
  departureTimeStr: string = "06:30",
  paceMultiplier: number = 1.0,
  breakMinutes: number = 15
): FullDoorToDoorPlan {
  const origin = originCityName.trim() || "София";
  const routeId = route.id || "";
  const routeName = route.name || "Планински преход";
  const region = route.region || "Рила";
  const trailhead = route.from || route.name || "Изходна точка";
  const distanceKm = route.distanceKm || 12;
  const gainM = route.gainM || 600;

  // Base hiking time calculation adjusted for pace & rest breaks
  const baseHikeHours = (distanceKm / 4.0) + (gainM / 400.0);
  const pureWalkingHours = baseHikeHours / Math.max(0.5, paceMultiplier);
  const pureWalkingMins = Math.round(pureWalkingHours * 60);
  const totalHikeMins = pureWalkingMins + Math.max(0, breakMinutes);
  const hikeHours = Math.round((totalHikeMins / 60) * 10) / 10;
  const hikeMins = totalHikeMins;

  // Ascent / Descent breakdown
  const ascentHours = Math.round(((gainM / 400.0) / Math.max(0.5, paceMultiplier)) * 10) / 10;
  const descentHours = Math.round((((distanceKm / 4.0) / 2) / Math.max(0.5, paceMultiplier)) * 10) / 10;
  const hikeDetailsText = `🥾 Времетраене на прехода: ~${hikeHours} ч. общо (${Math.floor(pureWalkingMins / 60)}ч ${pureWalkingMins % 60}мин чисто ходене + ${breakMinutes} мин. почивки). ⛰️ Изкачване (+${gainM}м): ~${ascentHours} ч. | Слизане: ~${descentHours} ч. | Дистанция: ${distanceKm} км.`;

  const [depH, depM] = departureTimeStr.split(":").map(Number);
  let currentMins = depH * 60 + depM;

  const addTime = (mins: number) => {
    const start = currentMins;
    currentMins += mins;
    const startH = Math.floor(start / 60) % 24;
    const startM_ = Math.round(start % 60);
    const endH = Math.floor(currentMins / 60) % 24;
    const endM_ = Math.round(currentMins % 60);
    return {
      dep: `${String(startH).padStart(2, "0")}:${String(startM_).padStart(2, "0")}`,
      arr: `${String(endH).padStart(2, "0")}:${String(endM_).padStart(2, "0")}`,
    };
  };

  const fmtMins = (m: number) => {
    const h = Math.floor(m / 60) % 24;
    const min = Math.round(m % 60);
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  };

  const outwardSteps: DoorToDoorStep[] = [];
  const returnSteps: DoorToDoorStep[] = [];
  let totalCost = 0;
  let lastReturnDeparture = "Гъвкаво (Личен автомобил)";

  const isCar = preferredMode === "car";

  if (isCar) {
    // Car Routing logic
    let driveMins = 90;
    let driveKm = 80;
    let fuelCost = 25;

    if (origin.includes("София")) {
      if (region.includes("Рила")) { driveMins = 80; driveKm = 85; fuelCost = 26; }
      else if (region.includes("Пирин")) { driveMins = 140; driveKm = 160; fuelCost = 45; }
      else if (region.includes("Родопи")) { driveMins = 150; driveKm = 180; fuelCost = 50; }
      else if (region.includes("Стара планина")) { driveMins = 110; driveKm = 130; fuelCost = 38; }
    } else if (origin.includes("Пловдив")) {
      if (region.includes("Родопи")) { driveMins = 50; driveKm = 50; fuelCost = 16; }
      else if (region.includes("Рила")) { driveMins = 120; driveKm = 130; fuelCost = 38; }
      else if (region.includes("Пирин")) { driveMins = 130; driveKm = 150; fuelCost = 42; }
      else if (region.includes("Стара планина")) { driveMins = 65; driveKm = 65; fuelCost = 20; }
    } else {
      driveMins = 120; driveKm = 140; fuelCost = 40;
    }

    const t1 = addTime(driveMins);
    outwardSteps.push({
      stepNumber: 1,
      type: "intercity_transit",
      mode: "car",
      title: `Пътуване с личен автомобил от ${origin}`,
      from: `${origin} (Домашен адрес)`,
      to: `${trailhead} (Паркинг)`,
      departureTime: t1.dep,
      arrivalTime: t1.arr,
      durationMins: driveMins,
      distanceKm: driveKm,
      scheduleDetails: `Пътни условия: Поддържан асфалтов път до изходния пункт. Проверете за паркинг такса (обикновено 3–5 лв/ден).`,
      costEstimateBgN: fuelCost,
      operatorCompany: "Личен автомобил",
    });

    totalCost += fuelCost;

    // Hike Start
    const hikeT = addTime(hikeMins);
    outwardSteps.push({
      stepNumber: 2,
      type: "hike_start",
      mode: "foot",
      title: `Основен планински преход: ${routeName}`,
      from: trailhead,
      to: route.to || routeName,
      departureTime: hikeT.dep,
      arrivalTime: hikeT.arr,
      durationMins: hikeMins,
      distanceKm: distanceKm,
      scheduleDetails: hikeDetailsText,
    });

    // Return Car drive
    const retT = addTime(driveMins);
    returnSteps.push({
      stepNumber: 3,
      type: "return_intercity",
      mode: "car",
      title: `Обратен път с колата до ${origin}`,
      from: `${trailhead} (Паркинг)`,
      to: `${origin} (У дома)`,
      departureTime: retT.dep,
      arrivalTime: retT.arr,
      durationMins: driveMins,
      distanceKm: driveKm,
      scheduleDetails: `Прибиране с автомобил. Направете кратка почивка за кафе на бензиностанция.`,
      costEstimateBgN: 0,
      operatorCompany: "Личен автомобил",
    });

  } else {
    // PUBLIC TRANSPORT ROUTING (BDZ / Intercity Buses / Shuttles / Lift)
    // Detailed timetable & carrier database by route & region
    let baseTown = "Дупница";
    let intercityMode: "train" | "bus" = "train";
    let intercityMins = 75;
    let intercityCost = 8.5;
    let intercityCompany = "БДЖ - Пътнически превози ЕООД";
    let intercityLine = "Бърз Влак БВ 5621";
    let scheduleInfo = `БДЖ БВ 5621 (${origin} 06:40 ➔ Дупница 07:55, билет 8.50 лв)`;

    let localShuttleCompany = "Струма 11 ООД";
    let localShuttleLine = "Автобусна линия #2";
    let localShuttleInfo = "Маршрутка Дупница ➔ Сапарева баня ➔ Паничище (35 мин, 5 лв)";

    let liftCompany = "";
    let liftLine = "";
    let liftOrFinalInfo = "";

    let retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
    let retIntercityLine = "Бърз Влак БВ 5624";
    let retIntercityInfo = "Обратен влак БДЖ БВ 5624 (Дупница 18:20 ➔ София 19:38)";
    lastReturnDeparture = "18:20 ч.";

    // Route-specific transport resolution logic
    if (routeId === "belmeken" || routeName.includes("Белмекен")) {
      baseTown = "Костенец";
      intercityMode = "train";
      intercityMins = 72;
      intercityCost = 8.2;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Бърз Влак БВ 8601";
      scheduleInfo = `БДЖ Влак БВ 8601 (${origin} 06:30 ➔ Костенец 07:42, билет 8.20 лв)`;

      localShuttleCompany = "Костенец Транс ЕООД";
      localShuttleLine = "Местен планински курс #1";
      localShuttleInfo = "Планинска маршрутка Гара Костенец ➔ Язовир Белмекен / х. Белмекен (45 мин, 6.00 лв)";

      liftOrFinalInfo = "Без лифт — пешеходен преход по р. Крайна през х. Белмекен до Юндола";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Теснолинейка КПВ 16102 'Юндола' + Влак БВ 8612";
      retIntercityInfo = "Родопска теснолинейка от гара Юндола (16:18) ➔ Септември (18:25), прекачване за БВ 8612 ➔ София (20:20)";
      lastReturnDeparture = "16:18 ч. (гара Юндола)";

    } else if (routeId === "rodopi-orfey" || routeName.includes("Орфей") || routeName.includes("Каньонът на водопадите")) {
      baseTown = "Смолян";
      intercityMode = "bus";
      intercityMins = 255;
      intercityCost = 22.0;
      intercityCompany = "Смолян Автотранс АД";
      intercityLine = "Директен автолиния София–Смолян";
      scheduleInfo = `Автобус ${origin} (ЦА 08:00) ➔ Смолян Автогара (12:15, 22.00 лв)`;

      localShuttleCompany = "Експрес Смолян ЕООД";
      localShuttleLine = "Градска/крайградска линия #3";
      localShuttleInfo = "Местна маршрутка Смолян ➔ Каньона на водопадите / х. Перелик (20 мин, 4.00 лв)";

      retIntercityCompany = "Смолян Автотранс АД / Родопи Авто ООД";
      retIntercityLine = "Вечерен курс Смолян–София";
      retIntercityInfo = "Директен автобус Смолян (16:30) ➔ София Централна Автогара (20:45)";
      lastReturnDeparture = "16:30 ч.";

    } else if (routeId.includes("bezbog") || routeName.includes("Безбог") || routeId === "P10") {
      baseTown = "Добринище";
      intercityMode = "bus";
      intercityMins = 165;
      intercityCost = 18.0;
      intercityCompany = "Юнион Ивкони ООД / Груп Плюс ЕООД";
      intercityLine = "Експресна линия София–Банско–Добринище";
      scheduleInfo = `Автобус ${origin} (ЦА 07:30) ➔ Банско/Добринище (10:15, 18.00 лв)`;

      localShuttleCompany = "Добринище Транс ЕООД";
      localShuttleLine = "Планинска маршрутка #1";
      localShuttleInfo = "Шатъл Добринище ➔ х. Гоце Делчев (20 мин, 4.00 лв)";

      liftCompany = "Юлен АД / Безбог Лифт";
      liftLine = "Двуседалков лифт Гоце Делчев - Безбог";
      liftOrFinalInfo = "Седалков лифт х. Гоце Делчев (1480м) ➔ х. Безбог (2240м), 25 мин, 22 лв двупосочен";

      retIntercityCompany = "Юнион Ивкони ООД";
      retIntercityLine = "Вечерен курс Добринище–София";
      retIntercityInfo = "Обратен автобус Добринище (17:30) ➔ София (20:30, 18.00 лв)";
      lastReturnDeparture = "16:45 ч. (последен лифт от х. Безбог!)";

    } else if (routeName.includes("Мальовица")) {
      baseTown = "Самоков";
      intercityMode = "bus";
      intercityMins = 60;
      intercityCost = 7.0;
      intercityCompany = "Боровец Експрес ЕООД";
      intercityLine = "Автобусна линия София (Автогара Юг) – Самоков";
      scheduleInfo = `Автобус ${origin} (Автогара Юг) ➔ Автогара Самоков (07:00 ➔ 08:00, 7.00 лв)`;

      localShuttleCompany = "Рила Експрес ООД";
      localShuttleLine = "Маршрутка Самоков – Говедарци – ЦПШ Мальовица";
      localShuttleInfo = "Утринен курс Автогара Самоков ➔ ЦПШ Мальовица (08:15 ➔ 09:00, 6.00 лв)";

      retIntercityCompany = "Боровец Експрес ЕООД / Рила Експрес ООД";
      retIntercityLine = "Маршрутка Мальовица–Самоков + Бус за София";
      retIntercityInfo = "Обратна маршрутка ЦПШ Мальовица (16:15) ➔ Самоков (17:00) ➔ Автобус за София (17:30 ➔ 18:30)";
      lastReturnDeparture = "16:15 ч. (от ЦПШ Мальовица)";

    } else if (routeName.includes("Мусала") || routeName.includes("Боровец") || routeName.includes("Ястребец")) {
      baseTown = "Боровец / Самоков";
      intercityMode = "bus";
      intercityMins = 60;
      intercityCost = 7.0;
      intercityCompany = "Боровец Експрес ЕООД";
      intercityLine = "Линия София (Юг) – Самоков";
      scheduleInfo = `Автобус ${origin} (Автогара Юг) ➔ Автогара Самоков (07:00 ➔ 08:00, 7.00 лв)`;

      localShuttleCompany = "Боровец Автотранс ЕООД";
      localShuttleLine = "Маршрутка Самоков – Боровец";
      localShuttleInfo = "Местна маршрутка Самоков ➔ Боровец (08:15 ➔ 08:30, 2.50 лв)";

      liftCompany = "Бороспорт АД";
      liftLine = "Кабинков лифт 'Ястребец'";
      liftOrFinalInfo = "Кабинков лифт Боровец ➔ Връх Ястребец (2369м), 25 мин, 30 лв двупосочен";

      retIntercityCompany = "Боровец Експрес ЕООД";
      retIntercityLine = "Вечерен курс Боровец–Самоков–София";
      retIntercityInfo = "Последен кабинков лифт (16:30) ➔ Маршрутка Боровец–Самоков (17:00) ➔ Автобус за София (17:30 ➔ 18:30)";
      lastReturnDeparture = "16:30 ч. (последен лифт Ястребец)";

    } else if (routeName.includes("Рилски манастир")) {
      baseTown = "Рилски манастир";
      intercityMode = "bus";
      intercityMins = 120;
      intercityCost = 14.0;
      intercityCompany = "Рила Експрес ООД";
      intercityLine = "Директна автолиния София (Овча Купел) – Рилски манастир";
      scheduleInfo = `Директен автобус ${origin} (Овча Купел 10:20) ➔ Рилски манастир (12:20, 14.00 лв)`;

      localShuttleCompany = "Пешеходен преход";
      localShuttleLine = "–";
      localShuttleInfo = "Пешеходният старт е директно от паркинга зад Рилския манастир";

      retIntercityCompany = "Рила Експрес ООД";
      retIntercityLine = "Директен обратен курс Рилски манастир – София";
      retIntercityInfo = "Обратен директен автобус Рилски манастир (15:00) ➔ София Овча Купел (17:10, 14.00 лв)";
      lastReturnDeparture = "15:00 ч. (от Рилски манастир)";

    } else if (region.includes("Рила")) {
      // 7 Rila Lakes / Skakavitsa / Ivan Vazov
      baseTown = "Дупница / Сапарева баня";
      intercityMode = "train";
      intercityMins = 75;
      intercityCost = 8.5;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Бърз Влак БВ 5621";
      scheduleInfo = `БДЖ БВ 5621 (${origin} 06:40 ➔ Дупница 07:55, билет 8.50 лв)`;

      localShuttleCompany = "Струма 11 ООД";
      localShuttleLine = "Маршрутка Дупница – Сапарева баня – Паничище";
      localShuttleInfo = "Планинска маршрутка Дупница ➔ Сапарева баня ➔ Паничище (35 мин, 5.00 лв)";

      liftCompany = "Рилски езера Лифт АД";
      liftLine = "Двуседалков лифт Паничище - х. Рилски езера";
      liftOrFinalInfo = "Седалков лифт Паничище (1580м) ➔ х. Рилски езера (2150м), 20 мин, 25 лв двупосочен";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Бърз Влак БВ 5624";
      retIntercityInfo = "Обратна маршрутка Паничище–Дупница (17:15) ➔ Влак БВ 5624 Дупница (18:20) ➔ София (19:38)";
      lastReturnDeparture = "16:30 ч. (последен лифт от Рилски езера)";

    } else if (routeId === "S01" || routeId === "S02" || routeName.includes("Понор")) {
      baseTown = "Гара Лакатник";
      intercityMode = "train";
      intercityMins = 53;
      intercityCost = 4.2;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Бърз Влак БВ 2611";
      scheduleInfo = `БДЖ Влак БВ 2611 (${origin} 06:55 ➔ Гара Лакатник 07:48, 4.20 лв)`;

      localShuttleCompany = "Пешеходен достъп";
      localShuttleLine = "–";
      localShuttleInfo = "Тръгване пеша директно от перона на жп гара Лакатник към карстовото плато Понор";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Бърз Влак БВ 2614";
      retIntercityInfo = "Обратен влак БВ 2614 Лакатник (17:18) ➔ София Централна гара (18:12, 4.20 лв)";
      lastReturnDeparture = "17:18 ч. (гара Лакатник)";

    } else if (routeId === "S03" || routeName.includes("Козница")) {
      baseTown = "Гара Бов";
      intercityMode = "train";
      intercityMins = 55;
      intercityCost = 3.8;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Крайградски Пътнически Влак КПВ 20203";
      scheduleInfo = `БДЖ Влак КПВ 20203 (${origin} 07:20 ➔ Гара Бов 08:15, 3.80 лв)`;

      localShuttleCompany = "Пешеходен достъп";
      localShuttleLine = "–";
      localShuttleInfo = "Пешеходен преход директно от Гара Бов по пътеката за връх Козница";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Бърз Влак БВ 2614";
      retIntercityInfo = "Обратен влак БВ 2614 Гара Бов (17:28) ➔ София (18:12, 3.80 лв)";
      lastReturnDeparture = "17:28 ч. (гара Бов)";

    } else if (routeId === "S04" || routeName.includes("Врачански") || routeName.includes("Враца")) {
      baseTown = "Враца / Згориград";
      intercityMode = "train";
      intercityMins = 117;
      intercityCost = 8.5;
      intercityCompany = "БДЖ - Пътнически превози ЕООД / Автоекспрес Враца ЕООД";
      intercityLine = "Бърз Влак БВ 7620";
      scheduleInfo = `БДЖ Влак БВ 7620 (${origin} 07:15 ➔ Враца 09:12, 8.50 лв)`;

      localShuttleCompany = "Автобусни превози Враца ЕООД";
      localShuttleLine = "Градска/крайградска линия #10";
      localShuttleInfo = "Автобус Враца Автогара ➔ с. Згориград / пещера Леденика (09:30 ➔ 09:55, 2.50 лв)";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Бърз Влак БВ 7623";
      retIntercityInfo = "Автобус Леденика–Враца (16:45) ➔ Влак БВ 7623 Враца (17:45) ➔ София (19:42)";
      lastReturnDeparture = "16:45 ч. (от Леденика)";

    } else if (routeId === "S05" || routeName.includes("Мургаш")) {
      baseTown = "Бухово / Желява";
      intercityMode = "bus";
      intercityMins = 45;
      intercityCost = 1.6;
      intercityCompany = "Столичен Автотранспорт ЕАД";
      intercityLine = "Градска автобусна линия #90";
      scheduleInfo = `Градски автобус #90 (МС 'Хаджи Димитър' 07:15 ➔ гр. Бухово 08:00, 1.60 лв)`;

      localShuttleCompany = "Пешеходен достъп";
      localShuttleLine = "–";
      localShuttleInfo = "Тръгване пеша от площада на гр. Бухово към х. Мургаш";

      retIntercityCompany = "Столичен Автотранспорт ЕАД";
      retIntercityLine = "Градска автобусна линия #90";
      retIntercityInfo = "Обратен автобус #90 Бухово (17:30) ➔ София (18:15, 1.60 лв)";
      lastReturnDeparture = "17:30 ч.";

    } else if (routeId === "S06" || routeId === "S07" || routeId === "S08" || routeId === "S09" || routeId === "S10" || region.includes("Стара планина")) {
      baseTown = "Подбалкански жп гари (Челопеч / Антон / Клисура / Розино / Сопот / Карлово)";
      intercityMode = "train";
      intercityMins = 110;
      intercityCost = 8.6;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Подбалкански Бърз Влак БВ 3601";
      scheduleInfo = `БДЖ Влак БВ 3601 (${origin} 07:00 ➔ Клисура 08:58 ➔ Розино 09:08 ➔ Карлово 09:25, 8.60 лв)`;

      localShuttleCompany = "Местна маршрутка / Лифт Сопот";
      localShuttleLine = "Местен превоз / Лифт 'Незабравка'";
      localShuttleInfo = "Местен шатъл до началната точка на прехода или седалков лифт Сопот (ВМЗ Сопот АД, 20.00 лв)";

      liftCompany = routeName.includes("Сопот") || routeId === "stryama-kamenitsa" ? "ВМЗ Сопот АД" : "";
      liftLine = routeName.includes("Сопот") || routeId === "stryama-kamenitsa" ? "Седалков лифт 'Незабравка'" : "";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Подбалкански Бърз Влак БВ 3624";
      retIntercityInfo = "Обратен подбалкански влак БВ 3624 (Карлово 17:10 ➔ Розино 17:28 ➔ Клисура 17:38 ➔ София 19:40)";
      lastReturnDeparture = "17:28 ч. (гара Розино/Клисура)";

    } else if (region.includes("Пирин") || routeId.includes("P0")) {
      baseTown = "Банско / Кресна";
      intercityMode = "bus";
      intercityMins = 160;
      intercityCost = 18.0;
      intercityCompany = "Юнион Ивкони ООД";
      intercityLine = "Автобусна линия София–Банско";
      scheduleInfo = `Автобус ${origin} (ЦА 07:30) ➔ Банско (10:10, 18.00 лв)`;

      localShuttleCompany = "Банско Автотранс ЕООД";
      localShuttleLine = "Летен планински бус #1";
      localShuttleInfo = "Планинска маршрутка Банско ➔ х. Вихрен (10:30 ➔ 11:10, 6.00 лв)";

      retIntercityCompany = "Юнион Ивкони ООД";
      retIntercityLine = "Вечерен курс Банско–София";
      retIntercityInfo = "Шатъл х. Вихрен (17:00) ➔ Банско ➔ Автобус за София (18:00 ➔ 20:45)";
      lastReturnDeparture = "17:00 ч. (от х. Вихрен)";

    } else if (region.includes("Осогово") || routeId.includes("O0") || routeId === "izvora-gotsev-vrah") {
      baseTown = "Кюстендил / Гоце Делчев";
      intercityMode = "train";
      intercityMins = 140;
      intercityCost = 7.5;
      intercityCompany = "БДЖ - Пътнически превози ЕООД";
      intercityLine = "Крайградски Влак КПВ 60201";
      scheduleInfo = `БДЖ КПВ 60201 (${origin} 07:15 ➔ Кюстендил 09:38, 7.50 лв)`;

      localShuttleCompany = "Кюстендил Автотранс ЕООД";
      localShuttleLine = "Автобусна линия #5";
      localShuttleInfo = "Местна маршрутка Кюстендил ➔ с. Богослов / х. Осогово (10:00 ➔ 10:35, 4.00 лв)";

      retIntercityCompany = "БДЖ - Пътнически превози ЕООД";
      retIntercityLine = "Крайградски Влак КПВ 60206";
      retIntercityInfo = "Маршрутка х. Осогово–Кюстендил (16:30) ➔ Влак КПВ 60206 Кюстендил (17:25) ➔ София (19:48)";
      lastReturnDeparture = "16:30 ч. (от х. Осогово)";

    } else if (region.includes("Витоша")) {
      baseTown = "София (МС Витоша / МС Красно село)";
      intercityMode = "bus";
      intercityMins = 35;
      intercityCost = 1.6;
      intercityCompany = "Столичен Автотранспорт ЕАД";
      intercityLine = "Планинска автобусна линия #66 / #63";
      scheduleInfo = `Градски планински автобус #66 (МС Витоша 07:45 ➔ х. Алеко 08:30, 1.60 лв)`;

      localShuttleCompany = "Витоша Ски АД";
      localShuttleLine = "Симеоновски кабинков лифт";
      localShuttleInfo = "Кабинков лифт Симеоново ➔ х. Алеко (25 мин, 17.00 лв двупосочен)";

      retIntercityCompany = "Столичен Автотранспорт ЕАД";
      retIntercityLine = "Планински автобус #66";
      retIntercityInfo = "Обратен автобус #66 х. Алеко (17:15) ➔ МС Витоша (18:00, 1.60 лв)";
      lastReturnDeparture = "17:15 ч. (от х. Алеко)";
    }

    // Adjust for non-Sofia origin cities
    if (!origin.includes("София")) {
      if (origin.includes("Пловдив")) {
        scheduleInfo = `БДЖ Влак / Автобус от ${origin} (07:15) ➔ ${baseTown} (08:30, билет ~9.00 лв)`;
        intercityCompany = "БДЖ / Хеброс Бус ООД";
      } else if (origin.includes("Благоевград")) {
        scheduleInfo = `Автобусна линия ${origin} ➔ ${baseTown} (07:30 ➔ 08:40, 6.00 лв)`;
        intercityCompany = "Пътнически превози АД - Благоевград";
      } else if (origin.includes("Враца")) {
        scheduleInfo = `Влак / Автобус от ${origin} ➔ ${baseTown} (07:30 ➔ 08:45, 7.00 лв)`;
        intercityCompany = "Автобусни превози Враца ЕООД / БДЖ";
      }
    }

    // Step 1: Intercity Transit
    const step1 = addTime(intercityMins);
    outwardSteps.push({
      stepNumber: 1,
      type: "intercity_transit",
      mode: intercityMode,
      title: `1. Междуградски транспорт от ${origin} до ${baseTown}`,
      from: `${origin} (Централна Гара/Автогара)`,
      to: baseTown,
      departureTime: step1.dep,
      arrivalTime: step1.arr,
      durationMins: intercityMins,
      scheduleDetails: scheduleInfo,
      costEstimateBgN: intercityCost,
      operatorCompany: intercityCompany,
      lineNumber: intercityLine,
    });
    totalCost += intercityCost;

    // Step 2: Local Shuttle
    const step2 = addTime(30);
    outwardSteps.push({
      stepNumber: 2,
      type: "local_shuttle",
      mode: "shuttle",
      title: `2. Местна маршрутка / трансфер до началната точка`,
      from: baseTown,
      to: `Подножие / Старт на ${trailhead}`,
      departureTime: step2.dep,
      arrivalTime: step2.arr,
      durationMins: 30,
      scheduleDetails: localShuttleInfo,
      costEstimateBgN: 5.0,
      operatorCompany: localShuttleCompany,
      lineNumber: localShuttleLine,
    });
    totalCost += 5.0;

    // Step 3: Cable car / Lift if applicable
    if (liftOrFinalInfo.includes("лифт") || liftOrFinalInfo.includes("Лифт")) {
      const step3 = addTime(25);
      outwardSteps.push({
        stepNumber: 3,
        type: "cable_car",
        mode: "lift",
        title: `3. Качване с планински лифт / въжена линия`,
        from: `Долна лифтова станция`,
        to: `Горна станция (${trailhead})`,
        departureTime: step3.dep,
        arrivalTime: step3.arr,
        durationMins: 25,
        scheduleDetails: liftOrFinalInfo,
        costEstimateBgN: 22.0,
        operatorCompany: liftCompany || "Планински лифтове АД",
        lineNumber: liftLine || "Въжена линия",
      });
      totalCost += 22.0;
    }

    // Step 4: Main Hike
    const hikeT = addTime(hikeMins);
    outwardSteps.push({
      stepNumber: outwardSteps.length + 1,
      type: "hike_start",
      mode: "foot",
      title: `4. Основен пешеходен преход: ${routeName}`,
      from: trailhead,
      to: route.to || routeName,
      departureTime: hikeT.dep,
      arrivalTime: hikeT.arr,
      durationMins: hikeMins,
      distanceKm: distanceKm,
      scheduleDetails: hikeDetailsText,
    });

    // Step 5: Return Shuttle / Lift
    const retLift = addTime(30);
    returnSteps.push({
      stepNumber: 1,
      type: "return_shuttle",
      mode: "shuttle",
      title: `1. Обратно слизане с лифт / маршрутка до ${baseTown}`,
      from: trailhead,
      to: baseTown,
      departureTime: retLift.dep,
      arrivalTime: retLift.arr,
      durationMins: 30,
      scheduleDetails: `Последен лифт / последна маршрутка до гарата/автогарата в ${baseTown}.`,
      operatorCompany: liftCompany || localShuttleCompany,
      criticalNotice: `⚠️ КРИТИЧЕН СРОК: Последен трансфер от подножието заминава в ${lastReturnDeparture}! Спазвайте строг график.`,
    });

    // Step 6: Return Intercity train/bus
    const retTrain = addTime(intercityMins);
    returnSteps.push({
      stepNumber: 2,
      type: "return_intercity",
      mode: intercityMode,
      title: `2. Връщане с БДЖ Влак / Автобус до ${origin}`,
      from: baseTown,
      to: `${origin} (У дома)`,
      departureTime: retTrain.dep,
      arrivalTime: retTrain.arr,
      durationMins: intercityMins,
      scheduleDetails: retIntercityInfo,
      costEstimateBgN: intercityCost,
      operatorCompany: retIntercityCompany,
      lineNumber: retIntercityLine,
    });
  }

  const emergencyDeadlineMins = currentMins + 120; // 2 hours buffer

  return {
    originCity: origin,
    destinationRoute: routeName,
    mountainRegion: region,
    travelModePreference: preferredMode,
    outwardSteps,
    hikeDurationHours: hikeHours,
    returnSteps,
    totalTravelTimeMinutes: currentMins - (depH * 60 + depM),
    totalDistanceKm: distanceKm,
    estimatedCostBgn: Math.round(totalCost),
    lastPossibleReturnDeparture: lastReturnDeparture || "17:30 ч.",
    emergencyDeadlineTime: fmtMins(emergencyDeadlineMins),
  };
}
