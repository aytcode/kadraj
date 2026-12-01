# Kadraj Studio

Fotoğraf serilerini farklı yayın boyutlarına hazırlayan, cihazda çalışan bir editör. [Çalışma masasını aç](https://aytcode.github.io/kadraj/)

![Kadraj Studio çalışma masası](preview.png)

## Çalışma akışı

1. **Görsel ekle** ile birden çok fotoğraf seç veya dosyaları çalışma yüzeyine bırak. Alttaki film şeridinden düzenleyeceğin fotoğrafı seç.
2. Kapak (1600 × 900), kare (1080 × 1080), hikâye (1080 × 1920) veya portre (1080 × 1350) provasına geç. Kaynağın karartılan bölgesi çıktı dışında kalır.
3. Odağı tıklayarak belirle, kadrajı sürükle veya konum ve yakınlaştırma kontrollerini kullan. Ortak odağı açtığında konum değişiklikleri aynı görselin diğer formatlarına da uygulanır. Işık ve renk sekmesindeki parlaklık, kontrast ve doygunluk ayarları her kadraj için ayrıdır.
4. **Tek indir** seçili kadrajı PNG olarak verir. **Dışa aktar** menüsünde görselleri, kadrajları ve dosya türünü seç. Birden fazla çıktı ZIP içinde indirilir. JPEG ve WebP için kalite ayarlanabilir.

Kadraj ve renk değişiklikleri geri alınabilir veya yinelenebilir (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z). CSS çıktısı konumu ve renk ayarlarını içerir. Yakınlaştırılmış kadrajlarda kopyalanan CSS için görseli bir `.kadraj` kapsayıcısına yerleştir.

Yerel oturum görselleri ve düzenlemeleri IndexedDB içinde saklar. Aynı tarayıcıda aynı adrese dönerek devam edebilirsin. Tarayıcı site verilerini temizlemek bu oturumu siler.

## Yerelde çalıştırma

Repo dizininde `python -m http.server 8000` çalıştırıp `http://localhost:8000` adresini aç. Derleme adımı gerekmez.

## Kaynaklar

- Apollo fotoğrafları NASA arşivindendir. [Apollo 11 – AS11-40-5903](https://images.nasa.gov/details/as11-40-5903) · [Apollo 8 – AS08-14-2383](https://images.nasa.gov/details/as08-14-2383)
- Toros illüstrasyonu Kadraj için üretildi.
- ZIP arşivleri [fflate](https://github.com/101arrowz/fflate) ile oluşturulur. [MIT lisansı](assets/fflate-LICENSE.txt)
