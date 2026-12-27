# Kontrolcü karar ve sürüş günlüğü

Bu belge sonraki oturumlarda okunacak kalıcı proje hafızasıdır. Yeni bulgular
eski sonuçları silmeden tarihli girdiler olarak eklenir. Yazılım doğrulaması ile
gerçek sürüş sonucu ayrı tutulur. Sayısal karşılaştırma ayrıntıları tarihli
`analysis/` raporlarında saklanır.

## Değişmez sürüm kimlikleri

| Kimlik | Durum | Temel davranış |
|---|---|---|
| `classic` | korunuyor | Klasik tahminli kontrol |
| `pi` | V1, korunuyor | 120 sn hedef beklemesi, 180 sn sabit dönüş tabanı; tabanda integral donuk |
| `pi_v2` | V2, korunuyor | 45 sn hedef beklemesi; kısmi aşağı ileri besleme; 60 sn azalan taban; 20 sn dönüş beklemesi, 90 sn boyunca %35 öğrenme |
| `pi_v3`, `3.0.0` | uygulandı, sürüş doğrulaması bekliyor | V2 temeli üzerinde eğilime bağlı integral koruması ve erken toparlanma bitişi |

Ortak başlangıç modeli: 0,56 bpm/W, 20 sn gecikme, 40 sn zaman sabiti.
İncelenen iki sürüşte Kc=2 W/bpm, Ti=60 sn, güç 60–250 W, güvenlik 170 bpm.
Uygulama kullanıcıya ait kayıtlı kontrolcü seçimini korur; V3 elle seçilir.

## 2026-12-27 — V1/V2 değerlendirmesi

Kanıtlar:

- V1: `rides/workout-2026-12-24-19-45.csv`.
- V2: `rides/workout-2026-12-26-19-40.csv`.
- Rapor: `analysis/v1-v2-v3-degerlendirme.md`.
- Oturarak otomatik sürüş MAE: 3,54→2,99 bpm. Ancak farklı gün/koşul/hedef
  programı nedeniyle bu nedensel bir A/B sonucu değildir.
- V2 ilk dönüşte 338→212 sn daha erken banda giriyor; 90–240 sn hatası ise
  3,26→4,25 bpm kötüleşiyor ve minimum nabız 135→133 oluyor.
- İkinci dönüş her ikisinde iyi; dördüncü dönüşün geç hatası V2'de daha iyi.
- V1 üçüncü dönüşü 2 sn sonra hedef değiştiğinden doğrudan eşleştirilemez.
- Son 120 bpm geçişi V2'de daha yavaş; başlangıç nabzı da farklı. Tek olayla
  V2'nin hedef düşüşü korumasını kaldırma veya Kc'yi artırma gerekçesi yok.

Karar: V2 kazanımlarını koru; sonraki deneyin ana konusu toparlanma sırasında
gereksiz negatif integral öğrenmesi olsun. Taban/model değişikliği ayrı kalsın.

## 2026-12-27 — V3.0.0 uygulaması

Durum: **Yazılım testleri geçti; gerçek V3 sürüşü henüz yok.**

Değişiklikler:

- Ayrı `pi_v3` seçeneği ve CSV'de `pi_revision=3.0.0`.
- Dönüşte ilk 20 sn integral beklemesi korunur.
- Sonrasında nabız hedef+2 bpm üstünde, eğilim <−0,1 bpm/sn, model telafisi
  negatif ve PI hatası negatifse integral azalması engellenir. Oransal güç
  azaltımı, güç sınırları ve güvenlik müdahalesi çalışmaya devam eder.
- Nabız yükseliyorsa yukarıdaki koruma uygulanmaz; negatif öğrenme %35
  hızında sürer. Ölçüm eğilimi tek başına yeterli değildir: model telafisinin
  de negatif olması gerekir.
- Nabız hedef altında ve PI hatası pozitifse pozitif integral öğrenmesi tam
  hızda çalışır. Diğer toparlanma durumlarında %35 öğrenme korunur.
- Güvenilir eğilim ve hedefin ±2 bpm çevresinde |eğilim|<0,1 bpm/sn koşulu
  10 sn sürerse, ilk 20 sn bekleme tamamlandıktan sonra toparlanma erken biter.
  Üst süre 180 sn; ardından normal PI. Zaman aşımı başarı anlamına gelmez.
- Eğilim için son 24 sn'de en az 4 örnek, en az 12 sn yayılım, son örneğin
  yaşı en fazla 2,5 sn ve örnekler arası boşluk en fazla 3 sn gerekir.
  Yetersiz geçmişte erken bitiş/negatif koruma uygulanmaz; %35 öğrenme sürer.
  Tam sinyal kaybında güç ve integral tutulur, kararlılık sayacı temizlenir.
