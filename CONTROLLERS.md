# Kontrolcü sürümleri ve kadans

Ayarlar → Nabız kontrolcüsü üzerinden sürüm seçilir. Seçim cihazda saklanır.
Mevcut `pi` seçimi PI v1 olarak korunur; PI v2 için `pi_v2` seçilir.
İlk açılışta PI v1 seçilidir. Klasik kontrolcü de listede kalır.

## PI v3.0.0 — eğilime göre toparlanma

Ayarlar → Nabız kontrolcüsü → **PI v3 (eğilime göre toparlanma)** ile seçilir.
Önceden kayıtlı seçim otomatik değiştirilmez. V1/V2 ayrı seçenekler olarak
korunur. V3 henüz gerçek sürüşle doğrulanmamış bir geliştirme sürümüdür.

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
