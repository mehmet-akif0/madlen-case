import type { ART } from "./art";

/**
 * Etiketi bir nesnenin tam adı olan öğeye o nesnenin resmini verir. Seçimi modele bırakmıyoruz:
 * denemede çekirge için tırtıl resmi seçti. Yanlış resim yanlış bilgi öğretir; birebir ad eşleşmesi buna izin vermez.
 * Değerler: Türkçe adlar | İngilizce adlar
 */
const NAMES: Partial<Record<keyof typeof ART, string>> = {
  apple: "elma|apple", orange: "portakal|orange", strawberry: "çilek|strawberry", pencil: "kalem|pencil", book: "kitap|book", ball: "top|ball",
  flower: "çiçek,çiçekli bitki|flower,flowering plant", fish: "balık,küçük balık|fish,small fish", bird: "kuş|bird", cat: "kedi|cat",
  tree: "ağaç,yetişkin ağaç|tree", person: "insan|human,person", sun: "güneş,güneş ışığı|sun,sunlight", water: "su,deniz|water,sea",
  vapor: "buhar,su buharı,buharlaşma|water vapor,vapor,evaporation", cloud: "bulut,yoğuşma,yoğunlaşma|cloud,clouds,condensation",
  rain: "yağmur,yağış|rain,precipitation", snow: "kar|snow", wind: "rüzgâr,rüzgar|wind", lightning: "şimşek,yıldırım|lightning",
  mountain: "dağ|mountain", river: "nehir,akarsu,ırmak|river", volcano: "volkan,yanardağ|volcano", fire: "ateş|fire", ice: "buz|ice",
  earth: "dünya|earth", moon: "ay|moon", seed: "tohum|seed", sprout: "bitki,filiz,fide,genç bitki|plant,sprout,seedling,young plant", leaf: "yaprak|leaf,leaves", wheat: "buğday|wheat",
  bread: "ekmek|bread", milk: "süt|milk", cow: "inek|cow", caterpillar: "tırtıl,larva|caterpillar", chrysalis: "koza,pupa,krizalit|chrysalis",
  butterfly: "kelebek,yetişkin kelebek|butterfly,adult butterfly", tadpole: "iribaş|tadpole", frog: "kurbağa,yetişkin kurbağa|frog,adult frog",
  chick: "civciv|chick", hen: "tavuk|hen", heart: "kalp|heart", lungs: "akciğer,akciğerler|lungs", blood: "kan|blood", brain: "beyin|brain",
  stomach: "mide|stomach", house: "ev|house,home", factory: "fabrika|factory", lamp: "ampul,lamba|lamp,bulb", battery: "pil|battery", egg: "yumurta,tavuk yumurtası|egg,hen's egg",
  nut: "fındık,ceviz|nut", cookie: "kurabiye|cookie", candy: "şeker|candy", marble: "bilye,misket|marble", balloon: "balon|balloon", car: "araba|car", button: "düğme|button",
  star: "yıldız|star", coin: "para,madeni para|coin", bin: "çöp kutusu|bin",
};
const BY_NAME = new Map(Object.entries(NAMES).flatMap(([icon, names]) => names.split(/[,|]/).map((name) => [name, icon] as const)));
const HATCHLINGS = ["caterpillar", "chrysalis", "tadpole", "butterfly", "frog"];

/** Modele, resmi olan şeyleri bilsin diye verilen adlar */
export const pictureNames = (lang: "tr" | "en") => Object.values(NAMES).map((names) => names.split("|")[lang === "tr" ? 0 : 1].split(",")[0]).join(", ");

export function withIcons<T extends { label: string }>(items: T[]): (T & { icon: string })[] {
  const lower = (label: string, lang: string) => BY_NAME.get(label.trim().toLocaleLowerCase(lang));
  const found = items.map((item) => ({ ...item, icon: lower(item.label, "tr") ?? lower(item.label, "en") ?? "" }));
  // Kelebeğin ve kurbağanın yumurtası tavuk yumurtası değildir.
  return found.some((x) => HATCHLINGS.includes(x.icon)) ? found.map((x) => (x.icon === "egg" ? { ...x, icon: "eggs" } : x)) : found;
}
