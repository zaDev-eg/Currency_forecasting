import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, BadgeCheck, BarChart3, Camera, Check,
  ChevronLeft, CircleAlert, CircleHelp, Clock3, Coins, FileImage, ImagePlus,
  Layers3, LoaderCircle, Menu, ScanLine, ShieldCheck, Sparkles, Upload,
  Volume2, VolumeX, X,
} from 'lucide-react';

const validationAccuracy = [
  98.14, 98.38, 99.30, 99.07, 99.77, 99.30, 99.54, 99.77,
  99.54, 99.77, 99.54, 99.54, 99.54, 99.77, 99.54,
];

const classNames = ['1', '5', '10', '10 (new)', '20', '20 (new)', '50', '100', '200'];
const classValues = [
  { amount: '١', icon: '١' }, { amount: '٥', icon: '٥' }, { amount: '١٠', icon: '١٠' },
  { amount: '١٠', icon: '١٠' }, { amount: '٢٠', icon: '٢٠' }, { amount: '٢٠', icon: '٢٠' },
  { amount: '٥٠', icon: '٥٠' }, { amount: '١٠٠', icon: '١٠٠' }, { amount: '٢٠٠', icon: '٢٠٠' },
];
const resultAudioFiles = {
  1: '/audio/denomination-1.wav', 5: '/audio/denomination-5.wav',
  10: '/audio/denomination-10.wav', 20: '/audio/denomination-20.wav',
  50: '/audio/denomination-50.wav', 100: '/audio/denomination-100.wav',
  200: '/audio/denomination-200.wav',
};

function resultAudioFor(className) {
  const amount = String(className).replace(/\s*\(new\)/i, '');
  return resultAudioFiles[amount] || null;
}

function formatArabicDigits(value) {
  return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
}

function currencyTitle(name) {
  const isNew = String(name).includes('new');
  const rawAmount = String(name).replace(/\s*\(new\)/i, '');
  return `${formatArabicDigits(rawAmount)} جنيه${isNew ? ' — إصدار جديد' : ' مصري'}`;
}

function drawViewfinderCrop(video, canvas, context, maxDimension = 768) {
  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;
  if (!videoWidth || !videoHeight || !context) return false;

  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = videoWidth;
  let sourceHeight = videoHeight;
  const shell = video.closest('.live-video-shell');
  const guide = shell?.querySelector('.camera-viewfinder');
  const shellRect = shell?.getBoundingClientRect();
  const guideRect = guide?.getBoundingClientRect();

  if (shellRect?.width && shellRect?.height && guideRect?.width && guideRect?.height) {
    const shellAspect = shellRect.width / shellRect.height;
    const sourceAspect = videoWidth / videoHeight;
    let visibleWidth = videoWidth;
    let visibleHeight = videoHeight;
    let visibleX = 0;
    let visibleY = 0;

    if (sourceAspect > shellAspect) {
      visibleWidth = videoHeight * shellAspect;
      visibleX = (videoWidth - visibleWidth) / 2;
    } else {
      visibleHeight = videoWidth / shellAspect;
      visibleY = (videoHeight - visibleHeight) / 2;
    }

    const sourcePerCssPixelX = visibleWidth / shellRect.width;
    const sourcePerCssPixelY = visibleHeight / shellRect.height;
    sourceX = visibleX + (guideRect.left - shellRect.left) * sourcePerCssPixelX;
    sourceY = visibleY + (guideRect.top - shellRect.top) * sourcePerCssPixelY;
    sourceWidth = guideRect.width * sourcePerCssPixelX;
    sourceHeight = guideRect.height * sourcePerCssPixelY;
    const insetX = sourceWidth * 0.02;
    const insetY = sourceHeight * 0.02;
    sourceX += insetX;
    sourceY += insetY;
    sourceWidth -= insetX * 2;
    sourceHeight -= insetY * 2;
  }

  sourceX = Math.max(0, Math.min(videoWidth - 1, sourceX));
  sourceY = Math.max(0, Math.min(videoHeight - 1, sourceY));
  sourceWidth = Math.max(1, Math.min(videoWidth - sourceX, sourceWidth));
  sourceHeight = Math.max(1, Math.min(videoHeight - sourceY, sourceHeight));
  const limit = Number.isFinite(maxDimension) ? maxDimension : Math.max(sourceWidth, sourceHeight);
  const scale = Math.min(1, limit / Math.max(sourceWidth, sourceHeight));
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
  return true;
}

