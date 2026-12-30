/**
 * Elle hazırlanmış sınıf levhaları (public/cizim/levha-*.webp, 720 x 380).
 * Konu bunlardan birine uyuyorsa slaytta ve çalışma kâğıdında bu levha kullanılır. Adları yapay zekâ değil biz yazdık: yanlış etiket çıkmaz.
 */
export const CHARTS = ["plates", "water", "plant", "cell", "cycle", "solar"] as const;
export type Chart = (typeof CHARTS)[number];
export const LEVHA_BOX = { w: 720, h: 380 };

/** x, y: gösterilen yer. a, b: etiketin ortası. */
type Label = { x: number; y: number; a: number; b: number; tr: string; en: string };
const at = (x: number, y: number, a: number, b: number, tr: string, en: string): Label => ({ x, y, a, b, tr, en });

export const LEVHA: Record<Chart, { tr: string; en: string; find: RegExp; labels: Label[] }> = {
  plates: {
    tr: "Bir levhanın başka bir levhanın altına daldığı yerin kesiti", en: "Cross-section of one plate sinking under another",
    find: /levha (hareket|sınır|tektoni)|tektonik|plate (tectonic|boundar|movement)|tectonic/,
    labels: [at(314, 160, 300, 66, "Okyanus hendeği", "Ocean trench"), at(150, 180, 150, 230, "Okyanusal levha", "Oceanic plate"), at(625, 136, 625, 184, "Kıtasal levha", "Continental plate"), at(566, 58, 650, 26, "Volkan", "Volcano"), at(130, 318, 130, 318, "Manto", "Mantle")],
  },
  water: {
    tr: "Su döngüsü", en: "The water cycle",
    find: /su(yun)? döngüsü|water cycle/,
    labels: [at(566, 152, 566, 130, "Buharlaşma", "Evaporation"), at(455, 66, 455, 106, "Yoğuşma", "Condensation"), at(276, 142, 372, 168, "Yağış", "Precipitation"), at(250, 312, 200, 352, "Yüzey akışı", "Runoff")],
  },
  plant: {
    tr: "Bir bitkinin bölümleri", en: "Parts of a plant",
    find: /bitki\S* (bölüm|kısım|organ|yapı)|(parts|structure) of (a |the )?(flowering )?plant|plant (parts|organs)/,
    labels: [at(416, 320, 520, 330, "Kök", "Root"), at(352, 214, 236, 222, "Gövde", "Stem"), at(214, 154, 110, 140, "Yaprak", "Leaf"), at(384, 34, 508, 28, "Çiçek", "Flower"), at(476, 226, 578, 214, "Meyve", "Fruit")],
  },
  cell: {
    tr: "Bir bitki hücresi", en: "A plant cell",
    find: /bitki hücre|hücre\S* (yapı|organel|kısım|bölüm)|hücre ve organel|plant cell|cell (structure|organelle)|organelle/,
    labels: [at(420, 28, 420, 16, "Hücre duvarı", "Cell wall"), at(200, 322, 200, 362, "Hücre zarı", "Cell membrane"), at(196, 226, 196, 256, "Çekirdek", "Nucleus"), at(430, 180, 430, 180, "Koful", "Vacuole"), at(442, 324, 522, 362, "Kloroplast", "Chloroplast"), at(352, 324, 352, 362, "Mitokondri", "Mitochondrion")],
  },
  cycle: {
    tr: "Kelebeğin yaşam döngüsü", en: "Life cycle of a butterfly",
    find: /kelebe[kğ]|başkalaşım|butterfl|metamorphosis/,
    labels: [at(360, 182, 360, 182, "Yumurta", "Egg"), at(640, 308, 640, 308, "Tırtıl", "Caterpillar"), at(432, 356, 432, 356, "Koza", "Chrysalis"), at(84, 308, 84, 308, "Kelebek", "Butterfly")],
  },
  solar: {
    tr: "Güneş Sistemi. Büyüklükler ve uzaklıklar gerçek ölçekte değildir.", en: "The Solar System. Sizes and distances are not to scale.",
    find: /güneş sistemi|gezegenler|solar system|\bplanets\b/,
    labels: [at(118, 184, 118, 246, "Merkür", "Mercury"), at(160, 156, 160, 106, "Venüs", "Venus"), at(208, 190, 208, 246, "Dünya", "Earth"), at(258, 158, 258, 106, "Mars", "Mars"), at(372, 220, 372, 262, "Jüpiter", "Jupiter"), at(512, 140, 512, 96, "Satürn", "Saturn"), at(624, 196, 624, 246, "Uranüs", "Uranus"), at(690, 150, 674, 106, "Neptün", "Neptune")],
  },
};

export function chartOf(topic: string): Chart | null {
  const text = topic.toLocaleLowerCase("tr").replace(/i̇/g, "i");
  const plain = topic.toLowerCase();
  return CHARTS.find((c) => LEVHA[c].find.test(text) || LEVHA[c].find.test(plain)) ?? null;
}
