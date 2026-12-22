// Frame transparent product packshots consistently without changing the original assets.
type ProductImageFrame = { naturalWidth: number; naturalHeight: number; x: number; y: number; width: number; height: number };

const iphoneFrames = [
  { prefix: "/materials/iphone/2026/18-pro/", naturalWidth: 940, naturalHeight: 1112, x: 145, y: 200, width: 650, height: 772 },
  { prefix: "/materials/iphone/2026/duo/", naturalWidth: 940, naturalHeight: 1112, x: 49, y: 272, width: 841, height: 568 },
  { prefix: "/materials/iphone/2026/17e/", naturalWidth: 940, naturalHeight: 1112, x: 116, y: 132, width: 708, height: 849 }
];

const packshotFrames: Record<string, ProductImageFrame> = {
  // The product takes up less than 70% of these canvases. Keep a small
  // margin around the visible pixels, including off-centre subjects.
  "/materials/imac/imac-pro-27-intel-2017.png": { naturalWidth: 1080, naturalHeight: 1080, x: 120, y: 189, width: 838, height: 708 },
  "/materials/imac/mac-studio-m2-2023.png": { naturalWidth: 700, naturalHeight: 700, x: 89, y: 75, width: 520, height: 522 },
  "/materials/apple-watch/Color/7/Midnight-Photoroom.png": { naturalWidth: 710, naturalHeight: 600, x: 148, y: 62, width: 413, height: 476 },
  "/materials/apple-watch/Color/7/Red-Photoroom.png": { naturalWidth: 710, naturalHeight: 600, x: 150, y: 62, width: 411, height: 475 },
  "/materials/airpods/2airpods.png": { naturalWidth: 1000, naturalHeight: 1340, x: 108, y: 172, width: 784, height: 1000 },
  "/materials/apple-peripherals/homepod-2018.png": { naturalWidth: 456, naturalHeight: 540, x: 86, y: 99, width: 284, height: 352 },
  "/materials/dyson-vacuums/360-vis-nav.png": { naturalWidth: 408, naturalHeight: 612, x: 34, y: 136, width: 340, height: 340 },
  "/materials/marshall-bluetooth-speakers/woburn-iii.png": { naturalWidth: 1080, naturalHeight: 1080, x: 128, y: 214, width: 824, height: 682 },
  "/materials/marshall-bluetooth-speakers/kilburn-ii.png": { naturalWidth: 522, naturalHeight: 433, x: 59, y: 11, width: 396, height: 362 },
  "/materials/marshall-bluetooth-speakers/stockwell-ii.png": { naturalWidth: 540, naturalHeight: 453, x: 127, y: 16, width: 288, height: 376 },
  "/materials/marshall-bluetooth-speakers/willen.png": { naturalWidth: 637, naturalHeight: 425, x: 200, y: 114, width: 240, height: 260 },
  "/materials/jbl-bluetooth-speakers/clip-4.png": { naturalWidth: 404, naturalHeight: 361, x: 108, y: 58, width: 186, height: 273 },
  "/materials/jbl-bluetooth-speakers/clip-4-eco.png": { naturalWidth: 1280, naturalHeight: 674, x: 152, y: 34, width: 968, height: 604 },
  "/materials/playstation-gaming-consoles/playstation-5-pro.png": { naturalWidth: 1080, naturalHeight: 1080, x: 246, y: 160, width: 616, height: 726 },
  "/materials/playstation-gaming-consoles/xbox-series-s.png": { naturalWidth: 857, naturalHeight: 676, x: 215, y: 0, width: 431, height: 630 },
  "/materials/cameras-digital-cameras/instax-mini-40.png": { naturalWidth: 1400, naturalHeight: 1400, x: 242, y: 182, width: 916, height: 1036 },
  "/materials/cameras-go-pro/gopro-hero-12-black.png": { naturalWidth: 3000, naturalHeight: 1688, x: 445, y: 193, width: 2106, height: 1248 },
  "/materials/cameras-go-pro/gopro-hero-11-black.png": { naturalWidth: 3000, naturalHeight: 1688, x: 977, y: 146, width: 1091, height: 1215 },
  "/materials/cameras-go-pro/gopro-hero-11-mini.png": { naturalWidth: 720, naturalHeight: 560, x: 175, y: 89, width: 375, height: 375 },
  "/materials/cameras-go-pro/gopro-hero-10-black.png": { naturalWidth: 3000, naturalHeight: 1688, x: 471, y: 180, width: 2126, height: 1145 },
  "/materials/harman-home-audio/onyx-studio-7.png": { naturalWidth: 1280, naturalHeight: 1280, x: 338, y: 308, width: 611, height: 698 },
  "/materials/harman-home-audio/citation-one-mkiii.png": { naturalWidth: 1200, naturalHeight: 1200, x: 381, y: 308, width: 434, height: 585 },
  "/materials/harman-home-audio/citation-100.png": { naturalWidth: 556, naturalHeight: 556, x: 170, y: 102, width: 218, height: 358 },
  "/materials/harman-home-audio/citation-200.png": { naturalWidth: 630, naturalHeight: 630, x: 175, y: 90, width: 284, height: 461 },
  "/materials/apple-peripherals/2026/airtag-2.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 0,
    "y": 55,
    "width": 450,
    "height": 340
  },
  "/materials/playstation-gaming-consoles/2026/switch-2.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 23,
    "y": 67,
    "width": 408,
    "height": 301
  },
  "/materials/playstation-gaming-consoles/2026/portal-white.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 0,
    "y": 104,
    "width": 450,
    "height": 241
  },
  "/materials/playstation-gaming-consoles/2026/portal-midnight-black.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 0,
    "y": 130,
    "width": 450,
    "height": 190
  },
  "/materials/playstation-gaming-consoles/2026/rog-xbox-ally-white.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 13,
    "y": 128,
    "width": 425,
    "height": 195
  },
  "/materials/playstation-gaming-consoles/2026/legion-go-2-black.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 15,
    "y": 119,
    "width": 421,
    "height": 212
  },
  "/materials/playstation-gaming-consoles/2026/legion-go-s-black.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 13,
    "y": 124,
    "width": 426,
    "height": 202
  },
  "/materials/playstation-gaming-consoles/2026/rog-xbox-ally-x-black.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 10,
    "y": 126,
    "width": 431,
    "height": 198
  },
  "/materials/cameras-digital-cameras/2026/instax-mini-13-lagoon-green.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 22,
    "y": 0,
    "width": 407,
    "height": 450
  },
  "/materials/cameras-digital-cameras/2026/instax-mini-13-frost-blue.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 22,
    "y": 0,
    "width": 405,
    "height": 450
  },
  "/materials/cameras-digital-cameras/2026/instax-mini-13-candy-pink.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 21,
    "y": 0,
    "width": 407,
    "height": 450
  },
  "/materials/cameras-digital-cameras/2026/instax-mini-13-dreamy-purple.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 21,
    "y": 0,
    "width": 407,
    "height": 450
  },
  "/materials/cameras-digital-cameras/2026/instax-mini-13-clay-white.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 21,
    "y": 0,
    "width": 407,
    "height": 450
  },
  "/materials/cameras-digital-cameras/2026/canon-g7-x-mark-iii-black.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 28,
    "y": 104,
    "width": 394,
    "height": 242
  },
  "/materials/cameras-digital-cameras/2026/canon-g7-x-mark-iii-silver.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 8,
    "y": 92,
    "width": 432,
    "height": 266
  },
  "/materials/cameras-go-pro/2026/gopro-hero-2024.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 44,
    "y": 71,
    "width": 362,
    "height": 308
  },
  "/materials/cameras-go-pro/2026/gopro-lit-hero.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 54,
    "y": 40,
    "width": 342,
    "height": 370
  },
  "/materials/dyson-hair-stylers/2026/supersonic-r/ceramic-pink-rose-gold.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 135,
    "y": 8,
    "width": 181,
    "height": 433
  },
  "/materials/dyson-vacuums/2026/v12-detect-slim/nickel-black.webp": {
    "naturalWidth": 283,
    "naturalHeight": 472,
    "x": 0,
    "y": 0,
    "width": 283,
    "height": 472
  },
  "/materials/dyson-vacuums/2026/v16-piston-animal/gold.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 104,
    "y": 8,
    "width": 242,
    "height": 423
  },
  "/materials/dyson-vacuums/2026/v16-piston-animal-submarine/gold.webp": {
    "naturalWidth": 450,
    "naturalHeight": 450,
    "x": 120,
    "y": 8,
    "width": 213,
    "height": 432
  },
  "/materials/dyson-air-purifiers/2026/bp04/prussian-blue-gold.png": {
    "naturalWidth": 800,
    "naturalHeight": 1200,
    "x": 120,
    "y": 69,
    "width": 561,
    "height": 1063
  },
  "/materials/dyson-air-purifiers/2026/ph2-de-nox/nickel-gold.png": {
    "naturalWidth": 800,
    "naturalHeight": 1200,
    "x": 214,
    "y": 95,
    "width": 372,
    "height": 1008
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-go-5-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 93,
    "y": 169,
    "width": 458,
    "height": 306
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-clip-5-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 152,
    "y": 58,
    "width": 340,
    "height": 528
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-flip-7-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 27,
    "y": 201,
    "width": 590,
    "height": 241
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-charge-6-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 25,
    "y": 179,
    "width": 595,
    "height": 286
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-xtreme-4-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 27,
    "y": 158,
    "width": 590,
    "height": 328
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-xtreme-5-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 28,
    "y": 156,
    "width": 588,
    "height": 332
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-boombox-4-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 29,
    "y": 148,
    "width": 586,
    "height": 348
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-partybox-130-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 161,
    "y": 30,
    "width": 323,
    "height": 585
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-partybox-520-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 179,
    "y": 4,
    "width": 286,
    "height": 635
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-partybox-720-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 151,
    "y": 13,
    "width": 342,
    "height": 618
  },
  "/materials/jbl-bluetooth-speakers/2026/jbl-partybox-ultimate-black.webp": {
    "naturalWidth": 644,
    "naturalHeight": 644,
    "x": 151,
    "y": 0,
    "width": 342,
    "height": 644
  }
};

export function getProductImageFrame(imageUrl?: string): ProductImageFrame | undefined {
  if (!imageUrl) return undefined;
  return packshotFrames[imageUrl] ?? iphoneFrames.find(frame => imageUrl.startsWith(frame.prefix));
}
