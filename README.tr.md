# DirençLab

Açık kaynaklı direnç hesaplama, devre analizi ve bileşen optimizasyon aracı.

DirençLab herhangi bir sunucu, kullanıcı hesabı veya ücretli API gerektirmeden tamamen tarayıcı üzerinde çalışır. Yalnızca basit bir renk kodu hesaplayıcısı değildir; özellikle elinizdeki gerçek direnç stoklarından hedef direnç değerine uygun seri, paralel ve karma kombinasyonlar üretebilmek için tasarlanmıştır.

[English Documentation (README.md)](./README.md)

## Özellikler

- **Akıllı Direnç Optimizasyonu**: Aktif stok envanterinizi kullanarak hedef değere en yakın seri, paralel ve karma bağlantıları bulur. Bileşen adedi, hata yüzdesi, güç rezervi ve stok kısıtlarını dikkate alır. Arama sınırı nedeniyle kısmi arama yapıldığında sonucu kesin optimum olarak etiketlemez.
- **Direnç Renk Kodu (IEC 60062)**: 3, 4, 5 ve 6 bantlı dirençler için çift yönlü hesaplama, etkileşimli SVG çizimi, tolerans aralığı ve sıcaklık katsayısı (TCR).
- **Seri, Paralel ve Karma Devre Analizi**: Sınırsız iç içe grup desteğiyle eşdeğer direnç, toplam akım, düğüm gerilimleri, her direnç üzerindeki güç, kısa devre tespiti ve otomatik SVG devre şeması.
- **Standart Direnç Serileri (IEC 60063)**: Doğrulanmış E6, E12, E24, E48, E96 ve E192 tabloları; hedef değer için en yakın alt ve üst alternatifler.
- **Gerilim Bölücü Tasarımı**: Yük direnci etkisi, çıkış empedansı (Rth), boşta akım tüketimi ve en kötü durum tolerans analizi.
- **LED Direnç Hesaplayıcı**: Seri/paralel bağlantı, düzenlenebilir tipik LED değerleri, standart direnç ve güç sınıfı önerisi.
- **Tolerans ve Güç Analizi**: Minimum/maksimum sınırlar, güç rezervi kontrolü ve isteğe bağlı Monte Carlo simülasyonu (tekdüze, normal, üçgen dağılım).
- **Direnç Stok Yönetimi**: IndexedDB/LocalStorage destekli envanter, CSV içe/dışa aktarma ve optimizasyon motoruyla doğrudan entegrasyon.
- **Ek Araçlar**: Ohm kanunu ve güç, pull-up/pull-down hesabı, RC zaman sabiti ve filtre kesim frekansı, shunt direnci ve akım ölçümü.
- **Dışa Aktarma & PWA**: CSV, JSON yedek, SVG şema, PNG görsel ve yazdırılabilir HTML rapor. Çevrimdışı kurulabilir PWA desteği.
- **Arayüz**: Türkçe/İngilizce dil desteği, açık/koyu tema ve mobil/tablet/masaüstü uyumu.

## Ekran Görüntüleri

| Koyu Tema Panel | Açık Tema Panel |
| --- | --- |
| ![Koyu Panel](./screenshots/dashboard-dark.png) | ![Açık Panel](./screenshots/dashboard-light.png) |

| Akıllı Optimizasyon | Renk Kodu |
| --- | --- |
| ![Optimizasyon](./screenshots/optimizer.png) | ![Renk Kodu](./screenshots/color-code.png) |

| Seri / Paralel | Mobil Görünüm |
| --- | --- |
| ![Seri Paralel](./screenshots/series-parallel.png) | ![Mobil](./screenshots/mobile.png) |

## Kurulum ve Kullanım

Windows’ta doğrudan:
- `Kur.cmd` — Bağımlılıkları kurar
- `Baslat.cmd` — Uygulamayı tarayıcıda başlatır
- `Test.cmd` — Tip kontrolü, lint, birim testleri ve derlemeyi çalıştırır

Komut satırıyla:

```bash
npm install
npm run dev
```

## Lisans

MIT © 2026 [Bilal Kurtul](./LICENSE)
