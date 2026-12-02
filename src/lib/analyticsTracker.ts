import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc
} from 'firebase/firestore';
import { db } from './firebase';

export interface AnalyticsSearchEntry {
  term: string;
  section: string;
  timestamp: string;
}

export interface AnalyticsExamAttemptEntry {
  courseId: string;
  courseTitle: string;
  scorePercentage: number;
  passed: boolean;
  distinction: boolean;
  timestamp: string;
}

export interface VisitorAnalyticsSession {
  id: string;
  visitorId: string;
  uid: string;
  userName: string;
  userEmail: string;
  isGuest: boolean;
  isPaidUser: boolean;
  isReturningVisitor: boolean;
  countryCode: string;
  countryName: string;
  city: string;
  region: string;
  timezone: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  osName: string;
  browserName: string;
  screenResolution: string;
  referrerSource: string;
  referrerRaw: string;
  landingSection: string;
  currentSection: string;
  activeTool: string;
  pagesVisited: string[];
  toolsOpened: string[];
  coursesViewed: string[];
  searches: AnalyticsSearchEntry[];
  examAttempts: AnalyticsExamAttemptEntry[];
  pageViewsCount: number;
  upgradeClicksCount: number;
  whatsappClicksCount: number;
  certificateVerificationsCount: number;
  durationSeconds: number;
  startedAt: string;
  lastActiveAt: string;
  dateKey: string;
}

const VISITOR_ID_STORAGE_KEY = 'fsp_analytics_visitor_id_v1';
const SESSION_ID_STORAGE_KEY = 'fsp_analytics_session_id_v1';
const VISIT_COUNT_STORAGE_KEY = 'fsp_analytics_visit_count_v1';
const GEO_DETAIL_STORAGE_KEY = 'fsp_analytics_geo_detail_v1';

function detectDeviceEnvironment(): {
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  osName: string;
  browserName: string;
  screenResolution: string;
  timezone: string;
} {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'Desktop',
      osName: 'Unknown OS',
      browserName: 'Browser',
      screenResolution: '1920x1080',
      timezone: 'UTC'
    };
  }

  const ua = navigator.userAgent || '';
  let deviceType: 'Mobile' | 'Tablet' | 'Desktop' = 'Desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua) || (navigator.maxTouchPoints > 1 && window.innerWidth >= 768 && window.innerWidth <= 1180)) {
    deviceType = 'Tablet';
  } else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua) || window.innerWidth < 768) {
    deviceType = 'Mobile';
  }

  let osName = 'Other OS';
  if (/Windows NT/i.test(ua)) osName = 'Windows';
  else if (/Android/i.test(ua)) osName = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) osName = 'iOS / iPadOS';
  else if (/Mac OS X|Macintosh/i.test(ua)) osName = 'macOS';
  else if (/Linux/i.test(ua)) osName = 'Linux';

  let browserName = 'Web Browser';
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(ua)) browserName = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserName = 'Google Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserName = 'Apple Safari';
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox';

  const screenResolution = `${window.screen?.width || window.innerWidth || 0}x${window.screen?.height || window.innerHeight || 0}`;
  let timezone = 'UTC';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {}

  return {
    deviceType,
    osName,
    browserName,
    screenResolution,
    timezone
  };
}

