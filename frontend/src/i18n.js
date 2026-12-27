export const translations = {
  ar: {
    meta: {
      title: 'VoiceCash | اعرف فئة الجنيه المصري بالصوت',
      description: 'مساعد صوتي وصري يساعدك تعرف فئة الجنيه المصري بالكاميرا المباشرة أو برفع صورة.',
      skip: 'انتقل مباشرة للكاميرا والتحليل',
    },
    brand: {
      caption: 'مساعد ناطق لفئات العملة',
      note: 'أداة بتتعرف على فئات الجنيه المصري بالصورة، مدعومة بنموذج تعلّم عميق.',
      version: 'نسخة تجريبية · ٠١',
      designed: 'اتعملت بعناية · ٢٠٢٦',
    },
    nav: {
      section: 'القائمة',
      overview: 'الرئيسية',
      analyzer: 'الكاميرا',
      training: 'أداء النموذج',
      quick: 'تنقّل سريع',
    },
    topbar: {
      workspace: 'مساحة العمل',
      dashboard: 'لوحة التعرّف',
      modelReady: 'النموذج جاهز',
      modelOffline: 'بنجهّز النموذج',
      modelReadyAria: 'خدمة التعرّف جاهزة',
      modelOfflineAria: 'خدمة التعرّف مش جاهزة',
      onlineStatus: 'المحلّل متصل',
      offlineStatus: 'المحلّل بانتظار التشغيل',
      voiceOn: 'الصوت شغّال',
      voiceOff: 'الصوت مكتوم',
      voiceOnAria: 'كتم الإرشاد الصوتي التلقائي',
      voiceOffAria: 'تشغيل الإرشاد الصوتي التلقائي',
      lightMode: 'الوضع الفاتح',
      darkMode: 'الوضع الداكن',
      toLight: 'التبديل للوضع الفاتح',
      toDark: 'التبديل للوضع الداكن',
      switchLang: 'Switch to English',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
    },
    hero: {
      eyebrow: 'VoiceCash · مساعد صوتي للعملة',
      titleOne: 'صوّب الكاميرا،',
      titleTwo: 'واسمع الفئة.',
      description: 'افتح الكاميرا؛ VoiceCash بيفحصها تلقائيًا وينطق الفئة ونسبة الثقة أول ما تلتقط الورقة.',
      cta: 'ابدأ بالكاميرا',
      footnote: 'الصور بتتحلّل على خادم المشروع وما بتتحفظش بعد ما الطلب يخلص',
      floatOne: 'تحليل بصري ذكي',
      floatTwo: '٧ فئات مدعومة',
      cardCurrency: 'جنيه مصري',
      cardEmblem: 'ج',
    },
    stats: {
      label: 'ملخص النموذج',
      bestVal: { kicker: 'أفضل دقة تحقق', caption: 'عبر ١٥ دورة تدريب' },
      testAcc: { kicker: 'دقة الاختبار', caption: 'على بيانات الاختبار المحفوظة' },
      bestEpoch: { kicker: 'أفضل دورة', caption: 'الدورة اللي حقّقت أعلى تحقق' },
      denominations: { kicker: 'الفئات المدعومة', caption: 'فئات الجنيه المصري' },
    },
    how: {
      eyebrow: 'كيف يعمل',
      title: 'ثلاث خطوات بسيطة',
      subtitle: 'مصمّم يكون سريع وواضح، مع إرشاد صوتي في كل خطوة.',
      steps: [
        { title: 'افتح الكاميرا', text: 'اسمح للمتصفح باستخدام الكاميرا الخلفية.' },
        { title: 'التقط الورقة', text: 'المسح التلقائي بيبدأ فورًا عند تشغيل الكاميرا.' },
        { title: 'اسمع النتيجة', text: 'هتسمع الفئة ونسبة الثقة مباشرة.' },
      ],
    },
    analyzer: {
      eyebrow: 'تجربة صوتية أولًا',
      title: 'صوّب الكاميرا واسمع النتيجة',
      subtitle: 'المسح بيبدأ تلقائيًا أول ما تشغّل الكاميرا، والقراءة بتتأكد قبل ما تنطق الفئة.',
      privacy: 'معالجة خاصة',
    },
    camera: {
      title: 'الكاميرا المباشرة',
      subtitle: 'بتشتغل بالكاميرا الخلفية على الموبايل، أو بأي كاميرا متاحة على الكمبيوتر.',
      step: '٠١ / ٠٢',
      idleTitle: 'شغّل بث الكاميرا الخلفية',
      idleText: 'بعد السماح بالكاميرا، يبدأ المسح تلقائيًا.',
      idleNote: 'لو ظهرت رسالة صلاحية، اختر «سماح» للكاميرا.',
      start: 'شغّل الكاميرا الخلفية',
      liveIdle: 'الكاميرا شغّالة',
      liveScanning: 'بحث تلقائي شغّال',
      livePreparing: 'بنجهّز المحلّل…',
      guidance: 'وجه الكاميرا نحو الورقة وأبقها ثابتة لحظة.',
      captureAuto: 'التقط يدويًا دلوقتي',
      capture: 'التقط العملة',
      capturing: 'بنعرّف على الفئة...',
      stop: 'إيقاف الكاميرا',
      flip: 'تبديل الكاميرا',
      videoAria: 'بث مباشر من الكاميرا. صوّب الموبايل على الورقة النقدية.',
      divider: 'أو استخدم صورة محفوظة',
      savedTitle: 'اختيار صورة',
      savedSubtitle: 'بديل للكاميرا المباشرة، مع نطق تلقائي بعد التحليل.',
      dropTitle: 'اختار صورة من جهازك',
      dropSubtitle: 'تقدر كمان تسحب الصورة وتحطها هنا',
      formats: 'JPG أو PNG أو WEBP',
      sizeLimit: 'حتى ٨ ميجابايت',
      chooseImage: 'اختيار صورة',
      phoneCamera: 'تصوير بكاميرا الموبايل',
      analyze: 'حلّل الصورة وانطق النتيجة',
      analyzing: 'جاري التحليل...',
      hint: 'لأفضل نتيجة: صوّر الورقة من قدّام، بإضاءة كويسة ومن غير انعكاس.',
      removeImage: 'إزالة الصورة',
      dropAria: 'ارفع صورة أو اسحبها هنا',
      fileAria: 'اختيار صورة محفوظة للعملة',
      captureInputAria: 'التقاط صورة للعملة بكاميرا الموبايل',
      captureAria: 'التقط صورة للعملة يدويًا دلوقتي، ثم حلّلها وانطق الفئة',
      stopAria: 'إيقاف بث الكاميرا',
      flipAria: 'التبديل بين الكاميرا الخلفية والأمامية',
    },
    result: {
      title: 'نتيجة التعرّف',
      waitingSubtitle: 'النتيجة هتظهر هنا بعد التحليل.',
      readySubtitle: 'الفئة مرجّحة ومش مضمونة.',
      uncertainSubtitle: 'ما اعتمدناش فئة لأن القراءة مش واضحة.',
      statusWaiting: 'بانتظار الصورة',
      statusReady: 'مرجّحة',
      statusUncertain: 'أعد التصوير',
      confidence: 'نسبة الثقة',
      confidenceUnit: '٪',
      denominationLabel: 'الفئة الأقرب',
      modelBadge: 'تصنيف بصري من النموذج',
      inferenceTime: 'زمن التحليل',
      milliseconds: 'مللي ثانية',
      alternativesCount: 'البدائل المحتملة',
      categories: 'فئات',
      alternatives: 'أقرب الاحتمالات',
      listenAgain: 'إعادة سماع النتيجة',
      emptyTitle: 'نتيجتك هتظهر هنا',
      emptyText: 'ارفع صورة واضحة لورقة نقدية،\nوالنموذج هيحدّد الفئة الأقرب.',
      emptyFootOne: '٧ فئات مصرية',
      emptyFootTwo: 'تحليل في ثوانٍ',
      uncertainTitle: 'مش واضح كفاية — مش هخمّن الفئة',
      uncertainText: 'الصورة ما عدّتش معيار الثقة والفارق عن أقرب فئة تانية.',
      uncertainTip: 'حسّن وضوح الصورة والإضاءة، ثم حاول مرة أخرى.',
      ariaLabel: 'النتيجة المنطوقة والمكتوبة',
      listenAria: 'أعِد نطق نتيجة العملة بالعربية',
    },
    training: {
      eyebrow: 'نظرة داخل النموذج',
      title: 'أداء التدريب والتحقق',
      subtitle: 'ملخّص أرقام التدريب المحفوظة مع النموذج.',
      modelBadge: 'ResNet-18',
      epochSuffix: 'دورة',
      classesSuffix: 'فئات بصرية',
      chartTitle: 'دقة التدريب والتحقق',
      chartSubtitle: 'تتبّع الدقة المسجّلة عبر دورات التدريب',
      validation: 'دقة التحقق',
      train: 'دقة التدريب',
      lastEpoch: 'آخر دورة',
      epochShort: 'الدورة',
      chartAria: 'منحنى دقة النموذج عبر دورات التدريب',
      denominationsTitle: 'الفئات المدعومة',
      denominationsSubtitle: 'فئات أوراق نقدية مصرية',
      newIssue: 'إصدار جديد',
      standardIssue: 'جنيه',
      denomFoot: 'التعرّف بصري بس. افحص الورقة بنفسك للتحقق من أصالتها.',
      disclaimer: 'ملاحظة: أرقام الدقة من ملف نتائج التدريب المحفوظ في المشروع. الأداء على صور جديدة ممكن يختلف، والنتيجة مش فحص لأصالة العملة.',
    },
    footer: {
      tagline: 'مساعد صوتي للتعرّف على فئات الجنيه المصري',
      disclaimer: 'التعرّف الآلي ما بيعوضش الفحص اليدوي.',
      rights: 'اتعمل بعناية لسهولة الوصول · ٢٠٢٦',
    },
    speech: {
      welcome: 'مرحباً بك في فويس كاش.',
      cameraStarting: 'الكاميرا اشتغلت.',
      cameraReady: 'الكاميرا اشتغلت.',
      captured: '',
      accepted: (title, percent) => `${title}، نسبة الثقة ${percent} بالمئة.`,
      uncertain: 'الصورة غير واضحة بما يكفي لتحديد الفئة. حسّن وضوح الصورة والإضاءة وحاول مرة أخرى.',
      noVoiceAr: 'تعذر تشغيل المقطع الصوتي. استخدم قارئ الشاشة لقراءة النتيجة.',
      noVoiceEn: 'No matching voice is available on this device. The result is shown on screen.',
      cameraClosed: 'الكاميرا اتقفلت.',
      stopped: 'تم إيقاف الإرشاد الصوتي.',
    },
    errors: {
      unsupported: 'من فضلك اختار صورة بصيغة JPG أو PNG أو WEBP.',
      tooLarge: 'حجم الصورة أكبر من ٨ ميجابايت. اختار صورة أصغر عشان التحليل يشتغل بسرعة.',
      invalidImage: 'الملف اللي اخترته مش صورة صحيحة. جرّب صورة تانية.',
      emptyFile: 'الصورة فاضية. اختار ملف تاني.',
      serverError: 'ما قدرناش نحلّل الصورة دلوقتي. جرّب تاني.',
      modelOffline: 'خدمة التعرّف مش جاهزة دلوقتي. بنعيد الاتصال والمحاولة تلقائيًا.',
      network: 'ما قدرناش نتصل بخدمة التعرّف. تأكد إن الخادم شغّال وبعدين جرّب تاني.',
      noFile: 'اختار صورة أو شغّل الكاميرا وصوّر ورقة نقدية أولًا.',
      insecure: 'الكاميرا المباشرة محتاجة متصفح حديث واتصال آمن. افتح الرابط عبر HTTPS أو اختار صورة بدلها.',
      denied: 'صلاحية الكاميرا مرفوضة. اسمح للمتصفح باستخدام الكاميرا، أو اختار صورة محفوظة.',
      notFound: 'ما لقيناش كاميرا. تقدر تختار صورة محفوظة بدلها.',
      cameraBusy: 'ما قدرناش نشغّل الكاميرا. تأكد إنها مش مستخدمة في تطبيق تاني، أو اختار صورة محفوظة.',
      cameraNotReady: 'الكاميرا لسه ما جهزتش. استنى لحظة وبعدين التقط الصورة تاني.',
      cropFailed: 'تعذر تجهيز الصورة. حاول مرة أخرى.',
      captureFailed: 'ما قدرناش نحفظ الصورة اللي اتلتقطت. جرّب تاني.',
      hintReframe: 'الصورة غير واضحة. حسّن الإضاءة والوضوح وحاول مرة أخرى.',
    },
  },
  en: {
    meta: {
      title: 'VoiceCash | Accessible Currency Denomination Recognition',
      description: 'Voice-first visual assistant for recognizing Egyptian pound banknote denominations using your live camera or an uploaded photo.',
      skip: 'Skip directly to the camera and analyzer',
    },
    brand: {
      caption: 'Spoken currency assistant',
      note: 'A visual denomination assistant for Egyptian banknotes, powered by a deep learning model.',
      version: 'Beta · 01',
      designed: 'Crafted with care · 2026',
    },
    nav: {
      section: 'MENU',
      overview: 'Overview',
      analyzer: 'Camera',
      training: 'Model insights',
      quick: 'Quick navigation',
    },
    topbar: {
      workspace: 'Workspace',
      dashboard: 'Recognition Dashboard',
      modelReady: 'Model ready',
      modelOffline: 'Starting model',
      modelReadyAria: 'Recognition service is ready',
      modelOfflineAria: 'Recognition service is not ready',
      onlineStatus: 'Analyzer online',
      offlineStatus: 'Waiting for analyzer',
      voiceOn: 'Voice on',
      voiceOff: 'Voice muted',
      voiceOnAria: 'Mute automatic spoken guidance',
      voiceOffAria: 'Enable automatic spoken guidance',
      lightMode: 'Light theme',
      darkMode: 'Dark theme',
      toLight: 'Switch to light theme',
      toDark: 'Switch to dark theme',
      switchLang: 'التبديل إلى العربية',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
    },
    hero: {
      eyebrow: 'VoiceCash · Voice-first currency assistant',
      titleOne: 'Point your camera.',
      titleTwo: 'Hear the value.',
      description: 'Open the camera. VoiceCash scans automatically and speaks the denomination and confidence as soon as it captures the note.',
      cta: 'Open the camera',
      footnote: 'Images are analyzed on the project server and are not stored after the request completes',
      floatOne: 'Smart visual analysis',
      floatTwo: '7 denominations supported',
      cardCurrency: 'Egyptian pounds',
      cardEmblem: 'E',
    },
    stats: {
      label: 'Model summary',
      bestVal: { kicker: 'Best validation accuracy', caption: 'Across 15 training epochs' },
      testAcc: { kicker: 'Test accuracy', caption: 'On the saved test split' },
      bestEpoch: { kicker: 'Best epoch', caption: 'Highest validation score' },
      denominations: { kicker: 'Denominations', caption: 'Egyptian pound banknote values' },
    },
    how: {
      eyebrow: 'How it works',
      title: 'Three simple steps',
      subtitle: 'Designed to be quick and clear, with spoken guidance at every stage.',
      steps: [
        { title: 'Open the camera', text: 'Allow camera access.' },
        { title: 'Capture the note', text: 'Automatic scanning begins when the camera starts.' },
        { title: 'Listen', text: 'Hear the denomination and confidence directly.' },
      ],
    },
    analyzer: {
      eyebrow: 'Voice-first experience',
      title: 'Point the camera and hear the result',
      subtitle: 'Scanning starts as soon as the camera opens, and the reading is confirmed before speaking.',
      privacy: 'Private processing',
    },
    camera: {
      title: 'Live camera',
      subtitle: 'Uses the rear camera on phones, or any available camera on desktop.',
      step: '01 / 02',
      idleTitle: 'Start the rear camera',
      idleText: 'After granting permission, recognition starts automatically.',
      idleNote: 'If a permission prompt appears, choose “Allow” for the camera.',
      start: 'Start rear camera',
      liveIdle: 'Camera active',
      liveScanning: 'Auto-scan active',
      livePreparing: 'Preparing analyzer…',
      guidance: 'Point the camera at the banknote and hold steady for a moment.',
      captureAuto: 'Capture manually now',
      capture: 'Capture banknote',
      capturing: 'Analyzing...',
      stop: 'Stop camera',
      flip: 'Flip camera',
      videoAria: 'Live camera feed. Point the device toward the banknote.',
      divider: 'Or use a saved photo',
      savedTitle: 'Choose an image',
      savedSubtitle: 'An alternative to the live camera, with spoken output after analysis.',
      dropTitle: 'Choose an image from your device',
      dropSubtitle: 'You can also drag and drop an image here',
      formats: 'JPG, PNG, or WEBP',
      sizeLimit: 'up to 8 MB',
      chooseImage: 'Choose image',
      phoneCamera: 'Use phone camera',
      analyze: 'Analyze & speak result',
      analyzing: 'Analyzing...',
      hint: 'For the best result: photograph the note straight on, with even light and no glare.',
      removeImage: 'Remove image',
      dropAria: 'Upload an image or drag it here',
      fileAria: 'Choose a saved banknote image',
      captureInputAria: 'Take a banknote photo with the phone camera',
      captureAria: 'Manually capture the banknote now, then analyze and announce the denomination',
      stopAria: 'Stop the camera stream',
      flipAria: 'Switch between rear and front camera',
    },
    result: {
      title: 'Recognition result',
      waitingSubtitle: 'Your result will appear here after analysis.',
      readySubtitle: 'This is a likely classification, not a guarantee.',
      uncertainSubtitle: 'No denomination was accepted because the reading is unclear.',
      statusWaiting: 'Waiting for image',
      statusReady: 'Likely match',
      statusUncertain: 'Retake needed',
      confidence: 'Confidence',
      confidenceUnit: '%',
      denominationLabel: 'Closest denomination',
      modelBadge: 'Visual model classification',
      inferenceTime: 'Inference time',
      milliseconds: 'ms',
      alternativesCount: 'Other candidates',
      categories: 'classes',
      alternatives: 'Top predictions',
      listenAgain: 'Listen again',
      emptyTitle: 'Your result will appear here',
      emptyText: 'Upload a clear photo of a banknote,\nand the model will identify its denomination.',
      emptyFootOne: '7 Egyptian denominations',
      emptyFootTwo: 'Results in seconds',
      uncertainTitle: 'Too unclear — no guess will be made',
      uncertainText: 'The image did not meet the confidence and margin thresholds required for a reliable reading.',
      uncertainTip: 'Improve image clarity and lighting, then try again.',
      ariaLabel: 'Spoken and written recognition result',
      listenAria: 'Replay the banknote result aloud in English',
    },
    training: {
      eyebrow: 'Inside the model',
      title: 'Training & validation performance',
      subtitle: 'A summary of the training metrics saved with the checkpoint.',
      modelBadge: 'ResNet-18',
      epochSuffix: 'epochs',
      classesSuffix: 'visual classes',
      chartTitle: 'Training & validation accuracy',
      chartSubtitle: 'Accuracy recorded across training epochs',
      validation: 'Validation accuracy',
      train: 'Training accuracy',
      lastEpoch: 'final epoch',
      epochShort: 'Epoch',
      chartAria: 'Model accuracy chart across training epochs',
      denominationsTitle: 'Supported denominations',
      denominationsSubtitle: 'Egyptian banknote classes',
      newIssue: 'new issue',
      standardIssue: 'EGP',
      denomFoot: 'Visual classification only. Inspect the banknote manually to verify authenticity.',
      disclaimer: 'Note: Accuracy figures come from the saved training metrics in the repository. Performance on new images may differ, and a result is not an authenticity check.',
    },
    footer: {
      tagline: 'Spoken assistant for Egyptian pound banknote denominations',
      disclaimer: 'Automated recognition does not replace manual inspection.',
      rights: 'Designed with accessibility in mind · 2026',
    },
    speech: {
      welcome: 'Welcome to VoiceCash.',
      cameraStarting: 'Camera started.',
      cameraReady: 'Camera started.',
      captured: '',
      accepted: (title, percent) => `${title}, confidence ${percent} percent.`,
      uncertain: 'The image is too unclear to identify the denomination. Improve clarity and lighting, then try again.',
      noVoiceAr: 'The browser could not play the audio clip. Use a screen reader to read the result.',
      noVoiceEn: 'No matching voice is available on this device. The result is shown on screen.',
      cameraClosed: 'Camera closed.',
      stopped: 'Spoken guidance stopped.',
    },
    errors: {
      unsupported: 'Please choose a JPG, PNG, or WEBP image.',
      tooLarge: 'The image is larger than the 8 MB limit. Choose a smaller photo for faster analysis.',
      invalidImage: 'The selected file is not a valid image. Please try another one.',
      emptyFile: 'The image is empty. Please choose another file.',
      serverError: 'The image could not be analyzed right now. Please try again.',
      modelOffline: 'The recognition service is not ready. Reconnecting and retrying automatically.',
      network: 'Could not reach the recognition service. Make sure the API server is running, then try again.',
      noFile: 'Choose an image or start the camera and capture a banknote first.',
      insecure: 'The live camera requires a modern browser and a secure connection. Open the page over HTTPS or choose an image instead.',
      denied: 'Camera permission was denied. Allow camera access in your browser, or choose a saved image.',
      notFound: 'No camera was found. You can choose a saved image instead.',
      cameraBusy: 'Could not start the camera. Make sure it is not in use by another app, or choose a saved image.',
      cameraNotReady: 'The camera is not ready yet. Wait a moment and try capturing again.',
      cropFailed: 'Could not prepare the capture area. Wait a moment and try again.',
      captureFailed: 'Could not save the captured photo. Please try again.',
      hintReframe: 'The image is still unclear. Improve clarity and lighting, then try again.',
    },
  },
};

