# Öğretmen ve öğrenci için üç yapay zekâ aracı

Madlen case çalışmasının 4. adımı. Üç araç tek sitede, üç kitap olarak durur. Kitabı açınca araç kendi sayfalarında çalışır.

| Araç | Kimin için | Ne yapar |
|---|---|---|
| Ders Hazırlığı | Öğretmen | Konu ve sınıftan ders taslağı, 5 slayt ve tartışma soruları hazırlar. PowerPoint olarak iner. |
| Soru Defteri | Öğrenci | Sınıf düzeyine uygun konuşur, alıştırmada cevabı vermek yerine ipucu verir. Çalışma planı ve kâğıdı çıkarır. |
| Değerlendirme | Öğretmen | Dört ölçütte puan önerir, metnin üzerine yorum yazar, öğrenciye kısa bir not hazırlar. Öğretmen hepsini değiştirebilir. |

Araçlar birbirine bağlıdır: değerlendirmede çıkan eksik için tek tıkla telafi dersi hazırlanır. Site Türkçe ve İngilizce çalışır.

## Bilgisayarında çalıştır

Node.js 22 veya üstü gerekir.

1. `npm install`
2. `.env.example` dosyasını `.env.local` adıyla kopyala, OpenRouter anahtarını içine yaz.
3. `npm run dev`, sonra http://localhost:3000

## Bilinmesi gerekenler

- Yapay zekâ anahtarı yalnızca sunucuda okunur, tarayıcıya gönderilmez.
- Yazılan metinler sitenin sunucusunda saklanmaz. Cevap üretmek için OpenRouter üzerinden yapay zekâ servisine gider.
- Yapay zekânın cevabı sunucuda şemayla doğrulanır, bozuksa bir kez daha istenir.
- Kişi başı istek sınırı sunucu belleğinde tutulur. Birden çok sunucu çalışırsa her biri ayrı sayar. Asıl güvence anahtara konan harcama limitidir.
- Yapay zekâ hata yapabilir, son karar öğretmenindir.

Konu listesi: [tymm.meb.gov.tr](https://tymm.meb.gov.tr/ogretim-programlari). Yazı tiplerinin lisansları `public/yazi` içindedir.
