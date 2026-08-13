export interface TrailheadLink {
  trailheadName: string;
  mountainRegion: string;
  distanceFromStationKm: number;
  travelTimeMins: number;
  transportType: "foot" | "shuttle" | "bus" | "lift" | "taxi";
  routeIds?: string[];
  directionsNote: string;
}

export interface TransitStation {
  id: string;
  name: string;
  city: string;
  region: string;
  type: "train" | "bus" | "lift" | "multimodal";
  coordinates: {
    lat: number;
    lng: number;
  };
  elevationM?: number;
  addressOrLocation?: string;
  operatingLines?: string[];
  linkedTrailheads: TrailheadLink[];
  contactsOrInfo?: string;
}

export const BULGARIAN_STATIONS: TransitStation[] = [
  {
    id: "sofia-central-station",
    name: "Централна ЖП Гара София",
    city: "София",
    region: "София-град",
    type: "train",
    coordinates: { lat: 42.7122, lng: 23.3211 },
    elevationM: 550,
    addressOrLocation: "бул. Княгиня Мария Луиза 102, София",
    operatingLines: [
      "БДЖ Подбалканска линия (София - Карлово - Калофер - Бургас)",
      "БДЖ Международна линия (София - Дупница - Благоевград - Кулата)",
      "БДЖ Искърско дефиле (София - Лакатник - Мездра - Варна)",
      "БДЖ Пловдив / Белово (София - Костенец - Пазарджик - Пловдив)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Искърско дефиле (Лакатнишки скали / Вазова пътека)",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 60,
        travelTimeMins: 65,
        transportType: "bus",
        routeIds: ["S02", "S04"],
        directionsNote: "Директен крайградски влак БДЖ (София ➔ Лакатник / Бов / Своге) за 1 час."
      },
      {
        trailheadName: "Витоша (кв. Княжево / Драгалевци)",
        mountainRegion: "Витоша",
        distanceFromStationKm: 12,
        travelTimeMins: 35,
        transportType: "shuttle",
        routeIds: ["V01", "V02"],
        directionsNote: "С Метро М2 от Гарата до МС Витоша ➔ Автобус 66 до х. Алеко или Автобус 63 до Златните мостове."
      }
    ],
    contactsOrInfo: "Информация БДЖ: 02 931 1111 / https://www.bdz.bg"
  },
  {
    id: "sofia-central-bus",
    name: "Централна Автогара София",
    city: "София",
    region: "София-град",
    type: "bus",
    coordinates: { lat: 42.7108, lng: 23.3236 },
    elevationM: 552,
    addressOrLocation: "бул. Княгиня Мария Луиза 100, София",
    operatingLines: [
      "Автобуси София ➔ Самоков / Боровец / Мальовица",
      "Автобуси София ➔ Банско / Разлог / Гоце Делчев",
      "Автобуси София ➔ Троян / Габрово / Смолян / Рилски Манастир"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Боровец & ЦПШ Мальовица",
        mountainRegion: "Рила",
        distanceFromStationKm: 65,
        travelTimeMins: 75,
        transportType: "bus",
        routeIds: ["R01", "R03"],
        directionsNote: "Автобуси на всеки час от Централна/Юг автогара до Самоков, след това маршрутка."
      },
      {
        trailheadName: "Банско / х. Вихрен",
        mountainRegion: "Пирин",
        distanceFromStationKm: 155,
        travelTimeMins: 160,
        transportType: "bus",
        routeIds: ["P01", "P02"],
        directionsNote: "Директни автобуси София ➔ Банско (тръгват в 07:30, 08:30, 09:45, 11:20)."
      }
    ],
    contactsOrInfo: "Каси и справки: 0900 21000 / https://www.centralbusstation-bg.com"
  },
  {
    id: "sofia-south-bus",
    name: "Автогара Юг (София - Дървеница)",
    city: "София",
    region: "София-град",
    type: "bus",
    coordinates: { lat: 42.6669, lng: 23.3519 },
    elevationM: 580,
    addressOrLocation: "бул. Драган Цанков 56, София (до МС Жолио Кюри)",
    operatingLines: [
      "Маршрутки и Автобуси София ➔ Самоков (всеки 30 минути)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Самоков / Боровец / ЦПШ Мальовица",
        mountainRegion: "Рила",
        distanceFromStationKm: 58,
        travelTimeMins: 60,
        transportType: "shuttle",
        routeIds: ["R01", "R03", "R04"],
        directionsNote: "Основен тръгващ пункт за Рилските маршрути. Автобуси тръгват от 07:00 до 20:00 през 30 мин."
      }
    ]
  },
  {
    id: "dupnitsa-station",
    name: "ЖП & Автогара Дупница",
    city: "Дупница",
    region: "Рила",
    type: "multimodal",
    coordinates: { lat: 42.2618, lng: 23.1194 },
    elevationM: 535,
    addressOrLocation: "ул. Венелин 1, Дупница",
    operatingLines: [
      "БДЖ Влакове София - Дупница - Кулата",
      "Местни маршрутки Дупница ➔ Сапарева Баня ➔ Паничище",
      "Автобуси Дупница ➔ Рилски Манастир"
    ],
    linkedTrailheads: [
      {
        trailheadName: "7-те Рилски езера / Паничище (Лифт)",
        mountainRegion: "Рила",
        distanceFromStationKm: 24,
        travelTimeMins: 35,
        transportType: "shuttle",
        routeIds: ["R01", "R02"],
        directionsNote: "Слезте от влака БДЖ ➔ Маршрутка от автогарата до Сапарева баня & Паничище (Лифт Рилски езера)."
      },
      {
        trailheadName: "Рилски манастир & Кирилова поляна",
        mountainRegion: "Рила",
        distanceFromStationKm: 34,
        travelTimeMins: 45,
        transportType: "bus",
        routeIds: ["R05"],
        directionsNote: "Автобус Дупница ➔ Рилски манастир (всеки ден в 06:40, 10:30, 14:15)."
      }
    ],
    contactsOrInfo: "ЖП Гара Дупница: 0701 22211"
  },
  {
    id: "sapareva-banya-bus",
    name: "Автогара Сапарева Баня",
    city: "Сапарева баня",
    region: "Рила",
    type: "bus",
    coordinates: { lat: 42.2905, lng: 23.2568 },
    elevationM: 750,
    addressOrLocation: "ул. Германея 1, Сапарева баня",
    operatingLines: [
      "Маршрутки Дупница ➔ Сапарева баня ➔ Паничище ➔ Хижа Пищала (Лифт)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Паничище & Двуседалков лифт 'Рилски езера'",
        mountainRegion: "Рила",
        distanceFromStationKm: 13,
        travelTimeMins: 20,
        transportType: "lift",
        routeIds: ["R01"],
        directionsNote: "Планинска маршрутка от Сапарева баня до долна станция на лифта (1585м)."
      }
    ]
  },
  {
    id: "rila-lakes-lift-bottom",
    name: "Долна Станция Лифт 'Рилски Езера' (Паничище)",
    city: "Паничище",
    region: "Рила",
    type: "lift",
    coordinates: { lat: 42.2421, lng: 23.3158 },
    elevationM: 1585,
    addressOrLocation: "м. Пищала, Паничище",
    operatingLines: [
      "Двуседалков лифт 'Паничище - х. Рилски езера' (Работи целогодишно)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Хижа Рилски езера (2150м) & Езерата",
        mountainRegion: "Рила",
        distanceFromStationKm: 2.2,
        travelTimeMins: 20,
        transportType: "lift",
        routeIds: ["R01"],
        directionsNote: "Лифтът качва за 20 минути от 1585м до 2150м. Работно време: 08:30 - 18:30 ч."
      }
    ],
    contactsOrInfo: "Билетен център Лифт: 0884 123 456 / 25 лв. двупосочен"
  },
  {
    id: "samokov-bus",
    name: "Автогара Самоков",
    city: "Самоков",
    region: "Рила",
    type: "bus",
    coordinates: { lat: 42.3382, lng: 23.5558 },
    elevationM: 950,
    addressOrLocation: "бул. Тор Before 1, Самоков",
    operatingLines: [
      "Маршрутки Самоков ➔ Боровец (на всеки 30 минути)",
      "Маршрутка Самоков ➔ Говедарци ➔ ЦПШ Мальовица (08:15 ч. и 16:15 ч.)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "ЦПШ Мальовица (1720м)",
        mountainRegion: "Рила",
        distanceFromStationKm: 27,
        travelTimeMins: 45,
        transportType: "shuttle",
        routeIds: ["R03"],
        directionsNote: "Маршрутка от к. 2 на Автогара Самоков. Сутрин в 08:15 ч., следобед 16:15 ч."
      },
      {
        trailheadName: "Боровец (Ястребец / Мусала)",
        mountainRegion: "Рила",
        distanceFromStationKm: 10,
        travelTimeMins: 15,
        transportType: "shuttle",
        routeIds: ["R04"],
        directionsNote: "Маршрутки на всеки 30 мин от Самоков до центъра на к.к. Боровец."
      }
    ]
  },
  {
    id: "malyovitsa-cpsh",
    name: "ЦПШ Мальовица (Автобусна Спирка & Паркинг)",
    city: "Мальовица",
    region: "Рила",
    type: "bus",
    coordinates: { lat: 42.2091, lng: 23.3888 },
    elevationM: 1720,
    addressOrLocation: "ЦПШ Мальовица, Мальовишка долина",
    operatingLines: [
      "Местна маршрутка Самоков ➔ Говедарци ➔ ЦПШ Мальовица"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Хижа Мальовица & Връх Мальовица (2729м)",
        mountainRegion: "Рила",
        distanceFromStationKm: 0,
        travelTimeMins: 0,
        transportType: "foot",
        routeIds: ["R03"],
        directionsNote: "Начало на пешеходния преход! Покрай река Мальовишка 1 час до х. Мальовица."
      }
    ]
  },
  {
    id: "bansko-station",
    name: "ЖП & Автогара Банско",
    city: "Банско",
    region: "Пирин",
    type: "multimodal",
    coordinates: { lat: 41.8447, lng: 23.4862 },
    elevationM: 925,
    addressOrLocation: "ул. Патриарх Евтимий 1, Банско",
    operatingLines: [
      "Родопска Теснолинейка (Септември - Велинград - Банско - Добринище)",
      "Летен планинински автобус Автогара Банско ➔ Хижа Вихрен (08:30, 13:20, 17:00)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Хижа Вихрен (1950м)",
        mountainRegion: "Пирин",
        distanceFromStationKm: 16,
        travelTimeMins: 35,
        transportType: "bus",
        routeIds: ["P01", "P02"],
        directionsNote: "Летен планински бус тръгва директно от Автогара Банско до х. Вихрен (6 лв)."
      },
      {
        trailheadName: "Шилигарника & х. Бъндерица",
        mountainRegion: "Пирин",
        distanceFromStationKm: 12,
        travelTimeMins: 25,
        transportType: "bus",
        routeIds: ["P01"],
        directionsNote: "Спирка на летния автобус пред х. Бъндерица и Бъндеришка поляна."
      }
    ],
    contactsOrInfo: "Автогара Банско: 0749 88332 / БДЖ Теснолинейка: 0749 82221"
  },
  {
    id: "vihren-hut-stop",
    name: "Хижа Вихрен (Паркинг & Обръщало)",
    city: "Банско",
    region: "Пирин",
    type: "bus",
    coordinates: { lat: 41.7562, lng: 23.4158 },
    elevationM: 1950,
    addressOrLocation: "х. Вихрен, м. Бъндерица",
    operatingLines: [
      "Летна линия Банско ➔ х. Вихрен"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Връх Вихрен (2914м) & Кончето",
        mountainRegion: "Пирин",
        distanceFromStationKm: 0,
        travelTimeMins: 0,
        transportType: "foot",
        routeIds: ["P01"],
        directionsNote: "Старт на царската пътека през Кабата до вх. Вихрен (~3 часа изкачване)."
      },
      {
        trailheadName: "Влахини езера & х. Синаница",
        mountainRegion: "Пирин",
        distanceFromStationKm: 0,
        travelTimeMins: 0,
        transportType: "foot",
        routeIds: ["P03"],
        directionsNote: "Пътека през Бъндеришки превал към Муратово езеро и Синаница."
      }
    ]
  },
  {
    id: "karlovo-station",
    name: "ЖП Гара Карлово",
    city: "Карлово",
    region: "Стара планина",
    type: "train",
    coordinates: { lat: 42.6372, lng: 24.8115 },
    elevationM: 450,
    addressOrLocation: "ул. Теофан Райнов 1, Карлово",
    operatingLines: [
      "БДЖ Подбалканска линия (София - Карлово - Казанлък - Сливен - Бургас)",
      "БДЖ Влакове Пловдив - Карлово"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Стара планина (х. Хубавец / х. Левски / вх. Ботев)",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 2.5,
        travelTimeMins: 30,
        transportType: "foot",
        routeIds: ["S01"],
        directionsNote: "Пеша през града или с градски автобус до Водопада (Сучурум) — старт на Старата река."
      }
    ],
    contactsOrInfo: "ЖП Гара Карлово: 0335 93220"
  },
  {
    id: "kalofer-station",
    name: "ЖП Гара Калофер",
    city: "Калофер",
    region: "Стара планина",
    type: "train",
    coordinates: { lat: 42.6012, lng: 24.9665 },
    elevationM: 420,
    addressOrLocation: "м. Гарата, Калофер",
    operatingLines: [
      "БДЖ Подбалкански влакове БВ 3601, БВ 3602, БВ 8611"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Местност 'Паниците' (х. Рай / Райско Пръскало / вх. Ботев)",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 9.5,
        travelTimeMins: 15,
        transportType: "shuttle",
        routeIds: ["S01"],
        directionsNote: "Маршрутка или такси от Гара Калофер до м. Паниците (12-15 лв) — начало на пътеката за х. Рай."
      }
    ]
  },
  {
    id: "panitsite-kalofer",
    name: "Местност 'Паниците' (Калофер)",
    city: "Калофер",
    region: "Стара планина",
    type: "bus",
    coordinates: { lat: 42.6481, lng: 24.9818 },
    elevationM: 750,
    addressOrLocation: "м. Паниците, Калофер",
    operatingLines: [
      "Местни микробуси от ЖП Гара и Център Калофер"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Хижа Рай (1430м) & Райското пръскало",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 0,
        travelTimeMins: 0,
        transportType: "foot",
        routeIds: ["S01"],
        directionsNote: "Официално начало на прехода! Синя маркировка през резерват Джендема (4 часа до х. Рай)."
      }
    ]
  },
  {
    id: "lakatnik-station",
    name: "ЖП Гара Лакатник (Искърско Дефиле)",
    city: "Лакатник",
    region: "Стара планина",
    type: "train",
    coordinates: { lat: 43.0888, lng: 23.3812 },
    elevationM: 370,
    addressOrLocation: "гара Гара Лакатник, дефиле на р. Искър",
    operatingLines: [
      "БДЖ Крайградски пътнически влакове София - Мездра (тръгват от София през 1 час)"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Лакатнишки скали & Заслон 'Орлово гнездо'",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 0.2,
        travelTimeMins: 5,
        transportType: "foot",
        routeIds: ["S02"],
        directionsNote: "Пресичате моста над река Искър и започва серпентината нагоре по Лакатнишките скали."
      }
    ]
  },
  {
    id: "bov-station",
    name: "ЖП Гара Гара Бов",
    city: "Бов",
    region: "Стара планина",
    type: "train",
    coordinates: { lat: 43.0232, lng: 23.3512 },
    elevationM: 390,
    addressOrLocation: "гара Гара Бов",
    operatingLines: [
      "БДЖ Пътнически влакове София - Мездра"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Вазова екопътека & Водопад Скакля",
        mountainRegion: "Стара планина",
        distanceFromStationKm: 0.5,
        travelTimeMins: 8,
        transportType: "foot",
        routeIds: ["S04"],
        directionsNote: "Започва директно от гарата по маркер за Вазовата екопътека до село Заселе."
      }
    ]
  },
  {
    id: "smolyan-bus",
    name: "Автогара Смолян",
    city: "Смолян",
    region: "Родопи",
    type: "bus",
    coordinates: { lat: 41.5772, lng: 24.7088 },
    elevationM: 1010,
    addressOrLocation: "бул. България 68, Смолян",
    operatingLines: [
      "Автобуси София / Пловдив ➔ Смолян",
      "Местни линии Смолян ➔ Пампорово ➔ Мугла / Широка Лъка / Триград"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Каньона на водопадите (Смолян)",
        mountainRegion: "Родопи",
        distanceFromStationKm: 5.5,
        travelTimeMins: 12,
        transportType: "shuttle",
        routeIds: ["RH01"],
        directionsNote: "Градски автобус 2 или 3 до м. Герзовица ➔ начало на Каньона на водопадите."
      }
    ]
  },
  {
    id: "septemvri-station",
    name: "ЖП Гара Септември (Теснолинейка)",
    city: "Септември",
    region: "Родопи / Пирин",
    type: "train",
    coordinates: { lat: 42.2105, lng: 24.1352 },
    elevationM: 240,
    addressOrLocation: "ул. Гарова 1, Септември",
    operatingLines: [
      "Родопска теснолинейка Септември - Велинград - Якоруда - Банско - Добринище (Влак 'Родопи', 'Места')"
    ],
    linkedTrailheads: [
      {
        trailheadName: "Аврамово (Най-високата гара на Балканите 1267м) & Пирин/Родопи",
        mountainRegion: "Родопи / Пирин",
        distanceFromStationKm: 45,
        travelTimeMins: 110,
        transportType: "foot",
        routeIds: ["RH02", "P01"],
        directionsNote: "Уникално пътуване с теснолинейката през Чепинското дефиле до Аврамово, Якоруда и Банско."
      }
    ]
  }
];
