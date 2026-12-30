import type { Band } from "./chat";

/**
 * "Örnekle dene" yazıları. Hepsi bu proje için yazıldı, gerçek bir öğrencinin yazısı değildir.
 * Yaptıkları hatalar, öğretmenlerin puanladığı gerçek yazılarda sık görülenlerdir: "ve" ile uzayan cümle,
 * söylenip bırakılan neden, konudan kayan ayrıntı, ilk paragrafı tekrarlayan son. 7. sınıfın örneği i18n'de durur.
 */
type Sample = { grade: string; task: string; text: string };

export const SAMPLES: Record<"tr" | "en", Record<Exclude<Band, "7-8">, Sample>> = {
  tr: {
    "1-2": {
      grade: "2",
      task: "En sevdiğin oyunu anlat.",
      text: "Ben en çok saklambaç oynamayı severim. Dün bahçede oynadık. ben ağacın arkasına saklandım. Kedi geldi ve miyavladı beni buldular. Çok güldük. Saklambaç güzel çünkü herkez oynayabilir",
    },
    "3-4": {
      grade: "4",
      task: "Unutamadığın bir gününü anlat.",
      text: "Köyde Bir Gün\n\nGeçen yaz dedemin köyüne gittik ve sabah erken kalktık ve dedem beni ahıra götürdü ve orada yeni doğmuş bir kuzu vardı. Kuzunun bacakları titriyordu ama ayağa kalkmaya çalışıyodu. Dedem bana biberonu verdi ve ben kuzuya süt içirdim. Sütü o kadar hızlı içti ki biberon elimden kaydı.\n\nSonra eve gittik. Babaannem gözleme yapmıştı. Köyde internet çekmiyor. Akşam yıldızlara baktık.\n\nO gün çok güzeldi. Bidaha gitmek istiyorum.",
    },
    "5-6": {
      grade: "6",
      task: "Okulda telefon kullanılmalı mı? Görüşünü nedenleriyle yaz.",
      text: "Bence okulda telefon kullanılmamalı. Bunun nedenlerini anlatacağım.\n\nİlk olarak telefon dikkatimizi dağıtır. Mesela öğretmen kesirleri anlatırken yanımdaki arkadaşım gizlice oyun oynuyordu. Ben de ekrana baktım ve soruyu kaçırdım. Yani telefon yalnız kullananı değil yanındakini de etkiliyor.\n\nİkinci olarak teneffüste kimse konuşmuyor. Eskiden top oynardık. Telefonların şarjı da çabuk bitiyor.\n\nAcil durumlar için telefon lazım diyenler var. Ama okulun telefonu zaten var.\n\nSonuç olarak okulda telefon kullanılmamalı. Bunun nedenlerini anlattım.",
    },
    "9-10": {
      grade: "9",
      task: "Yapay zekâ ödevlerde kullanılmalı mı? Karşı görüşe de yer vererek tartış.",
      text: "Yapay zekâ artık telefonlarımızda bile var. Bu yüzden ödevlerde kullanılması tartışılıyor. Bana göre yapay zekâ ödevi yapmak için değil, ödevi anlamak için kullanılmalıdır.\n\nBir konuyu anlamadığımızda gece yarısı öğretmenimize soramayız. Geçen hafta fizikte sürtünme kuvvetini bir türlü kavrayamamıştım. Yapay zekâdan günlük hayattan örnek istedim ve halının üzerinde itilen dolap örneğiyle konuyu anladım. Soruları ise kendim çözdüm. Bu örnek, aracın doğru kullanıldığında öğretmenin yerini almadığını, onun anlattığını tamamladığını gösteriyor.\n\nKarşı çıkanlar öğrencilerin tembelleşeceğini söylüyor. Bu görüşte haklılık payı var. Ama internette de hazır ödevler vardı ve kimse interneti yasaklamadı. Araştırmalar da öğrencilerin çoğunun yapay zekâ kullandığını gösteriyor.\n\nYapay zekâ yasaklanmamalı, nasıl kullanılacağı öğretilmelidir. Teknoloji hayatımızın her alanındadır ve gelişmeye devam edecektir.",
    },
    "11-12": {
      grade: "11",
      task: "\"Şehirler insanı yalnızlaştırır.\" düşüncesini tartışan bir deneme yaz.",
      text: "Kalabalıkta Yalnız\n\nAynı apartmanda sekiz yıldır oturuyoruz, karşı komşumuzun adını geçen ay kapısına yapıştırılan bir faturadan öğrendim. Şehrin insanı yalnızlaştırdığı söylenirken akla hep bu tür sahneler gelir. Oysa bence şehir yalnızlığı üretmez, yalnızca saklamayı kolaylaştırır.\n\nKöyde bir insanın üç gün görünmemesi fark edilir, çünkü orada ilişkiler bir seçim değil, bir zorunluluktur. Tarla ortaktır, su ortaktır, yol ortaktır. Şehirde ise ortak olan şeyleri bizim yerimize kurumlar taşır. Çöpümüzü alan kişiyi görmeyiz, suyumuzun nereden geldiğini bilmeyiz. Birbirimize ihtiyacımız kalmadığında selam da bir süs haline gelir.\n\nElbette şehir aynı zamanda buluşturur. Küçük bir ilçede satranç oynayan tek çocuk olan kuzenim, Ankara'ya taşındığında ilk kez bir takıma girdi. Demek ki şehir, benzerini arayan için bir imkandır. Fakat bu imkân kendiliğinden gerçekleşmez, bir adım ister.\n\nSonuç olarak şehirler insanı yalnızlaştırır da yalnızlaştırmaz da. Bu, kişiden kişiye değişen bir durumdur.",
    },
  },
  en: {
    "1-2": {
      grade: "2",
      task: "Tell us about your favorite game.",
      text: "My favorite game is hide and seek. Yesterday we played in the yard. i hid behind the big tree. A cat came and it said meow so they found me. We laffed a lot. Hide and seek is good because evrybody can play",
    },
    "3-4": {
      grade: "4",
      task: "Write about a day you will never forget.",
      text: "A Day on the Farm\n\nLast summer we went to my grandpas farm and we got up early and he took me to the barn and there was a new baby lamb. Its legs were shaking but it kept trying to stand up. Grandpa gave me the bottle and I fed the lamb. It drank so fast that the bottle slipped out of my hands.\n\nThen we went in the house. Grandma made pancakes. There is no internet at the farm. At night we looked at the stars.\n\nIt was a very good day. I want to go agian.",
    },
    "5-6": {
      grade: "6",
      task: "Should phones be allowed at school? Give your opinion with reasons.",
      text: "I think phones should not be allowed at school. I will tell you my reasons.\n\nFirst, phones distract us. For example, when our teacher was explaining fractions, the boy next to me was secretly playing a game. I looked at his screen and missed the question. So a phone does not only affect the person who uses it, it affects the person beside them too.\n\nSecond, nobody talks at recess. We used to play ball. Phones also run out of battery fast.\n\nSome people say we need phones for emergencies. But the school already has a phone.\n\nIn conclusion, phones should not be allowed at school. I told you my reasons.",
    },
    "9-10": {
      grade: "9",
      task: "Should students use AI for homework? Discuss, and include the other side.",
      text: "Artificial intelligence is even on our phones now, so people argue about using it for homework. In my view, AI should be used to understand homework, not to do it.\n\nWhen we do not understand a topic, we cannot ask our teacher at midnight. Last week I could not make sense of friction in physics. I asked an AI for an example from daily life, and the picture of a wardrobe being pushed across a carpet made it clear. I solved the problems myself. This shows that, used well, the tool does not replace the teacher but completes what the teacher explained.\n\nOpponents say that students will become lazy. There is some truth in this. But ready-made homework was already on the internet and nobody banned the internet. Research also shows that most students use AI.\n\nAI should not be banned, we should be taught how to use it. Technology is in every part of our lives and it will continue to develop.",
    },
    "11-12": {
      grade: "11",
      task: "Write an essay that discusses the idea \"Cities make people lonely.\"",
      text: "Alone in the Crowd\n\nWe have lived in the same building for eight years, and I learned our neighbor's name last month from a bill taped to her door. Scenes like this come to mind whenever someone says that cities make people lonely. I would argue that the city does not produce loneliness. It only makes it easier to hide.\n\nIn a village, someone who is not seen for three days is missed, because relationships there are not a choice but a necessity. The field is shared, the water is shared, the road is shared. In a city, institutions carry what we share. We never see the person who collects our trash, and we do not know where our water comes from. Once we no longer need each other, even a greeting becomes decoration.\n\nOf course, the city also brings people together. My cousin, the only child who played chess in a small town, joined a team for the first time when he moved to Chicago. For anyone looking for others like themselves, then, the city is an opportunity. But the opportunity does not realize itself, it asks for a step.\n\nIn conclusion, cities both do and do not make people lonely. It depends on the person.",
    },
  },
};
