# PulseERG

**Akıllı trainer'lar için nabza göre ERG kontrolü — doğrudan tarayıcıda.**

PulseERG, Bluetooth akıllı trainer'ına ve nabız bandına bağlanır ve nabzın seçtiğin hedefte durması için trainer gücünü ayarlar. Ayrıca Zwift `.zwo` antrenmanlarını çalıştırır, kadans metronomu ve tek dokunuşla "ayağa kalk" molası sunar, kalori hesaplar ve sürüşünü `.fit` dosyası olarak dışa aktarır.

Tek bir HTML dosyasıdır: kurulum, hesap veya sunucu gerekmez. Verilerin cihazından çıkmaz.

🇬🇧 [English README](README.md)

<!-- Ekran görüntüsü ekle: docs/screenshot.png -->

**Canlı demo:** <https://emreturker-cmyk.github.io/PulseERG/>

> **Durum:** erken sürüm. Elite Direto XR etrafında geliştirildi. Bluetooth FTMS destekleyen diğer trainer'ların çalışması beklenir ama test edilmedi. Uyumluluk bildirimleri çok değerli — lütfen issue aç.

## Özellikler

- **Nabza göre** – trainer, seni hedef nabızda tutacak gücü uygular. Temel antrenman ve sabit tempolu (Zone 2) sürüşler için ideal.
- **Manuel güç** – sabit ERG gücü, basamak basamak ayarlanır.
- **Antrenmanlar (`.zwo`)** – Zwift antrenman dosyalarını yükle, profili gör, adım atla veya geri dön, özet ekranındaki *Antrenmana devam et* düğmesiyle devam et.
- **Ayağa kalk molası** – tek düğme örneğin 180 W ve 60 rpm metronomu ayarlar; tekrar basınca (ya da süre dolunca) tam eski ayarlarına döner.
- **Kadans metronomu** – hedef rpm, pedal turu veya ayak başına bir vuruş; ölçülen kadansınla karşılaştırır.
- **Kalori** – ölçülen güçten hesaplanır (kilo, yaş veya cinsiyet gerekmez).
- **Otomatik turlar** – hedefin değiştiği her yerde (hedef nabız, hedef güç, antrenman adımı, ayağa kalk molası, metronom kadansı) tur sayacı yeniden başlar; böylece şu anki seviyede ne kadar kaldığını, turun ortalama güç ve nabzıyla birlikte görürsün. *Yeni tur* düğmesi elle tur ekler.
- **Antrenman yükü** – normalize güç, yoğunluk faktörü ve TSS (kalorinin yanında canlı görünür), güç ve nabız bölgelerinde geçirilen süre ve bitince bir özet ekranı.
- **Veri kaybı olmaz** – antrenman 10 saniyede bir otomatik kaydedilir; yanlışlıkla yenileme veya çökme sonrası devam edebilir ya da dışa aktarabilirsin. Bluetooth kopunca uygulama otomatik yeniden bağlanır ve antrenman devam eder.
- **Dışa aktarma** – `.fit` (Garmin Connect, Strava, intervals.icu, …) ve `.csv`.
- **İngilizce ve Türkçe** – varsayılan İngilizce; *Ayarlar → Dil* bölümünden değiştirilir.
- Nabız bandı olmadan da çalışır (manuel güce geçer).

## Hızlı başlangıç

1. Uygulamayı **Chrome veya Edge** ile aç (bilgisayar veya Android). iPhone/iPad'de **Bluefy** gibi Web Bluetooth destekleyen bir tarayıcı kullan — iOS'taki Safari ve Chrome Web Bluetooth'u desteklemez.
2. **Bağlantılar** bölümüne in, **Trainer bağla**'ya (istersen **Nabız bandı bağla**'ya) bas. Trainer'a bağlı başka uygulama (Zwift, trainer'ın kendi uygulaması vb.) olmadığından emin ol.
3. Bir mod seç, hedefi **+ / −** basamaklarıyla ayarla, **Başlat**'a bas.

## Nabıza göre mod nasıl çalışır

**Kontrolcü sürümleri:** Ayarlar → Nabız kontrolcüsü bölümünde V1, V2 ve
V3.0, V3.1 ve **PI v3.2 (teyitli toparlanma)** seçilebilir. Güncel varsayılan
V3.2'dir; ilk açılışta eski kayıtlı kontrolcü seçimi otomatik V3.2'ye taşınır,
diğer ayarlar korunur. V3.2 geçici desteği kademeli çeker ve desteksiz dengeyi
teyit eder; gerçek sürüş doğrulaması bekleniyor.
[Kadans açıklaması ve değişiklik notu](analysis/v32-2026-12-31-degisiklik-notu.md).
Ayrıntılar: [kontrolcüler](CONTROLLERS.md), [sürüm günlüğü](CONTROLLER_HISTORY.md).