function detectReferrerSource(): { source: string; raw: string } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { source: 'Direct / Bookmark', raw: 'direct' };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || params.get('source') || params.get('ref') || '').toLowerCase();
    if (utmSource.includes('whatsapp') || utmSource === 'wa') return { source: 'WhatsApp Share', raw: utmSource };
    if (utmSource.includes('linkedin')) return { source: 'LinkedIn', raw: utmSource };
    if (utmSource.includes('facebook') || utmSource === 'fb') return { source: 'Facebook', raw: utmSource };
    if (utmSource.includes('google')) return { source: 'Google Search', raw: utmSource };
  } catch {}

  const ref = (document.referrer || '').trim();
  if (!ref) {
    return { source: 'Direct / App Launch', raw: 'direct' };
  }

  const lower = ref.toLowerCase();
  if (lower.includes('whatsapp') || lower.includes('wa.me')) return { source: 'WhatsApp Share', raw: ref.slice(0, 140) };
  if (lower.includes('linkedin.com') || lower.includes('lnkd.in')) return { source: 'LinkedIn', raw: ref.slice(0, 140) };
  if (lower.includes('google.')) return { source: 'Google Search', raw: ref.slice(0, 140) };
  if (lower.includes('bing.com')) return { source: 'Bing Search', raw: ref.slice(0, 140) };
  if (lower.includes('facebook.com') || lower.includes('fb.com') || lower.includes('m.facebook')) return { source: 'Facebook', raw: ref.slice(0, 140) };
  if (lower.includes('instagram.com')) return { source: 'Instagram', raw: ref.slice(0, 140) };
  if (lower.includes('t.co') || lower.includes('twitter.com') || lower.includes('x.com')) return { source: 'X / Twitter', raw: ref.slice(0, 140) };
  if (lower.includes('youtube.com')) return { source: 'YouTube', raw: ref.slice(0, 140) };

  try {
    const refUrl = new URL(ref);
    if (refUrl.hostname === window.location.hostname) {
      return { source: 'Direct / Internal Navigation', raw: 'internal' };
    }
    return { source: refUrl.hostname.replace(/^www\./, ''), raw: ref.slice(0, 140) };
  } catch {
    return { source: 'External Referral', raw: ref.slice(0, 140) };
  }
}

interface GeoDetailInfo {
  countryCode: string;
  countryName: string;
  city: string;
  region: string;
}

async function resolveVisitorGeoDetail(fallbackCountryCode = 'PK', fallbackCountryName = 'Pakistan'): Promise<GeoDetailInfo> {
  if (typeof window === 'undefined') {
    return {
      countryCode: fallbackCountryCode,
      countryName: fallbackCountryName,
      city: 'Karachi',
      region: 'Sindh'
    };
  }

  try {
    const cachedRaw = localStorage.getItem(GEO_DETAIL_STORAGE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as GeoDetailInfo & { ts?: number };
      if (parsed?.countryCode && parsed?.city && parsed.ts && Date.now() - parsed.ts < 12 * 60 * 60 * 1000) {
        return {
          countryCode: parsed.countryCode,
          countryName: parsed.countryName || fallbackCountryName,
          city: parsed.city,
          region: parsed.region || ''
        };
      }
    }
  } catch {}

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        country_code?: string;
        country?: string;
        city?: string;
        region?: string;
      };
      if (data?.success !== false && data?.country_code) {
        const info: GeoDetailInfo = {
          countryCode: data.country_code.toUpperCase().slice(0, 8),
          countryName: (data.country || fallbackCountryName).slice(0, 80),
          city: (data.city || 'Unknown City').slice(0, 80),
          region: (data.region || '').slice(0, 80)
        };
        try {
          localStorage.setItem(
            GEO_DETAIL_STORAGE_KEY,
            JSON.stringify({ ...info, ts: Date.now() })
          );
        } catch {}
        return info;
      }
    }
  } catch {}

  // Timezone city fallback
  let cityGuess = 'Unknown City';
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('/')) {
      cityGuess = tz.split('/').pop()?.replace(/_/g, ' ') || 'Unknown City';
    }
  } catch {}

  return {
    countryCode: (fallbackCountryCode || 'PK').slice(0, 8),
    countryName: (fallbackCountryName || 'Pakistan').slice(0, 80),
    city: cityGuess.slice(0, 80),
    region: ''
  };
}

// Module-level active session state
let currentSession: VisitorAnalyticsSession | null = null;
let flushTimeoutId: number | null = null;
let isAdminSkipTracking = false;
let lastSearchTermLogged = '';

function getOrInitSessionIdentifiers(): {
  visitorId: string;
  sessionId: string;
  isReturningVisitor: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      visitorId: 'visitor_srv',
      sessionId: 'sess_srv',
      isReturningVisitor: false
    };
  }

  let visitorId = '';
  let isReturningVisitor = false;
  try {
    const existingVisitor = localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    const rawCount = Number(localStorage.getItem(VISIT_COUNT_STORAGE_KEY) || '0');
    if (existingVisitor && /^[a-zA-Z0-9_-]{4,80}$/.test(existingVisitor)) {
      visitorId = existingVisitor;
      isReturningVisitor = rawCount >= 1;
    } else {
      visitorId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(VISITOR_ID_STORAGE_KEY, visitorId);
    }
  } catch {
    visitorId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  let sessionId = '';
  try {
    const existingSession = sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existingSession && /^[a-zA-Z0-9_-]{4,80}$/.test(existingSession)) {
      sessionId = existingSession;
    } else {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SESSION_ID_STORAGE_KEY, sessionId);
      const prevCount = Number(localStorage.getItem(VISIT_COUNT_STORAGE_KEY) || '0');
      localStorage.setItem(VISIT_COUNT_STORAGE_KEY, String(prevCount + 1));
      if (prevCount >= 1) isReturningVisitor = true;
    }
  } catch {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  return { visitorId, sessionId, isReturningVisitor };
}

