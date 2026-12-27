# V1–V2 sürüş karşılaştırması ve V3 önerisi

Bu belge V3 öncesi değerlendirmeyi saklar. Sonrasında uygulanan V3.0.0'ın
kapsamı ve doğrulama durumu [sürüm günlüğünde](../CONTROLLER_HISTORY.md) bulunur.

## Sonuç

V2, bu iki kayıtta daha iyi genel takip gösteriyor; ancak bütün geçişlerde
üstün değil. V3 için öncelik genel PI kazancını artırmak değil, ayağa kalkma
sonrasında geçici nabız yükselişinin integralde kalıcı güç azaltımına dönüşmesini
sınırlamak ve toparlanmanın bitişini gözlenen duruma bağlamak olmalı.
Bu öneriler aday tasarımdır; iki farklı günde yapılan tek sürüş çiftiyle optimum
parametre veya nedensel sürüm üstünlüğü belirlenemez.

## Veri ve yöntem

- V1: `rides/workout-2026-12-24-19-45.csv`, `algorithm=pi`, son zaman 4251 sn.
- V2: `rides/workout-2026-12-26-19-40.csv`, `algorithm=pi_v2`, son zaman 4216 sn.
- Her ikisinde Kc=2 W/bpm, Ti=60 sn, sınırlar 60–250 W, güvenlik eşiği 170 bpm.
- Dört ayağa kalkma da 170 W; kayıtlı süreler V1'de 63/64/63/64 sn,
  V2'de 66/65/65/63 sn. Kadans, fizyolojik durum ve önceki yük birebir eşit değil.
- Hata = ölçülen `heart_rate` − kullanıcı hedefi `target_hr_bpm`.
  PI'nin yumuşatılmış referansı başarı hedefi olarak kullanılmadı.
- Süre ve hata metrikleri ardışık CSV zaman farklarıyla ağırlıklandırıldı.
  Son satır 1 sn kabul edildi; aradaki 2 sn kayıt aralıklarında son değer tutuldu.
- “Yerleşme”: ±2 bpm bandına girdikten sonra en az 30 **geçen saniye** boyunca
  bantta kalmanın ilk başlangıcı. Daha sonra yeniden bant dışına çıkılabilir.
  Bu nedenle yerleşme süresi tek başına yeterli kalite ölçütü değildir.
- “Sabit 140”: hedef, mod veya ayağa kalkma durumu son değiştikten en az 180 sn
  sonraki oturarak 140 bpm bölümleri. Tam fizyolojik denge garantisi değildir.
- V1 üçüncü dönüşünden 2 sn sonra hedef 140→130 yapılmış; bu olay eşleştirilmiş
  toparlanma karşılaştırmasından çıkarıldı. V1'de ayrıca ara hedef değişimleri var.
- CSV içerikleri ölçüm verisi olarak ele alındı; içlerinden talimat alınmadı.

Tekrar üretim: `python analysis/compare_rides.py`.
Ayrıntılı çıktı: `analysis/ride-comparison.json`.

## Genel takip

| Bölüm / ölçüt | V1 | V2 |
|---|---:|---:|
| Tüm otomatik, oturarak sürüş: mutlak ortalama hata | 3,54 bpm | 2,99 bpm |
| Aynı bölüm: ±2 bpm süre oranı | %52,2 | %61,3 |
| Sabit 140: değerlendirilen süre | 1596 sn | 2385 sn |
| Sabit 140: mutlak ortalama hata | 2,26 bpm | 1,58 bpm |
| Sabit 140: ±2 bpm süre oranı | %55,6 | %76,0 |
| İlk 140 bölümünün ortak 180–700 sn penceresi: hata | 1,76 bpm | 1,17 bpm |
| Aynı ortak pencere: ±2 bpm süre oranı | %70,8 | %88,1 |
| Aynı ortak pencere: ±3 bpm süre oranı | %96,2 | %96,0 |

Genel mutlak hata V2 kaydında yaklaşık %15,5 daha düşük. Eşit uzunluktaki ilk
140 penceresi de daha iyi dar bant takibi gösteriyor; geniş bantta iki sürüş
neredeyse aynı. Farkları yalnızca algoritmaya atfetmek doğru değil:
sürüşlerin geçiş sayıları, başlangıç nabızları ve gerekli güçleri farklı.
Örneğin ortak ilk 140 penceresinde ortalama hedef güç 126,7 W ve 128,6 W.

En yüksek sinyal yaşı V1'de 1,616 sn, V2'de 1,611 sn; aşağıdaki sorunları uzun
nabız bağlantı kaybına bağlayan bir bulgu yok. Ölçülen tepe nabızlar 163 ve
164 bpm; 170 bpm güvenlik müdahalesinin etkinliği bu sürüşlerle sınanmıyor.

## Ayağa kalkma sonrası toparlanma

