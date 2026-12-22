export type Finish = { name: string; color: string; light: string; image: string };

// The points and zoom use the same 600 × 400 coordinate space as the product stage.
export const lessons = [
  {
    name: "iPhone 18 Pro",
    transform: "rotate(-10deg) scale(1.39)",
    question: "Що показати під час огляду камер і дисплея?",
    finishes: [
      { name: "Льодовиковий", color: "#b9cce4", light: "124 185 255", image: "/materials/iphone/2026/18-pro/glacier.png" },
      { name: "Бордовий", color: "#874252", light: "239 108 136", image: "/materials/iphone/2026/18-pro/burgundy.png" },
      { name: "Сріблястий", color: "#e9e7e3", light: "182 218 225", image: "/materials/iphone/2026/18-pro/silver.png" },
      { name: "Чорний", color: "#303033", light: "129 149 188", image: "/materials/iphone/2026/18-pro/black.png" }
    ],
    parts: [
      { name: "Камери", x: 194, y: 98, zoom: 2.3,
        tip: "Зніміть той самий об’єкт на 1× і 4× з однієї точки. Порівняйте деталі." },
      { name: "OLED-дисплей", x: 394, y: 209, zoom: 2.1,
        tip: "Відкрийте нічне фото й покажіть контраст між вогнями та темним небом." }
    ]
  },
  {
    name: "iPhone Duo",
    transform: "rotate(-5deg) scale(1.72)",
    question: "Як використати простір розгорнутого екрана?",
    finishes: [
      { name: "Зірковий білий", color: "#f0e8de", light: "234 189 132", image: "/materials/iphone/2026/duo/iphone-duo-star-white.png" },
      { name: "Нічне небо", color: "#323e51", light: "145 149 245", image: "/materials/iphone/2026/duo/iphone-duo-night-sky.png" }
    ],
    parts: [
      { name: "Камери", x: 140, y: 102, zoom: 2.25,
        tip: "Зробіть панорамний кадр і розгорніть телефон, щоб роздивитися деталі." },
      { name: "Два вікна", x: 355, y: 242, zoom: 1.65,
        tip: "Відкрийте фото й нотатки поруч. Опишіть знімок, не перемикаючи застосунки." }
    ]
  },
  {
    name: "AirPods Max 2",
    // Apple Store's finish photos show two views. Frame the front view for the diagram.
    transform: "rotate(17deg) scale(1.16) translate(11.8%, -5.6%)",
    crop: "inset(0 38% 0 0)",
    question: "Як підігнати навушники й змінити гучність?",
    finishes: [
      { name: "Фіолетовий", color: "#b9aeca", light: "192 142 254", image: "/materials/airpods/max-2-purple.png" },
      { name: "Блакитний", color: "#99b6c6", light: "90 226 213", image: "/materials/airpods/max-2-blue.png" },
      { name: "Темна ніч", color: "#3c414b", light: "128 169 212", image: "/materials/airpods/max-2-midnight.png" }
    ],
    parts: [
      { name: "Амбушури", x: 203, y: 286, zoom: 2.1,
        tip: "Перевірте, чи амбушури охоплюють вуха й не тиснуть на них." },
      { name: "Digital Crown", x: 438, y: 257, zoom: 2.6,
        tip: "Поворот коліщатка змінює гучність, а одне натискання ставить музику на паузу." }
    ]
  },
  {
    name: "Apple Watch Ultra 4",
    transform: "rotate(-12deg) scale(1.02)",
    question: "Як перевірити екран і підігнати браслет?",
    finishes: [
      { name: "Природний титан", color: "#b5aa9d", light: "104 213 211", image: "/materials/apple-watch/2026/ultra-4/natural-titanium.webp" },
      { name: "Чорний титан", color: "#373536", light: "252 168 93", image: "/materials/apple-watch/2026/ultra-4/black-titanium.webp" }
    ],
    parts: [
      { name: "Дисплей", x: 209, y: 218, zoom: 1.72,
        tip: "Опустіть руку. У режимі Always‑On час усе одно видно." },
      { name: "Браслет", x: 416, y: 150, zoom: 1.85,
        tip: "Підтягніть браслет так, щоб годинник не ковзав і не тиснув на зап’ястя." }
    ]
  }
];


export function detailTransform(detail: { x: number; y: number; zoom: number }) {
  return `scale(${detail.zoom}) translate(${(300 - detail.x) / 6}%, ${(200 - detail.y) / 4}%)`;
}
