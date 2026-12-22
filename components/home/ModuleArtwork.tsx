import type { CSSProperties } from "react";
import Image from "next/image";
import { AudioLines, BatteryCharging, BookOpen, Camera, CircleCheck, Headset, Package, Sun, WalletCards } from "lucide-react";
import { lessons } from "@/lib/product-lessons";
import { LightSweep } from "@/components/LightSweep";
import { InteractiveProduct } from "@/components/home/InteractiveProduct";
import styles from "./ModuleArtwork.module.css";

type Photo = [file: string, light: string, transform?: string, aspectRatio?: number];

const photos: Record<string, Photo> = {
  "Портативні станції/Зарядні станції": ["learning/ecoflow-delta-2.png", "141 200 241", "scale(1.52)"],
  "Портативні станції/Сонячні панелі": ["learning/ecoflow-panel.png", "175 193 241", "rotate(-8deg) scale(1.73)"],
  "Портативні станції/Аксесуари живлення": ["learning/ecoflow-cable.png", "170 206 223", "rotate(18deg) scale(1.63)"],
  "Камери/DJI": ["learning/dji-osmo-action-5-pro.png", "151 193 237", "rotate(8deg) scale(1.32)"],
  "Harman/Саундбари": ["jbl-bluetooth-speakers/bar-1300.png", "169 194 237", "rotate(-8deg) scale(1.34)"],
  "Whoop/Аналітика та відновлення": ["whoop-fitness-trackers/whoop-mg.png", "172 192 248", "rotate(10deg) scale(1.12)"],
  "Apple/iPad": ["ipad/iPad Air 6gen 13.png", "183 161 241", "rotate(8deg) scale(1.29)"],
  "Apple/MacBook": ["macbook/airm4.png", "117 192 237", "scale(1.25)"],
  "Apple/iMac": ["imac/imac-24-m4-2024.png", "249 146 112", "scale(1.14)"],
  "Apple/Периферія": ["apple-peripherals/2026/airtag-2.webp", "158 207 240"],
  "Dyson/Фени та стайлери": ["dyson-hair-stylers/airwrap-coanda-2x.png", "244 162 174", "rotate(9deg) scale(1.13)"],
  "Dyson/Пилососи": ["dyson-vacuums/gen5detect.png", "194 153 255", "scale(1.11)"],
  "Dyson/Очищувачі повітря": ["dyson-air-purifiers/hp09.png", "223 189 153", "scale(1.15)"],
  "Garmin/Смарт-годинники": ["garmin-smart-watches/fenix.png", "165 198 236", "rotate(10deg) scale(1.08)"],
  "Marshall/Bluetooth-колонки": ["marshall-bluetooth-speakers/emberton-ii.png", "241 194 137", "rotate(-9deg) scale(1.22)"],
  "JBL/Bluetooth-колонки": ["jbl-bluetooth-speakers/flip-6.png", "105 226 209", "rotate(-24deg) scale(1.25)"],
  "PlayStation/Ігрові консолі": ["playstation-gaming-consoles/playstation-5-pro.png", "133 153 255", "scale(1.5)"],
  "PlayStation/Периферія": ["playstation-gaming-consoles/playstation-5-accessories.png", "133 153 255"],
  "Камери/Цифрові камери": ["cameras-digital-cameras/2026/instax-mini-13-frost-blue.webp", "124 192 243", "rotate(9deg) scale(.9)"],
  "Камери/GoPro": ["cameras-go-pro/2026/gopro-hero-2024.webp", "136 198 241", "rotate(-10deg) scale(1.25)"],
  "Smeg/Чайники": ["smeg-kettles/smeg-klf03-pastel-blue.png", "136 198 241"],
  "Smeg/Кавомашини": ["smeg-coffee-machines/smeg-dcf02-red.png", "231 127 115"],
  "Smeg/Тостери": ["smeg-toasters/smeg-tsf02-cream.png", "245 201 158", "rotate(8deg)"],
  "Harman/Домашня акустика": ["harman-home-audio/aura-studio-4.png", "251 152 105", "scale(1.16)"],
  "Harman/Портативна акустика": ["harman-home-audio/go-play-3.png", "162 182 230", "scale(1.15)"],
  "Whoop/Фітнес-трекери": ["whoop-fitness-trackers/whoop-5-0.png", "122 213 202", "rotate(-12deg) scale(1.12)"]
};

