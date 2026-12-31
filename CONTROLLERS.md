# Kontrolcü sürümleri ve kadans

Ayarlar → Nabız kontrolcüsü üzerinden sürüm seçilir. Güncel varsayılan
**PI v3.2 (teyitli toparlanma)** seçeneğidir. Bu sürümün ilk açılışında eski
kayıtlı kontrolcü seçimi V3.2'ye taşınır; diğer ayarlar korunur. Daha sonra
karşılaştırma için bilerek seçilen eski sürüm kaydedilmeye devam eder.
V1 (`pi`), V2 (`pi_v2`), V3.0 (`pi_v3`), V3.1 (`pi_v3_1`) ve klasik listede kalır.

## PI v3.2.0 — destek çekilişi ve denge teyidi

Kimlik `pi_v3_2`, CSV `pi_revision=3.2.0`. Gerçek sürüş doğrulaması bekleniyor.
V3.1 desteği çekilirken, uygun nabız/eğilim koşullarında en fazla 0,25 W/sn
çözülür; temel PI yükselirse desteği devralır. Destek integrale eklenmez.
Erken toparlanma bitişi için desteksiz en az 30 sn ve hedefin ±1 bpm
çevresinde |eğilim|<0,05 bpm/sn ile en az 30 sn teyit gerekir. Kısa plato,
tek başına denge sayılmaz; kontrol döngüsü kesintisinde sayaçlar yeniden başlar.

Hedef değişimi, kayıp/güvenilmez sinyal, belirgin nabız yükselişi ve pencere
dışı durumlarda kalan destek iptal edilir. Güvenlik önceliği, güç/eğim
sınırları ve 180 sn toparlanma üst sınırı korunur. Normal PI/model/taban
değişmedi; kadans doğrudan güç hesabına eklenmedi.

Yeni CSV alanları yeni hesaplanan destek isteğini, kalan desteği ve teyit
ayarlarını ayırır. Evre `confirm`, kararlı bitiş `stable_confirmed` olabilir.
Bkz. [kadans açıklaması ve V3.2 değişiklik notu](analysis/v32-2026-12-31-degisiklik-notu.md).

## PI v3.1.0 — hedefe yaklaşırken erken frenleme

Kimlik `pi_v3_1`, CSV `pi_revision=3.1.0`. İlk gerçek sürüş incelendi;
destek çalışmış, fakat genel iyileşme kabul ölçütü karşılanmamıştır.
Bkz. [V3.1 sürüş raporu](analysis/v31-2026-12-30-degerlendirme.md).
Sonradan bildirilen kadans denemesi nedeniyle üçüncü dönüş temiz kıyastan
çıkarılmıştır; düzeltilmiş 1/2/4 karşılaştırması V3.2 notunda bulunur.
V3.0'ın toparlanma öğrenmesi korunur. Ek olarak, yalnız toparlanma sırasında
ilk 20 sn beklemeden sonra ve güvenilir düşüş eğilimi varken, hedefe yaklaşan
nabız için geçici güç desteği uygulanır.

- Hedefin ±4 bpm çevresinde; ±2–4 bpm arasında kademeli daralan pencere.
- Eğilim <−0,1 bpm/sn; 12 sn öngörü, en fazla 10 W ek istek.
- Mevcut pozitif PI hatasının sağladığı düzeltme düşülür; modelin beklediği
  pozitif nabız etkisi de hesaba katılır. Destek integrale birikmez.
- Düşüş durunca, eğilim güvenilmez olunca, hedef değişince veya toparlanma
  bitince destek kapanır. Çıkış yine mevcut güç ve W/sn sınırlarından geçer.
- CSV'ye `pi_brake_w`, `pi_brake_reason`, `pi_brake_forecast_bpm` ve dört
  destek parametresi eklenir. Yeni parametreler deney başlangıç değerleridir.

Model, genel PI kazançları, taban eğrisi ve güvenlik önceliği değişmedi.
V3.0 aynı kimlikle eski davranışını korur. Diplerin azalması ve ilk yüksek
nabızdan dönüşün uzamaması birlikte değerlendirilmeye devam eder.

## PI v3.0.0 — eğilime göre toparlanma

Ayarlar → Nabız kontrolcüsü → **PI v3 (eğilime göre toparlanma)** ile seçilir.
V3.0 karşılaştırma için elle seçilebilir. V1/V2 ayrı seçenekler olarak
korunur. V3'ün ilk gerçek sürüşü incelenmiştir: toparlanma kazanımları ve
gerilemeler birlikte görülmüş, genel iyileşme henüz doğrulanmamıştır.
Bkz. [ilk V3 sürüş raporu](analysis/v3-2026-12-27-degerlendirme.md).

