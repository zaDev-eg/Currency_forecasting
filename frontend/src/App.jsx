import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, BadgeCheck, BarChart3, Camera, Check,
  ChevronLeft, ChevronRight, CircleAlert, CircleHelp, Clock3,
  Coins, FileImage, ImagePlus, Languages, Layers3, LoaderCircle,
  Menu, Moon, RefreshCw, ScanLine, ShieldCheck, Sparkles, Sun, Upload,
  Volume2, VolumeX, X,
} from 'lucide-react';
import {
  getCopy, formatDigits, formatNumber, amountText, currencyTitle,
  statusMessageForResponse, audioKeyForText,
} from './i18n';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const apiUrl = (path) => `${API_BASE_URL}${path}`;

const FALLBACK_METRICS = {
  arch: 'custom_cnn',
  best_epoch: 50,
  best_val_acc: 0.8561484918793504,
  test_acc: 0.875,
  class_names: ['1', '10', '10 (new)', '100', '20', '20 (new)', '200', '5', '50'],
  history: {
    train_acc: [
      0.2949981745162468, 0.3523183643665571, 0.39211391018619934, 0.4220518437385907, 0.4333698430083972,
      0.45819642205184374, 0.48886454910551297, 0.5052939028842643, 0.5239138371668492, 0.5355969331872946,
      0.5560423512230741, 0.5691858342460752, 0.5914567360350493, 0.5994888645491055, 0.6184738955823293,
      0.6162833150784958, 0.6213946695874407, 0.6527929901423878, 0.6502373128879153, 0.6670317634173056,
      0.6885724717050018, 0.6809054399415845, 0.7068273092369478, 0.7444322745527565, 0.7312887915297553,
      0.7276378240233662, 0.7579408543263965, 0.7539247900693684, 0.755750273822563, 0.7732749178532311,
      0.7732749178532311, 0.7900693683826214, 0.7878787878787878, 0.805768528660095, 0.8148959474260679,
      0.8185469149324571, 0.8386272362175977, 0.8265790434465133, 0.8408178167214312, 0.8510405257393209,
      0.8532311062431545, 0.8579773640014604, 0.8605330412559328, 0.8663745892661555, 0.873311427528295,
      0.8736765242789339, 0.8809784592917123, 0.8806133625410734, 0.895947426067908, 0.8802482657904345,
      0.8963125228185469, 0.8860898138006572, 0.8886454910551296, 0.900693683826214, 0.8937568455640745,
      0.9043446513326031, 0.9043446513326031, 0.9076305220883534, 0.8926615553121577, 0.9028842643300474,
    ],
    val_acc: [
      0.28074245939675174, 0.28306264501160094, 0.33874709976798145, 0.33410672853828305, 0.42923433874709976,
      0.4037122969837587, 0.46635730858468677, 0.4060324825986079, 0.41299303944315546, 0.4802784222737819,
      0.45243619489559167, 0.5290023201856149, 0.45707656612529, 0.4617169373549884, 0.5638051044083526,
      0.5545243619489559, 0.43155452436194897, 0.6194895591647331, 0.6148491879350348, 0.419953596287703,
      0.5614849187935035, 0.6032482598607889, 0.6218097447795824, 0.6682134570765661, 0.6264501160092807,
      0.6960556844547564, 0.6937354988399071, 0.7099767981438515, 0.6705336426914154, 0.7006960556844548,
      0.6983758700696056, 0.691415313225058, 0.7424593967517401, 0.7354988399071926, 0.7354988399071926,
      0.7610208816705336, 0.6937354988399071, 0.7470997679814385, 0.7935034802784223, 0.765661252900232,
      0.8074245939675174, 0.8306264501160093, 0.7749419953596288, 0.8236658932714617, 0.8097447795823666,
      0.839907192575406, 0.814385150812065, 0.8329466357308585, 0.839907192575406, 0.8561484918793504,
      0.8352668213457076, 0.8259860788863109, 0.8259860788863109, 0.8491879350348028, 0.851508120649652,
      0.839907192575406, 0.8468677494199536, 0.8468677494199536, 0.839907192575406, 0.839907192575406,
    ],
  },
};

const DENOMINATIONS = [1, 5, 10, 20, 50, 100, 200];
const NEW_ISSUE_DENOMINATIONS = new Set(['10 (new)', '20 (new)']);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const STORAGE_KEYS = {
  lang: 'voicecash-lang',
  theme: 'voicecash-theme',
  voice: 'voicecash-voice',
};

const resultAudioFiles = {
  1: '/audio/denomination-1.wav',
  5: '/audio/denomination-5.wav',
  10: '/audio/denomination-10.wav',
  20: '/audio/denomination-20.wav',
  50: '/audio/denomination-50.wav',
  100: '/audio/denomination-100.wav',
  200: '/audio/denomination-200.wav',
};

function readStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage may be disabled */
  }
}

function initialLang() {
  return readStored(STORAGE_KEYS.lang) === 'en' ? 'en' : 'ar';
}