Aşağıdaki ayar aralığı/ölü bölge adımları klasik kontrolcüye aittir; PI
sürümleri gecikme telafili kontrolü her saniye çalıştırır.

1. **Isınma:** ısınma süresince güç *Başlangıç gücü*nde sabit kalır.
2. Her *Ayar aralığı* saniyede bir, son 8 saniyenin ortalama nabzı hedefle karşılaştırılır.
3. *Ölü bölge* dışındaysan güç `kazanç × hata` (bpm başına W) kadar değişir; *Maks. adım* ile sınırlıdır ve *Min*–*Max güç* arasında kalır.
4. **Güvenlik:** nabız *güvenlik üst sınırı*na ulaşırsa güç *Min güç*e iner. Nabız sinyali 10 saniyeden uzun kesilirse güç sabit tutulur.

Nabız eforu bir dakika veya daha uzun gecikmeyle takip eder, bu yüzden varsayılanlar bilerek yavaş seçildi. Salınım olursa kazancı düşür veya aralığı uzat.

## Antrenmanlar (`.zwo`)

`.zwo` dosyalarında güç FTP'nin oranı olarak yazılır, bu yüzden önce *Ayarlar*'dan **FTP** değerini gir.

| Desteklenen | Not |
|---|---|
| `Warmup`, `Cooldown`, `Ramp` | `PowerLow`'dan `PowerHigh`'a doğrusal geçiş |
| `SteadyState` | |
| `IntervalsT` | çalışma/dinlenme bloklarına açılır |
| `FreeRide`, `MaxEffort` | sabit hedef yok – önceki güç korunur, + / − ile ayarla |

Metin olayları, kadans hedefleri ve diğer etiketler yok sayılır. **+ / −** basamakları tüm antrenmana güç farkı ekler. Ayağa kalk molasındayken antrenman saati işlemeye devam eder.

## Ayarlar

| Ayar | Varsayılan | Anlamı |
|---|---|---|
| Dil | İngilizce | arayüz dili, hatırlanır |
| Güvenlik üst sınırı | 170 bpm | bu değerde veya üstünde güç minimuma iner |
| Maks. nabız | 185 bpm | özetteki nabız bölgelerinin temeli (güvenlik sınırından ayrıdır) |
| Başlangıç gücü | 100 W | ısınma sırasındaki güç |
| Min / Max güç | 60 / 250 W | nabız kontrolcüsünün sınırları |
| Isınma | 5 dk | kontrol başlamadan önce sabit güç |
| Ayar aralığı | 10 sn | gücün ne sıklıkla ayarlandığı |
| Kazanç | 1 W/bpm | hata başına güç değişimi |
| Maks. adım | 5 W | tek seferdeki en büyük değişim |
| Ölü bölge | ±1 bpm | bu aralıkta güç değişmez |
| Ayağa kalkma gücü / kadansı | 180 W / 60 rpm | ayağa kalk düğmesi bunları kullanır |
| Otomatik dönüş | 0 sn | 0 = elle dön, aksi halde N saniye sonra |
| Kalori verimliliği | %24 | kalori için kullanılan brüt verimlilik |
| FTP | 200 W | `.zwo` antrenmanları, TSS ve güç bölgeleri için |

Ayarlar tarayıcında saklanır (`localStorage`).

## Turlar

Rakamların altındaki tur çubuğu, mevcut turu ve içinde geçirilen süreyi gösterir. **Hedef** değişip 3 saniye boyunca öyle kalınca yeni tur başlar: hedef nabız (nabız modu), hedef güç (manuel mod), antrenman adımı veya güç farkı (antrenman modu), ayağa kalk molasının başlaması veya bitmesi ya da metronomun hedef kadansı. Nabız kontrolcüsünün otomatik yaptığı güç adımları tur **başlatmaz** — önemli olan senin hedefindir. İstersen **Yeni tur**'a basarak kendin başlatabilirsin.

Tüm turlar (süre, hedef, ortalama güç / nabız / kadans) özet ekranında listelenir, `.fit` dosyasına tur (lap) mesajı olarak yazılır ve `.csv` dosyasında `lap` sütununda numaralanır.

## Antrenman yükü ve özet

**Durdur**'a basınca (veya antrenman bitince) bir özet çıkar: süre, kalori, TSS, normalize güç, yoğunluk faktörü, ortalama güç, ortalama/maksimum nabız, kadans, mesafe ve her güç ve nabız bölgesinde geçirilen süre. Buradan `.fit` / `.csv` indirebilir veya sürüşe devam edebilirsin.