const otherModels: Record<string, Photo> = {
  "Apple/iPad": ["ipad/iPad Mini 7gen.png", "183 161 241", "rotate(-9deg)"],
  "Apple/MacBook": ["macbook/m314pro.png", "134 190 255", "scale(1.18)"],
  "Apple/iMac": ["imac/mac-studio-m2-2023.png", "180 204 235", "scale(1.32)"],
  "Apple/Периферія": ["apple-peripherals/homepod-2023.png", "182 197 233", "scale(1.2)"],
  "Dyson/Фени та стайлери": ["dyson-hair-stylers/supersonic-hd07/blue-blush.png", "248 183 148", "rotate(-8deg)"],
  "Dyson/Пилососи": ["dyson-vacuums/v15-detect.png", "255 205 133"],
  "Dyson/Очищувачі повітря": ["dyson-air-purifiers/ph04.png", "129 191 248"],
  "Garmin/Смарт-годинники": ["garmin-smart-watches/epix.png", "164 212 182", "rotate(-8deg)"],
  "Marshall/Bluetooth-колонки": ["marshall-bluetooth-speakers/stanmore-iii.png", "213 176 136", "rotate(6deg)"],
  "JBL/Bluetooth-колонки": ["jbl-bluetooth-speakers/go-3.png", "126 209 248", "rotate(-10deg)"],
  "PlayStation/Ігрові консолі": ["playstation-gaming-consoles/xbox-series-s.png", "140 237 201", "scale(1.12)"],
  "Камери/Цифрові камери": ["cameras-digital-cameras/instax-mini-12.png", "246 178 220", "rotate(-8deg) scale(1.25)"],
  "Камери/GoPro": ["cameras-go-pro/gopro-hero-13-black.png", "152 205 250", "rotate(6deg)"],
  "Smeg/Чайники": ["smeg-kettles/smeg-klf04-steel.png", "175 215 231"],
  "Smeg/Кавомашини": ["smeg-coffee-machines/smeg-ecf02-crema.png", "239 194 139"],
  "Smeg/Тостери": ["smeg-toasters/smeg-tsf03-steel.png", "168 189 205"],
  "Harman/Домашня акустика": ["harman-home-audio/soundsticks-4.png", "177 158 255"],
  "Harman/Портативна акустика": ["harman-home-audio/luna.png", "248 208 148"],
  "Whoop/Фітнес-трекери": ["whoop-fitness-trackers/whoop-mg.png", "149 199 255", "rotate(10deg)"],
  "Портативні станції/Зарядні станції": ["learning/ecoflow-solar-kit.png", "148 210 218", "scale(1.75)"]
};

// Portal cards retain stable IDs when the page rewrites their links to module URLs.
const topics: Record<string, Photo> = {
  services: ["learning/academy/service-centre.jpg", "150 195 243", undefined, 1632 / 946],
  "services-trade-in": ["learning/academy/trade-in.jpg", "176 203 255", undefined, 914 / 772],
  "services-sale": ["learning/academy/sales.jpg", "246 180 128", undefined, 1960 / 1306],
  "services-warranty": ["learning/academy/warranty.jpg", "230 186 141", undefined, 914 / 772],
  "services-base": ["learning/academy/repair.jpg", "107 180 247", undefined, 1960 / 1102],
  accessories: ["learning/academy/magsafe-sage.png", "182 205 166"],
  "accessories-compatibility": ["learning/academy/clear-case.png", "248 152 145", "rotate(10deg)"],
  "accessories-upsell": ["learning/academy/glass.png", "155 201 255", "rotate(-8deg) scale(1.06)"],
  "accessories-bundles": ["learning/academy/magsafe-charger.png", "179 224 216", "rotate(-10deg) scale(1.29)"],
  "accessories-belkin": ["learning/academy/belkin-dock.png", "234 200 170", "scale(1.22)"],
  "accessories-satechi": ["learning/academy/satechi-ports.png", "194 190 240", "scale(1.2)"],
  "accessories-apple-peripherals": ["learning/academy/apple-tv.png", "162 190 233", "scale(1.06)"],
  credits: ["learning/academy/payment.jpg", "131 206 167", undefined, 1960 / 1306],
  "credits-privat24": ["learning/academy/privatbank.png", "150 214 114"],
  "credits-monobank": ["learning/academy/monobank.png", "174 189 224"],
  "credits-ukrsib": ["learning/academy/ukrsibbank.webp", "85 211 166"],
  "credits-idea-bank": ["learning/academy/idea-bank.png", "121 192 243"],
  "credits-sense-bank": ["learning/academy/sense.png", "152 158 255"]
};