export function getCopy(lang) {
  return translations[lang] || translations.ar;
}

export function formatNumber(value, lang) {
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return String(value);
  }
}

export function formatDigits(value, lang) {
  return formatNumber(Number(value), lang);
}

export function amountText(amount, lang) {
  return formatDigits(amount, lang);
}

export function currencyTitle(className, lang) {
  const isNew = String(className).toLowerCase().includes('new');
  const raw = String(className).replace(/\s*\(new\)/i, '');
  const amount = amountText(raw, lang);
  if (lang === 'ar') {
    return `${amount} جنيه${isNew ? ' — إصدار جديد' : ' مصري'}`;
  }
  return `${amount} EGP${isNew ? ' (new issue)' : ''}`;
}

export function denominationLabel(amount, lang) {
  const value = amountText(amount, lang);
  if (lang === 'ar') return `${value} جنيه`;
  return `${value} EGP`;
}

export function egyptianDenomination(className) {
  const amount = String(className).replace(/\s*\(new\)/i, '').trim();
  return {
    '1': 'جنيه واحد',
    '5': 'خمسة جنيه',
    '10': 'عشرة جنيه',
    '20': 'عشرين جنيه',
    '50': 'خمسين جنيه',
    '100': 'مية جنيه',
    '200': 'ميتين جنيه',
  }[amount] || `${amount} جنيه`;
}

export function audioKeyForText(text, copy) {
  if (!text) return null;
  for (const group of ['speech', 'errors']) {
    const entries = Object.entries(copy[group] || {});
    for (const [key, value] of entries) {
      if (typeof value === 'string' && value === text) return `${group}-${key}`;
    }
  }
  return null;
}

export function statusMessageForResponse(response, copy) {
  if (response.status === 413) return copy.errors.tooLarge;
  if (response.status === 415) return copy.errors.unsupported;
  if (response.status === 400) {
    const detail = String(response.detail || '').toLowerCase();
    if (detail.includes('empty')) return copy.errors.emptyFile;
    return copy.errors.invalidImage;
  }
  if (response.status === 503) return copy.errors.modelOffline;
  return copy.errors.serverError;
}
