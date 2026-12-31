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
| `pi_v3`, `3.0.0` | ilk sürüş incelendi; sonuç karışık, tekrar gerekiyor | V2 temeli üzerinde eğilime bağlı integral koruması ve erken toparlanma bitişi |
| `pi_v3_1`, `3.1.0` | ilk sürüş incelendi; birleşik kabul ölçütü karşılanmadı | V3.0 temeli üzerinde hedefe yaklaşırken sınırlı geçici güç desteği |
| `pi_v3_2`, `3.2.0` | uygulandı; gerçek sürüş bekliyor | V3.1 desteğini kademeli çekme ve desteksiz denge teyidi |

Ortak başlangıç modeli: 0,56 bpm/W, 20 sn gecikme, 40 sn zaman sabiti.
İncelenen iki sürüşte Kc=2 W/bpm, Ti=60 sn, güç 60–250 W, güvenlik 170 bpm.
Güncel varsayılan V3.2'dir. Kullanıcının 2026-12-28 isteğiyle eski kayıtlı
kontrolcü seçimleri yeni sürüme ilk açılışta taşınır; diğer ayarlar korunur.
Güncellemeden sonra karşılaştırma için bilerek seçilen eski sürüm kaydedilebilir.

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

## 2026-12-28 — V3.0.0 ilk gerçek sürüşü

Durum: **Kuralların gerçek sürüşte çalıştığı görüldü; genel iyileşme doğrulanmadı.**

- Yeni kayıt: `rides/workout-2026-12-27-13-36.csv`.
- Rapor: `analysis/v3-2026-12-27-degerlendirme.md`.
- V3.0.0 ve bütün planlanan parametreler doğrulandı. 4208 satırda hatalı alan
  yok, maksimum sinyal yaşı 1,560 sn, kayıt aralığı en fazla 2 sn.
- V2→V3 dört tam dönüşte 90–240 sn hedef altı alanı 1619→1155 bpm·sn
  (%28,7 daha az); buna karşılık 0–90 sn hedef üstü alanı 3492→4452 bpm·sn
  (%27,5 daha fazla). Bu nedenle birleşik kabul ölçütü karşılanmış sayılmadı.
- Dönüşlerin geç minimum nabızları V2'de 133/138/133/133, V3'te
  133/134/138/135. İkinci olay kötüleşti, üçüncü belirgin iyileşti.
- V3 dönüş başlangıçları ve gerekli güçler farklı; ikinci dönüş özellikle
  V2'den 4 bpm daha yüksek ve önceki oturarak takip zaten hedef üstündeydi.
  Sonuçları yalnızca algoritmaya atfetme.
- Koruma toplam 187 geçen saniye; hedef altında tam pozitif öğrenme 238 sn
  çalıştı. İlk iki olay yaklaşık 180 sn zaman aşımı, son ikisi 139/157 sn
  kararlılık ile bitti. Eğilim yetersizliği görülmedi.
- Genel otomatik oturarak MAE V2 2,99, V3 3,27 bpm; sabit 140 MAE
  1,58→1,76. İlk eşit 520 sn penceresi 1,17→1,38; ±2 oranı %88,1→%86,0.
- Son 140→130'da erken banda giriş daha hızlı olsa da sonra 126 bpm dibi
  var. 120 hedefi yalnız 53 sn sürüp 110 ile kesilmiş; önceki 120 hedefiyle
  tam süre kıyaslanamaz. Yeni 110 hedefinde minimum 60 W sınırı devreye girdi.

Karar: **Kontrolcü, sürüm ve parametreler değiştirilmedi.** Benzer hedef sırası
ve ayağa kalkma koşullarıyla V3.0.0 tekrarı, aynı kabul ölçütleriyle değerlendirilsin.
Koruma dipleri tek başına tamamen çözmediği için bir sonraki araştırma adayı,
dönüşte önceki anlık güç×0,85 ile integral/önceki kararlı güç arasındaki farktır.
Bu, tabanı yükseltme veya modeli değiştirme için henüz kanıt değildir.

Analiz betiğine kayıt kalitesi, `pi_revision` segment ayrımı ve gerçek kayıtlı
toparlanma bitiş/öğrenme kararları eklendi; eski rapor ve ham dosyalar korundu.
Mevcut kontrolcü testleri geçti. Bir sonraki sürüşte bu girdiyi ve raporu oku;
“V3 doğrulandı” varsayımıyla başlama.

## Ek gözlem — 2026-12-28, hedefe yaklaşırken yetersiz frenleme

