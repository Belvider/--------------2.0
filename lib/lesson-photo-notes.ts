// These are optional visual examples. Authored photos and catalog illustrations take priority.
type ExamplePhoto = { image: string; label: string };
export type PhotoNote = {
  afterHeading?: string;
  photos: [ExamplePhoto] | [ExamplePhoto, ExamplePhoto];
  tip: string;
};

function example(file: string, label: string): ExamplePhoto {
  return { image: "/materials/learning/examples/" + file, label };
}

function product(file: string, label: string): ExamplePhoto {
  return { image: "/materials/" + file, label };
}

const notes = new Map<string, PhotoNote>([
  ["Прийом iPhone — повний чек-лист", {
    afterHeading: "Зовнішній огляд",
    photos: [example("screen-detail.jpg", "Тріщини на склі")],
    tip: "Роздивіться краї екрана й центр удару. Окремо перевірте зображення та реакцію сенсора."
  }],
  ["Прийом MacBook — повний чек-лист", {
    afterHeading: "Комплектація",
    photos: [example("dual-usb.png", "Адаптер USB‑C"), example("magsafe-3.png", "Кабель MagSafe 3")],
    tip: "Звірте обидві частини комплекту з конкретною моделлю MacBook. Який кабель приніс клієнт?"
  }],
  ["Поглиблена консультація щодо техніки Apple", {
    afterHeading: "Демонстрація переваг Apple",
    photos: [example("sales-demo.jpg", "Демонстрація смартфона")],
    tip: "Запропонуйте клієнту самостійно спробувати одну важливу для нього функцію. Наприклад, зробити портрет у магазині."
  }],
  ["Приклад консультації: захисні аксесуари", {
    afterHeading: "Етап 2. Пропозиція аксесуарів",
    photos: [product("learning/academy/magsafe-sage.png", "Чохол із MagSafe"), product("learning/academy/magsafe-charger.png", "Магнітна зарядка")],
    tip: "Покажіть кільце на чохлі та прикладіть зарядний диск. Дайте клієнту перевірити, як він тримається."
  }],
  ["Гарантія на розбиття", {
    photos: [example("damaged-phone.jpg", "Огляд пошкодженого пристрою")],
    tip: "Опишіть видимі пошкодження. Перш ніж пояснювати умови заміни, уточніть назву програми та строк її дії."
  }],
  ["Dyson", {
    photos: [product("dyson-hair-stylers/airwrap-coanda-2x.png", "Dyson Airwrap"), product("dyson-vacuums/gen5detect.png", "Dyson Gen5detect")],
    tip: "Почніть з точної назви пристрою. Далі звірте, яку програму обслуговування обрав клієнт."
  }],
  ["Порівняння серій чохлів Apple: поширені запитання", {
    photos: [product("learning/academy/silicone-orange.png", "Silicone Case"), product("learning/academy/techwoven-blue.png", "TechWoven Case")],
    tip: "Збільште фото й порівняйте фактуру спинки. Який матеріал клієнту приємніше тримати в руці?"
  }],
  ["Різновиди скла та аргументація для продавця", {
    afterHeading: "Аргументація для продавця",
    photos: [example("screen.png", "Прозоре скло"), product("learning/academy/glass.png", "Скло з фільтром приватності")],
    tip: "Покажіть екран прямо й під кутом. Уточніть, чи часто клієнт користується телефоном у транспорті."
  }],
  ["Установка та типові помилки", {
    photos: [example("align.png", "Рамка для наклеювання скла")],
    tip: "На прикладі комплекту Belkin знайдіть напрямні. Перед наклеюванням перевірте положення скла відносно камери й країв екрана."
  }],
  ["Інші адаптери та сценарії", {
    photos: [example("single-usb.png", "20 Вт · один порт"), example("dual-usb.png", "35 Вт · два порти")],
    tip: "Порахуйте порти на кожному адаптері. Які два пристрої клієнт хоче заряджати одночасно?"
  }],
  ["Кабелі Apple (живлення та дані)", {
    afterHeading: "USB-C Charge Cable",
    photos: [example("magsafe-3.png", "USB‑C — MagSafe 3"), example("usb-c.png", "USB‑C — USB‑C")],
    tip: "Порівняйте обидва кінці кабелів. У MagSafe 3 один штекер плаский і магнітний, у другого кабелю обидва штекери однакові."
  }],
  ["BoostCharge — зарядки та павербанки (2020–2025)", {
    afterHeading: "BoostCharge Pro Magnetic Power Bank 10K with Qi2 (2024)",
    photos: [example("powerbank.png", "Магнітний павербанк Belkin")],
    tip: "Знайдіть відкидну підставку на звороті. Покажіть, як поставити смартфон горизонтально під час заряджання."
  }],
  ["Настільні Stand & Hub рішення", {
    afterHeading: "Satechi Stand & Hub for Mac mini M4 (2024/2025)",
    photos: [example("hub.png", "Mac mini на підставці Satechi")],
    tip: "Роздивіться нижній ряд роз’ємів. Саме ці порти додає підставка під комп’ютером."
  }],
  ["GaN зарядки та живлення", {
    afterHeading: "Satechi 165W 4-Port GaN Charger",
    photos: [example("gan.png", "Зарядний пристрій Satechi на чотири порти")],
    tip: "Простежте, які пристрої під’єднані до адаптера. Запитайте, що клієнт зазвичай заряджає разом із ноутбуком."
  }],
  ["Qi2 / MagSafe бездротові зарядні пристрої", {
    afterHeading: "Satechi 3-in-1 Foldable Qi2 Wireless Charging Stand",
    photos: [example("qi2.png", "Складана станція Satechi 3 в 1")],
    tip: "Знайдіть три місця для заряджання. Де розміщені телефон, годинник і футляр навушників?"
  }],
  ["Клавіатури та периферія", {
    afterHeading: "Стенди та аксесуари для iPad / ноутбуків",
    photos: [example("ipad-stand.png", "Підставка Satechi для iPad")],
    tip: "Зверніть увагу на опору під планшетом. Покажіть, як змінити кут екрана під час відеодзвінка."
  }],
  ["HomePod", {
    photos: [product("apple-peripherals/homepod-mini.png", "HomePod mini"), product("apple-peripherals/homepod-2023.png", "HomePod")],
    tip: "Порівняйте форму корпусу. Уточніть, де стоятиме колонка та скільки місця для неї є."
  }],
  ["Magic Mouse та Magic Trackpad", {
    photos: [product("apple-peripherals/magic-mouse-trackpad/magic-mouse-3.png", "Magic Mouse"), product("apple-peripherals/magic-mouse-trackpad/magic-trackpad-2021.png", "Magic Trackpad")],
    tip: "Покажіть сенсорні поверхні обох пристроїв. Запропонуйте спробувати прокручування та жести."
  }],
  ["Процедура оформлення «Миттєвої розстрочки» на касі", {
    photos: [example("terminal.jpg", "Оплата на POS-терміналі")],
    tip: "Перед оплатою ще раз звірте суму покупки та кількість платежів із клієнтом."
  }],
  ["Процедура подання заявки", {
    photos: [example("buyer.jpg", "Перевірка заявки разом із клієнтом")],
    tip: "Перед підтвердженням звірте назву товару, суму та номер телефону покупця."
  }],
  ["Заповнення основної заявки: клієнт, товар, параметри кредиту", {
    afterHeading: "2.3. Блок «Умови кредиту»",
    photos: [example("check-amount.jpg", "Перевірка розрахунку")],
    tip: "Покажіть клієнту окремо суму кредиту й розмір щомісячного платежу."
  }],
  ["Окремий блок: «Коротка заявка» в Ідея Банк", {
    afterHeading: "Алгоритм роботи з короткою заявкою",
    photos: [example("consultation.jpg", "Уточнення даних під час консультації")],
    tip: "Узгодьте з клієнтом бажану суму. Поясніть, що після короткої заявки банк дає попереднє рішення."
  }],
  ["Заповнення нової заявки: клієнт, товар, кредит", {
    afterHeading: "2.3. Блок «Товар»",
    photos: [example("packed-phone.jpg", "Смартфон в упаковці")],
    tip: "Звірте назву моделі та серійний номер або IMEI з коробкою чи чеком перед збереженням даних товару."
  }]
]);

export function lessonPhotoNote(title: string, html: string) {
  if (/<img\b/i.test(html)) return;
  return notes.get(title.trim());
}
