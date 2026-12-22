import type { LessonModel } from "./lesson-comparison";

export type LessonIllustration = Pick<LessonModel, "title" | "image"> & { anchor?: string };

// A chapter can reference products from this lesson's companion catalog.
// Keep the selection explicit so a near match never labels a different model.
const examples: [RegExp, string[]][] = [
  [/^Лінійки iPhone$/, ["iPhone Air", "iPhone 18 Pro / iPhone 18 Pro Max"]],
  [/^Дисплеї iPhone$/, ["iPhone Duo"]],
  [/^Технології Apple в iPad$/, ["iPad Air 13″ (M3, 2025)", "iPad Pro 13″ (M4, 2024)"]],
  [/^Дисплеї Apple Watch$/, ["Apple Watch Series 12", "Apple Watch Ultra 4"]],
  [/^Основні функції AirPods$/, ["AirPods Pro 3", "AirPods Max із USB-C"]],
  [/^Apple TV$/, ["Apple TV 4K (3-го покоління, 2022)"]],
  [/^HomePod$/, ["HomePod mini (1-го покоління, 2020)", "HomePod (2-го покоління, 2023)"]],
  [/^Apple Pencil$/, ["Apple Pencil Pro"]],
  [/^AirTag$/, ["AirTag (1-го покоління, 2021)", "AirTag (2-го покоління, 2026)"]],
  [/^Magic Mouse та Magic Trackpad$/, ["Magic Mouse (USB-C, 2024)", "Magic Trackpad (оновлена версія, 2021)"]],
  [/^Dyson Supersonic, Corrale/, ["Dyson Supersonic Nural", "Dyson Corrale"]],
  [/^Gen5detect і V15/, ["Dyson Gen5detect", "Dyson V15 Detect"]],
  [/^V11, V10, V8/, ["Dyson V11", "Dyson V8"]],
  [/^WashG1 і роботи/, ["Dyson WashG1", "Dyson 360 Vis Nav"]],
  [/^AM09 і логіка/, ["Dyson AM09 Hot and Cool"]],
  [/^Кому що радити з Garmin$/, ["Garmin Fenix"]],
  [/^Canon 5D Mark II vs Mark III/, ["Canon EOS 5D Mark II", "Canon EOS 5D Mark III"]],
  [/^Ріжкова чи крапельна/, ["Smeg ECF02 Espresso Coffee Machine", "Smeg DCF02 Drip Filter Coffee Machine"]],
  [/^TSF02 і TSF03/, ["Smeg TSF02", "Smeg TSF03"]],
  [/^KLF03 vs KLF04/, ["Smeg KLF03", "Smeg KLF04"]],
  [/^Harman Kardon Citation/, ["Citation One MKIII"]],
  [/^WHOOP: покоління/, ["WHOOP 5.0", "WHOOP MG"]]
];

// Service checklists and accessory lessons have no product catalog of their own.
const devices = new Map([
  ["iPhone", "iphone/2026/18-pro/silver.png"],
  ["iPad", "ipad/iPad Air 6gen 13.png"],
  ["Apple Watch", "apple-watch/2026/ultra-4/natural-titanium.webp"],
  ["AirPods", "airpods/pro3-Photoroom.png"],
  ["MacBook", "macbook/airm4.png"],
  ["iMac", "imac/imac-24-m4-2024.png"],
  ["Sony PlayStation 5", "playstation-gaming-consoles/playstation-5.png"],
  ["EcoFlow", "learning/ecoflow-delta-2.png"],
  ["Сонячні панелі", "learning/ecoflow-panel.png"],
  ["Belkin BoostCharge", "learning/belkin-boostcharge.png"],
  ["Satechi", "learning/satechi-hub.png"]
]);

export function chapterIllustrations(heading: string, models?: LessonModel[]): LessonIllustration[] {
  const title = heading.trim();
  if (models?.length) {
    const names = examples.find(([pattern]) => pattern.test(title))?.[1] ?? [];
    return names.flatMap(name => {
      const match = models.find(model => model.title === name || model.title.startsWith(name + " ("));
      return match ? [match] : [];
    });
  }
  const product = title.match(/^Прийом (.+) — повний чек-лист$/u)?.[1] ?? title;
  const names = product === "Apple Watch та AirPods" ? ["Apple Watch", "AirPods"]
    : product === "PlayStation 5" ? ["Sony PlayStation 5"]
    : product.startsWith("Сонячні панелі:") ? ["Сонячні панелі"]
    : product.startsWith("BoostCharge —") ? ["Belkin BoostCharge"]
    : product === "USB-C / USB4 / Thunderbolt хаби та адаптери" ? ["Satechi"]
    : [product];
  return names.flatMap(name => {
    const file = devices.get(name);
    return file ? [{ title: name, image: "/materials/" + file }] : [];
  });
}