- **Normalize güç (NP):** gücün 30 saniyelik hareketli ortalaması, 4. kuvvete yükseltilip ortalaması alınır, sonra 4. kök. 30 saniyeden kısa sürüşlerde ortalama güce döner.
- **Yoğunluk faktörü (IF)** = NP / FTP. **TSS** = süre × NP × IF / (FTP × 3600) × 100. Anlamlı değerler için *Ayarlar*'dan **FTP** değerini gir.
- **Güç bölgeleri:** FTP yüzdesi olarak 7 bölge (<55, 55–75, 75–90, 90–105, 105–120, 120–150, >150). **Nabız bölgeleri:** maksimum nabzın yüzdesi olarak 5 bölge (<60, 60–70, 70–80, 80–90, >90) — Ayarlar'dan *Maks. nabız* değerini gir.

## Uyumluluk

| | Çalışır | Çalışmaz |
|---|---|---|
| **Tarayıcılar** | Chrome / Edge (bilgisayar, Android), Bluefy (iOS) | Safari, Firefox, iOS'ta Chrome |
| **Trainer'lar** | Hedef güç (ERG) kontrolü olan Bluetooth **FTMS** | Sadece ANT+ trainer'lar; özel Bluetooth protokollü trainer'lar |
| **Nabız bantları** | Standart nabız yayını yapan Bluetooth LE bant veya saat | Sadece ANT+ bantlar |

Trainer bağlanıyor ama hedef gücü yok sayıyorsa durum satırında "Trainer komutu reddetti" yazar.

## Zwift ile birlikte kullanım (ANT+)

*Denenmemiş bir fikir.* Zwift güç ve kadansı okurken direnci PulseERG yönetebilir:

1. Zwift'in eşleştirme ekranında trainer'ı sadece **Power Source** ve **Cadence** olarak eşleştir — **Controllable**'ı boş bırak, böylece Zwift direnç komutu göndermez.
2. Zwift'i **ANT+** ile, PulseERG'yi **Bluetooth** ile bağla; böylece ikisi aynı Bluetooth bağlantısı için yarışmaz.

Zwift oyun içi hızı gücünden hesaplar. Zwift'in kendi ERG antrenmanları bu düzende çalışmaz — `.zwo` dosyasını PulseERG'de çalıştır.

## Gizlilik

Her şey tarayıcında yerel olarak çalışır. Sunucu, analitik veya hesap yoktur. Nabız ve güç verilerin, kendin bir dosya indirmedikçe cihazında kalır. Otomatik kaydedilen antrenman, sonraki antrenmana başlayana veya silene kadar tarayıcının yerel depolamasında durur.

## Sınırlamalar

- Sayfa ön planda ve ekran açık kalmalı. iOS (ve bazı Android) tarayıcıları arka plandaki sayfaları dondurur, bu da kontrolü durdurur. Uygulama çalışırken ekranın uyumasını engellemeye çalışır.
- Antrenmanlar tarayıcı depolamasına otomatik kaydedilir, yine de her sürüşten sonra `.fit` dosyasını indir — site verilerini temizlemek veya gizli pencere kullanmak kaydı siler. Sayfa yenilendikten sonra Bluetooth bağlantılarını yeniden kurman gerekir (her biri için bir dokunuş); sonra *Devam et*'e bas.
- Aynı anda tek bir Bluetooth kontrolcü: trainer'ı kontrol eden diğer uygulamaları kapat.
- `.zwo` biçiminin yalnızca bir alt kümesi desteklenir (yukarıya bak).
- iPhone'da metronom sessiz anahtarı ile susabilir veya ekran kilitlenince durabilir.

## Güvenlik

ERG modu direnci otomatik değiştirir. Makul minimum, maksimum ve nabız sınırları belirle, kendini iyi hissetmiyorsan dur. PulseERG bir antrenman yardımcısıdır, tıbbi cihaz değildir ve garanti vermez.

## Kendin çalıştır

Tek bir statik dosyadır (`index.html`).

- **GitHub Pages:** `index.html` dosyasını bir depoya yükle → *Settings → Pages → Deploy from a branch → main / root*.
- **Yerel olarak:** klasörde `python3 -m http.server` çalıştır, sonra Chrome'da `http://localhost:8000` adresini aç. Web Bluetooth HTTPS veya `localhost` gerektirir.

## İlgili projeler

PulseERG, nabza göre ERG ve konfor özelliklerine odaklanır. Daha kapsamlı antrenman uygulamaları için örneğin [Flux](https://github.com/dvmarinoff/Flux), [Dundring](https://github.com/dundring/trainer) ve [workin](https://github.com/jsmolka/workin) projelerine bak — bunlar da açık kaynaklı, tarayıcı tabanlı akıllı trainer uygulamaları.

## Katkı

Issue ve pull request'ler memnuniyetle karşılanır — özellikle uyumluluk bildirimleri (trainer modeli, tarayıcı, neyin çalıştığı). Mümkünse bağımlılıksız ve tek dosya tut.

## Lisans

[MIT](LICENSE)

*PulseERG; Zwift, Elite, Garmin, Strava veya herhangi bir trainer üreticisiyle bağlantılı değildir. Ürün adları yalnızca uyumluluğu anlatmak için kullanılmıştır ve sahiplerine aittir.*