function resultSpeech(payload) {
  if (!payload?.accepted) {
    return 'مش واضح كفاية لتحديد الفئة. قرّب الورقة داخل الإطار من غير ما تقص أطرافها، ثبّت الهاتف، وجرّب تاني.';
  }
  return `النموذج رجّح ${currencyTitle(payload.class_name)}. ثقة النموذج ${formatArabicDigits(Math.round(payload.confidence * 100))} بالمئة، وقد يخطئ. النتيجة ليست فحصًا لأصالة العملة.`;
}

function ValidationChart() {
  const chart = useMemo(() => {
    const width = 660;
    const height = 214;
    const left = 42;
    const right = 20;
    const top = 18;
    const bottom = 28;
    const min = 97.5;
    const max = 100;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const coords = validationAccuracy.map((value, index) => ({
      x: left + (plotWidth * index) / (validationAccuracy.length - 1),
      y: top + ((max - value) / (max - min)) * plotHeight,
      value,
    }));
    return {
      coords,
      path: coords.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' '),
      area: `M ${coords[0].x} ${height - bottom} ${coords.map((point) => `L ${point.x} ${point.y}`).join(' ')} L ${coords.at(-1).x} ${height - bottom} Z`,
    };
  }, []);

  return (
    <div className="chart-frame" role="img" aria-label="منحنى دقة التحقق خلال ١٥ دورة تدريبية">
      <div className="chart-guides">
        {[100, 99, 98].map((tick) => <span key={tick}>{formatArabicDigits(tick)}٪</span>)}
      </div>
      <svg viewBox="0 0 660 214" preserveAspectRatio="none" className="accuracy-chart">
        <defs>
          <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#318d75" stopOpacity=".20" />
            <stop offset="100%" stopColor="#318d75" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[18, 84, 150, 186].map((y) => <line key={y} x1="42" x2="640" y1={y} y2={y} className="chart-gridline" />)}
        <path d={chart.area} fill="url(#chartFill)" />
        <path d={chart.path} className="chart-line" />
        {chart.coords.map((point, index) => index === chart.coords.length - 1 || index === 4 ? (
          <circle key={index} cx={point.x} cy={point.y} r={index === 4 ? 5 : 3.5} className={index === 4 ? 'chart-dot chart-dot--best' : 'chart-dot'} />
        ) : null)}
      </svg>
      <div className="chart-axis"><span>الدورة ١</span><span>الدورة ٨</span><span>الدورة ١٥</span></div>
    </div>
  );
}

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [autoScanning, setAutoScanning] = useState(false);
  const [scanHint, setScanHint] = useState('');
  const [liveStatus, setLiveStatus] = useState('مرحبًا بك في VoiceCash. شغّل الكاميرا الخلفية لبدء التعرّف الصوتي.');
  const [apiOnline, setApiOnline] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');
  const audioRef = useRef(null);
  const speechRequestRef = useRef(0);
  const uploadRef = useRef(null);
  const cameraRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const zoneRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let retryTimer;
    const checkHealth = async () => {
      try {
        const response = await fetch('/api/health');
        const data = response.ok ? await response.json() : null;
        if (!alive) return;
        const ready = Boolean(data?.api_ready && data?.model_loaded);
        setApiOnline(ready);
        retryTimer = setTimeout(checkHealth, ready ? 4000 : 900);
      } catch {
        if (alive) {
          setApiOnline(false);
          retryTimer = setTimeout(checkHealth, 1200);
        }
      }
    };
    checkHealth();
    return () => { alive = false; clearTimeout(retryTimer); };
  }, []);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  useEffect(() => () => {
    speechRequestRef.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn]);

  const speakArabic = useCallback(async (text, resultClassName = null) => {
    const requestId = speechRequestRef.current + 1;
    speechRequestRef.current = requestId;
    const playResultFallback = () => {
      if (requestId !== speechRequestRef.current) return false;
      const source = resultClassName && resultAudioFor(resultClassName);
      if (!source || typeof window.Audio === 'undefined') {
        setSpeaking(false);
        return false;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      audioRef.current?.pause();
      const audio = new window.Audio(source);
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => setSpeaking(false);
      setSpeaking(true);
      audio.play().catch(() => {
        setSpeaking(false);
        setLiveStatus(`${text} لم يتمكن المتصفح من تشغيل المقطع الصوتي. استخدم قارئ الشاشة لقراءة النتيجة.`);
      });
      return true;
    };

    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return playResultFallback();
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    audioRef.current?.pause();
    audioRef.current = null;
    let voices = synth.getVoices();
    if (voices.length === 0 && typeof synth.addEventListener === 'function') {
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          synth.removeEventListener?.('voiceschanged', finish);
          resolve();
        };
        const timer = setTimeout(finish, 700);
        synth.addEventListener('voiceschanged', finish, { once: true });
      });
      voices = synth.getVoices();
    }
    if (requestId !== speechRequestRef.current) return false;
    const arabicVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('ar-eg'))
      || voices.find((voice) => voice.lang.toLowerCase().startsWith('ar'));
    if (!arabicVoice) return playResultFallback();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-EG';
    utterance.voice = arabicVoice;
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
    return true;
  }, []);

  const closeCamera = useCallback(() => {
    setAutoScanning(false);
    setScanHint('');
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
    setLiveStatus('تم إغلاق الكاميرا. يمكنك تشغيلها مرة أخرى أو اختيار صورة محفوظة.');
  }, []);

  useEffect(() => {
    if (!cameraOn || !autoScanning) return undefined;
    let cancelled = false;
    let retryTimer;
    let requestController;
    let previousClass = '';
    let stableReads = 0;
    let uncertainReads = 0;
    let hintShown = false;
    const scanCanvas = document.createElement('canvas');
    const context = scanCanvas.getContext('2d', { alpha: false });

    const scheduleNext = (delay = 420) => {
      if (!cancelled) retryTimer = setTimeout(scanFrame, delay);
    };

    const scanFrame = async () => {
      if (cancelled) return;
      if (!apiOnline) {
        scheduleNext(350);
        return;
      }
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight || !context) {
        scheduleNext(250);
        return;
      }

      if (!drawViewfinderCrop(video, scanCanvas, context, 768)) {
        scheduleNext(250);
        return;
      }
      const imageBlob = await new Promise((resolve) => scanCanvas.toBlob(resolve, 'image/jpeg', 0.78));
      if (cancelled) return;
      if (!imageBlob) {
        scheduleNext(500);
        return;
      }

      const capturedFile = new File([imageBlob], `voicecash-auto-${Date.now()}.jpg`, { type: 'image/jpeg' });
      const formData = new FormData();
      formData.append('file', capturedFile);
      requestController = new AbortController();
      try {
        const response = await fetch('/api/predict', {
          method: 'POST', body: formData, signal: requestController.signal,
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.detail || 'تعذر تحليل الصورة الآن.');
        if (cancelled) return;
        setApiOnline(true);
        setCameraError('');

        if (!payload.accepted) {
          previousClass = '';
          stableReads = 0;
          uncertainReads += 1;
          if (uncertainReads >= 4 && !hintShown) {
            hintShown = true;
            setScanHint('مش واضح بعد. قرّب الورقة حتى تملأ معظم الإطار من دون قصّ الأطراف، وثبّت الهاتف وحسّن الإضاءة.');
          }
          scheduleNext();
          return;
        }

        uncertainReads = 0;
        hintShown = false;
        setScanHint('');
        if (payload.class_name === previousClass) {
          stableReads += 1;
        } else {
          previousClass = payload.class_name;
          stableReads = 1;
        }

        if (stableReads >= 2) {
          setFile(capturedFile);
          setResult(payload);
          setCameraError('');
          setScanHint('');
          setAutoScanning(false);
          const speech = resultSpeech(payload);
          setLiveStatus(speech);
          speakArabic(speech, payload.class_name);
          return;
        }
        scheduleNext();
      } catch (exception) {
        if (cancelled || exception.name === 'AbortError') return;
        setApiOnline(false);
        setCameraError('خدمة التعرّف غير جاهزة الآن. جاري إعادة الاتصال والمحاولة تلقائيًا.');
        scheduleNext(1000);
      }
    };

    scanFrame();
    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      requestController?.abort();
    };
  }, [cameraOn, autoScanning, apiOnline, speakArabic]);

  const acceptFile = useCallback((nextFile) => {
    setAutoScanning(false);
    setResult(null);
    setError('');
    if (!nextFile) return;
    if (!nextFile.type.startsWith('image/')) {
      setError('من فضلك اختار صورة بصيغة JPG أو PNG أو WEBP.');
      return;
    }
    if (nextFile.size > 8 * 1024 * 1024) {
      setError('حجم الصورة أكبر من ٨ ميجابايت. اختار صورة أصغر عشان التحليل يشتغل بسرعة.');
      return;
    }
    setFile(nextFile);
  }, []);

  const onDrop = (event) => {
    event.preventDefault();
    event.currentTarget.classList.remove('dropzone--active');
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const analyzeImage = async (imageFile) => {
    if (!imageFile) return;
    setFile(imageFile);
    setIsAnalyzing(true);
    setError('');
    setResult(null);
    setLiveStatus('تم التقاط الصورة. جارٍ التعرّف على الفئة.');
    speakArabic('تم التقاط الصورة. جارٍ التعرّف على فئة العملة.');
    const formData = new FormData();
    formData.append('file', imageFile);
    try {
      const response = await fetch('/api/predict', { method: 'POST', body: formData });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || 'ما قدرناش نحلل الصورة دلوقتي. حاول مرة تانية.');
      setResult(payload);
      setApiOnline(true);
      const speech = resultSpeech(payload);
      setLiveStatus(speech);
      speakArabic(speech, payload.accepted ? payload.class_name : null);
    } catch (exception) {
      const message = exception.message || 'تعذر الاتصال بخدمة التعرّف. حاول مرة أخرى.';
      setError(message);
      setLiveStatus(message);
      speakArabic(message);
      setApiOnline(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const predict = () => {
    if (!file) {
      const message = 'اختار صورة أو شغّل الكاميرا وصوّر ورقة نقدية أولًا.';
      setError(message);
      setLiveStatus(message);
      speakArabic(message);
      return;
    }
    analyzeImage(file);
  };

  const startCamera = async () => {
    setCameraError('');
    setScanHint('');
    setResult(null);
    setError('');
    setLiveStatus('جارٍ تشغيل الكاميرا والبحث التلقائي عن العملة.');
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      const message = 'الكاميرا المباشرة تحتاج متصفحًا حديثًا واتصالًا آمنًا. افتح الرابط عبر HTTPS أو استخدم اختيار صورة.';
      setCameraError(message);
      setLiveStatus(message);
      speakArabic(message);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      setAutoScanning(true);
      const message = 'الكاميرا جاهزة. ضع الورقة داخل الإطار وثبّت الهاتف لحظة؛ سيبحث VoiceCash عنها وينطق الفئة تلقائيًا. يمكنك أيضًا التقاطها يدويًا.';
      setLiveStatus(message);
      speakArabic(message);
    } catch (exception) {
      const message = exception.name === 'NotAllowedError' || exception.name === 'SecurityError'
        ? 'صلاحية الكاميرا مرفوضة. اسمح للمتصفح باستخدام الكاميرا، أو اختر صورة محفوظة.'
        : exception.name === 'NotFoundError'
          ? 'لم يتم العثور على كاميرا. يمكنك اختيار صورة محفوظة بدلًا منها.'
          : 'تعذر تشغيل الكاميرا. تأكد من أنها غير مستخدمة في تطبيق آخر، أو اختر صورة محفوظة.';
      setCameraError(message);
      setLiveStatus(message);
      speakArabic(message);
    }
  };

  const capturePhoto = async () => {
    setAutoScanning(false);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      const message = 'الكاميرا لم تجهز بعد. انتظر لحظة ثم التقط الصورة مرة أخرى.';
      setCameraError(message);
      setLiveStatus(message);
      speakArabic(message);
      return;
    }
    if (!drawViewfinderCrop(video, canvas, canvas.getContext('2d', { alpha: false }), null)) {
      const message = 'تعذر تجهيز منطقة الإطار. انتظر لحظة ثم التقط الصورة مرة أخرى.';
      setCameraError(message);
      setLiveStatus(message);
      speakArabic(message);
      return;
    }
    const imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!imageBlob) {
      const message = 'لم نتمكن من حفظ الصورة الملتقطة. حاول مرة أخرى.';
      setCameraError(message);
      setLiveStatus(message);
      speakArabic(message);
      return;
    }
    setCameraError('');
    const capturedFile = new File([imageBlob], `voicecash-${Date.now()}.jpg`, { type: 'image/jpeg' });
    await analyzeImage(capturedFile);
  };

  const readAloud = () => {
    if (speaking) {
      speechRequestRef.current += 1;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      audioRef.current?.pause();
      audioRef.current = null;
      setSpeaking(false);
      return;
    }
    const spokenText = result
      ? resultSpeech(result)
      : 'أهلًا بك في VoiceCash. شغّل الكاميرا الخلفية واسمح للمتصفح باستخدامها، ثم ضع الورقة داخل الإطار وثبّت الهاتف لحظة. سيبحث VoiceCash عنها وينطق الفئة تلقائيًا، ويمكنك التقاطها يدويًا أو اختيار صورة محفوظة.';
    setLiveStatus(spokenText);
    speakArabic(spokenText, result?.accepted ? result.class_name : null);
  };

  const scrollTo = (id) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navItems = [
    { id: 'overview', label: 'الرئيسية', icon: Layers3 },
    { id: 'analyzer', label: 'الكاميرا', icon: Camera },
    { id: 'training', label: 'أداء النموذج', icon: BarChart3 },
  ];

  return (
    <div className="app-shell" dir="rtl">
      <a className="skip-link" href="#analyzer">انتقل مباشرة إلى الكاميرا والتحليل</a>
      <div className="sr-only" role="status" aria-live="assertive" aria-atomic="true">{liveStatus}</div>
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar--open' : ''}`} aria-label="القائمة الرئيسية">
        <div className="brand-lockup">
          <div className="brand-symbol"><Coins size={22} strokeWidth={1.8} /></div>
          <div><div className="brand-name" dir="ltr">VoiceCash</div><div className="brand-caption">مساعد ناطق لفئات العملة</div></div>
        </div>
        <div className="sidebar-section-label">القائمة</div>
        <nav className="nav-list">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-link ${activeNav === id ? 'nav-link--active' : ''}`} onClick={() => scrollTo(id)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {activeNav === id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="sidebar-note-icon"><Sparkles size={17} /></div>
          <p>أداة تعرّف بصري على فئات الجنيه المصري، مدعومة بنموذج تعلم عميق.</p>
          <span>نسخة تجريبية · ٠١</span>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-status"><span className={`status-dot ${apiOnline ? 'status-dot--online' : ''}`} />{apiOnline ? 'المحلّل متصل' : 'المحلّل بانتظار التشغيل'}</div>
          <div className="sidebar-copyright">صُمّم بعناية · ٢٠٢٦</div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="topbar-right">
            <button className="mobile-menu-button icon-button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}>
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="breadcrumb"><span>مساحة العمل</span><ChevronLeft size={15} /><strong>لوحة التعرّف</strong></div>
          </div>
          <div className="topbar-actions">
            <div className={`connection-pill ${apiOnline ? 'connection-pill--online' : ''}`} role="status" aria-label={apiOnline ? 'خدمة التعرّف جاهزة' : 'خدمة التعرّف غير جاهزة'}><span className="status-dot" />{apiOnline ? 'النموذج جاهز' : 'النموذج غير جاهز'}</div>
            <button className={`sound-button ${speaking ? 'sound-button--active' : ''}`} onClick={readAloud} aria-label={speaking ? 'إيقاف الإرشاد الصوتي' : 'استمع إلى إرشادات استخدام VoiceCash'}>
              {speaking ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}<span>{speaking ? 'إيقاف الصوت' : 'اسمع الإرشادات'}</span>
            </button>
          </div>
        </header>

        <div className="page-wrap">
          <section className="hero-card" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-dot" /> VoiceCash · مساعد صوتي للعملة</div>
              <h1 id="hero-title">وجّه الكاميرا،<br /><span>واسمع الفئة.</span></h1>
              <p>افتح الكاميرا وضع الورقة داخل الإطار؛ VoiceCash يفحصها تلقائيًا وينطق الفئة فور ثبات القراءة، مع زر التقاط يدوي في أي وقت.</p>
              <button className="primary-button hero-button" onClick={() => scrollTo('analyzer')} aria-label="انتقل إلى تشغيل الكاميرا">ابدأ بالكاميرا <ArrowLeft size={17} aria-hidden="true" /></button>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="hero-orbit hero-orbit--one" /><div className="hero-orbit hero-orbit--two" />
              <div className="hero-glow" />
              <div className="hero-currency-card"><span className="currency-emblem">ج</span><div className="currency-lines"><i /><i /><i /></div><span className="currency-amount">٢٠٠</span><span className="currency-currency">جنيه مصري</span></div>
              <div className="hero-float hero-float--top"><Sparkles size={15} /><span>تحليل بصري ذكي</span></div>
              <div className="hero-float hero-float--bottom"><span className="float-check"><Check size={12} /></span><span>٩ فئات مدعومة</span></div>
            </div>
            <div className="hero-footnote"><ShieldCheck size={14} /> تُحلّل الصور على خادم المشروع ولا تُحفَظ بعد اكتمال الطلب</div>
          </section>

          <section className="stats-grid" aria-label="ملخص النموذج">
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon--green"><FileImage size={18} /></span><span className="stat-kicker">اختبار محفوظ</span></div><div className="stat-value">٢٠٨</div><div className="stat-caption">صورة اختبار؛ لا تمثل تصوير الهاتف</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon--sand"><FileImage size={18} /></span><span className="stat-kicker">بيانات التدريب</span></div><div className="stat-value">٢٬٥٩٦</div><div className="stat-caption">صورة ضمن مجموعة التدريب</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon--blue"><Layers3 size={18} /></span><span className="stat-kicker">تغطية الفئات</span></div><div className="stat-value">٠٩</div><div className="stat-caption">فئات مختلفة للجنيه المصري</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon--lavender"><Clock3 size={18} /></span><span className="stat-kicker">أفضل دورة تدريب</span></div><div className="stat-value">١٤</div><div className="stat-caption">من أصل ١٥ دورة تدريبية</div></article>
          </section>

          <section className="section-heading analyzer-heading" id="analyzer" aria-labelledby="analyzer-title">
            <div><div className="section-eyebrow">تجربة صوتية أولًا</div><h2 id="analyzer-title">وجّه الكاميرا واسمع النتيجة</h2><p>يبدأ المسح تلقائيًا عند تشغيل الكاميرا، مع تأكيد القراءة قبل نطق الفئة.</p></div>
            <div className="private-label"><ShieldCheck size={15} aria-hidden="true" /> معالجة خاصة</div>
          </section>

          <section className="analyzer-grid" aria-label="الكاميرا المباشرة والتعرّف الصوتي">
            <article className="panel upload-panel">
              <div className="panel-title-row"><div><h3 id="camera-title">الكاميرا المباشرة</h3><p>تعمل بالكاميرا الخلفية على الهاتف، أو بأي كاميرا متاحة.</p></div><div className="panel-step">٠١ <span>/ ٠٢</span></div></div>
              <section className="camera-live-panel" aria-labelledby="camera-title">
                {cameraOn ? <>
                  <div className="live-video-shell">
                    <video ref={videoRef} autoPlay muted playsInline aria-label="بث مباشر من الكاميرا الخلفية. وجّه الهاتف نحو الورقة النقدية." />
                    <div className={`camera-viewfinder ${autoScanning ? 'camera-viewfinder--scanning' : ''}`} aria-hidden="true" />
                    <div className="camera-live-badge"><span className={`status-dot ${apiOnline ? 'status-dot--online' : ''}`} /> {autoScanning ? (apiOnline ? 'بحث تلقائي نشط' : 'تجهيز المحلّل…') : 'الكاميرا تعمل'}</div>
                  </div>
                  <p className="camera-guidance"><Camera size={17} aria-hidden="true" /><span>ضع الورقة داخل الإطار حتى تظهر كاملة وكبيرة، من دون قصّ الأطراف أو انعكاس ضوء، وثبّت الهاتف لحظة.</span></p>
                  {scanHint && <p className="scan-hint" role="status"><CircleHelp size={16} aria-hidden="true" />{scanHint}</p>}
                  <div className="live-camera-actions">
                    <button className="capture-button" onClick={capturePhoto} disabled={isAnalyzing} aria-label="التقط صورة للعملة يدويًا الآن، ثم حللها وانطق الفئة">
                      {isAnalyzing ? <><LoaderCircle size={21} className="spin" aria-hidden="true" /> جارٍ التعرّف...</> : <><Camera size={21} aria-hidden="true" /> {autoScanning ? 'التقط يدويًا الآن' : 'التقط العملة'}</>}
                    </button>
                    <button className="stop-camera-button" onClick={closeCamera} aria-label="إيقاف بث الكاميرا">إيقاف الكاميرا</button>
                  </div>
                </> : <div className="camera-idle">
                  <div className="camera-idle-icon"><Camera size={25} aria-hidden="true" /></div>
                  <strong>افتح بث الكاميرا الخلفية</strong>
                  <span>بعد السماح بالكاميرا، ضع العملة داخل الإطار وسيبدأ التعرّف تلقائيًا. لا تحتاج لانتظار زر الالتقاط.</span>
                  <button className="camera-start-button" onClick={startCamera} aria-label="تشغيل الكاميرا الخلفية مباشرة">
                    <Camera size={19} aria-hidden="true" /> شغّل الكاميرا الخلفية
                  </button>
                  <small>لو ظهرت رسالة صلاحية، اختار «سماح» للكاميرا.</small>
                </div>}
                {cameraError && <div className="camera-error" role="alert"><CircleAlert size={17} aria-hidden="true" /><span>{cameraError}</span></div>}
              </section>
              <canvas ref={canvasRef} className="capture-canvas" aria-hidden="true" />
              <div className="fallback-divider"><span>أو استخدم صورة محفوظة</span></div>
              <div className="panel-title-row saved-image-title"><div><h3>اختيار صورة</h3><p>بديل للكاميرا المباشرة، مع نطق تلقائي بعد التحليل.</p></div></div>
              <div
                className={`dropzone ${file ? 'dropzone--has-file' : ''}`}
                ref={zoneRef}
                onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('dropzone--active'); }}
                onDragLeave={(event) => event.currentTarget.classList.remove('dropzone--active')}
                onDrop={onDrop}
                onClick={() => !file && uploadRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => { if (!file && ['Enter', ' '].includes(event.key)) uploadRef.current?.click(); }}
                aria-label="ارفع صورة أو اسحبها إلى هنا"
              >
                <input ref={uploadRef} type="file" accept="image/png,image/jpeg,image/webp" aria-label="اختيار صورة محفوظة للعملة" hidden onChange={(event) => acceptFile(event.target.files?.[0])} />
                <input ref={cameraRef} type="file" accept="image/*" capture="environment" aria-label="التقاط صورة للعملة بكاميرا الهاتف" hidden onChange={(event) => acceptFile(event.target.files?.[0])} />
                {preview ? <>
                  <img src={preview} alt="معاينة الصورة المختارة للعملة" className="image-preview" />
                  <div className="preview-overlay"><span><FileImage size={15} />{file?.name}</span><button className="remove-image" onClick={(event) => { event.stopPropagation(); setFile(null); setResult(null); setError(''); }} aria-label="إزالة الصورة"><X size={15} /></button></div>
                </> : <div className="dropzone-empty">
                  <div className="upload-art"><span className="upload-art-back"><FileImage size={23} /></span><span className="upload-art-front"><ImagePlus size={20} /></span></div>
                  <strong>اختار صورة من جهازك</strong><span className="dropzone-subtitle">يمكنك كذلك استخدام زر تصوير الهاتف</span>
                  <span className="file-format">JPG أو PNG أو WEBP <i /> حتى ٨ ميجابايت</span>
                  <button type="button" className="outline-button" onClick={(event) => { event.stopPropagation(); uploadRef.current?.click(); }}><Upload size={15} /> اختيار صورة</button>
                </div>}
              </div>
              {error && <div className="error-message" role="alert"><CircleAlert size={16} /><span>{error}</span></div>}
              <div className="upload-footer">
                <button className="camera-button" onClick={() => cameraRef.current?.click()} aria-label="افتح كاميرا الهاتف لالتقاط صورة واحدة"><Camera size={17} aria-hidden="true" /> تصوير بكاميرا الهاتف</button>
                <button className="primary-button analyze-button" onClick={predict} disabled={isAnalyzing || !file} aria-label="حلل الصورة وانطق الفئة تلقائيًا">
                  {isAnalyzing ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> جاري التحليل...</> : <>حلّل الصورة وانطقها <ArrowLeft size={16} aria-hidden="true" /></>}
                </button>
              </div>
              <div className="upload-hint"><CircleHelp size={15} aria-hidden="true" /><span>لأفضل نتيجة: صوّر الورقة من الأمام، بإضاءة جيدة ومن دون انعكاس.</span></div>
            </article>

            <article className={`panel result-panel ${result ? (result.accepted ? 'result-panel--ready' : 'result-panel--uncertain') : ''}`} aria-live="polite" aria-label="النتيجة المنطوقة والمكتوبة">
              <div className="panel-title-row"><div><h3>نتيجة التعرّف</h3><p>{result ? (result.accepted ? 'الفئة مرجّحة وليست مضمونة.' : 'لم نعتمد فئة لأن القراءة غير واضحة.') : 'ستظهر النتيجة هنا بعد التحليل.'}</p></div><div className="result-status"><span className={`status-dot ${result?.accepted ? 'status-dot--online' : ''}`} />{result ? (result.accepted ? 'مرجّحة' : 'أعد التصوير') : 'بانتظار الصورة'}</div></div>
              {result ? (result.accepted ? <div className="result-content">
                <div className="result-confidence"><span>نسبة الثقة</span><strong>{formatArabicDigits(Math.round(result.confidence * 100))}<i>٪</i></strong><div className="confidence-track"><span style={{ width: `${Math.max(0, Math.min(100, result.confidence * 100))}%` }} /></div></div>
                <div className="result-note-visual"><div className="result-seal"><Coins size={30} strokeWidth={1.55} /></div><div className="result-denomination"><span>الفئة الأقرب</span><strong>{currencyTitle(result.class_name)}</strong><small><BadgeCheck size={14} /> تصنيف بصري من النموذج</small></div></div>
                <div className="result-details"><div><span>زمن التحليل</span><strong>{formatArabicDigits(Number(result.inference_ms || 0).toFixed(0))} مللي ثانية</strong></div><div><span>البدائل المحتملة</span><strong>{formatArabicDigits(result.top_predictions?.length || 0)} فئات</strong></div></div>
                {result.top_predictions?.length > 1 && <div className="alternatives"><span className="alternatives-label">أقرب الاحتمالات</span>{result.top_predictions.slice(0, 3).map((item) => <div className="alternative-row" key={item.class_name}><span>{currencyTitle(item.class_name)}</span><div className="alternative-track"><i style={{ width: `${Math.max(0, Math.min(100, item.confidence * 100))}%` }} /></div><b>{formatArabicDigits(Math.round(item.confidence * 100))}٪</b></div>)}</div>}
                <button className="read-result-button" onClick={readAloud} aria-label="أعد نطق نتيجة العملة بالعربية"><Volume2 size={17} aria-hidden="true" /> إعادة سماع النتيجة</button>
              </div> : <div className="uncertain-result" role="status"><div className="uncertain-result-icon"><CircleHelp size={24} aria-hidden="true" /></div><strong>مش واضح كفاية — لن أخمّن الفئة</strong><span>الصورة لم تتجاوز معيار الثقة والفارق عن أقرب فئة أخرى.</span><p>قرّب الورقة داخل الإطار، أظهر أطرافها كاملة، قلّل الانعكاس وثبّت الهاتف، ثم أعد التصوير.</p></div>) : <div className="empty-result">
                <div className="empty-result-art"><span className="empty-ring empty-ring--one" /><span className="empty-ring empty-ring--two" /><div className="empty-result-center"><ScanLine size={29} strokeWidth={1.4} /></div><span className="empty-spark empty-spark--one">✦</span><span className="empty-spark empty-spark--two">✧</span></div>
                <strong>نتيجتك هتظهر هنا</strong><span>ارفع صورة واضحة لورقة نقدية،<br />والنموذج هيحدد الفئة الأقرب.</span>
                <div className="empty-result-footer"><span><Check size={13} /> ٩ فئات مصرية</span><i /><span><Check size={13} /> تحليل خلال ثواني</span></div>
              </div>}
            </article>
          </section>

          <section className="training-section" id="training">
            <div className="section-heading training-heading"><div><div className="section-eyebrow">نظرة داخل النموذج</div><h2>أداء التدريب والتحقق</h2><p>ملخّص أرقام التدريب المحفوظة مع النموذج.</p></div><div className="training-model-badge"><span className="model-dot" /> ResNet-18 <span className="badge-divider" /> <span>٩ فئات</span></div></div>
            <div className="training-grid">
              <article className="panel chart-panel">
                <div className="chart-header"><div><h3>دقة مجموعة التحقق</h3><p>تتبع الدقة المسجلة عبر دورات التدريب</p></div><span className="chart-current-value"><Activity size={15} /> ٩٩٫٥٪ <small>آخر دورة</small></span></div>
                <ValidationChart />
                <div className="chart-legend"><span className="legend-dot" /> دقة التحقق <span className="chart-legend-note">١٥ دورة تدريبية</span></div>
              </article>
              <article className="panel class-panel">
                <div className="class-panel-heading"><div><h3>الفئات المدعومة</h3><p>فئات أوراق نقدية مصرية</p></div><span className="class-count">٠٩</span></div>
                <div className="denomination-grid">
                  {classNames.map((name, index) => <div className="denomination-chip" key={`${name}-${index}`}><span>{classValues[index].icon}</span><i>{name.includes('(new)') ? 'إصدار جديد' : 'جنيه'}</i></div>)}
                </div>
                <div className="class-panel-foot"><ShieldCheck size={14} /><span>التعرّف بصري فقط. افحص الورقة يدويًا للتحقق من صحتها.</span></div>
              </article>
            </div>
            <div className="metric-disclaimer"><CircleAlert size={15} /><span>ملاحظة: أرقام الدقة من ملف نتائج التدريب في المستودع. الأداء على صور جديدة قد يختلف، والنتيجة ليست مصادقة على أصالة العملة.</span></div>
          </section>

          <footer className="page-footer"><div className="footer-brand"><span className="brand-symbol brand-symbol--small"><Coins size={15} aria-hidden="true" /></span><strong dir="ltr">VoiceCash</strong><span>مساعد صوتي للتعرّف على فئات الجنيه المصري</span></div><span className="footer-right">التعرّف الآلي لا يستبدل الفحص اليدوي.</span></footer>
        </div>
      </main>
      <nav className="mobile-bottom-nav" aria-label="تنقل سريع">
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={activeNav === id ? 'mobile-nav-item mobile-nav-item--active' : 'mobile-nav-item'} onClick={() => scrollTo(id)}><Icon size={19} /><span>{label}</span></button>)}
      </nav>
    </div>
  );
}

export default App;
