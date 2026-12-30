import type { Criterion } from "./essay";

/**
 * Her ölçütün 1'den 5'e beş basamağı. Yapay zekâ puanı buna göre verir, öğretmen de ekranda aynı metni görür.
 * Basamaklar, öğretmenlerin puanladığı gerçek öğrenci yazılarındaki gerekçelerden çıkarılıp yeniden yazıldı.
 */
type Steps = readonly [string, string, string, string, string];

export const RUBRIC: Record<"tr" | "en", Record<Criterion, Steps>> = {
  tr: {
    argument: [
      "Ana düşünce anlaşılmıyor ya da yalnızca bir iki çıplak cümle var.",
      "Konu belli, ama düşünceler genel kalıyor ya da art arda sıralanıyor; açıklama yok denecek kadar az.",
      "Ana düşünce açık ve biraz desteklenmiş; bazı noktalar söylenip bırakılmış.",
      "Çoğu nokta konuya uygun ayrıntı ya da örnekle desteklenmiş ve kısaca açıklanmış.",
      "Her önemli nokta belirgin ayrıntıyla geliştirilmiş; okur bu ayrıntının neden önemli olduğunu görüyor.",
    ],
    clarity: [
      "Okur yazının çoğunu tahmin etmek zorunda.",
      "Birçok cümle ancak ikinci okuyuşta anlaşılıyor; kimden ya da neden söz edildiği sık sık belirsiz.",
      "Genel anlam çıkıyor, ama birkaç yerde okur boşluğu kendisi dolduruyor.",
      "Yazı rahat okunuyor; bir iki cümle ya da kelime belirsiz.",
      "Her cümle ilk okuyuşta anlaşılıyor, kelimeler yerinde.",
    ],
    structure: [
      "Belirli bir sıra yok ya da yazı, sırası olamayacak kadar kısa.",
      "Düşünceler gevşek bağlı, konu kayıyor; giriş ve sonuç yok ya da tek cümlelik.",
      "Sıra izlenebiliyor, ama giriş, sonuç ya da geçişlerden biri zayıf.",
      "Giriş, gelişme ve sonuç var, düşünceler sırayla ilerliyor; geçişler tekdüze ya da bir bağlantı gevşek.",
      "Baştan sona tek bir düşünce izleniyor, her bölümün bir görevi var, geçişler doğal, sonuç yazıyı kapatıyor.",
    ],
    language: [
      "Hemen her cümlede temel hatalar var ve okumayı durduruyor.",
      "Temel hatalar sık: cümle sınırları, büyük harf, yaygın kelimelerin yazımı.",
      "Hatalar göze çarpıyor, ama yazı durmadan okunuyor.",
      "Yazının uzunluğuna göre hata az; anlamı bozmuyor.",
      "Yazım, noktalama ve cümleler sağlam; birkaç küçük kayma olabilir.",
    ],
  },
  en: {
    argument: [
      "The main idea cannot be made out, or there are only one or two bare statements.",
      "The topic is clear, but the ideas stay general or are simply listed, with almost no explanation.",
      "The main idea is clear and has some support, but several points are stated and then left.",
      "Most points have relevant details or examples and a short explanation.",
      "Every important point is developed with specific details, and the reader sees why they matter.",
    ],
    clarity: [
      "The reader has to guess most of the meaning.",
      "Many sentences need a second reading, and it is often unclear who or what is meant.",
      "The overall meaning comes through, but the reader fills some gaps alone.",
      "The text reads easily, with one or two unclear sentences or words.",
      "Every sentence is understood at once and the words fit.",
    ],
    structure: [
      "There is no order to follow, or the text is too short to have one.",
      "Ideas are loosely connected and drift; the opening and ending are missing or one line long.",
      "An order can be followed, but the opening, the ending or the links are weak.",
      "There is a beginning, a middle and an end and the ideas move forward; the links are repetitive or one connection is loose.",
      "One idea runs from start to finish, every part has a job, the links are natural and the ending closes the piece.",
    ],
    language: [
      "Basic mistakes in almost every sentence stop the reader.",
      "Basic mistakes are frequent: sentence boundaries, capitals, spelling of common words.",
      "Mistakes are noticeable, but the text can be read without stopping.",
      "Few mistakes for the length of the text, and none that change the meaning.",
      "Spelling, punctuation and sentences are secure, with perhaps a few small slips.",
    ],
  },
};
