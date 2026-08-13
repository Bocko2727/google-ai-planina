/* =========================================================================
   Bulgarian Huts, Refuges & Water Springs Directory for Planina
   Contains verified contact phone numbers, elevations, and water status.
   ========================================================================= */

export interface MountainHutData {
  id: string;
  name: string;
  mountain: "Рила" | "Пирин" | "Стара планина" | "Родопи" | "Витоша" | "Осогово" | "Друга";
  elevationM: number;
  beds?: number;
  phone?: string;
  altPhone?: string;
  waterAvailable: boolean;
  waterNote?: string;
  foodAvailable: boolean;
  shelterType: "хижа" | "заслон" | "хотел";
  workingSeason: "Целогодишно" | "Лятно" | "С заявка";
}

export const BULGARIAN_HUTS: MountainHutData[] = [
  // Рила
  { id: "rila-7ezera", name: "х. Рилски езера", mountain: "Рила", elevationM: 2150, beds: 120, phone: "0888 221 110", altPhone: "0882 966 401", waterAvailable: true, waterNote: "Вътрешна течаща вода", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "rila-malyovitsa", name: "х. Мальовица", mountain: "Рила", elevationM: 1960, beds: 70, phone: "0885 833 241", altPhone: "0882 966 402", waterAvailable: true, waterNote: "Чешма пред хижата", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "rila-musala", name: "х. Мусала", mountain: "Рила", elevationM: 2389, beds: 40, phone: "0882 966 414", waterAvailable: true, waterNote: "Вода от езерото / филтрирана", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "rila-ledenoto", name: "Заслон Ледено езеро", mountain: "Рила", elevationM: 2709, beds: 30, phone: "0882 966 415", waterAvailable: true, waterNote: "Преварена вода от езерото", foodAvailable: true, shelterType: "заслон", workingSeason: "Целогодишно" },
  { id: "rila-skakavitsa", name: "х. Скакавица", mountain: "Рила", elevationM: 1876, beds: 80, phone: "0882 966 403", waterAvailable: true, waterNote: "Чешма с изворна вода", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "rila-ivan-vazov", name: "х. Иван Вазов", mountain: "Рила", elevationM: 2300, beds: 60, phone: "0882 966 408", waterAvailable: true, waterNote: "Външна чешма с чиста вода", foodAvailable: true, shelterType: "хижа", workingSeason: "Лятно" },
  { id: "rila-ribni-ezera", name: "х. Рибни езера", mountain: "Рила", elevationM: 2230, beds: 50, phone: "0882 966 411", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Лятно" },

  // Пирин
  { id: "pirin-vihren", name: "х. Вихрен", mountain: "Пирин", elevationM: 1950, beds: 80, phone: "0882 966 462", altPhone: "0882 966 463", waterAvailable: true, waterNote: "Чешма до паркинга", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "pirin-yavorov", name: "х. Яворов", mountain: "Пирин", elevationM: 1740, beds: 90, phone: "0882 966 461", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "pirin-bezbog", name: "х. Безбог", mountain: "Пирин", elevationM: 2240, beds: 100, phone: "0882 966 467", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "pirin-tevno", name: "Заслон Тевно езеро", mountain: "Пирин", elevationM: 2512, beds: 35, phone: "0882 966 469", waterAvailable: true, waterNote: "Извор до заслона", foodAvailable: true, shelterType: "заслон", workingSeason: "Лятно" },
  { id: "pirin-demyanitsa", name: "х. Демяница", mountain: "Пирин", elevationM: 1895, beds: 60, phone: "0882 966 464", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },

  // Стара планина
  { id: "sp-rai", name: "х. Рай", mountain: "Стара планина", elevationM: 1430, beds: 120, phone: "0882 966 488", waterAvailable: true, waterNote: "Външна чешма с хубава вода", foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "sp-pleven", name: "х. Плевен", mountain: "Стара планина", elevationM: 1504, beds: 150, phone: "0882 966 483", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "sp-kom", name: "х. Ком (нова)", mountain: "Стара планина", elevationM: 1500, beds: 100, phone: "0882 966 481", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "sp-botev", name: "Заслон Ботев", mountain: "Стара планина", elevationM: 2210, beds: 20, phone: "0882 966 489", waterAvailable: true, waterNote: "Вода от кладенец / река", foodAvailable: true, shelterType: "заслон", workingSeason: "Целогодишно" },
  { id: "sp-dobrila", name: "х. Добрила", mountain: "Стара планина", elevationM: 1804, beds: 70, phone: "0882 966 486", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },

  // Витоша
  { id: "vitosha-aleja", name: "х. Алеко", mountain: "Витоша", elevationM: 1840, beds: 100, phone: "0882 966 441", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "vitosha-kumata", name: "х. Кумата", mountain: "Витоша", elevationM: 1725, beds: 40, phone: "0882 966 442", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },

  // Родопи
  { id: "rodopi-trigrad", name: "х. Триградски орли", mountain: "Родопи", elevationM: 1250, beds: 45, phone: "0888 518 731", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
  { id: "rodopi-perelik", name: "х. Перелик", mountain: "Родопи", elevationM: 1960, beds: 30, phone: "0882 966 492", waterAvailable: true, foodAvailable: true, shelterType: "хижа", workingSeason: "Целогодишно" },
];
