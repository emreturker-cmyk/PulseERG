# Kontrolcü sürümleri ve kadans

Ayarlar → Nabız kontrolcüsü üzerinden sürüm seçilir. Seçim cihazda saklanır.
Mevcut `pi` seçimi PI v1 olarak korunur; PI v2 için `pi_v2` seçilir.
İlk açılışta PI v1 seçilidir. Klasik kontrolcü de listede kalır.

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