Kullanıcının `IMG_2805.PNG` gözlemi CSV ve kodla incelendi. Grafikteki ±5 bpm
bandının dışında ayrı agresif kazanç kuralı yok; hata büyüdükçe düzeltme
büyüyor. V3'ün negatif integral koruması ilave pozitif güç üretmiyor.
İkinci dönüşte HR139 iken tam pozitif öğrenme zaten aktif, fakat model
telafili hata yalnız +0,572 bpm ve integral artışı +0,019 W/sn düzeyinde.
HR134 olduğunda hata +3,671 ve artış +0,123 W/sn. Dolayısıyla sorun yalnız
%35 öğrenmede kalmak değil, hedef çevresinde küçük hatayla gecikmiş tepki.

Ayrıntı ve örnek zamanlar: `analysis/v3-2026-12-27-degerlendirme.md`.
Sonraki davranış adayı, yüksek nabızdan inişi bozmayan, yalnız hedefe yaklaşan
güvenilir düşüşte sınırlı öngörülü güç desteğidir; modelle çift sayım ve
sonradan aşma riski birlikte değerlendirilmelidir. Kontrolcü değiştirilmedi.
Görsel zaman ekseni etiketli olmadığından kesin olay eşleştirmesi yapılmadı.

## 2026-12-28 — V3.1.0 erken frenleme ve otomatik sürüm seçimi

Durum: **Uygulandı, yazılım testleri geçti; gerçek sürüş doğrulaması bekliyor.**
Kullanıcı grafik gözlemi ve mekanizma incelemesi üzerine hedefli iyileştirmeyi
onayladı; aynı V3.0 ile tekrar önerisinin yerine bu adayın sınanması seçildi.
Yeni sürümün varsayılan seçilmesi ve eski kayıtlı seçimde unutulmaması da
kullanıcının açık talebidir.

Kimlik `pi_v3_1`, revizyon `3.1.0`. V3.0 (`pi_v3`) değişmedi.

Yeni davranış:

- Yalnız ayağa kalkma sonrası toparlanma aktifken ve ilk 20 sn integral
  beklemesi bittikten sonra destek verilir. Hedef değişimi bekleme/debounce
  aşamasında bile desteği kapatır (`T !== P.T`). Normal sürüşte destek yoktur.
- Eğilim V3.0 ile aynı güvenilirlik kontrolünden geçer ve <−0,1 bpm/sn
  olmalıdır. Nabız hedefin ±4 bpm çevresinde olmalı; ±2–4 bpm arasında
  destek doğrusal daralır, ±4 dışında sıfırdır. ±5 grafik bandı denetim
  anahtarı yapılmadı.
- 12 sn kısa öngörü: `forecast = hr + 12*trend + max(0, compensation)`.
  Desteklenecek eksik hata: `max(0, T-forecast-max(0, e))`.
  Böylece temel PI'nin zaten karşıladığı pozitif hata ikinci kez eklenmez;
  modelin beklediği pozitif nabız etkisi de öngörüde dikkate alınır.
- Ek istek `min(10 W, Kc*eksikHata)*pencereKatsayısı`.
  Bu integrale eklenmeyen çıkış desteğidir. Toplam istek anti-windup,
  güç sınırları ve mevcut çıkış eğim sınırından geçer.
- Düşüş durunca/tersine dönünce, ölçüm eğilimi güvenilmez olunca, hedef
  değişince veya toparlanma bitince istek sıfır olur. Desteğin çekilmesinde
  de mevcut güç çıkışının W/sn sınırı geçerlidir; ayrı birikimli destek yoktur.
- 12 sn / 10 W / ±4 bpm / 2 bpm daralma başlangıç deney değerleridir;
  optimum veya fizyolojik başarı olarak sunulmaz.
- CSV'ye destek W, neden, kısa öngörü ve dört parametre eklendi. Analiz
  betiği sonraki V3.1 kaydında aktif süre, tepe W ve W·sn desteği raporlayacak.

Değişmeyenler: Kc/Ti, model, V3.0 negatif integral koruması ve hedef altı
öğrenmesi, taban eğrisi, normal 2 W/sn ve güvenlik sonrası 1 W/sn sınırı.
V1/V2 referansı `ef26eca`, V3.0 referansı `2c66fdd` olarak sabittir.

Seçim göçü:

- HTML'de V3.1 varsayılan seçilidir. Ayarlar yüklendikten sonra
  `LATEST_CONTROLLER` ve `pulseerg-controller-release` kontrol edilir.
- Bu sürüme henüz taşınmamış eski seçim V3.1 yapılır ve diğer mevcut ayarlarla
  kaydedilir. Kayıt başarılıysa göç işaretlenir. Kayıt başarısızsa bellekte
  V3.1 kullanılır ve sonraki açılışta göç yeniden denenir.