function initialTheme() {
  const saved = readStored(STORAGE_KEYS.theme);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function initialVoice() {
  return readStored(STORAGE_KEYS.voice) !== 'off';
}

function resultAudioFor(className) {
  const amount = String(className).replace(/\s*\(new\)/i, '');
  return resultAudioFiles[amount] || null;
}

function buildSpeech(payload, lang, copy) {
  if (!payload?.accepted) return copy.speech.uncertain;
  const percent = formatDigits(Math.round(payload.confidence * 100), lang);
  return copy.speech.accepted(currencyTitle(payload.class_name, lang), percent);
}

function resultAudioSequence(className, confidence) {
  const amount = String(className || '').replace(/\s*\(new\)/i, '');
  const denomination = resultAudioFiles[amount];
  return denomination ? [denomination] : null;
}

function pickVoice(voices, lang) {
  const prefix = lang === 'ar' ? 'ar' : 'en';
  const matching = voices.filter((v) => {
    const tag = String(v.lang || '').toLowerCase();
    return tag.startsWith(prefix) || tag.includes(`-${prefix}`);
  });
  const local = matching.filter((v) => v.local);
  const pool = local.length ? local : matching;
  if (!pool.length) return null;

  const malePattern = lang === 'ar'
    ? /\b(male|shakir|hamed|tarek|omar|karim|majed|maged|jamal|mostafa|ahmed|hassan|khaled|khaled)\b/i
    : /\b(male|david|mark|george|ryan|guy|fred|daniel|alex|thomas|rishi|arthur)\b/i;
  if (lang === 'ar') {
    const standardArabic = pool.filter((v) => /^ar-(sa|ae|bh|kw|om|qa|jo|iq|sy|ye|dz|ma|tn|ly|sd)/i.test(v.lang || ''));
    const standardMale = standardArabic.find((v) => malePattern.test(v.name || ''));
    if (standardMale) return standardMale;
    const namedMale = pool.find((v) => malePattern.test(v.name || '') && !/ar-eg/i.test(v.lang || ''));
    if (namedMale) return namedMale;
    const femalePattern = /\b(female|hoda|leila|laila|salma|samira|mariam|maryam|zira|sara|nour|aya|rana)\b/i;
    const notMarkedFemale = pool.find((v) => !femalePattern.test(v.name || '') && !femalePattern.test(v.voiceURI || ''));
    return standardArabic.find((v) => !femalePattern.test(v.name || ''))
      || notMarkedFemale
      || pool[0];
  }
  const male = pool.filter((v) => malePattern.test(v.name || ''));
  return male[0] || pool.find((v) => /en[-_]us/i.test(v.lang)) || pool[0];
}

function formalArabicSpeech(text) {
  return String(text)
    .replace(/أهلًا\b/g, 'مرحباً')
    .replace(/بعدين/g, 'ثم')
    .replace(/وبعدين/g, 'ثم')
    .replace(/\bدلوقتي\b/g, 'الآن')
    .replace(/\bتقدر\b/g, 'يمكنك')
    .replace(/\bمقدرش\b/g, 'لا أستطيع')
    .replace(/\bما قدرناش\b/g, 'لم نستطع')
    .replace(/\bما قدرتش\b/g, 'لم أستطع')
    .replace(/\bجرّب\b/g, 'حاول')
    .replace(/\bتاني\b/g, 'مرة أخرى')
    .replace(/\bالموبايل\b/g, 'الهاتف')
    .replace(/\bكفاية\b/g, 'بما يكفي');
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

function Notice({ tone = 'info', icon: Icon, children }) {
  return (
    <div className={`notice notice--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={17} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function PerformanceChart({ history, bestEpoch, lang, copy }) {
  const [series, setSeries] = useState('val_acc');
  const frameRef = useRef(null);
  const [width, setWidth] = useState(460);
  const isRtl = lang === 'ar';

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return undefined;
    const measure = () => setWidth(Math.max(220, Math.round(node.getBoundingClientRect().width)));
    measure();
    if (!('ResizeObserver' in window)) {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const valValues = history?.val_acc?.length ? history.val_acc : [98.14, 98.38, 99.3, 99.77, 99.54];
  const trainValues = history?.train_acc?.length ? history.train_acc : valValues;
  const values = series === 'val_acc' ? valValues : trainValues;
  const count = values.length;
  const allValues = [...valValues, ...trainValues];
  const rawMin = Math.min(...allValues) * 100;
  const rawMax = Math.max(...allValues) * 100;
  const step = [1, 2, 5, 10, 20, 25].find((s) => s >= (rawMax - rawMin) / 3) || 25;
  const domainMax = Math.min(100, Math.ceil((rawMax + step * 0.25) / step) * step);
  const domainMin = Math.max(0, Math.floor((rawMin - step * 0.55) / step) * step);
  const domain = Math.max(step, domainMax - domainMin);

  const bestValue = Math.max(...valValues);
  const bestIndex = valValues.indexOf(bestValue) >= 0
    ? valValues.indexOf(bestValue)
    : Math.min(Math.max(0, bestEpoch ?? 0), valValues.length - 1);
  const lastValue = values[count - 1];

  const height = 176;
  const top = 12;
  const bottomPad = 26;
  const plotHeight = height - top - bottomPad;
  const padStart = isRtl ? 12 : 46;
  const padEnd = isRtl ? 46 : 12;
  const plotStart = padStart;
  const plotEnd = Math.max(plotStart + 40, width - padEnd);
  const plotWidth = plotEnd - plotStart;

  const xFor = (index) => (isRtl
    ? plotEnd - (plotWidth * index) / Math.max(1, count - 1)
    : plotStart + (plotWidth * index) / Math.max(1, count - 1));
  const yFor = (value) => top + ((domainMax - value * 100) / domain) * plotHeight;

  const coords = values.map((value, index) => ({
    x: xFor(index),
    y: Math.max(top, Math.min(top + plotHeight, yFor(value))),
    value,
    epoch: index + 1,
  }));
  const path = coords.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const baseY = top + plotHeight;
  const area = `M ${coords[0].x.toFixed(1)} ${baseY} ${coords.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')} L ${coords.at(-1).x.toFixed(1)} ${baseY} Z`;
  const ticks = [];
  for (let tick = domainMax; tick >= domainMin - 0.0001; tick -= step) {
    ticks.push({ tick: Number(tick.toFixed(2)), y: yFor(tick / 100) });
  }

  const seriesColor = series === 'train_acc' ? 'var(--accent)' : 'var(--brand)';
  const seriesLabel = series === 'val_acc' ? copy.training.validation : copy.training.train;
  const percentSign = copy.result.confidenceUnit;
  const ChartArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <article className="panel chart-panel reveal">
      <div className="chart-header">
        <div>
          <h3>{copy.training.chartTitle}</h3>
          <p>{copy.training.chartSubtitle}</p>
        </div>
        <span className="chart-current-value" style={{ color: seriesColor }}>
          <Activity size={15} aria-hidden="true" />
          {formatNumber(lastValue * 100, lang)}{percentSign}
          <small>{copy.training.lastEpoch}</small>
        </span>
      </div>
      <div className="chart-tabs" role="tablist" aria-label={copy.training.chartTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={series === 'val_acc'}
          className={`chart-tab ${series === 'val_acc' ? 'chart-tab--active' : ''}`}
          onClick={() => setSeries('val_acc')}
        >
          <span className="legend-dot legend-dot--val" />{copy.training.validation}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={series === 'train_acc'}
          className={`chart-tab ${series === 'train_acc' ? 'chart-tab--active' : ''}`}
          onClick={() => setSeries('train_acc')}
        >
          <span className="legend-dot legend-dot--train" />{copy.training.train}
        </button>
      </div>
      <div className="chart-frame" ref={frameRef} role="img" aria-label={`${copy.training.chartAria} — ${seriesLabel}`}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="accuracy-chart">
          <defs>
            <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={seriesColor} stopOpacity=".20" />
              <stop offset="100%" stopColor={seriesColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map(({ tick, y }) => (
            <g key={tick}>
              <line x1={plotStart} x2={plotEnd} y1={y} y2={y} className="chart-gridline" />
              <text
                x={isRtl ? width - 6 : 6}
                y={y}
                textAnchor={isRtl ? 'end' : 'start'}
                dominantBaseline="middle"
                className="chart-label"
              >
                {formatNumber(tick, lang)}{percentSign}
              </text>
            </g>
          ))}
          <path key={`area-${series}`} d={area} fill="url(#chartFill)" className="chart-area" />
          <path
            key={`line-${series}`}
            d={path}
            pathLength="1"
            className="chart-line chart-line--animated"
            style={{ stroke: seriesColor }}
          />
          {coords.map((point, index) => {
            const isBest = index === bestIndex && series === 'val_acc';
            return (
              <g key={`${series}-${index}`}>
                {isBest && <circle cx={point.x} cy={point.y} r="8" className="chart-dot-halo" />}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isBest ? 4.4 : 3.1}
                  className={isBest ? 'chart-dot chart-dot--best' : 'chart-dot'}
                  style={{ stroke: seriesColor }}
                >
                  <title>{`${copy.training.epochShort} ${formatDigits(point.epoch, lang)}: ${formatNumber(point.value * 100, lang)}${percentSign}`}</title>
                </circle>
              </g>
            );
          })}
          {[
            { index: 0, anchor: isRtl ? 'end' : 'start', shift: 0 },
            { index: Math.floor((count - 1) / 2), anchor: 'middle', shift: 0 },
            { index: count - 1, anchor: isRtl ? 'start' : 'end', shift: 0 },
          ].map(({ index, anchor }) => (
            <text
              key={index}
              x={xFor(index)}
              y={height - 6}
              textAnchor={anchor}
              className="chart-label chart-label--axis"
            >
              {copy.training.epochShort} {formatDigits(index + 1, lang)}
            </text>
          ))}
        </svg>
      </div>
      <div className="chart-legend">
        <span className="legend-dot" style={{ background: seriesColor }} /> {seriesLabel}
        <span className="chart-legend-note">{formatDigits(count, lang)} {copy.training.epochSuffix}</span>
        <ChartArrow size={14} aria-hidden="true" />
      </div>
    </article>
  );
}

function App() {
  const [lang, setLang] = useState(initialLang);
  const [theme, setTheme] = useState(initialTheme);
  const [voiceEnabled, setVoiceEnabled] = useState(initialVoice);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [errorKey, setErrorKey] = useState('');
  const [cameraErrorKey, setCameraErrorKey] = useState('');
  const [scanHintKey, setScanHintKey] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [autoScanning, setAutoScanning] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [streamVersion, setStreamVersion] = useState(0);
  const [apiOnline, setApiOnline] = useState(false);
  const [metrics, setMetrics] = useState(FALLBACK_METRICS);
  const [speaking, setSpeaking] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const copy = getCopy(lang);
  const copyRef = useRef(copy);
  const langRef = useRef(lang);
  const apiOnlineRef = useRef(apiOnline);
  const voiceEnabledRef = useRef(voiceEnabled);
  const audioRef = useRef(null);
  const speechRequestRef = useRef(0);
  const analysisIdRef = useRef(0);
  const analyzeImageRef = useRef(null);
  const uploadRef = useRef(null);
  const phoneCameraRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);

  copyRef.current = copy;
  langRef.current = lang;
  apiOnlineRef.current = apiOnline;
  voiceEnabledRef.current = voiceEnabled;

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang === 'ar' ? 'ar-EG' : 'en';
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = theme;
    document.title = copy.meta.title;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d1513' : '#f4f7f5');
    document.querySelector('meta[name="description"]')?.setAttribute('content', copy.meta.description);
    writeStored(STORAGE_KEYS.lang, lang);
    writeStored(STORAGE_KEYS.theme, theme);
    writeStored(STORAGE_KEYS.voice, voiceEnabled ? 'on' : 'off');
  }, [lang, theme, voiceEnabled, copy]);

  useEffect(() => {
    setLiveStatus(result ? buildSpeech(result, lang, copy) : copy.speech.welcome);
  }, [lang]);

  useEffect(() => {
    let alive = true;
    let timer;
    const checkHealth = async () => {
      try {
        const response = await fetch(apiUrl('/api/health'), { cache: 'no-store' });
        const data = response.ok ? await response.json() : null;
        if (!alive) return;
        setApiOnline(Boolean(data?.api_ready && data?.model_loaded));
        timer = setTimeout(checkHealth, 6000);
      } catch {
        if (!alive) return;
        setApiOnline(false);
        timer = setTimeout(checkHealth, 1500);
      }
    };
    checkHealth();
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(apiUrl('/api/metrics'), { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (alive && data?.history?.val_acc?.length && data?.history?.train_acc?.length) {
          setMetrics(data);
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const sections = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      sections.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const stopSpeech = useCallback(() => {
    speechRequestRef.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    audioRef.current = null;
    setSpeaking(false);
  }, []);

  useEffect(() => () => {
    speechRequestRef.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    const ids = ['overview', 'analyzer', 'training'];
    const updateActiveNav = () => {
      const line = window.innerHeight * 0.3;
      let current = ids[0];
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      });
      setActiveNav((prev) => (prev === current ? prev : current));
    };
    updateActiveNav();
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    window.addEventListener('resize', updateActiveNav, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActiveNav);
      window.removeEventListener('resize', updateActiveNav);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (cameraOn && video && streamRef.current) {
      video.srcObject = streamRef.current;
      video.play().catch(() => {});
    }
  }, [cameraOn, streamVersion]);

  const speak = useCallback(async (text, options = {}) => {
    const { className = null, accepted = false, auto = false, force = false } = options;
    if (auto && !voiceEnabledRef.current) return false;

    const requestId = speechRequestRef.current + 1;
    speechRequestRef.current = requestId;
    const activeCopy = copyRef.current;
    const activeLang = langRef.current;

    const noVoiceAvailable = () => {
      setSpeaking(false);
      setLiveStatus(`${text} ${activeLang === 'ar' ? activeCopy.speech.noVoiceAr : activeCopy.speech.noVoiceEn}`);
      return false;
    };

    const playResultFallback = () => {
      if (requestId !== speechRequestRef.current) return false;
      const source = activeLang === 'ar' && accepted ? resultAudioFor(className) : null;
      if (!source || typeof window.Audio === 'undefined') return noVoiceAvailable();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      audioRef.current?.pause();
      const audio = new window.Audio(source);
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => { setSpeaking(false); setLiveStatus(`${text} ${activeCopy.speech.noVoiceAr}`); };
      setSpeaking(true);
      setLiveStatus(text);
      audio.play().catch(() => {
        setSpeaking(false);
        setLiveStatus(`${text} ${activeCopy.speech.noVoiceAr}`);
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
    const voice = pickVoice(voices, activeLang);
    if (!voice) return playResultFallback();

    const spokenText = activeLang === 'ar' ? formalArabicSpeech(text) : text;
    const utterance = new window.SpeechSynthesisUtterance(spokenText);
    utterance.lang = activeLang === 'ar' ? 'ar-SA' : 'en-US';
    utterance.voice = voice;
    utterance.rate = 0.9;
    utterance.pitch = activeLang === 'ar' ? 0.82 : 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    setLiveStatus(spokenText);
    synth.speak(utterance);
    return true;
  }, []);

  const closeCamera = useCallback(() => {
    setAutoScanning(false);
    setScanHintKey('');
    setCameraErrorKey('');
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
    const message = copyRef.current.speech.cameraClosed;
    setLiveStatus(message);
    speak(message, { auto: true });
  }, [speak]);

  const startCamera = useCallback(async (requestedMode = facingMode) => {
    stopSpeech();
    setCameraErrorKey('');
    setScanHintKey('');
    setResult(null);
    setErrorKey('');
    const activeCopy = copyRef.current;

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraErrorKey('insecure');
      setLiveStatus(activeCopy.errors.insecure);
      speak(activeCopy.errors.insecure, { force: true });
      return;
    }
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: requestedMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(requestedMode);
      setCameraOn(true);
      setAutoScanning(true);
      setStreamVersion((version) => version + 1);
      setLiveStatus(activeCopy.speech.cameraReady);
      speak(activeCopy.speech.cameraReady, { auto: true });
    } catch (exception) {
      const key = exception.name === 'NotAllowedError' || exception.name === 'SecurityError'
        ? 'denied'
        : exception.name === 'NotFoundError' || exception.name === 'OverconstrainedError'
          ? 'notFound'
          : 'cameraBusy';
      const message = activeCopy.errors[key];
      setCameraErrorKey(key);
      setLiveStatus(message);
      speak(message, { force: true });
    }
  }, [facingMode, speak, stopSpeech]);

  useEffect(() => {
    if (!cameraOn || !autoScanning) return undefined;
    let cancelled = false;
    let retryTimer;
    let requestController;
    let announcedClass = '';
    let announcementInProgress = false;
    let lastAnnouncementAt = 0;
    const scanCanvas = document.createElement('canvas');
    const context = scanCanvas.getContext('2d', { alpha: false });

    const scheduleNext = (delay = 420) => {
      if (!cancelled) retryTimer = setTimeout(scanFrame, delay);
    };

    const scanFrame = async () => {
      if (cancelled) return;
      const activeCopy = copyRef.current;
      const activeLang = langRef.current;
      if (!apiOnlineRef.current) {
        scheduleNext(450);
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
        const response = await fetch(apiUrl('/api/predict'), {
          method: 'POST', body: formData, signal: requestController.signal,
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const key = response.status === 503 ? 'modelOffline' : 'serverError';
          setCameraErrorKey(key);
          if (response.status === 503) setApiOnline(false);
          scheduleNext(1300);
          return;
        }
        if (cancelled) return;
        setApiOnline(true);
        setCameraErrorKey('');

        if (!payload.accepted) {
          scheduleNext();
          return;
        }

        setScanHintKey('');
        const now = Date.now();
        if (
          payload.class_name !== announcedClass
          && !announcementInProgress
          && now - lastAnnouncementAt >= 1200
        ) {
          announcedClass = payload.class_name;
          lastAnnouncementAt = now;
          announcementInProgress = true;
          setFile(capturedFile);
          setResult(payload);
          setCameraErrorKey('');
          setScanHintKey('');
          const speech = buildSpeech(payload, activeLang, activeCopy);
          speak(speech, { className: payload.class_name, accepted: true, auto: true });
          window.setTimeout(() => {
            announcementInProgress = false;
            scheduleNext(700);
          }, 2200);
        } else {
          scheduleNext();
        }
      } catch (exception) {
        if (cancelled || exception.name === 'AbortError') return;
        setApiOnline(false);
        setCameraErrorKey('modelOffline');
        scheduleNext(1200);
      }
    };

    scanFrame();
    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      requestController?.abort();
    };
  }, [cameraOn, autoScanning, speak]);

  const acceptFile = useCallback((nextFile) => {
    setAutoScanning(false);
    setResult(null);
    setErrorKey('');
    if (!nextFile) return;
    if (!nextFile.type.startsWith('image/')) {
      setErrorKey('unsupported');
      return;
    }
    if (nextFile.size > MAX_UPLOAD_BYTES) {
      setErrorKey('tooLarge');
      return;
    }
    setFile(nextFile);
    window.setTimeout(() => analyzeImageRef.current?.(nextFile), 0);
  }, []);

  const onDrop = (event) => {
    event.preventDefault();
    event.currentTarget.classList.remove('dropzone--active');
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const analyzeImage = async (imageFile) => {
    if (!imageFile) return;
    const analysisId = analysisIdRef.current + 1;
    analysisIdRef.current = analysisId;
    setFile(imageFile);
    setIsAnalyzing(true);
    setErrorKey('');
    setResult(null);
    const activeCopy = copyRef.current;

    const formData = new FormData();
    formData.append('file', imageFile);
    try {
      const response = await fetch(apiUrl('/api/predict'), { method: 'POST', body: formData });
      const payload = await response.json().catch(() => ({}));
      if (analysisId !== analysisIdRef.current) return;
      if (!response.ok) {
        const message = statusMessageForResponse({ status: response.status, detail: payload.detail }, activeCopy);
        setErrorKey(statusKeyFromMessage(activeCopy, message));
        setLiveStatus(message);
        speak(message, { force: true });
        if (response.status === 503 || response.status >= 500) setApiOnline(false);
        return;
      }
      setResult(payload);
      setApiOnline(true);
      const speech = buildSpeech(payload, langRef.current, copyRef.current);
      speak(speech, { className: payload.accepted ? payload.class_name : null, accepted: !!payload.accepted, auto: true });
    } catch {
      if (analysisId !== analysisIdRef.current) return;
      const message = activeCopy.errors.network;
      setErrorKey('network');
      setLiveStatus(message);
      speak(message, { force: true });
      setApiOnline(false);
    } finally {
      if (analysisId === analysisIdRef.current) setIsAnalyzing(false);
    }
  };
  const predict = () => {
    if (!file) {
      const message = copy.errors.noFile;
      setErrorKey('noFile');
      setLiveStatus(message);
      speak(message, { force: true });
      return;
    }
    analyzeImage(file);
  };
  analyzeImageRef.current = analyzeImage;

  const capturePhoto = async () => {
    setAutoScanning(false);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const activeCopy = copyRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraErrorKey('cameraNotReady');
      setLiveStatus(activeCopy.errors.cameraNotReady);
      speak(activeCopy.errors.cameraNotReady, { force: true });
      return;
    }
    if (!drawViewfinderCrop(video, canvas, canvas.getContext('2d', { alpha: false }), null)) {
      setCameraErrorKey('cropFailed');
      setLiveStatus(activeCopy.errors.cropFailed);
      speak(activeCopy.errors.cropFailed, { force: true });
      return;
    }
    const imageBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!imageBlob) {
      setCameraErrorKey('captureFailed');
      setLiveStatus(activeCopy.errors.captureFailed);
      speak(activeCopy.errors.captureFailed, { force: true });
      return;
    }
    setCameraErrorKey('');
    const capturedFile = new File([imageBlob], `voicecash-${Date.now()}.jpg`, { type: 'image/jpeg' });
    await analyzeImage(capturedFile);
  };

  const readAloud = () => {
    if (speaking) {
      stopSpeech();
      setLiveStatus(copy.speech.stopped);
      return;
    }
    const spokenText = result
      ? buildSpeech(result, lang, copy)
      : copy.speech.welcome;
    setLiveStatus(spokenText);
    speak(spokenText, {
      className: result?.accepted ? result.class_name : null,
      accepted: !!result?.accepted,
      force: true,
    });
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      setVoiceEnabled(false);
      stopSpeech();
      setLiveStatus(copy.speech.stopped);
    } else {
      setVoiceEnabled(true);
      const spokenText = result ? buildSpeech(result, lang, copy) : copy.speech.welcome;
      setLiveStatus(spokenText);
      speak(spokenText, {
        className: result?.accepted ? result.class_name : null,
        accepted: !!result?.accepted,
        force: true,
      });
    }
  };

  const scrollTo = (id) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navItems = [
    { id: 'overview', label: copy.nav.overview, icon: Layers3 },
    { id: 'analyzer', label: copy.nav.analyzer, icon: Camera },
    { id: 'training', label: copy.nav.training, icon: BarChart3 },
  ];

  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const BackArrow = lang === 'ar' ? ChevronLeft : ChevronRight;

  const bestValAcc = (metrics.best_val_acc ?? 0.9976) * 100;
  const testAcc = (metrics.test_acc ?? 1.0) * 100;
  const epochsCount = metrics.history?.val_acc?.length ?? 15;
  const bestEpoch = metrics.best_epoch ?? 14;
  const classNames = metrics.class_names || FALLBACK_METRICS.class_names;
  const uniqueDenominations = useMemo(() => {
    const set = new Set(classNames.map((name) => String(name).replace(/\s*\(new\)/i, '')));
    return [...set].sort((a, b) => Number(a) - Number(b));
  }, [classNames]);

  const percentSign = copy.result.confidenceUnit;
  const stats = [
    {
      icon: Activity,
      tone: 'green',
      kicker: copy.stats.bestVal.kicker,
      value: `${formatNumber(bestValAcc, lang)}${percentSign}`,
      caption: copy.stats.bestVal.caption,
    },
    {
      icon: BadgeCheck,
      tone: 'sand',
      kicker: copy.stats.testAcc.kicker,
      value: `${formatNumber(testAcc, lang)}${percentSign}`,
      caption: copy.stats.testAcc.caption,
    },
    {
      icon: Clock3,
      tone: 'lavender',
      kicker: copy.stats.bestEpoch.kicker,
      value: formatDigits(bestEpoch, lang),
      caption: copy.stats.bestEpoch.caption,
    },
    {
      icon: Coins,
      tone: 'blue',
      kicker: copy.stats.denominations.kicker,
      value: formatDigits(uniqueDenominations.length, lang),
      caption: copy.stats.denominations.caption,
    },
  ];

  return (
    <div className="app-shell">
      <a className="skip-link" href="#analyzer">{copy.meta.skip}</a>
      <div className="sr-only" role="status" aria-live="assertive" aria-atomic="true">{liveStatus}</div>

      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'sidebar-backdrop--visible' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar--open' : ''}`} aria-label={copy.nav.section}>
        <div className="brand-lockup">
          <div className="brand-symbol"><Coins size={22} strokeWidth={1.8} /></div>
          <div>
            <div className="brand-name" dir="ltr">VoiceCash</div>
            <div className="brand-caption">{copy.brand.caption}</div>
          </div>
          <button
            className="sidebar-close icon-button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={copy.topbar.closeMenu}
          >
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-section-label">{copy.nav.section}</div>
        <nav className="nav-list">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-link ${activeNav === id ? 'nav-link--active' : ''}`}
              onClick={() => scrollTo(id)}
              aria-current={activeNav === id ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {activeNav === id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="sidebar-note-icon"><Sparkles size={17} /></div>
          <p>{copy.brand.note}</p>
          <span>{copy.brand.version}</span>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className={`status-dot ${apiOnline ? 'status-dot--online' : ''}`} />
            {apiOnline ? copy.topbar.onlineStatus : copy.topbar.offlineStatus}
          </div>
          <div className="sidebar-copyright">{copy.brand.designed}</div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="topbar-right">
            <button
              className="mobile-menu-button icon-button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? copy.topbar.closeMenu : copy.topbar.openMenu}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="breadcrumb">
              <span>{copy.topbar.workspace}</span>
              <BackArrow size={15} aria-hidden="true" />
              <strong>{copy.topbar.dashboard}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <div
              className={`connection-pill ${apiOnline ? 'connection-pill--online' : ''}`}
              role="status"
              aria-label={apiOnline ? copy.topbar.modelReadyAria : copy.topbar.modelOfflineAria}
              title={apiOnline ? copy.topbar.modelReadyAria : copy.topbar.modelOfflineAria}
            >
              <span className="status-dot" />
              <span className="connection-label">{apiOnline ? copy.topbar.modelReady : copy.topbar.modelOffline}</span>
            </div>
            <button
              className={`icon-button control-button ${voiceEnabled ? 'control-button--active' : ''}`}
              onClick={toggleVoice}
              aria-label={voiceEnabled ? copy.topbar.voiceOnAria : copy.topbar.voiceOffAria}
              title={voiceEnabled ? copy.topbar.voiceOn : copy.topbar.voiceOff}
            >
              {voiceEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
            </button>
            <button
              className="lang-button"
              onClick={() => setLang((current) => (current === 'ar' ? 'en' : 'ar'))}
              aria-label={copy.topbar.switchLang}
              title={copy.topbar.switchLang}
            >
              <Languages size={16} aria-hidden="true" />
              <span dir="ltr">{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
            <button
              className="icon-button control-button"
              onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? copy.topbar.toLight : copy.topbar.toDark}
              title={theme === 'dark' ? copy.topbar.lightMode : copy.topbar.darkMode}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>
        </header>

        <div className="page-wrap">
          <section className="hero-card" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-dot" /> {copy.hero.eyebrow}</div>
              <h1 id="hero-title">{copy.hero.titleOne}<br /><span>{copy.hero.titleTwo}</span></h1>
              <p>{copy.hero.description}</p>
              <button className="hero-button" onClick={() => scrollTo('analyzer')}>
                <span className="hero-button-icon"><Camera size={18} strokeWidth={2} aria-hidden="true" /></span>
                <span className="hero-button-label">{copy.hero.cta}</span>
                <span className="hero-button-arrow"><Arrow size={17} aria-hidden="true" /></span>
              </button>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="hero-orbit hero-orbit--one" />
              <div className="hero-orbit hero-orbit--two" />
              <div className="hero-glow" />
              <div className="hero-currency-card">
                <span className="currency-emblem">{copy.hero.cardEmblem}</span>
                <div className="currency-lines"><i /><i /><i /></div>
                <span className="currency-amount">{formatDigits(200, lang)}</span>
                <span className="currency-currency">{copy.hero.cardCurrency}</span>
              </div>
              <div className="hero-float hero-float--top"><Sparkles size={15} /><span>{copy.hero.floatOne}</span></div>
              <div className="hero-float hero-float--bottom"><span className="float-check"><Check size={12} /></span><span>{copy.hero.floatTwo}</span></div>
            </div>
            <div className="hero-footnote"><ShieldCheck size={14} /> {copy.hero.footnote}</div>
          </section>

          <section className="stats-grid" aria-label={copy.stats.label}>
            {stats.map(({ icon: Icon, tone, kicker, value, caption }, index) => (
              <article className="stat-card reveal" style={{ '--delay': `${index * 70}ms` }} key={kicker}>
                <div className="stat-top">
                  <span className={`stat-icon stat-icon--${tone}`}><Icon size={18} /></span>
                  <span className="stat-kicker">{kicker}</span>
                </div>
                <div className="stat-value">{value}</div>
                <div className="stat-caption">{caption}</div>
              </article>
            ))}
          </section>

          <section className="how-section reveal" aria-labelledby="how-title">
            <div className="section-heading">
              <div>
                <div className="section-eyebrow">{copy.how.eyebrow}</div>
                <h2 id="how-title">{copy.how.title}</h2>
                <p>{copy.how.subtitle}</p>
              </div>
            </div>
            <div className="how-grid">
              {copy.how.steps.map((step, index) => (
                <article className="how-card" key={step.title} style={{ '--delay': `${index * 90}ms` }}>
                  <div className="how-step-num">{formatDigits(index + 1, lang)}</div>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="section-heading analyzer-heading reveal" id="analyzer" aria-labelledby="analyzer-title">
            <div>
              <div className="section-eyebrow">{copy.analyzer.eyebrow}</div>
              <h2 id="analyzer-title">{copy.analyzer.title}</h2>
              <p>{copy.analyzer.subtitle}</p>
            </div>
            <div className="private-label"><ShieldCheck size={15} aria-hidden="true" /> {copy.analyzer.privacy}</div>
          </section>

          <section className="analyzer-grid" aria-label={copy.analyzer.title}>
            <article className="panel upload-panel reveal">
              <div className="panel-title-row">
                <div>
                  <h3>{copy.camera.title}</h3>
                  <p>{copy.camera.subtitle}</p>
                </div>
                <div className="panel-step" dir="ltr">{copy.camera.step}</div>
              </div>

              <section className="camera-live-panel" aria-label={copy.camera.title}>
                {cameraOn ? (
                  <>
                    <div className="live-video-shell">
                      <video ref={videoRef} autoPlay muted playsInline aria-label={copy.camera.videoAria} />
                      <div className={`camera-viewfinder ${autoScanning ? 'camera-viewfinder--scanning' : ''}`} aria-hidden="true">
                        {autoScanning && <span className="scan-beam" />}
                        <span className="corner corner--tl" /><span className="corner corner--tr" />
                        <span className="corner corner--bl" /><span className="corner corner--br" />
                      </div>
                      <div className="camera-live-badge">
                        <span className={`status-dot ${apiOnline ? 'status-dot--online' : ''}`} />
                        {autoScanning
                          ? (apiOnline ? copy.camera.liveScanning : copy.camera.livePreparing)
                          : copy.camera.liveIdle}
                      </div>
                      <button
                        type="button"
                        className="camera-flip-button"
                        onClick={() => startCamera(facingMode === 'environment' ? 'user' : 'environment')}
                        aria-label={copy.camera.flipAria}
                        title={copy.camera.flip}
                      >
                        <RefreshCw size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="camera-guidance"><Camera size={17} aria-hidden="true" /><span>{copy.camera.guidance}</span></p>
                    {scanHintKey && <Notice tone="warning" icon={CircleHelp}>{copy.errors[scanHintKey]}</Notice>}
                    <div className="live-camera-actions">
                      <button
                        className="capture-button"
                        onClick={capturePhoto}
                        disabled={isAnalyzing}
                        aria-label={copy.camera.captureAria}
                      >
                        {isAnalyzing
                          ? <><LoaderCircle size={20} className="spin" aria-hidden="true" /> {copy.camera.capturing}</>
                          : <><Camera size={20} aria-hidden="true" /> {autoScanning ? copy.camera.captureAuto : copy.camera.capture}</>}
                      </button>
                      <button className="stop-camera-button" onClick={closeCamera} aria-label={copy.camera.stopAria}>
                        {copy.camera.stop}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="camera-idle">
                    <div className="camera-idle-icon"><Camera size={26} aria-hidden="true" /></div>
                    <strong>{copy.camera.idleTitle}</strong>
                    <span>{copy.camera.idleText}</span>
                    <button className="camera-start-button" onClick={() => startCamera(facingMode)}>
                      <Camera size={19} aria-hidden="true" /> {copy.camera.start}
                    </button>
                    <small>{copy.camera.idleNote}</small>
                  </div>
                )}
                {cameraErrorKey && <Notice tone="error" icon={CircleAlert}>{copy.errors[cameraErrorKey]}</Notice>}
              </section>
              <canvas ref={canvasRef} className="capture-canvas" aria-hidden="true" />

              <div className="fallback-divider"><span>{copy.camera.divider}</span></div>
              <div className="panel-title-row saved-image-title">
                <div><h3>{copy.camera.savedTitle}</h3><p>{copy.camera.savedSubtitle}</p></div>
              </div>
              <div
                className={`dropzone ${file ? 'dropzone--has-file' : ''}`}
                onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add('dropzone--active'); }}
                onDragLeave={(event) => event.currentTarget.classList.remove('dropzone--active')}
                onDrop={onDrop}
                onClick={() => !file && uploadRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => { if (!file && ['Enter', ' '].includes(event.key)) { event.preventDefault(); uploadRef.current?.click(); } }}
                aria-label={copy.camera.dropAria}
              >
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label={copy.camera.fileAria}
                  hidden
                  onChange={(event) => { acceptFile(event.target.files?.[0]); event.target.value = ''; }}
                />
                <input
                  ref={phoneCameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  aria-label={copy.camera.captureInputAria}
                  hidden
                  onChange={(event) => { acceptFile(event.target.files?.[0]); event.target.value = ''; }}
                />
                {preview ? (
                  <>
                    <img src={preview} alt={copy.camera.fileAria} className="image-preview" />
                    <div className="preview-overlay">
                      <span><FileImage size={15} />{file?.name}</span>
                      <button
                        type="button"
                        className="remove-image"
                        onClick={(event) => { event.stopPropagation(); setFile(null); setResult(null); setErrorKey(''); }}
                        aria-label={copy.camera.removeImage}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="dropzone-empty">
                    <div className="upload-art">
                      <span className="upload-art-back"><FileImage size={23} /></span>
                      <span className="upload-art-front"><ImagePlus size={20} /></span>
                    </div>
                    <strong>{copy.camera.dropTitle}</strong>
                    <span className="dropzone-subtitle">{copy.camera.dropSubtitle}</span>
                    <span className="file-format">{copy.camera.formats} <i /> {copy.camera.sizeLimit}</span>
                    <button type="button" className="outline-button" onClick={(event) => { event.stopPropagation(); uploadRef.current?.click(); }}>
                      <Upload size={15} /> {copy.camera.chooseImage}
                    </button>
                  </div>
                )}
              </div>
              {errorKey && <Notice tone="error" icon={CircleAlert}>{copy.errors[errorKey]}</Notice>}
              <div className="upload-footer">
                <button className="camera-button" onClick={() => phoneCameraRef.current?.click()}>
                  <Camera size={16} aria-hidden="true" /> {copy.camera.phoneCamera}
                </button>
                <button className="primary-button analyze-button" onClick={predict} disabled={isAnalyzing || !file}>
                  {isAnalyzing
                    ? <><LoaderCircle size={17} className="spin" aria-hidden="true" /> {copy.camera.analyzing}</>
                    : <>{copy.camera.analyze} <Arrow size={16} aria-hidden="true" /></>}
                </button>
              </div>
              <div className="upload-hint"><CircleHelp size={15} aria-hidden="true" /><span>{copy.camera.hint}</span></div>
            </article>

            <article className={`panel result-panel ${result ? (result.accepted ? 'result-panel--ready' : 'result-panel--uncertain') : ''} reveal`} style={{ '--delay': '90ms' }} aria-live="polite" aria-label={copy.result.ariaLabel}>
              <div className="panel-title-row">
                <div>
                  <h3>{copy.result.title}</h3>
                  <p>{result ? (result.accepted ? copy.result.readySubtitle : copy.result.uncertainSubtitle) : copy.result.waitingSubtitle}</p>
                </div>
                <div className="result-status">
                  <span className={`status-dot ${result?.accepted ? 'status-dot--online' : ''}`} />
                  {result ? (result.accepted ? copy.result.statusReady : copy.result.statusUncertain) : copy.result.statusWaiting}
                </div>
              </div>

              {result ? (
                result.accepted ? (
                  <div className="result-content result-enter" key={`${result.class_name}-${result.confidence}`}>
                    <div className="result-confidence">
                      <span>{copy.result.confidence}</span>
                      <strong>{formatDigits(Math.round(result.confidence * 100), lang)}<i>{copy.result.confidenceUnit}</i></strong>
                      <div className="confidence-track">
                        <span style={{ width: `${Math.max(0, Math.min(100, result.confidence * 100))}%` }} />
                      </div>
                    </div>
                    <div className="result-note-visual">
                      <div className="result-seal"><Coins size={30} strokeWidth={1.55} /></div>
                      <div className="result-denomination">
                        <span>{copy.result.denominationLabel}</span>
                        <strong>{currencyTitle(result.class_name, lang)}</strong>
                        <small><BadgeCheck size={14} /> {copy.result.modelBadge}</small>
                      </div>
                    </div>
                    <div className="result-details">
                      <div><span>{copy.result.inferenceTime}</span><strong>{formatDigits(Math.round(Number(result.inference_ms || 0)), lang)} {copy.result.milliseconds}</strong></div>
                      <div><span>{copy.result.alternativesCount}</span><strong>{formatDigits(result.top_predictions?.length || 0, lang)} {copy.result.categories}</strong></div>
                    </div>
                    {result.top_predictions?.length > 1 && (
                      <div className="alternatives">
                        <span className="alternatives-label">{copy.result.alternatives}</span>
                        {result.top_predictions.slice(0, 3).map((item) => (
                          <div className="alternative-row" key={item.class_name}>
                            <span>{currencyTitle(item.class_name, lang)}</span>
                            <div className="alternative-track"><i style={{ width: `${Math.max(0, Math.min(100, item.confidence * 100))}%` }} /></div>
                            <b>{formatDigits(Math.round(item.confidence * 100), lang)}{copy.result.confidenceUnit}</b>
                          </div>
                        ))}
                      </div>
                    )}
                    <button className="read-result-button" onClick={readAloud} aria-label={copy.result.listenAria}>
                      {speaking ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
                      {copy.result.listenAgain}
                    </button>
                  </div>
                ) : (
                  <div className="uncertain-result result-enter" role="status">
                    <div className="uncertain-result-icon"><CircleHelp size={26} aria-hidden="true" /></div>
                    <strong>{copy.result.uncertainTitle}</strong>
                    <span>{copy.result.uncertainText}</span>
                    <p>{copy.result.uncertainTip}</p>
                  </div>
                )
              ) : (
                <div className="empty-result">
                  <div className="empty-result-art">
                    <span className="empty-ring empty-ring--one" />
                    <span className="empty-ring empty-ring--two" />
                    <div className="empty-result-center"><ScanLine size={29} strokeWidth={1.4} /></div>
                    <span className="empty-spark empty-spark--one">✦</span>
                    <span className="empty-spark empty-spark--two">✧</span>
                  </div>
                  <strong>{copy.result.emptyTitle}</strong>
                  <span>{copy.result.emptyText}</span>
                  <div className="empty-result-footer">
                    <span><Check size={13} /> {copy.result.emptyFootOne}</span>
                    <i />
                    <span><Check size={13} /> {copy.result.emptyFootTwo}</span>
                  </div>
                </div>
              )}
            </article>
          </section>

          <section className="training-section" id="training">
            <div className="section-heading training-heading reveal">
              <div>
                <div className="section-eyebrow">{copy.training.eyebrow}</div>
                <h2>{copy.training.title}</h2>
                <p>{copy.training.subtitle}</p>
              </div>
              <div className="training-model-badge">
                <span className="model-dot" /> Custom CNN
                <span className="badge-divider" /> {formatDigits(classNames.length, lang)} {copy.training.classesSuffix}
              </div>
            </div>
            <div className="training-grid">
              <PerformanceChart
                history={metrics.history}
                bestEpoch={bestEpoch}
                lang={lang}
                copy={copy}
              />
              <article className="panel class-panel reveal" style={{ '--delay': '90ms' }}>
                <div className="class-panel-heading">
                  <div><h3>{copy.training.denominationsTitle}</h3><p>{copy.training.denominationsSubtitle}</p></div>
                  <span className="class-count">{formatDigits(uniqueDenominations.length, lang)}</span>
                </div>
                <div className="denomination-grid">
                  {DENOMINATIONS.map((amount) => (
                    <div className="denomination-chip" key={amount}>
                      <span>{amountText(amount, lang)}</span>
                      <i>{copy.training.standardIssue}</i>
                    </div>
                  ))}
                </div>
                <div className="new-issue-row">
                  <span className="new-issue-badge"><Sparkles size={13} /> {copy.training.newIssue}</span>
                  {[...NEW_ISSUE_DENOMINATIONS].map((name) => (
                    <span className="new-issue-chip" key={name}>{currencyTitle(name, lang)}</span>
                  ))}
                </div>
                <div className="class-panel-foot"><ShieldCheck size={14} /><span>{copy.training.denomFoot}</span></div>
              </article>
            </div>
            <div className="metric-disclaimer reveal"><CircleAlert size={15} /><span>{copy.training.disclaimer}</span></div>
          </section>

          <footer className="page-footer">
            <div className="footer-brand">
              <span className="brand-symbol brand-symbol--small"><Coins size={15} aria-hidden="true" /></span>
              <strong dir="ltr">VoiceCash</strong>
              <span>{copy.footer.tagline}</span>
            </div>
            <span className="footer-right">{copy.footer.disclaimer}</span>
          </footer>
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label={copy.nav.quick}>
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-item ${activeNav === id ? 'mobile-nav-item--active' : ''}`}
            onClick={() => scrollTo(id)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function statusKeyFromMessage(copy, message) {
  for (const [key, value] of Object.entries(copy.errors)) {
    if (value === message) return key;
  }
  return 'serverError';
}

export default App;