| Dönüş | V1 yerleşme | V2 yerleşme | V1 90–240 sn hata | V2 90–240 sn hata |
|---|---:|---:|---:|---:|
| 1 | 338 sn | 212 sn | 3,26 bpm | 4,25 bpm |
| 2 | 67 sn | 62 sn | 0,97 bpm* | 0,75 bpm |
| 3 | hedef değişti | 199 sn | karşılaştırılmadı | 3,97 bpm |
| 4 | 69 sn | 67 sn | 3,90 bpm | 2,12 bpm |

*V1 ikinci olayında yeni hedef 237. saniyede geldiği için geç pencere 147 sn;
diğer geç pencereler 150 sn. JSON'da kesilmiş pencere süreleri bulunur.

V2 ilk dönüşte banda daha erken dönmesine rağmen sonradan daha derin düşüyor:
90–240 sn penceresinde en düşük nabız V1'de 135, V2'de 133 bpm.
İkinci dönüş her iki sürümde iyi. Dördüncü dönüşte V2 geç pencere hatasını
azaltıyor; fakat kısa bir 133 bpm dibi yine var. “V2 bütün toparlanmaları
düzeltti” veya “daha kısa yerleşme her açıdan daha iyi” sonuçları desteklenmiyor.

### Kod ve ölçüm birlikte ne gösteriyor?

1. V1 dönüşten sonra integrali 180 sn güç tabanı boyunca donduruyor.
   V2, 20 sn bekledikten sonra %35 hızla integral öğreniyor; 90 sn sonunda
   tam hıza dönüyor. V2 ilk dönüşünde integral 124,857 W'tan 60 sn içinde
   121,652 W'a, üçüncüde 117,236 W'tan 115,085 W'a düşüyor. Ardından her iki
   olayda nabız 133'e iniyor ve integral yeniden yükseliyor. Bu sıralama,
   geçici yüksek nabzın gereksiz negatif integral öğrenmesi oluşturabileceği
   hipotezini destekliyor; tek başına nedenselliğini kanıtlamıyor.
2. V2 tabanı `floorStart * remaining/60` ile sıfıra indiriyor. Başlangıç
   değerleri yaklaşık 103/118/96/103 W. 60 W alt sınırının altına sırasıyla
   yaklaşık 25/29/23/25 sn'de düşüyor. Ancak tabanın “etkisiz” olması tek başına
   düşüşün nedeni değil: PI isteği tabanın üstündeyken taban zaten komutu
   belirlemez. Sadece tabanı yükseltmek yüksek nabızdan inişi geciktirebilir.
3. Model telafisi V2'de −14,025 bpm'e kadar gidiyor. Model komut edilen gücü
   kullanıyor; ayağa kalkmanın kendisi, kadans ve ölçülen güç sapmaları ayrı
   bir bozucu olarak modellenmiyor. Büyük telafi değeri tek başına hata kanıtı
   değil. Bu veriden K=0,56 veya 20/40 sn model değerleri kesin olarak yeniden
   tahmin edilemez.
4. Her iki sürümde dönüş komutu önceki anlık gücün %85'ine doğrudan geçiyor;
   normal PI eğim sınırı bu ilk atlamayı sınırlamıyor. V3 bu geçişi açıkça
   kaydetmeli ve ayrı test etmeli; normal kontrol eğim sınırıyla karıştırmamalı.

## Hedef değişiklikleri

- V1'in sürüş ortasındaki bağımsız 140→130 geçişi 91 sn'de, V2'nin sondaki
  140→130 geçişi 50 sn'de yerleşiyor. Farklı antrenman evreleri olduğu için
  bunlar kontrollü bir A/B çifti değil.
- V1'in son 140→130 geçişinde başlangıç nabzı 138. Yaklaşık 3 sn sonra integral
  106,09→88,29 W düşüyor; 120 sn bekleme sürerken nabız 122'ye kadar iniyor.
  V2'nin hedef düşüşünü kısmi ölçeklemesi ve daha kısa beklemesi korunmalı.
- Son 130→120 geçişinde V1 başlangıç nabzı 124 ve yerleşme 35 sn; V2 başlangıcı
  128 ve kalan 147 sn'de yerleşme yok. V2'de düşüş kısmi ölçeklendiği için
  başlangıç integral azaltımı yaklaşık 13,9 W, V1'de yaklaşık 17,7 W.
  Bu, ölçeklemeyi kaldırmak için yeterli kanıt değil; başlangıçlar eşit değil.
- Başlangıçtaki yukarı hedef geçişlerinde V2 her zaman daha hızlı değil.
  Örneğin ilk 130→140 geçişi V1'de 44 sn, V2'de 119 sn'de yerleşiyor.
  Genel PI kazancını artırma önerisi bu çelişkili sonuçlardan çıkarılamaz.

## V3 için önerilen değişiklik sırası

### 1. Toparlanma sırasında integral öğrenmesini koşula bağla