V2'nin hedef değişimi koruması, model ve PI kazançları korunur. Ayağa kalkma
sonrasında 20 sn beklemenin ardından, nabız belirgin biçimde düşerken ve
model de gecikmiş düşüş gösterirken negatif integral öğrenmesi durdurulur.
Oransal güç azaltımı devam eder. Nabız hedefin altındaysa pozitif integral
tam hızda öğrenir; diğer toparlanma durumlarında %35 hız kullanılır.

Güvenilir eğilimle nabız ±2 bpm içinde ve |eğilim|<0,1 bpm/sn koşulunda
10 sn kalırsa toparlanma erken biter; ilk 20 sn bekleme korunur. En geç
180 sn'de normal PI'ye döner. Yetersiz eğilim geçmişi kararlılık sayılmaz.
V2'nin güç tabanı eğrisi ilk V3 deneyi için korunmuştur.

CSV'de `pi_revision`, model/toparlanma ayarları, `pi_recovery_phase`,
`pi_recovery_reason`, `pi_integral_reason`, `pi_integral_delta_w` ve
sınırlama alanları bulunur. Bu bilgiler kayıt anında alınır.
Otomatik kayıt, artan tanılama alanlarını kompakt biçimde saklar ve önceki
oturum biçimini okumaya devam eder.

Kalıcı kararlar ve sonraki sürüş kontrol listesi: [CONTROLLER_HISTORY.md](CONTROLLER_HISTORY.md).
Geliştirme sırasında önce [AGENTS.md](AGENTS.md) okunmalıdır.

## PI v2 — uyarlamalı toparlanma

PI v1 ile aynı Kc, Ti ve gecikme modelini kullanır. Kadans, güç kontrolüne
doğrudan girdi değildir; sensör değişimi nabız kontrol ayarlarını değiştirmez.

- Ayağa kalkma sonrası başlangıç güç tabanı önceki gücün %85'idir.
  Taban 60 saniyede sıfıra doğru azalır; minimum güç sınırı korunur.
- İntegral dönüşte 20 saniye bekler, sonraki toparlanmada %35 hızla öğrenir.
  Dönüşten 90 saniye sonra normal integral hızına geçer.
- Hedef değişimindeki integral beklemesi en fazla 45 saniyedir.
  Nabız 10 saniye boyunca hedefin ±2 bpm çevresinde ve eğilim
  mutlak değerce 0,1 bpm/sn altında kalırsa bekleme erken biter.
- Hedef düşürüldüğünde nabız zaten yeni hedefin altındaysa ileri besleme
  ve geçici negatif destek uygulanmaz. Nabız eski ve yeni hedef arasındaysa
  bu azaltımlar orantılı küçülür.
- Hedef değişimi eski toparlanma tabanını temizler. Güç sınırları,
  nabız güvenlik sınırı ve sinyal yokken gücü tutma davranışı korunur.

Bu süreler yeni sürüm için başlangıç ayarlarıdır; gerçek sürüşle
doğrulanmalıdır. Eski CSV'deki nabızları yeni güç komutlarıyla tekrar kullanmak,
v2'nin gerçek sürüş performansını kanıtlamaz.

## Ayrı kadans sensörü

Bağlantılar → Kadans sensörü bağla, Bluetooth Cycling Speed and Cadence
(CSC) hizmetini ve krank verisini destekleyen sensörleri bağlar.
Yalnız ANT+ destekleyen cihazlar bu bağlantıyla kullanılamaz.

Geçerli sensör kadansı trainer kadansından önceliklidir. Sensör bağlantısı
koparsa veya 5 saniyedir geçerli ölçüm yoksa güncel trainer verisi kullanılır.
Trainer verisi de 5 saniyeden eskiyse kadans boş gösterilir.
Bağlantı kaybında sensöre otomatik yeniden bağlanma denenir.
Sensör aynı krank olayını bildirmeyi sürdürürse, son hareketten 3 saniye
sonra kadans sıfır kabul edilir. Bağlantı bölümünde etkin kaynak gösterilir.

## Kayıt ve doğrulama

CSV'de `algorithm` sürümü, `cadence_source` kullanılan kadans kaynağını belirtir.
Yeni PI alanları kullanılan 5 saniyelik nabız ortalamasını, model telafisini,
gerçek kontrol hatasını, güç tabanını ve kalan bekleme/toparlanma sürelerini içerir.
`hr_forecast_bpm` klasik tahmindir; PI'nin gerçek hata değeri `pi_error_bpm` alanıdır.

Yazılım kontrolleri: `node tests/controller-cadence.test.cjs`.
Fiziksel trainer ve sensör bağlantısı ayrıca cihaz üzerinde denenmelidir.
