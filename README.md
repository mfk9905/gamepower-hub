# GamePower Hub

**GamePower Radus** kablosuz/kablolu oyuncu faresi ve **GamePower Lyra 60M** mekanik klavye için Windows, macOS ve Linux üzerinde ek masaüstü sürücüsü gerektirmeden çalışan **WebHID + PWA** kontrol merkezi ve **~1.1 MB** tek dosyalı masaüstü başlatıcı.

> A driverless WebHID + PWA control hub and ~1.1 MB standalone cross-platform launcher for the **GamePower Radus** wireless/wired gaming mouse (`249A:5C2F` / `248A:5D2E`) and **GamePower Lyra 60M** mechanical keyboard (`32C2:0015`).

---

## Özellikler / Features

### GamePower Radus (`249A:5C2F` · `248A:5D2E / 5C2E / 5E2E`)
- **DPI Kademeleri & LED Renkleri:** 1–6 arası kademe sayısı, aktif kademe seçimi, sensöre göre kademe başına DPI ve LED rengi ayarı, donanıma yazma sonrası geri okuma (read-back) doğrulaması.
- **Polling Rate & Sensör Ayarları:** 125–1000 Hz raporlama hızı, **LOD (1 mm / 2 mm)**, **Motion Sync** ve **Angle Snapping**.
- **6 Tuş Ataması:** Sol/Sağ/Orta/Geri/İleri/DPI tuşlarını medya, klavye kısayolu, kaydırma veya **DPI Artır / Azalt** olarak yeniden atama.
- **Güç & Debounce:** Uyku zamanlayıcısı (10 sn – 30 dk), hareketle uyandırma ve 0–20 ms tuş debounce ayarı.
- **Kesintisiz Geçiş & Akıllı Şarj Takibi:** Kablosuz alıcı ↔ USB kablo geçişinde otomatik tanıma; USB şarjı sırasında son kablosuz pil yüzdesini hatırlayan akışkan şarj animasyonu, süre sayacı ve dolum tamamlandığında (`charging = 0`) "Şarj Tamamlandı · %100" durumu.
- **Canlı Fare Test Laboratuvarı:** Gerçek zamanlı Polling Rate (Hz) ölçer ve switch çift tıklama (double-click bounce) testi.

### GamePower Lyra 60M (`32C2:0015`)
- **16 Resmi RGB Efekti & Kontroller:** 16 yerleşik efekt, 8 renk önayarı (Gökkuşağı dahil), parlaklık, hız ve yön kontrolü.
- **Tuş Başına Özel RGB (Per-Key Mod 16):** 62 tuşu tek tek veya sürükleyerek boyama, hazır FPS/MOBA/Kodlama şablonları ve klavye belleğine kaydetme/okuma.
- **Canlı Müzik / Ses Reaktif Modu:** Mikrofon veya tarayıcı sekme/sistem sesi ritmine göre canlı klavye aydınlatması.
- **62 Tuşlu Canlı Tuş Testi & `FN` Rehberi:** %60 Türkçe Q yerleşimde anlık/tepe NKRO sayacı, basım süresi (`ms`) ve yerleşik `FN` kısayolları.

### Sıfır Kurulum Web & Çift Tıklanabilir Tek-Dosya Başlatıcı
- **Canlı Web (PWA):** Chrome, Brave, Edge veya Vivaldi üzerinden doğrudan açılır: `https://mfk9905.github.io/gamepower-hub/`
- **Masaüstü Başlatıcı (`launcher/`):** Rust ile derlenmiş tek dosya (**~1.1 MB**); çift tıklandığında yerel sunucuyu başlatıp tarayıcıyı adres çubuksuz uygulama penceresinde (`--app`) açar, pencere kapatıldığında otomatik kapanır ve Linux'ta tek tıkla grafiksel `udev` izin kurulumu (`pkexec`) sunar.

---

## Hızlı Başlangıç (Son Kullanıcılar)

### Seçenek 1: Hazır Masaüstü Başlatıcı (Önerilen)
1. [GitHub Releases](../../releases) sayfasından işletim sisteminize uygun dosyayı indirin:
   - **Windows:** `GamePowerHub-windows-x64.exe`
   - **Linux:** `GamePowerHub-linux-x64` (`chmod +x` sonrası çalıştırın)
   - **macOS:** `GamePowerHub-macos-arm64`
2. Dosyaya çift tıklayın. Uygulama penceresi otomatik olarak açılır.
3. *(Yalnızca Linux)* İlk bağlantıda arayüz içindeki **"Tek Tıkla İzinleri Kur"** butonuna tıklayıp sistem şifrenizi girin ve USB alıcıyı/kabloyu çıkarıp takın.

### Seçenek 2: Doğrudan Tarayıcıdan (WebHID)
1. Chromium tabanlı bir tarayıcıda (Chrome, Brave, Edge, Vivaldi) `https://mfk9905.github.io/gamepower-hub/` adresini açın.
2. *(Yalnızca Linux)* Tarayıcının `hidraw` cihazlarına erişebilmesi için tek seferlik şu kuralı ekleyin:
   ```bash
   sudo tee /etc/udev/rules.d/50-gamepower-hub.rules <<'EOF'
   KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="249a", ATTRS{idProduct}=="5c2f", TAG+="uaccess"
   KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5c2e", TAG+="uaccess"
   KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5d2e", TAG+="uaccess"
   KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5e2e", TAG+="uaccess"
   KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="32c2", ATTRS{idProduct}=="0015", TAG+="uaccess"
   EOF
   sudo udevadm control --reload-rules && sudo udevadm trigger
   ```

---

## Geliştiriciler İçin / Development

Gereksinimler: **Node.js 20+**, **Rust (Cargo)** (yalnızca tek-dosya başlatıcı için).

```bash
# Bağımlılıkları kur
npm ci

# Birim testlerini çalıştır (Vitest)
npm test

# Geliştirme sunucusu
npm run dev

# Üretim PWA derlemesi (dist/)
npm run build

# Tek-dosya başlatıcıyı test et ve derle (dist/ içine gömer)
cargo test --manifest-path launcher/Cargo.toml
cargo build --release --manifest-path launcher/Cargo.toml
```

---

## Teşekkür & Lisans / Credits & License

- XCTECH `249A:5C2F` / `248A:5D2E` 32-byte HID protokol belgelemesi için [`Rockeyxx/aj179-linux`](https://github.com/Rockeyxx/aj179-linux) projesine teşekkürler.
- Lisans: [MIT License](./LICENSE)