V2'nin 20 sn başlangıç beklemesini ilk adayda koru. Sonrasında nabız hâlâ
hedef üstündeyken belirgin biçimde düşüyor ve model de düşüş öngörüyorsa
negatif integral birikimini engelle veya daha fazla azalt. Nabız hedef altında
veya hedef altına yaklaşırken pozitif integral öğrenmesini 90 sn sabit süresi
yüzünden gereksiz yere yavaşlatma. Eğilim güvenilir değilse normal PI'ye ani
dönüş yerine süreyle sınırlı mevcut yavaş öğrenmeye geri dön.

Amaç oransal denetimi kapatmak değil; geçici bozulmanın taban gücü kalıcı
olarak aşağı çekmesini sınırlamak. Nabız düşmüyor veya yeniden yükseliyorsa
bu koruma güç azaltımını bloke etmemeli. Güvenlik eşiği her zaman öncelikli.

### 2. Toparlanma bitişini nabız ve eğilimle belirle

20/60/90 sn kurallarını tek başına başarı ölçütü olmaktan çıkar. Hedefe yakınlık,
eğilim ve belli bir süre bantta kalmayı birlikte kullan; maksimum zaman aşımı
ve sinyal kaybı davranışını açık tut. İlk deneyde mevcut ±2 bpm, |eğilim|<0,1
bpm/sn ve 10 sn süre eşikleri yeniden kullanılabilir; bunlar doğrulanmış
optimumlar değil. İlk 30 sn bant girişinden sonra da 240 sn izlemeyi sürdür.

### 3. Güç tabanını doğru ölçekle, tek başına tedavi sayma

Taban tutulacaksa sıfıra değil minimum güce yaklaşan
`minP + (floorStart-minP)*remainingFraction` biçimini aday olarak değerlendir.
Başlangıç tabanını sınırlar içinde tut. Dönüşten önceki güvenilir 30–60 sn güç
ve integralini kaydet; anlık komutun uygun bir başlangıç olup olmadığını incele.
Bu kayıtlar güvenilir değilse eski veriyi zorla kullanma. Daha yüksek taban
yüksek nabızdan dönüşü uzatabileceğinden integral değişikliğiyle aynı anda
otomatik olarak devreye alma; etkisini ayrı değerlendir.

### 4. Hedef düşüşü korumasını koru, sürekli sapmayı izle

V2'nin kısmi ileri besleme ve eski toparlanmayı temizleme davranışı kalsın.
Referans gerçek hedefe yaklaştıktan ve ilk bekleme bittikten sonra, nabız
hedefin üstünde kalıyorsa normal integral öğrenmesinin çalıştığını doğrula.
Tek bir yavaş 120 bpm geçişi nedeniyle boost'u veya Kc'yi genel olarak artırma.

### 5. Modeli ve varsayılan kazançları şimdilik koru

Kc=2, Ti=60, K=0,56, gecikme=20 sn ve zaman sabiti=40 sn bu karşılaştırmayla
değiştirilmesin. V3 ayrı `pi_v3` seçeneği olsun; V1/V2 davranışı korunsun.
Sürüm başlığına ek olarak model ve toparlanma parametreleri CSV'ye yazılsın.
Toparlanma evresi, evreye geçiş nedeni, kullanılan eğilim, integral artışı,
integral kısıtlama nedeni, sınıra/tabana/eğim sınırına takılma ve dönüş öncesi
referans güç de kaydedilsin. Güvenlik müdahalesi integral durumunu ve sonraki
dönüşü ayrıca görünür kılsın.

## Doğrulama planı

- Aynı kayıtlı nabızları yeni güç komutlarıyla tekrar kullanmak yalnızca
  yazılım davranışını sınar; V3'ün fizyolojik sonucunu göstermez.
- Yazılım testleri: azalan nabızda negatif integral koruması; yükselen nabızda
  korumanın güç azaltımını engellememesi; hedef altındayken pozitif öğrenme;
  hedef değişince toparlanmanın temizlenmesi; minimum/maksimum güç; kayıp
  sinyal; güvenlik müdahalesi; taban ve eğim sınırı; V1/V2 regresyonu.
- Gerçek sürüşte mümkün olduğunca aynı ısınma, hedef sırası ve ayağa kalkma
  süreleri kullanılsın. Bir sürüşe tek ana davranış değişikliği alınsın.
- Birincil ölçütler: dönüşten sonraki 90–240 sn mutlak hata ve hedef altı
  bpm·s; eşlik eden ölçütler ilk 0–90 sn hedef üstü bpm·s, 0–240 sn bant oranı,
  en düşük nabız ve en az 30 sn bantta kalma zamanı. Hedef altı sapmayı
  azaltırken yüksek nabızda geçirilen süreyi büyüten çözüm başarı sayılmasın.
- En az birkaç karşılaştırılabilir tekrar görülmeden sabit süreler ve eğilim
  eşikleri “doğru değer” olarak sunulmasın. Bu belge kontrol algoritmasını
  değiştirmez; V3 uygulaması için öncelikli adayları belirler.