- Bir kez göçten sonra eski sürümü bilerek seçmek karşılaştırma için mümkün;
  her yenilemede bu bilinçli seçim zorla geri alınmaz. Sonraki yeni sürümde
  yeni kimlik/göç işaretiyle otomatik geçiş yeniden yapılmalıdır.
- Ham sürüş dosyaları ve mevcut oturum biçimi değiştirilmedi.

Testler: V1/V2 regresyonlarına ek sabit V3.0 koduyla 1000 adımlı sayısal
regresyon; V3.1 hedefe yaklaşırken pozitif destek, integrale birikmeme,
yüksek nabızda aynı iniş, yetersiz/sıfır/pozitif eğilimde kapanma, model/PI
tarafından karşılanan hatanın yeniden eklenmemesi, tavan/pencere/eğim/güç
sınırları, hedef değişimi, kayıp sinyal, güvenlik ve CSV kimliği; yeni/bozuk/eski
ayarlarla açılış, diğer ayarların korunması, göçün kaydı ve depolama hataları.

Sonraki gerçek sürüşte kabul ölçütleri değişmedi: 90–240 sn hedef altı alanı
ve dipler azalsın, 0–90 sn hedef üstü alanı büyümesin; yeni bir geç aşım
oluşmasın. `early_brake` destek süresi/miktarı ve ne zaman kesildiği de
incelensin. İyileşme görülürse bile önceki sürümler ham verileriyle korunsun.

## 2026-12-31 — V3.1.0 ilk gerçek sürüşü

Durum: **Erken destek gerçek kayıtta çalıştı; genel iyileşme doğrulanmadı.**

- Kayıt: `rides/workout-2026-12-30-20-08.csv`.
- Rapor: `analysis/v31-2026-12-30-degerlendirme.md`.
- Otomatik bölüm `pi_v3_1` / `3.1.0`; bütün planlanan ayarlar doğru.
  4242 satır, 78 sütun, bozuk satır yok; maksimum sinyal yaşı 1,618 sn.
- V3.0→V3.1 dört tam dönüşte geç (90–240 sn) hedef altı alanı
  1155→1426 bpm·sn (%23,5 artış), erken (0–90 sn) hedef üstü alanı
  4452→4622 (%3,8 artış). 0–240 sn ortalama ±2 oranı %48,0→%38,8.
- Geç minimum HR, V3.0: 133/134/138/135; V3.1: 135/137/132/136.
  İkinci olay daha iyi, üçüncü çok daha kötü. Olayların başlangıç durumu
  farklı: üçüncü V3.1 ayağa kalkma zaten HR134 iken başladı; önceki yaklaşık
  60 sn ortalama sapma −5,52 bpm, dönüş integrali yalnız 108,697 W idi.
- Dört destek toplam 122 geçen saniye, tepe 10 W. Olay tepe destekleri
  8,311/2,935/10/4,859 W; tavan aşılmadı ve eğilim yetersizliği yok.
- Bitişler stable136/timeout180/stable110/timeout180 sn. Üçüncü olayda
  destek 74–99 sn aktif, 100. sn eğilim −0,075 olunca sıfır; komut 90–100 sn
  arasında 115→108 W. 110. sn HR138 iken kararlı bitiş; 165. sn HR132.
  İlk olayda da kararlı bitiş sonrası minimum HR135.
- Genelde MAE 3,27→3,28; sabit 140 MAE 1,76→1,84. İlk eşit 520 sn
  pencere 1,38→1,02 ve ±2 oranı %86,0→%94,6; bu pencerede destek aktif
  olmadığından kazanımı yeni destek kuralına atfetme.
- Son 140→130 bölümünde MAE daha iyi, fakat farklı süreler var. 120 hedefi
  135 sn sonunda 110'a indirildi; 110 yalnız 43 sn sürüp minimum güce ulaştı.

Karar: Kontrolcü ve parametreler değiştirilmedi; V3.1 varsayılanı korundu.
Sıradaki dar kapsamlı araştırma adayı, daha yüksek destek değil, desteğin
eşik çevresinde ani çekilişini yumuşatmak ve kararlı bitişi çekiliş sonrasında
kalıcı dengeyle doğrulamak. Geçici destek platosu kalıcı denge sayılmamalı.
Bu bir mekanizma hipotezidir; farklı başlangıç koşulları nedeniyle V3.1'in
tek başına bütün farklara neden olduğu iddia edilmez. Toplu geri dönüş yok.

Analize ilk/son destek zamanları, bitiş HR/gücü ve bitişten 240 sn'ye kadar
minimum HR alanları eklendi. Ham dosyalar ve eski raporlar korundu. Analiz
kimlik/pencere/süre kontrolleri ve mevcut bütün kontrolcü testleri geçti.