- CSV'ye evre, bitiş nedeni, eğilim, integral değişimi/nedeni, model ve
  toparlanma parametreleri, dönüş öncesi güç/integral, dönüş gücü,
  taban/güç/eğim sınırlaması eklenir. Karar verilmeyen satırdaki karar
  ölçümleri boş bırakılır; eski karar yeni karar gibi gösterilmez.
- Hedef değişiminde V2 kısmi ileri beslemesi ve 45 sn üst bekleme sınırı
  korunur, eski toparlanma/taban temizlenir. Güvenlik müdahalesi toparlanmayı
  temizler; mevcut minimum güç ve sonraki 1 W/sn eğim sınırı korunur.
- Ek tanılama alanları nedeniyle otomatik kayıt biçimi v2'ye taşındı:
  alan adları dosya başına bir kez, satır değerleri dizi olarak saklanır.
  Bu depolama biçimi sürümüdür; kontrolcü V2 ile karıştırılmamalı. Eski v1
  oturumları okunur; yeni oturumlarda satır dizileri kayıtlı alan adlarıyla
  geri açılır. CSV dışa aktarma biçimi aynı kalır, yeni sütunlar sona eklenir.

Özellikle değiştirilmeyenler:

- V1/V2 hesapları ve kayıtlı kullanıcı seçimi; varsayılan hâlâ V1.
- Kc/Ti, model, boost, normal 2 W/sn eğim sınırı.
- V2'nin 60 sn içinde sıfıra azalan taban eğrisi. V3 başlangıç tabanı güç
  sınırlarına alınır; ilk dönüş komutu eski güç×0,85'tir ve sonraki normal
  PI eğim sınırından ayrı bir geçiştir.
- Kadans güç kontrolünün doğrudan girdisi yapılmadı.

Doğrulama:

- `node tests/controller-cadence.test.cjs`: JS sözdizimi; sabit `ef26eca`
  referansına karşı V1/V2 sayısal regresyon (hedef değişimleri ve dönüşler);
  V3 azalan/yükselen nabız, model koşulu, hedef altı pozitif öğrenme,
  güvenilir/yetersiz eğilim, 20 sn bekleme, kararlı bitiş, zaman aşımı,
  hedef değişimi, kayıp sinyal, güç/eğim sınırları, gerçek güvenlik dalı,
  tanılama alanları; kadans sensörü testleri.
- Kompakt otomatik kayıt/geri yükleme, eski v1 oturum uyumu ve kayıtlı alan
  sırası değiştiğinde tanılama eşleşmesi test edildi.
- `python analysis/compare_rides.py`: eski kayıtlarla uyum ve hedef üstü/altı
  bpm·s alanları, 0–90 / 0–240 / 90–240 sn pencereleri.
- Bluetooth trainer üzerinde gerçek V3 testi henüz yapılmadı.

Sonraki sürüşte aranacaklar:

1. CSV `algorithm=pi_v3`, `pi_revision=3.0.0` doğrulansın.
2. 90–240 sn hedef altı alanı ve 133 bpm dipleri azalsın; ilk 0–90 sn
   hedef üstü alanı büyümesin. Yalnız yerleşme süresine bakılmasın.
3. `falling_hr_guard` gerçekten beklenen azalan nabız döneminde mi; hedef
   altına gelince `below_target_restore` devreye giriyor mu kontrol edilsin.
4. `stable` ile `timeout` bitişleri ayrı sayılsın; gereksiz 180 sn toparlanma
   veya yetersiz eğilim kaynaklı yavaşlık var mı incelensin.
5. Son hedef düşüşleri ve sabit hedef takibi kötüleşmişse mekanizması
   araştırılsın; önceki sürümlerin kazanımları kaybedilmeden yeni sürüm yazılsın.

## Sonraki girdiler için şablon

- Tarih / sürüm / durum:
- Yeni sürüş ve karşılaştırılan kayıtlar:
- Veri kalitesi, ayarlar ve karşılaştırılamayan olaylar:
- Bulgular (sayılar/pencereler):
- Korunan kazanımlar / görülen gerilemeler:
- Hipotez ve değişiklik gerekçesi:
- Değişen parametreler / özellikle korunan davranışlar:
- Yazılım doğrulaması / gerçek sürüş doğrulaması:
- Sonraki sürüşte kabul ölçütü / açık sorular:
