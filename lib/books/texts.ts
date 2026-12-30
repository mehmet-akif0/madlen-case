import type { Lang } from "../i18n";

/** Kapaklarda ve açılan kitapların örnek sayfalarında görünen metinler. */
export type BookTexts = {
  names: [string, string, string];
  lessonCover: [string, string];
  sample: string;
  lesson: {
    title: string;
    meta: string;
    goals: string;
    goalList: string[];
    concepts: string;
    conceptList: string;
    slides: string;
    slideList: [string, string, string, string, string];
    talk: string;
    question: string;
  };
  chat: { title: string; meta: string; bubbles: [string, string, string, string]; hints: string; hintList: [string, string, string] };
  essay: { title: string; lines: string[]; margin: [string, string]; scores: string; scoreList: [string, number][]; note: string; noteText: string };
};

export const BOOK_TEXTS: Record<Lang, BookTexts> = {
  tr: {
    names: ["Ders Hazırlığı", "Soru Defteri", "Değerlendirme"],
    lessonCover: ["Ders", "Hazırlığı"],
    sample: "Örnek sayfa",
    lesson: {
      title: "Fotosentez",
      meta: "Fen Bilimleri, 7. sınıf, 40 dakika",
      goals: "Hedefler",
      goalList: ["Fotosentezin nerede olduğunu gösterir.", "Işık, su ve karbondioksitin görevini açıklar.", "Işığın hızına etkisini yorumlar."],
      concepts: "Ana kavramlar",
      conceptList: "kloroplast   klorofil   glikoz   oksijen",
      slides: "Beş slayt",
      slideList: ["Yaprağın mutfağı", "Ne girer, ne çıkar?", "Kloroplast", "Işık değişirse?", "Özet"],
      talk: "Tartışma",
      question: "Bitkiler gece de fotosentez yapar mı?",
    },
    chat: {
      title: "Denklemler",
      meta: "Matematik, 7. sınıf",
      bubbles: [
        "3x + 5 = 20, x kaç?",
        "Önce x’i yalnız bırakalım. 5’ten kurtulmak için iki tarafa ne yapabilirsin?",
        "Sadece cevabı söyle.",
        "Çok yaklaştın. İki taraftan 5 çıkar, ne kaldı?",
      ],
      hints: "Kademeli ipucu",
      hintList: ["Ne aradığını kendi cümlenle yaz.", "Bir işlemi geri al: toplamayı çıkarmayla.", "Kalan çarpmayı bölmeyle çöz, sonra yerine koyup dene."],
    },
    essay: {
      title: "Okul bahçesi",
      lines: [
        "Okul bahçeleri daha yeşil olmalı.",
        "Çünkü ağaçlar gölge yapar ve",
        "öğrenciler teneffüste serinler.",
        "Bence herkes bunu ister.",
        "Bizim bahçemizde yalnızca iki",
        "ağaç var. Yazın kimse dışarı",
        "çıkmak istemiyor. Bir de çiçek",
        "dikilirse çok güzel olur.",
      ],
      margin: ["Kanıtın ne? Kime sordun?", "Güçlü örnek!"],
      scores: "Puanlar",
      scoreList: [["Argüman", 3], ["Açıklık", 4], ["Yapı", 3], ["Dil", 4]],
      note: "Öğrenciye not",
      noteText: "Kendi bahçenizden verdiğin örnek yazını güçlendirmiş. Bir sonraki taslakta “herkes ister” yerine bir kanıt ekle.",
    },
  },
  en: {
    names: ["Lesson Prep", "Question Book", "Essay Grader"],
    lessonCover: ["Lesson", "Prep"],
    sample: "Sample page",
    lesson: {
      title: "Photosynthesis",
      meta: "Science, grade 7, 40 minutes",
      goals: "Objectives",
      goalList: ["Show where photosynthesis happens.", "Explain the roles of light, water and carbon dioxide.", "Interpret how light changes the rate."],
      concepts: "Key concepts",
      conceptList: "chloroplast   chlorophyll   glucose   oxygen",
      slides: "Five slides",
      slideList: ["The leaf’s kitchen", "What goes in and out?", "Chloroplast", "If the light changes?", "Summary"],
      talk: "Discussion",
      question: "Do plants photosynthesise at night too?",
    },
    chat: {
      title: "Equations",
      meta: "Math, grade 7",
      bubbles: [
        "3x + 5 = 20, what is x?",
        "Let’s get x on its own first. What can you do to both sides to remove the 5?",
        "Just tell me the answer.",
        "You’re close. Take 5 from both sides. What is left?",
      ],
      hints: "Hints in steps",
      hintList: ["Say what you are looking for in your own words.", "Undo one step: addition with subtraction.", "Undo the multiplication by dividing, then check it."],
    },
    essay: {
      title: "The school yard",
      lines: [
        "School yards should be greener.",
        "Trees give shade and students",
        "can cool down at break time.",
        "I think everyone wants this.",
        "Our yard has only two trees.",
        "In summer nobody wants to",
        "go outside. If we also plant",
        "flowers it will look great.",
      ],
      margin: ["What is your evidence?", "Strong example!"],
      scores: "Scores",
      scoreList: [["Argument", 3], ["Clarity", 4], ["Structure", 3], ["Language", 4]],
      note: "Note to the student",
      noteText: "The example from your own yard makes your essay stronger. In the next draft, replace “everyone wants this” with evidence.",
    },
  },
};
