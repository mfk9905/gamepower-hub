export type Lang = 'tr' | 'en';

export interface Translations {
  hubName: string;
  hubSubtitle: string;
  devicesLabel: string;
  languageLabel: string;
  linuxPermission: string;
  connect: string;
  disconnect: string;
  refresh: string;
  apply: string;
  applying: string;
  sidebar: {
    radusName: string;
    lyraName: string;
    disconnected: string;
    wireless: string;
    wiredCharging: string;
    wiredFull: string;
    sleeping: string;
    connected: string;
    ready: string;
  };
  radus: {
    title: string;
    wirelessBadge: string;
    wiredBadge: string;
    tabs: {
      performance: string;
      buttons: string;
      lab: string;
    };
    connectTitle: string;
    connectBody: string;
    connectButton: string;
    linuxGuideButton: string;
    webhidMissingTitle: string;
    webhidMissingBody: string;
    asleepTitle: string;
    asleepBody: string;
    retry: string;
    savedBanner: string;
    errorPrefix: string;
  };
  sensor: {
    title: string;
    subtitle: string;
    lodLabel: string;
    lodLow: string;
    lodHigh: string;
    motionSync: string;
    motionSyncHint: string;
    angleSnap: string;
    angleSnapHint: string;
  };
  buttons: {
    title: string;
    subtitle: string;
    resetDefaults: string;
    keyboardCombo: string;
    leftRequiredHint: string;
    names: string[];
  };
  lab: {
    hzTitle: string;
    hzSubtitle: string;
    hzPadHint: string;
    liveHz: string;
    peakHz: string;
    avgMs: string;
    dblTitle: string;
    dblSubtitle: string;
    dblPadHint: string;
    totalClicks: string;
    minInterval: string;
    bounceCount: string;
    bounceWarning: string;
    reset: string;
  };
  charge: {
    chargingTitle: string;
    chargingElevatedSub: string;
    chargingDirectSub: string;
    chargingBadge: string;
    fullTitle: string;
    fullSub: string;
    fullBadge: string;
    wirelessTitle: string;
    wirelessSub: string;
    sleepingTitle: string;
    sleepingSub: string;
  };
  dpi: {
    title: string;
    subtitle: string;
    stageCount: string;
    stageLabel: string;
    activeTag: string;
    colorLabel: string;
    syncedNote: string;
    unsavedNote: string;
  };
  polling: {
    title: string;
    subtitle: string;
  };
  power: {
    title: string;
    subtitle: string;
    sleepLabel: string;
    moveWakeup: string;
    moveWakeupHint: string;
    debounceLabel: string;
    sleepOptions: Record<number, string>;
  };
  lyra: {
    title: string;
    connectedBadge: string;
    disconnectedBadge: string;
    layoutBadge: string;
    connectBtn: string;
    disconnectBtn: string;
    tabs: {
      lighting: string;
      customRgb: string;
      tester: string;
    };
    testerTitle: string;
    testerSubtitle: string;
    nkroLabel: string;
    testedLabel: string;
    lastKeyLabel: string;
    resetBtn: string;
    guideTitle: string;
    guideSubtitle: string;
    connectionStatusTitle: string;
    connectionReadySub: string;
    connectionIdleSub: string;
    lighting: {
      title: string;
      subtitle: string;
      modeLabel: string;
      colorLabel: string;
      brightnessLabel: string;
      speedLabel: string;
      directionLabel: string;
      dirLeft: string;
      dirRight: string;
      connectPrompt: string;
      dark: string;
      bright: string;
      slow: string;
      fast: string;
      savedBanner: string;
    };
    customRgb: {
      title: string;
      subtitle: string;
      brushColor: string;
      eraser: string;
      presetsLabel: string;
      presetFps: string;
      presetMoba: string;
      presetCoding: string;
      presetWhite: string;
      presetClear: string;
      readFromKb: string;
      applyBtn: string;
      applying: string;
      hint: string;
    };
    audio: {
      title: string;
      subtitle: string;
      sourceLabel: string;
      sourceMic: string;
      sourceTab: string;
      modeLabel: string;
      modeBrightness: string;
      modeColor: string;
      sensitivityLabel: string;
      startBtn: string;
      stopBtn: string;
      activeBadge: string;
      levelLabel: string;
      unsupportedHint: string;
    };
  };
  errors: {
    WEBHID_UNSUPPORTED: string;
    NO_DEVICE_SELECTED: string;
    INTERFACE_NOT_FOUND: string;
    IDLE_NO_REPLY: string;
    ASLEEP: string;
    TIMEOUT: string;
    CHECKSUM_ERROR: string;
    DISCONNECTED: string;
    UNKNOWN: string;
  };
  linuxModal: {
    title: string;
    intro: string;
    oneClickTitle: string;
    oneClickBody: string;
    oneClickButton: string;
    installing: string;
    installedBadge: string;
    installedDone: string;
    manualToggle: string;
    step1: string;
    step2: string;
    step3: string;
    browserNote: string;
    copy: string;
    copied: string;
    close: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  tr: {
    hubName: 'GamePower Hub',
    hubSubtitle: 'Sürücüsüz Kontrol',
    devicesLabel: 'Cihazlar',
    languageLabel: 'Dil',
    linuxPermission: 'Linux Erişim İzni',
    connect: 'Bağlan',
    disconnect: 'Bağlantıyı Kes',
    refresh: 'Yenile',
    apply: 'Uygula',
    applying: 'Uygulanıyor…',
    sidebar: {
      radusName: 'Radus',
      lyraName: 'Lyra 60M',
      disconnected: 'Bağlı Değil',
      wireless: '2.4 GHz Kablosuz',
      wiredCharging: 'USB Şarj Oluyor',
      wiredFull: 'Şarj Tamamlandı',
      sleeping: 'Uykuda',
      connected: 'USB Bağlı',
      ready: 'Tuş Testi Hazır',
    },
    radus: {
      title: 'GamePower Radus',
      wirelessBadge: '2.4 GHz Kablosuz',
      wiredBadge: 'USB Kablolu',
      tabs: {
        performance: 'Performans',
        buttons: 'Tuşlar',
        lab: 'Test Laboratuvarı',
      },
      connectTitle: 'GamePower Radus’u Bağla',
      connectBody:
        'Kablosuz alıcı veya USB kablo ile bağlı farenizi bir kez seçin. Bundan sonra kabloyu takıp çıkardığınızda cihaz otomatik olarak tanınır.',
      connectButton: 'Fareyi Bağla',
      linuxGuideButton: 'Linux Erişim İzni',
      webhidMissingTitle: 'Bu tarayıcı cihaz bağlantısını desteklemiyor',
      webhidMissingBody:
        'Farenize doğrudan bağlanmak için Google Chrome, Brave, Edge veya Vivaldi tarayıcısı kullanın.',
      asleepTitle: 'Fare şu anda uyku modunda',
      asleepBody:
        'Alıcı bağlı ancak fare uyuyor. Fareyi hafifçe hareket ettirin ve "Yenile"ye tıklayın.',
      retry: 'Yenile',
      savedBanner: 'Ayarlar fare belleğine kaydedildi.',
      errorPrefix: 'Hata:',
    },
    sensor: {
      title: 'Sensör Ayarları',
      subtitle: 'Kalkış mesafesi (LOD) ve takip hassasiyeti',
      lodLabel: 'Kalkış Mesafesi (LOD)',
      lodLow: '1 mm (Düşük)',
      lodHigh: '2 mm (Yüksek)',
      motionSync: 'Motion Sync',
      motionSyncHint: 'Sensör okumasını USB bildirimleriyle senkronize eder',
      angleSnap: 'Angle Snapping',
      angleSnapHint: 'Yatay/dikey çizgileri düzleştirir (oyunlarda kapalı önerilir)',
    },
    buttons: {
      title: '6 Tuş Ataması',
      subtitle: 'Farenin üzerindeki tüm fiziksel tuşları özelleştirin (DPI Artır/Azalt dahil)',
      resetDefaults: 'Varsayılana Dön',
      keyboardCombo: 'Klavye Kısayolu',
      leftRequiredHint: 'Güvenlik için en az bir tuş "Sol Tık" olarak kalmalıdır.',
      names: [
        '1. Sol Tuş',
        '2. Sağ Tuş',
        '3. Orta (Tekerlek)',
        '4. Geri (Yan Arka)',
        '5. İleri (Yan Ön)',
        '6. Üst DPI Tuşu',
      ],
    },
    lab: {
      hzTitle: 'Canlı Polling Rate Ölçer',
      hzSubtitle: 'Tarayıcıdaki gerçek raporlama hızını ölçün',
      hzPadHint: 'Gerçek Hz değerini görmek için fareyi bu alanda daire çizerek hızlıca hareket ettirin',
      liveHz: 'Anlık Hz',
      peakHz: 'Tepe Hz',
      avgMs: 'Ort. Gecikme',
      dblTitle: 'Switch & Çift Tıklama Testi',
      dblSubtitle: 'Switchlerde mekanik sekme (double-click) olup olmadığını test edin',
      dblPadHint: 'Test etmek için bu alana art arda sol / sağ / orta tıklayın',
      totalClicks: 'Toplam Tık',
      minInterval: 'En Kısa Ara',
      bounceCount: 'Şüpheli Sekme (<80ms)',
      bounceWarning: '80 ms altında çok hızlı ardışık tıklama algılandı!',
      reset: 'Sıfırla',
    },
    charge: {
      chargingTitle: 'Şarj Oluyor',
      chargingElevatedSub: 'Son kablosuz pil: %{last} · USB gücü altında gerçek dolum devam ediyor',
      chargingDirectSub: 'USB kablosu üzerinden şarj ediliyor · %{pct}',
      chargingBadge: 'Aktif Şarj',
      fullTitle: 'Şarj Tamamlandı · %100',
      fullSub: 'USB güç beslemesi sabit · Kablosuz kullanıma hazır',
      fullBadge: 'Tam Doldu',
      wirelessTitle: 'Kablosuz Pil · %{pct}',
      wirelessSub: '2.4 GHz alıcı üzerinden canlı pil seviyesi',
      sleepingTitle: 'Son Bilinen Pil · %{pct}',
      sleepingSub: 'Fare uykuda — uyandırmak için hareket ettirin',
    },
    dpi: {
      title: 'DPI Kademeleri',
      subtitle: 'Sensör hassasiyeti ve aktif kademe sayısı',
      stageCount: 'Kademe',
      stageLabel: 'Kademe',
      activeTag: 'Aktif',
      colorLabel: 'LED Rengi',
      syncedNote: 'Cihaz belleği güncel',
      unsavedNote: 'Kaydedilmemiş DPI değişikliği',
    },
    polling: {
      title: 'Polling Rate',
      subtitle: 'Bildirim sıklığı',
    },
    power: {
      title: 'Güç & Debounce',
      subtitle: 'Uyku yönetimi ve anahtar tepki süresi',
      sleepLabel: 'Uyku Zaman Aşımı',
      moveWakeup: 'Hareketle Uyandır',
      moveWakeupHint: 'Sensör hareketiyle uyku modundan çıkar',
      debounceLabel: 'Debounce Süresi',
      sleepOptions: {
        1: '10 sn',
        3: '30 sn',
        6: '1 dk',
        12: '2 dk',
        30: '5 dk',
        60: '10 dk',
        120: '20 dk',
        180: '30 dk',
      },
    },
    lyra: {
      title: 'GamePower Lyra 60M',
      connectedBadge: 'USB Bağlı',
      disconnectedBadge: 'USB Bağlantısı Bekleniyor',
      layoutBadge: '62 Tuş · %60',
      connectBtn: 'Klavyeyi Bağla',
      disconnectBtn: 'Bağlantıyı Kes',
      tabs: {
        lighting: 'Aydınlatma',
        customRgb: 'Özel RGB',
        tester: 'Tuş Testi',
      },
      testerTitle: 'Canlı Tuş Testi (62 Tuş · %60 Düzen)',
      testerSubtitle: 'Fiziksel klavyeden tuşa basın veya diyagram üzerinden test edin',
      nkroLabel: 'Anlık / Tepe',
      testedLabel: 'Test Edilen',
      lastKeyLabel: 'Son Tuş',
      resetBtn: 'Sıfırla',
      guideTitle: 'Bağlantı & FN Kısayolları Rehberi',
      guideSubtitle: 'Klavyenin üzerindeki yerleşik aydınlatma ve fonksiyon kısayolları',
      connectionStatusTitle: 'Klavye Bağlantı Durumu',
      connectionReadySub: 'GamePower Lyra 60M USB üzerinden bağlı ve kullanıma hazır.',
      connectionIdleSub:
        'Canlı tuş testi hemen çalışır. Klavyeyi Hub’a tanıtmak için "Klavyeyi Bağla"ya tıklayın.',
      lighting: {
        title: 'RGB Aydınlatma',
        subtitle: 'Klavye üzerindeki 16 resmi aydınlatma efekti, renk, parlaklık ve hız ayarı',
        modeLabel: 'Efekt Modu',
        colorLabel: 'Renk',
        brightnessLabel: 'Parlaklık',
        speedLabel: 'Efekt Hızı',
        directionLabel: 'Yön',
        dirLeft: 'Sol',
        dirRight: 'Sağ',
        connectPrompt:
          'Aydınlatma efektlerini ve renklerini canlı değiştirmek için klavyeyi bağlayın.',
        dark: 'Koyu',
        bright: 'Parlak',
        slow: 'Yavaş',
        fast: 'Hızlı',
        savedBanner: 'Aydınlatma ayarı klavyeye uygulandı.',
      },
      customRgb: {
        title: 'Tuş Başına Özel RGB (Per-Key)',
        subtitle: 'Tuşlara tıklayarak veya sürükleyerek her tuşu ayrı renge boyayın',
        brushColor: 'Fırça Rengi',
        eraser: 'Söndür (Silgi)',
        presetsLabel: 'Hazır Şablonlar',
        presetFps: 'FPS / WASD',
        presetMoba: 'MOBA',
        presetCoding: 'Kodlama',
        presetWhite: 'Tümünü Beyaz Yap',
        presetClear: 'Tümünü Söndür',
        readFromKb: 'Klavyeden Oku',
        applyBtn: 'Özel RGB’yi Uygula',
        applying: 'Yazılıyor…',
        hint: 'Uyguladığınızda klavye otomatik olarak Özel (Mod 16) moduna geçer ve ayarlar klavye belleğine yazılır.',
      },
      audio: {
        title: 'Canlı Müzik / Ses Reaktif Modu',
        subtitle: 'Müzik veya ortam sesinin ritmine göre klavye aydınlatmasını canlı oynatın',
        sourceLabel: 'Ses Kaynağı',
        sourceMic: 'Mikrofon',
        sourceTab: 'Sekme / Sistem Sesi',
        modeLabel: 'Tepki Modu',
        modeBrightness: 'Parlaklık Ritmi',
        modeColor: 'Parlaklık + Ritim Rengi',
        sensitivityLabel: 'Hassasiyet',
        startBtn: 'Ses Modunu Başlat',
        stopBtn: 'Durdur',
        activeBadge: 'Canlı Dinleniyor',
        levelLabel: 'Ses Seviyesi',
        unsupportedHint: 'Tarayıcı ses yakalama izni reddedildi veya bu ortamda desteklenmiyor.',
      },
    },
    errors: {
      WEBHID_UNSUPPORTED: 'Tarayıcınız doğrudan cihaz bağlantısını desteklemiyor (Chrome/Brave kullanın).',
      NO_DEVICE_SELECTED: 'Cihaz seçilmedi.',
      INTERFACE_NOT_FOUND: 'Uygun cihaz arayüzü bulunamadı.',
      IDLE_NO_REPLY: 'Fare boşta olduğu için yanıt vermedi. Fareyi hareket ettirip tekrar deneyin.',
      ASLEEP: 'Fare uyku modunda. Uyandırmak için fareyi hareket ettirin.',
      TIMEOUT: 'Cihaz yanıt vermedi. Bağlantıyı kontrol edip tekrar deneyin.',
      CHECKSUM_ERROR: 'İletişim doğrulama hatası oluştu.',
      DISCONNECTED: 'Cihaz bağlantısı kesildi.',
      UNKNOWN: 'Beklenmeyen bir hata oluştu.',
    },
    linuxModal: {
      title: 'Linux Erişim İzni Kurulumu',
      intro:
        'Linux sistemlerde tarayıcının fare ve klavyeye doğrudan erişebilmesi için tek seferlik erişim izni tanımlanmalıdır.',
      oneClickTitle: 'Otomatik Tek Tık Kurulum',
      oneClickBody:
        'Aşağıdaki butona tıkladığınızda sisteminiz sizden yönetici şifresi isteyecek ve gerekli cihaz izinlerini otomatik ekleyecektir.',
      oneClickButton: 'Tek Tıkla İzinleri Kur',
      installing: 'Kuruluyor…',
      installedBadge: 'İzinler Kurulu',
      installedDone: 'İzinler kuruldu! Fare alıcısını veya USB kablosunu çıkarıp tekrar takın.',
      manualToggle: 'Manuel Terminal Komutu',
      step1: '1. İzin kuralını ekleyin:',
      step2: '2. Kuralları yenileyin:',
      step3: '3. Fare alıcısını veya USB kablosunu çıkarıp tekrar takın.',
      browserNote: 'Not: Google Chrome, Brave, Edge veya Vivaldi tarayıcılarından birini kullanın.',
      copy: 'Komutu Kopyala',
      copied: 'Kopyalandı!',
      close: 'Kapat',
    },
  },
  en: {
    hubName: 'GamePower Hub',
    hubSubtitle: 'Driverless Control',
    devicesLabel: 'Devices',
    languageLabel: 'Language',
    linuxPermission: 'Linux Permissions',
    connect: 'Connect',
    disconnect: 'Disconnect',
    refresh: 'Refresh',
    apply: 'Apply',
    applying: 'Applying…',
    sidebar: {
      radusName: 'Radus',
      lyraName: 'Lyra 60M',
      disconnected: 'Not Connected',
      wireless: '2.4 GHz Wireless',
      wiredCharging: 'USB Charging',
      wiredFull: 'Fully Charged',
      sleeping: 'Sleeping',
      connected: 'USB Connected',
      ready: 'Key Tester Ready',
    },
    radus: {
      title: 'GamePower Radus',
      wirelessBadge: '2.4 GHz Wireless',
      wiredBadge: 'USB Wired',
      tabs: {
        performance: 'Performance',
        buttons: 'Buttons',
        lab: 'Test Lab',
      },
      connectTitle: 'Connect GamePower Radus',
      connectBody:
        'Select your wireless receiver or wired mouse once. Switching between dongle and USB cable will happen automatically.',
      connectButton: 'Connect Mouse',
      linuxGuideButton: 'Linux Permissions',
      webhidMissingTitle: 'This browser does not support device connections',
      webhidMissingBody:
        'Use Google Chrome, Brave, Edge, or Vivaldi to connect directly to your mouse.',
      asleepTitle: 'Mouse is currently asleep',
      asleepBody: 'The receiver is connected, but the mouse is asleep. Move it and click "Refresh".',
      retry: 'Refresh',
      savedBanner: 'Settings saved to mouse memory.',
      errorPrefix: 'Error:',
    },
    sensor: {
      title: 'Sensor Tuning',
      subtitle: 'Lift-off distance (LOD) and tracking precision',
      lodLabel: 'Lift-Off Distance (LOD)',
      lodLow: '1 mm (Low)',
      lodHigh: '2 mm (High)',
      motionSync: 'Motion Sync',
      motionSyncHint: 'Synchronizes sensor reads with USB polling intervals',
      angleSnap: 'Angle Snapping',
      angleSnapHint: 'Straightens horizontal/vertical lines (recommended off for gaming)',
    },
    buttons: {
      title: '6-Button Remapping',
      subtitle: 'Customize every physical button on your mouse (including DPI Up/Down)',
      resetDefaults: 'Restore Defaults',
      keyboardCombo: 'Keyboard Shortcut',
      leftRequiredHint: 'At least one button must remain mapped to Left Click.',
      names: [
        '1. Left Button',
        '2. Right Button',
        '3. Middle (Scroll)',
        '4. Back (Rear Side)',
        '5. Forward (Front Side)',
        '6. Top DPI Button',
      ],
    },
    lab: {
      hzTitle: 'Live Polling Rate Meter',
      hzSubtitle: 'Measure actual browser mouse report rate in real time',
      hzPadHint: 'Move the mouse in fast circles inside this pad to measure peak Hz',
      liveHz: 'Live Hz',
      peakHz: 'Peak Hz',
      avgMs: 'Avg Interval',
      dblTitle: 'Switch & Double-Click Tester',
      dblSubtitle: 'Check mechanical switches for unintended double-click bounce',
      dblPadHint: 'Rapidly click Left / Right / Middle inside this pad to test',
      totalClicks: 'Total Clicks',
      minInterval: 'Fastest Gap',
      bounceCount: 'Bounce (<80ms)',
      bounceWarning: 'Rapid consecutive click under 80 ms detected!',
      reset: 'Reset',
    },
    charge: {
      chargingTitle: 'Charging',
      chargingElevatedSub: 'Last wireless battery: {last}% · Actively charging over USB',
      chargingDirectSub: 'Charging over USB cable · {pct}%',
      chargingBadge: 'Charging',
      fullTitle: 'Charge Complete · 100%',
      fullSub: 'USB power steady · Ready for wireless use',
      fullBadge: 'Full',
      wirelessTitle: 'Wireless Battery · {pct}%',
      wirelessSub: 'Live battery level via 2.4 GHz receiver',
      sleepingTitle: 'Last Known Battery · {pct}%',
      sleepingSub: 'Mouse is sleeping — move it to wake up',
    },
    dpi: {
      title: 'DPI Stages',
      subtitle: 'Sensor sensitivity and active stage count',
      stageCount: 'Stages',
      stageLabel: 'Stage',
      activeTag: 'Active',
      colorLabel: 'LED Color',
      syncedNote: 'Device memory up to date',
      unsavedNote: 'Unsaved DPI changes',
    },
    polling: {
      title: 'Polling Rate',
      subtitle: 'Report rate frequency',
    },
    power: {
      title: 'Power & Debounce',
      subtitle: 'Sleep timeout and click response time',
      sleepLabel: 'Sleep Timeout',
      moveWakeup: 'Wake on Movement',
      moveWakeupHint: 'Wake from sleep when sensor movement is detected',
      debounceLabel: 'Debounce Time',
      sleepOptions: {
        1: '10 sec',
        3: '30 sec',
        6: '1 min',
        12: '2 min',
        30: '5 min',
        60: '10 min',
        120: '20 min',
        180: '30 min',
      },
    },
    lyra: {
      title: 'GamePower Lyra 60M',
      connectedBadge: 'USB Connected',
      disconnectedBadge: 'Waiting for USB',
      layoutBadge: '62 Keys · 60%',
      connectBtn: 'Connect Keyboard',
      disconnectBtn: 'Disconnect',
      tabs: {
        lighting: 'Lighting',
        customRgb: 'Custom RGB',
        tester: 'Key Tester',
      },
      testerTitle: 'Live Key Tester (62-Key · 60% Layout)',
      testerSubtitle: 'Press physical keys or click keys on the diagram to test',
      nkroLabel: 'Live / Peak',
      testedLabel: 'Tested',
      lastKeyLabel: 'Last Key',
      resetBtn: 'Reset',
      guideTitle: 'Connection & FN Shortcuts Guide',
      guideSubtitle: 'Built-in onboard lighting and function shortcuts',
      connectionStatusTitle: 'Keyboard Connection Status',
      connectionReadySub: 'GamePower Lyra 60M is connected over USB and ready.',
      connectionIdleSub:
        'Live key testing works right away. Click "Connect Keyboard" to pair Lyra with the Hub.',
      lighting: {
        title: 'RGB Lighting',
        subtitle: '16 official onboard lighting effects, colors, brightness, and speed',
        modeLabel: 'Effect Mode',
        colorLabel: 'Color',
        brightnessLabel: 'Brightness',
        speedLabel: 'Effect Speed',
        directionLabel: 'Direction',
        dirLeft: 'Left',
        dirRight: 'Right',
        connectPrompt: 'Connect your keyboard to customize lighting effects and colors live.',
        dark: 'Low',
        bright: 'Bright',
        slow: 'Slow',
        fast: 'Fast',
        savedBanner: 'Lighting effect applied to keyboard.',
      },
      customRgb: {
        title: 'Custom Per-Key RGB',
        subtitle: 'Click or drag across keys to paint individual colors',
        brushColor: 'Brush Color',
        eraser: 'Off (Eraser)',
        presetsLabel: 'Quick Presets',
        presetFps: 'FPS / WASD',
        presetMoba: 'MOBA',
        presetCoding: 'Coding',
        presetWhite: 'All White',
        presetClear: 'Clear All',
        readFromKb: 'Read from Keyboard',
        applyBtn: 'Apply Custom RGB',
        applying: 'Writing…',
        hint: 'Applying switches your keyboard to Custom (Mode 16) and saves the layout to onboard memory.',
      },
      audio: {
        title: 'Live Music / Audio Reactive Mode',
        subtitle: 'Sync keyboard lighting brightness & color to live music or microphone audio',
        sourceLabel: 'Audio Source',
        sourceMic: 'Microphone',
        sourceTab: 'Tab / System Audio',
        modeLabel: 'Reactive Mode',
        modeBrightness: 'Brightness Pulse',
        modeColor: 'Brightness + Beat Color',
        sensitivityLabel: 'Sensitivity',
        startBtn: 'Start Audio Reactive',
        stopBtn: 'Stop',
        activeBadge: 'Listening Live',
        levelLabel: 'Audio Level',
        unsupportedHint: 'Audio capture permission was denied or is unsupported here.',
      },
    },
    errors: {
      WEBHID_UNSUPPORTED: 'Your browser does not support WebHID (use Chrome or Brave).',
      NO_DEVICE_SELECTED: 'No device was selected.',
      INTERFACE_NOT_FOUND: 'Compatible device interface not found.',
      IDLE_NO_REPLY: 'Mouse was idle and did not reply. Move it and try again.',
      ASLEEP: 'Mouse is asleep. Move it to wake up.',
      TIMEOUT: 'Device did not respond in time. Please check the connection.',
      CHECKSUM_ERROR: 'Communication verification error.',
      DISCONNECTED: 'Device disconnected.',
      UNKNOWN: 'An unexpected error occurred.',
    },
    linuxModal: {
      title: 'Linux Permission Setup',
      intro:
        'Linux requires a one-time permission rule so your browser can access your mouse and keyboard directly.',
      oneClickTitle: 'Automatic 1-Click Setup',
      oneClickBody:
        'Click the button below to prompt for your system password and install device permissions automatically.',
      oneClickButton: 'Install Permissions (1-Click)',
      installing: 'Installing…',
      installedBadge: 'Permissions Installed',
      installedDone: 'Permissions installed! Unplug and replug your receiver or USB cable.',
      manualToggle: 'Manual Terminal Command',
      step1: '1. Add the permission rule:',
      step2: '2. Reload rules:',
      step3: '3. Unplug and replug the receiver or USB cable.',
      browserNote: 'Note: Use Google Chrome, Brave, Edge, or Vivaldi.',
      copy: 'Copy Command',
      copied: 'Copied!',
      close: 'Close',
    },
  },
};