function sanitizeSessionForFirestore(s: VisitorAnalyticsSession): VisitorAnalyticsSession {
  return {
    id: s.id.slice(0, 100),
    visitorId: s.visitorId.slice(0, 100),
    uid: (s.uid || 'guest').slice(0, 120),
    userName: (s.userName || 'Guest Visitor').slice(0, 120),
    userEmail: (s.userEmail || '').slice(0, 160),
    isGuest: Boolean(s.isGuest),
    isPaidUser: Boolean(s.isPaidUser),
    isReturningVisitor: Boolean(s.isReturningVisitor),
    countryCode: (s.countryCode || 'PK').slice(0, 10),
    countryName: (s.countryName || 'Pakistan').slice(0, 80),
    city: (s.city || 'Unknown').slice(0, 80),
    region: (s.region || '').slice(0, 80),
    timezone: (s.timezone || 'UTC').slice(0, 80),
    deviceType: s.deviceType,
    osName: (s.osName || 'Other OS').slice(0, 60),
    browserName: (s.browserName || 'Browser').slice(0, 60),
    screenResolution: (s.screenResolution || '').slice(0, 40),
    referrerSource: (s.referrerSource || 'Direct').slice(0, 80),
    referrerRaw: (s.referrerRaw || '').slice(0, 160),
    landingSection: (s.landingSection || 'home').slice(0, 60),
    currentSection: (s.currentSection || 'home').slice(0, 60),
    activeTool: (s.activeTool || '').slice(0, 80),
    pagesVisited: (s.pagesVisited || []).slice(-30).map((p) => String(p).slice(0, 80)),
    toolsOpened: (s.toolsOpened || []).slice(-30).map((t) => String(t).slice(0, 80)),
    coursesViewed: (s.coursesViewed || []).slice(-30).map((c) => String(c).slice(0, 120)),
    searches: (s.searches || []).slice(-25).map((item) => ({
      term: String(item.term || '').slice(0, 120),
      section: String(item.section || 'portal').slice(0, 60),
      timestamp: String(item.timestamp || new Date().toISOString()).slice(0, 40)
    })),
    examAttempts: (s.examAttempts || []).slice(-20).map((ex) => ({
      courseId: String(ex.courseId || '').slice(0, 80),
      courseTitle: String(ex.courseTitle || '').slice(0, 140),
      scorePercentage: Math.min(100, Math.max(0, Math.round(Number(ex.scorePercentage) || 0))),
      passed: Boolean(ex.passed),
      distinction: Boolean(ex.distinction),
      timestamp: String(ex.timestamp || new Date().toISOString()).slice(0, 40)
    })),
    pageViewsCount: Math.max(1, Math.round(Number(s.pageViewsCount) || 1)),
    upgradeClicksCount: Math.max(0, Math.round(Number(s.upgradeClicksCount) || 0)),
    whatsappClicksCount: Math.max(0, Math.round(Number(s.whatsappClicksCount) || 0)),
    certificateVerificationsCount: Math.max(0, Math.round(Number(s.certificateVerificationsCount) || 0)),
    durationSeconds: Math.max(0, Math.round(Number(s.durationSeconds) || 0)),
    startedAt: String(s.startedAt || new Date().toISOString()).slice(0, 40),
    lastActiveAt: new Date().toISOString().slice(0, 40),
    dateKey: String(s.dateKey || new Date().toISOString().slice(0, 10)).slice(0, 16)
  };
}

async function flushAnalyticsSessionImmediate(): Promise<void> {
  if (!currentSession || isAdminSkipTracking) return;
  const payload = sanitizeSessionForFirestore(currentSession);
  currentSession = payload;
  try {
    await setDoc(doc(db, 'analyticsSessions', payload.id), payload, { merge: true });
  } catch {
    // Silent fallback so analytics never interrupts user experience
  }
}