function lessonTopic(category: string, title: string) {
  const section = title === category || title === "PineApple Academy";
  if (category === "Сервіс та Продаж") {
    if (section) return "services";
    if (/trade/iu.test(title)) return "services-trade-in";
    if (/гарант/iu.test(title)) return "services-warranty";
    return /продаж/iu.test(title) ? "services-sale" : "services-base";
  }
  if (category === "Аксесуари") {
    if (section) return "accessories";
    if (/Belkin/iu.test(title)) return "accessories-belkin";
    if (/Satechi/iu.test(title)) return "accessories-satechi";
    if (/скло/iu.test(title)) return "accessories-upsell";
    if (/заряд|power|живлення/iu.test(title)) return "accessories-bundles";
    if (/перифер|peripheral/iu.test(title)) return "accessories-apple-peripherals";
    return "accessories-compatibility";
  }
  if (category === "Кредити та Фінанси") {
    if (section) return "credits";
    if (/mono/iu.test(title)) return "credits-monobank";
    if (/укрсиб/iu.test(title)) return "credits-ukrsib";
    if (/ідея/iu.test(title)) return "credits-idea-bank";
    if (/сенс/iu.test(title)) return "credits-sense-bank";
    return "credits-privat24";
  }
}

const symbols: Record<string, typeof BookOpen> = {
  "Сервіс та Продаж": Headset, "Аксесуари": Package, "Кредити та Фінанси": WalletCards,
  "Саундбари": AudioLines, "DJI": Camera, "Сонячні панелі": Sun
};

type ArtworkProps = { brand?: string; category?: string; title: string; fallbackImage?: string; cardId?: string; featured?: boolean; complete?: boolean; number?: number };

export function ModuleArtwork({ brand, category, title, fallbackImage, cardId, featured, complete, number }: ArtworkProps) {
  const product = brand !== "Apple" ? undefined
    : category === "iPhone" ? lessons[/Duo|моделі/iu.test(title) ? 1 : 0]
    : category === "AirPods" ? lessons[2]
    : category === "Apple Watch" ? lessons[3] : undefined;
  if (featured && product) return <InteractiveProduct key={product.name} product={product} />;

  const topic = brand + "/" + category;
  const topicId = cardId ?? lessonTopic(category ?? "", title);
  const alternate = /моделі|скрипти|консультація|характеристики|EcoFlow|Xbox|Mini 12|Creator Edition|SoundSticks|TSF02|KLF03|Fenix|WHOOP Strap|V16|Air Care/iu.test(title);
  const selected = topicId && Object.hasOwn(topics, topicId) ? topics[topicId]
    : (alternate ? otherModels[topic] : undefined) ?? photos[topic];
  const [file, light, transform, aspectRatio] = selected ?? [];
  const image = product?.finishes[0].image ?? (file ? (file.startsWith("/") ? file : "/materials/" + file) : fallbackImage);
  // Serve small bank images directly to preserve fine lettering at both sizes.
  const bank = !!topicId?.startsWith("credits-") && !!selected;
  const sizes = topicId
    ? featured ? "(max-width: 600px) 75vw, 540px" : "(max-width: 600px) 190px, 240px"
    : featured ? "(max-width: 600px) 280px, 430px" : "(max-width: 600px) 135px, 210px";
  if (!image && number) return <span className={styles.number} aria-hidden="true">{String(number).padStart(2, "0")}</span>;
  const Icon = complete ? CircleCheck : brand === "Портативні станції" ? BatteryCharging : category && Object.hasOwn(symbols, category) ? symbols[category] : BookOpen;

  return (
    <div className={featured ? styles.stage : styles.thumbnail} aria-hidden="true"
      data-hero-art={featured ? "" : undefined} data-thumbnail={!featured ? "" : undefined}
      style={{ "--light": product?.finishes[0].light ?? light } as CSSProperties}>
      {featured && <LightSweep />}
      <div className={styles.frame} data-scene={aspectRatio ? "" : undefined} data-bank={bank || undefined}
        style={aspectRatio ? { aspectRatio, maxWidth: Math.min(100, aspectRatio / 1.5 * 100) + "%" } : undefined}>
        {topicId === "accessories" && <>
          <Image src="/materials/learning/academy/techwoven-blue.png" alt="" fill sizes={sizes} draggable={false}
            style={{ transform: "translate(-23%, 3%) rotate(-13deg) scale(.89)" }} />
          <Image src="/materials/learning/academy/silicone-orange.png" alt="" fill sizes={sizes} draggable={false}
            style={{ transform: "translate(23%, 3%) rotate(13deg) scale(.89)" }} />
        </>}
        {image ? <Image src={image} alt="" fill draggable={false} priority={featured} unoptimized={bank} sizes={bank ? undefined : sizes}
          style={{ transform: product?.transform ?? transform, clipPath: product?.crop }} />
          : <Icon strokeWidth={1.1} />}
      </div>
    </div>
  );
}

export function DirectionArtwork({ brand }: { brand: string }) {
  const first = Object.keys(photos).find(key => key.startsWith(brand + "/"));
  const category = brand === "Apple" ? "iPhone" : brand === "PineApple Academy" ? "Сервіс та Продаж"
    : brand === "Harman" ? "Домашня акустика" : brand === "Whoop" ? "Фітнес-трекери" : first?.slice(brand.length + 1);
  return <ModuleArtwork brand={brand} category={category} title={brand} />;
}