## 2026-12-31 — Kadans bağlamıyla düzeltme ve V3.2.0

Kullanıcı, ikinci kalkıştan sonra yaklaşık 40–45. dakikalarda kadansı
90→100→110 rpm denediğini, ilk toparlanma sonrası ikinci düşüş dalgası
gördüğünü bildirdi ve düzenlemeyi onayladı.

Yeni kanıt ve değerlendirme düzeltmesi:

- CSV'de 40–45 dk ortalama kadans yaklaşık 98–103 rpm; sonrasında 90'a
  dönerken nabız düşüyor. Üçüncü kalkış zaten HR134 iken başlıyor.
- Kadans müdahalesi ham CSV'ye yazılmadı; ayrı
  `analysis/ride-annotations.json` ile yaklaşık deney aralığı, takip dönemi
  ve üçüncü dönüşün temiz karşılaştırmadan çıkarılması kaydedildi.
- V3.0/V3.1'de eşleştirilen 1/2/4 dönüşleriyle geç hedef altı alanı
  1046→801 bpm·sn (%23,4 azalma), erken hedef üstü alanı 3230→3599
  (%11,4 artış), 0–240 sn ±2 oranı her ikisinde %43,63.
- Önceki dört olay toplamı tarihsel olarak korunur; V3.1'in tamamının
  kötüleştiği iddiasına dayanak yapılmaz. Başlangıç/gün etkileri hâlâ farklı.
- İkinci dalga hipotezi yalnız kadans denemeli olaya dayanmaz: ilk dönüşte
  de destek kesilip kararlı bitişten sonra HR135 görüldü.
- Rapor: `analysis/v32-2026-12-31-degisiklik-notu.md`.

V3.2.0 (`pi_v3_2`) değişikliği:

- V3.1'in yeni destek hesabı korunur; azalan destek uygun koşullarda
  0,25 W/sn çözülür. Temel PI çıktısı arttıkça kalan desteği devralır.
- Erken kararlı bitiş için HR ortalaması hedefin ±1 bpm çevresinde ve
  |güvenilir eğilim|<0,05 bpm/sn ile 30 sn kalmalı; ek destek de en az
  30 sn boyunca ≤0,05 W olmalıdır. Bu süreler birlikte sayılabilir.
- Döngü 3 sn'den fazla kesilirse teyit sayaçları yeniden başlar. Kayıp
  sinyalde güç/integral tutulur; kalan destek ve teyit temizlenir.
- Hedef değişimi, güvenlik, pencere dışı veya güvenilmez eğilimde kalan
  destek tutulmaz. Yeni destek sıfırken belirgin yükseliş veya hedef+1 üstü
  durumda da köprü kapatılır. Normal W/sn sınırı uygulanmaya devam eder.
- Yeni evre `confirm`, başarılı bitiş `stable_confirmed`; CSV'de istenen
  yeni destek/kalan destek ve teyit parametreleri ayrı kaydedilir.
- Kc/Ti/model/taban, ilk 20 sn integral beklemesi, 12 sn öngörü, 10 W tavan,
  ±4 bpm pencere ve 180 sn üst sınır değişmedi. Kadans doğrudan güç girdisi
  yapılmadı. Yeni eşikler deney başlangıcıdır; gerçek başarı henüz bilinmiyor.
- Yeni varsayılan V3.2; eski seçimler ilk açılışta otomatik taşınır.

Doğrulama: V1/V2/V3.0'a ek V3.1 `9e01e00` sabit referansına karşı 1000 adım
sayısal regresyon geçti. Kademeli çekiliş, PI devralması, pencere/artan nabız/
kayıp sinyal/hedef/güvenlikte iptal, kısa platoda teyit vermeme, tam 30 sn
desteksiz teyit, eski alt bant kenarında erken bitmeme, ikinci düşüş ve
kontrol kesintisi, timeout, CSV ve otomatik seçim testleri geçti. Normal
kontrol V3.1 ile 300 adımda aynı kaldı. Kadans notları ve tam 1/2/4
analiz pencereleri de doğrulandı.

Sonraki sürüş: gerçek `pi_v3_2`/`3.2.0` kimliği, `release_bridge` ve teyit
evreleri, kararlı bitiş sonrası ikinci düşüş, 90–240 sn hedef altı alanı,
0–90 sn hedef üstü alanı ve geç aşım birlikte incelensin. Kadans denemeleri
varsa ayrı not ve grup olarak ele alınsın. Başarı garanti edilmedi; önceki
sürümler ve veriler korundu, commit/yayın yapılmadı.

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