export function scheduleAnalyticsFlush(delayMs = 1500): void {
  if (typeof window === 'undefined' || isAdminSkipTracking || !currentSession) return;
  if (flushTimeoutId !== null) {
    window.clearTimeout(flushTimeoutId);
  }
  flushTimeoutId = window.setTimeout(() => {
    flushTimeoutId = null;
    void flushAnalyticsSessionImmediate();
  }, delayMs);
}

export async function initializeAnalyticsSession(params: {
  uid?: string;
  userName?: string;
  userEmail?: string;
  isPaidUser?: boolean;
  isAdmin?: boolean;
  countryCode?: string;
  countryName?: string;
  initialSection?: string;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  if (params.isAdmin || params.userEmail?.toLowerCase() === 'mindmademedia9@gmail.com') {
    isAdminSkipTracking = true;
    return;
  }
  isAdminSkipTracking = false;

  const { visitorId, sessionId, isReturningVisitor } = getOrInitSessionIdentifiers();
  const env = detectDeviceEnvironment();
  const ref = detectReferrerSource();
  const nowIso = new Date().toISOString();
  const sec = params.initialSection || 'home';

  if (!currentSession) {
    currentSession = {
      id: sessionId,
      visitorId,
      uid: params.uid || `guest_${visitorId}`,
      userName: params.userName || 'Guest Visitor',
      userEmail: params.userEmail || '',
      isGuest: !params.uid,
      isPaidUser: Boolean(params.isPaidUser),
      isReturningVisitor,
      countryCode: params.countryCode || 'PK',
      countryName: params.countryName || 'Pakistan',
      city: 'Detecting...',
      region: '',
      timezone: env.timezone,
      deviceType: env.deviceType,
      osName: env.osName,
      browserName: env.browserName,
      screenResolution: env.screenResolution,
      referrerSource: ref.source,
      referrerRaw: ref.raw,
      landingSection: sec,
      currentSection: sec,
      activeTool: '',
      pagesVisited: [sec],
      toolsOpened: [],
      coursesViewed: [],
      searches: [],
      examAttempts: [],
      pageViewsCount: 1,
      upgradeClicksCount: 0,
      whatsappClicksCount: 0,
      certificateVerificationsCount: 0,
      durationSeconds: 0,
      startedAt: nowIso,
      lastActiveAt: nowIso,
      dateKey: nowIso.slice(0, 10)
    };
  } else {
    if (params.uid) {
      currentSession.uid = params.uid;
      currentSession.isGuest = false;
    }
    if (params.userName) currentSession.userName = params.userName;
    if (params.userEmail) currentSession.userEmail = params.userEmail;
    if (typeof params.isPaidUser === 'boolean') {
      currentSession.isPaidUser = params.isPaidUser;
    }
  }

  scheduleAnalyticsFlush(800);

  // Resolve city & region asynchronously via IP lookup
  const geoInfo = await resolveVisitorGeoDetail(
    params.countryCode || currentSession.countryCode,
    params.countryName || currentSession.countryName
  );
  if (currentSession) {
    currentSession.countryCode = geoInfo.countryCode;
    currentSession.countryName = geoInfo.countryName;
    currentSession.city = geoInfo.city;
    currentSession.region = geoInfo.region;
    scheduleAnalyticsFlush(1000);
  }
}

export function trackAnalyticsPageView(sectionName: string, activeTool?: string): void {
  if (!currentSession || isAdminSkipTracking) return;
  const cleanSec = (sectionName || 'home').trim();
  if (currentSession.currentSection !== cleanSec) {
    currentSession.currentSection = cleanSec;
    currentSession.pageViewsCount += 1;
    if (!currentSession.pagesVisited.includes(cleanSec)) {
      currentSession.pagesVisited.push(cleanSec);
    }
  }
  if (activeTool && activeTool !== 'overview') {
    currentSession.activeTool = activeTool;
    if (!currentSession.toolsOpened.includes(activeTool)) {
      currentSession.toolsOpened.push(activeTool);
    }
  }
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(1200);
}

export function trackAnalyticsToolOpen(toolName: string): void {
  if (!currentSession || isAdminSkipTracking || !toolName || toolName === 'overview') return;
  const cleanTool = toolName.trim();
  currentSession.activeTool = cleanTool;
  if (!currentSession.toolsOpened.includes(cleanTool)) {
    currentSession.toolsOpened.push(cleanTool);
  }
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(1200);
}

export function trackAnalyticsCourseView(courseTitle: string): void {
  if (!currentSession || isAdminSkipTracking || !courseTitle.trim()) return;
  const cleanTitle = courseTitle.trim().slice(0, 120);
  if (!currentSession.coursesViewed.includes(cleanTitle)) {
    currentSession.coursesViewed.push(cleanTitle);
  }
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(1500);
}

export function trackAnalyticsSearchQuery(term: string, section = 'portal'): void {
  if (!currentSession || isAdminSkipTracking) return;
  const clean = (term || '').trim();
  if (clean.length < 2) return;
  const dedupeKey = `${section}:${clean.toLowerCase()}`;
  if (dedupeKey === lastSearchTermLogged) return;
  lastSearchTermLogged = dedupeKey;

  // Replace if latest search is a prefix of the new search
  const lastIdx = currentSession.searches.length - 1;
  if (
    lastIdx >= 0 &&
    currentSession.searches[lastIdx].section === section &&
    clean.toLowerCase().startsWith(currentSession.searches[lastIdx].term.toLowerCase())
  ) {
    currentSession.searches[lastIdx] = {
      term: clean.slice(0, 120),
      section: section.slice(0, 60),
      timestamp: new Date().toISOString()
    };
  } else {
    currentSession.searches.push({
      term: clean.slice(0, 120),
      section: section.slice(0, 60),
      timestamp: new Date().toISOString()
    });
  }
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(2000);
}

export function trackAnalyticsExamAttempt(params: {
  courseId: string;
  courseTitle: string;
  scorePercentage: number;
  passed: boolean;
  distinction: boolean;
}): void {
  if (!currentSession || isAdminSkipTracking) return;
  currentSession.examAttempts.push({
    courseId: (params.courseId || 'course').slice(0, 80),
    courseTitle: (params.courseTitle || 'Certification Exam').slice(0, 140),
    scorePercentage: Math.min(100, Math.max(0, Math.round(params.scorePercentage))),
    passed: Boolean(params.passed),
    distinction: Boolean(params.distinction),
    timestamp: new Date().toISOString()
  });
  currentSession.lastActiveAt = new Date().toISOString();
  void flushAnalyticsSessionImmediate();
}

export function trackAnalyticsConversionAction(
  actionType: 'upgrade_click' | 'whatsapp_click' | 'certificate_verify'
): void {
  if (!currentSession || isAdminSkipTracking) return;
  if (actionType === 'upgrade_click') {
    currentSession.upgradeClicksCount += 1;
  } else if (actionType === 'whatsapp_click') {
    currentSession.whatsappClicksCount += 1;
  } else if (actionType === 'certificate_verify') {
    currentSession.certificateVerificationsCount += 1;
  }
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(1000);
}

export function tickAnalyticsSessionDuration(addSeconds: number): void {
  if (!currentSession || isAdminSkipTracking || addSeconds <= 0) return;
  currentSession.durationSeconds += Math.round(addSeconds);
  currentSession.lastActiveAt = new Date().toISOString();
  scheduleAnalyticsFlush(500);
}

export function subscribeToAnalyticsSessions(
  onUpdate: (sessions: VisitorAnalyticsSession[]) => void
): () => void {
  const q = query(collection(db, 'analyticsSessions'), limit(400));
  const unsubscribe = onSnapshot(
    q,
    (snap) => {
      const list: VisitorAnalyticsSession[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as VisitorAnalyticsSession;
        if (d && d.id) {
          list.push(d);
        }
      });
      list.sort((a, b) => (b.lastActiveAt || '').localeCompare(a.lastActiveAt || ''));
      onUpdate(list);
    },
    async () => {
      try {
        const snap = await getDocs(q);
        const list: VisitorAnalyticsSession[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as VisitorAnalyticsSession;
          if (d && d.id) list.push(d);
        });
        list.sort((a, b) => (b.lastActiveAt || '').localeCompare(a.lastActiveAt || ''));
        onUpdate(list);
      } catch {}
    }
  );
  return unsubscribe;
}
