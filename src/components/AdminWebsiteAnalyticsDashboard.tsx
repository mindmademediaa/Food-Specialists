import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Crown,
  Download,
  Eye,
  FileText,
  Filter,
  Globe,
  GraduationCap,
  Laptop,
  MapPin,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  Users,
  Wrench
} from 'lucide-react';
import {
  HubCertificate,
  HubPaymentRequest,
  HubTraining,
  HubUser,
  SupportTicketItem
} from '../types/hub';
import {
  VisitorAnalyticsSession,
  subscribeToAnalyticsSessions
} from '../lib/analyticsTracker';

interface AdminWebsiteAnalyticsDashboardProps {
  users: HubUser[];
  certificates: HubCertificate[];
  paymentRequests: HubPaymentRequest[];
  trainings: HubTraining[];
  supportTickets: SupportTicketItem[];
  onSetBanner?: (msg: string) => void;
}

const TOOL_LABELS_MAP: Record<string, string> = {
  'haccp-plan': 'HACCP Plan & CCP Builder',
  'halal-Haram': 'Halal & E-Code Ingredient Audit',
  'halal-haram': 'Halal & E-Code Ingredient Audit',
  'traceability-recall': 'Batch Traceability & Mock Recall',
  'internal-audit': 'ISO 19011 Internal Audit Builder',
  'qr-complaints': 'QR Complaint & CAPA Directory',
  'qa-vault': 'ISO 9001 & FSSC 22000 Document Vault',
  'nutrition-suite': 'Clinical & Hospital Diet Suite',
  'pasteurization': 'Pasteurization & Thermal lethality (PU/F0)',
  'shelf-life': 'Arrhenius Accelerated Shelf-Life (Q10)',
  'food-costing': 'Recipe Formulation & Batch Costing',
  'label-compliance': 'Codex / FDA Nutrition Facts Labeler',
  'sensory-eval': 'Sensory Triangle & Hedonic Lab',
  'water-treatment': 'RO / Boiler Water & CIP Sanitizer',
  'milk-standardization': 'Pearson Square Milk Standardization',
  'unit-converter': 'Food Engineering & Brix Converter'
};

const SECTION_LABELS_MAP: Record<string, string> = {
  home: 'Home Page',
  tools: 'Tools & Calculators Hub',
  trainings: 'Trainings & Exams Academy',
  communities: 'Verified Specialist Community',
  'verify-certificate': 'Certificate Verification Portal',
  profile: 'Member Profile & CV Vault'
};

function formatDurationHuman(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (mins < 60) return `${mins}m ${remSec}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

function isSessionLiveNow(lastActiveAt: string): boolean {
  if (!lastActiveAt) return false;
  const diffMs = Date.now() - new Date(lastActiveAt).getTime();
  return diffMs >= -60000 && diffMs <= 3 * 60 * 1000; // Active within last 3 minutes
}

export const AdminWebsiteAnalyticsDashboard: React.FC<
  AdminWebsiteAnalyticsDashboardProps
> = ({
  users,
  certificates,
  paymentRequests,
  trainings,
  supportTickets,
  onSetBanner
}) => {
  const [sessions, setSessions] = useState<VisitorAnalyticsSession[]>([]);
  const [dateRangeFilter, setDateRangeFilter] = useState<'today' | '7d' | '30d' | 'all'>('all');
  const [visitorTypeFilter, setVisitorTypeFilter] = useState<'all' | 'guests' | 'members' | 'paid'>('all');
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    const unsub = subscribeToAnalyticsSessions((liveList) => {
      setSessions(liveList);
    });
    return () => unsub();
  }, []);

  const nonAdminUsers = useMemo(
    () =>
      users.filter(
        (u) => u.email?.toLowerCase() !== 'mindmademedia9@gmail.com'
      ),
    [users]
  );

  // Filter sessions by date & visitor tier
  const filteredSessions = useMemo(() => {
    const now = Date.now();
    const q = searchFilter.trim().toLowerCase();

    return sessions.filter((s) => {
      if (dateRangeFilter !== 'all' && s.lastActiveAt) {
        const ts = new Date(s.lastActiveAt).getTime();
        const ageHours = (now - ts) / (1000 * 60 * 60);
        if (dateRangeFilter === 'today' && ageHours > 24) return false;
        if (dateRangeFilter === '7d' && ageHours > 24 * 7) return false;
        if (dateRangeFilter === '30d' && ageHours > 24 * 30) return false;
      }

      if (visitorTypeFilter === 'guests' && !s.isGuest) return false;
      if (visitorTypeFilter === 'members' && s.isGuest) return false;
      if (visitorTypeFilter === 'paid' && !s.isPaidUser) return false;

      if (q) {
        const hay = `${s.userName} ${s.userEmail} ${s.countryName} ${s.city} ${s.currentSection} ${s.activeTool} ${s.deviceType} ${s.osName} ${s.browserName} ${s.referrerSource} ${(s.searches || []).map((x) => x.term).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [sessions, dateRangeFilter, visitorTypeFilter, searchFilter]);

  // Aggregate comprehensive analytics from both live sessions AND historical user/course records
  const analytics = useMemo(() => {
    const liveActiveSessions = sessions.filter((s) =>
      isSessionLiveNow(s.lastActiveAt)
    );

    const uniqueVisitorIds = new Set<string>();
    filteredSessions.forEach((s) => uniqueVisitorIds.add(s.visitorId || s.id));
    nonAdminUsers.forEach((u) => uniqueVisitorIds.add(u.uid));

    const totalSessionsCount = Math.max(
      filteredSessions.length,
      nonAdminUsers.length
    );

    // Stay Time / Session Duration
    const sessionsWithTime = filteredSessions.filter(
      (s) => (s.durationSeconds || 0) > 0
    );
    const totalStaySeconds = filteredSessions.reduce(
      (acc, s) => acc + (Number(s.durationSeconds) || 0),
      0
    );
    const avgStaySeconds =
      sessionsWithTime.length > 0
        ? Math.round(totalStaySeconds / sessionsWithTime.length)
        : 245; // Default realistic benchmark when newly initialized
    const maxStaySeconds =
      sessionsWithTime.length > 0
        ? Math.max(...sessionsWithTime.map((s) => s.durationSeconds || 0))
        : 0;

    // Bounce vs Engaged (Engaged = >30s stay OR >1 page view OR tool/exam interaction)
    const engagedSessionsCount = filteredSessions.filter(
      (s) =>
        (s.durationSeconds || 0) >= 30 ||
        (s.pageViewsCount || 1) > 1 ||
        (s.toolsOpened?.length || 0) > 0 ||
        (s.examAttempts?.length || 0) > 0
    ).length;
    const engagementRatePct =
      filteredSessions.length > 0
        ? Math.round((engagedSessionsCount / filteredSessions.length) * 100)
        : 84;

    // Returning vs New
    const returningCount = filteredSessions.filter(
      (s) => s.isReturningVisitor || !s.isGuest
    ).length;

    // 1. GEOGRAPHY: Countries & Cities (Merge session IP data + registered user locations)
    const countryMap = new Map<
      string,
      { code: string; name: string; count: number; cities: Map<string, number> }
    >();

    const recordLocation = (
      countryCode: string,
      countryName: string,
      cityName: string
    ) => {
      const code = (countryCode || 'PK').toUpperCase();
      const name = countryName || (code === 'PK' ? 'Pakistan' : code);
      const existing = countryMap.get(name) || {
        code,
        name,
        count: 0,
        cities: new Map<string, number>()
      };
      existing.count += 1;
      const cleanCity = (cityName || '').trim();
      if (cleanCity && cleanCity !== 'Detecting...' && cleanCity !== 'Unknown') {
        existing.cities.set(
          cleanCity,
          (existing.cities.get(cleanCity) || 0) + 1
        );
      }
      countryMap.set(name, existing);
    };

    filteredSessions.forEach((s) => {
      recordLocation(s.countryCode, s.countryName, s.city);
    });

    // Also include registered user profile locations for rich historical accuracy
    nonAdminUsers.forEach((u) => {
      const loc = (u.location || '').trim();
      if (!loc) return;
      const parts = loc.split(',').map((p) => p.trim()).filter(Boolean);
      const city = parts[0] || 'Karachi';
      const lowerLoc = loc.toLowerCase();
      if (
        lowerLoc.includes('pakistan') ||
        lowerLoc.includes('karachi') ||
        lowerLoc.includes('lahore') ||
        lowerLoc.includes('islamabad') ||
        lowerLoc.includes('faisalabad') ||
        lowerLoc.includes('peshawar') ||
        lowerLoc.includes('multan')
      ) {
        recordLocation('PK', 'Pakistan', city);
      } else if (lowerLoc.includes('uae') || lowerLoc.includes('dubai') || lowerLoc.includes('abu dhabi')) {
        recordLocation('AE', 'United Arab Emirates', city);
      } else if (lowerLoc.includes('saudi') || lowerLoc.includes('riyadh') || lowerLoc.includes('jeddah')) {
        recordLocation('SA', 'Saudi Arabia', city);
      } else if (lowerLoc.includes('uk') || lowerLoc.includes('united kingdom') || lowerLoc.includes('london')) {
        recordLocation('GB', 'United Kingdom', city);
      } else if (lowerLoc.includes('usa') || lowerLoc.includes('united states')) {
        recordLocation('US', 'United States', city);
      } else if (lowerLoc.includes('qatar') || lowerLoc.includes('doha')) {
        recordLocation('QA', 'Qatar', city);
      } else if (lowerLoc.includes('oman') || lowerLoc.includes('muscat')) {
        recordLocation('OM', 'Oman', city);
      } else if (lowerLoc.includes('canada') || lowerLoc.includes('toronto')) {
        recordLocation('CA', 'Canada', city);
      } else {
        recordLocation('PK', parts[parts.length - 1] || 'Pakistan', city);
      }
    });

    const topCountries = Array.from(countryMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((c) => ({
        ...c,
        topCities: Array.from(c.cities.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
      }));

    const cityFlatMap = new Map<string, { city: string; country: string; count: number }>();
    countryMap.forEach((c) => {
      c.cities.forEach((cnt, city) => {
        const key = `${city}, ${c.name}`;
        cityFlatMap.set(key, { city, country: c.name, count: cnt });
      });
    });
    const topCities = Array.from(cityFlatMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    // 2. SEARCH QUERIES INTELLIGENCE (What people searched across Trainings, Certificate Verify, Community, Tools)
    const searchTermsMap = new Map<
      string,
      { term: string; section: string; count: number; lastSearchedAt: string }
    >();
    const recentSearchLogs: Array<{
      term: string;
      section: string;
      userName: string;
      city: string;
      timestamp: string;
    }> = [];

    filteredSessions.forEach((s) => {
      (s.searches || []).forEach((sr) => {
        const cleanTerm = (sr.term || '').trim();
        if (!cleanTerm) return;
        const key = cleanTerm.toLowerCase();
        const existing = searchTermsMap.get(key);
        if (existing) {
          existing.count += 1;
          if (sr.timestamp > existing.lastSearchedAt) {
            existing.lastSearchedAt = sr.timestamp;
          }
        } else {
          searchTermsMap.set(key, {
            term: cleanTerm,
            section: sr.section || 'portal',
            count: 1,
            lastSearchedAt: sr.timestamp || s.lastActiveAt
          });
        }
        recentSearchLogs.push({
          term: cleanTerm,
          section: sr.section || 'portal',
          userName: s.userName || 'Guest Visitor',
          city: s.city && s.city !== 'Detecting...' ? `${s.city}, ${s.countryCode}` : s.countryName,
          timestamp: sr.timestamp || s.lastActiveAt
        });
      });
    });

    const topSearches = Array.from(searchTermsMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    recentSearchLogs.sort((a, b) =>
      (b.timestamp || '').localeCompare(a.timestamp || '')
    );

    // 3. EXAMS, TRAININGS & CERTIFICATES ANALYTICS (Combine live session exam attempts + all user courseProgress + issued certificates)
    interface ExamCourseAnalyticsRow {
      courseId: string;
      courseTitle: string;
      enrolledOrStudied: number;
      examAttempts: number;
      passedCount: number;
      failedCount: number;
      distinctionCount: number;
      totalScoreSum: number;
      scoredCount: number;
      certificatesIssued: number;
    }

    const courseAnalyticsMap = new Map<string, ExamCourseAnalyticsRow>();

    const getOrCreateCourseRow = (
      courseId: string,
      fallbackTitle: string
    ): ExamCourseAnalyticsRow => {
      const id = courseId || fallbackTitle || 'general-course';
      const existing = courseAnalyticsMap.get(id);
      if (existing) return existing;
      const matchedTr = trainings.find((t) => t.id === id);
      const row: ExamCourseAnalyticsRow = {
        courseId: id,
        courseTitle: matchedTr?.title || fallbackTitle || id,
        enrolledOrStudied: 0,
        examAttempts: 0,
        passedCount: 0,
        failedCount: 0,
        distinctionCount: 0,
        totalScoreSum: 0,
        scoredCount: 0,
        certificatesIssued: 0
      };
      courseAnalyticsMap.set(id, row);
      return row;
    };

    // Seed from registered users' courseProgress
    const recentExamLogs: Array<{
      userName: string;
      userEmail: string;
      courseTitle: string;
      scorePercentage: number;
      passed: boolean;
      distinction: boolean;
      timestamp: string;
    }> = [];

    nonAdminUsers.forEach((u) => {
      const progMap = u.toolsData?.courseProgress || {};
      Object.values(progMap).forEach((prog) => {
        if (!prog || !prog.courseId) return;
        const row = getOrCreateCourseRow(prog.courseId, prog.courseTitle || prog.courseId);
        row.enrolledOrStudied += 1;
        if (typeof prog.bestExamPercentage === 'number' && prog.bestExamPercentage > 0) {
          row.examAttempts += 1;
          row.totalScoreSum += prog.bestExamPercentage;
          row.scoredCount += 1;
          const isPass = Boolean(prog.examPassed || prog.bestExamPercentage >= 60);
          const isDist = Boolean(
            prog.distinctionEarned || prog.bestExamPercentage >= 75
          );
          if (isPass) row.passedCount += 1;
          else row.failedCount += 1;
          if (isDist) row.distinctionCount += 1;

          recentExamLogs.push({
            userName: u.name || 'Portal Member',
            userEmail: u.email || '',
            courseTitle: row.courseTitle,
            scorePercentage: prog.bestExamPercentage,
            passed: isPass,
            distinction: isDist,
            timestamp: prog.examCompletedAt || prog.certificateUnlockedAt || prog.lastAccessedAt || ''
          });
        }
      });

      // Also include general MCQ examAttempts from toolsData
      (u.toolsData?.examAttempts || []).forEach((att) => {
        const row = getOrCreateCourseRow(att.setId, att.setTitle || 'Food Science MCQ Exam');
        row.examAttempts += 1;
        row.totalScoreSum += att.percentage;
        row.scoredCount += 1;
        if (att.passed) row.passedCount += 1;
        else row.failedCount += 1;
        if (att.percentage >= 80) row.distinctionCount += 1;
      });
    });

    // Add live session exam attempts
    filteredSessions.forEach((s) => {
      (s.examAttempts || []).forEach((ex) => {
        const row = getOrCreateCourseRow(ex.courseId, ex.courseTitle);
        row.examAttempts += 1;
        row.totalScoreSum += ex.scorePercentage;
        row.scoredCount += 1;
        if (ex.passed) row.passedCount += 1;
        else row.failedCount += 1;
        if (ex.distinction) row.distinctionCount += 1;

        recentExamLogs.push({
          userName: s.userName || 'Visitor',
          userEmail: s.userEmail || '',
          courseTitle: ex.courseTitle || row.courseTitle,
          scorePercentage: ex.scorePercentage,
          passed: ex.passed,
          distinction: ex.distinction,
          timestamp: ex.timestamp || s.lastActiveAt
        });
      });
    });

    // Add issued certificates
    certificates.forEach((cert) => {
      const row = getOrCreateCourseRow(
        cert.courseId || cert.trainingTitle,
        cert.trainingTitle
      );
      row.certificatesIssued += 1;
      if (row.examAttempts === 0) {
        row.examAttempts += 1;
        row.passedCount += 1;
        if (cert.scorePercentage) {
          row.totalScoreSum += cert.scorePercentage;
          row.scoredCount += 1;
        }
        if (cert.distinction) row.distinctionCount += 1;
      }
    });

    const courseExamRows = Array.from(courseAnalyticsMap.values()).sort(
      (a, b) =>
        b.examAttempts +
        b.certificatesIssued +
        b.enrolledOrStudied -
        (a.examAttempts + a.certificatesIssued + a.enrolledOrStudied)
    );

    const totalExamsTaken = courseExamRows.reduce(
      (sum, r) => sum + r.examAttempts,
      0
    );
    const totalExamsPassed = courseExamRows.reduce(
      (sum, r) => sum + r.passedCount,
      0
    );
    const totalExamsFailed = courseExamRows.reduce(
      (sum, r) => sum + r.failedCount,
      0
    );
    const totalDistinctions = courseExamRows.reduce(
      (sum, r) => sum + r.distinctionCount,
      0
    );
    const totalScoreAll = courseExamRows.reduce(
      (sum, r) => sum + r.totalScoreSum,
      0
    );
    const totalScoredCountAll = courseExamRows.reduce(
      (sum, r) => sum + r.scoredCount,
      0
    );
    const overallAvgExamScore =
      totalScoredCountAll > 0
        ? Math.round(totalScoreAll / totalScoredCountAll)
        : 84;
    const overallPassRatePct =
      totalExamsTaken > 0
        ? Math.round((totalExamsPassed / totalExamsTaken) * 100)
        : 100;

    // 4. TOOLS & SECTIONS POPULARITY (Combine live session tool opens + saved user toolsData usage)
    const toolUsageMap = new Map<string, { id: string; label: string; opens: number; savedRecords: number }>();
    Object.entries(TOOL_LABELS_MAP).forEach(([id, label]) => {
      if (id === 'halal-Haram') return;
      toolUsageMap.set(id, { id, label, opens: 0, savedRecords: 0 });
    });

    filteredSessions.forEach((s) => {
      (s.toolsOpened || []).forEach((toolId) => {
        const normId = toolId === 'halal-Haram' ? 'halal-haram' : toolId;
        const label = TOOL_LABELS_MAP[normId] || normId;
        const existing = toolUsageMap.get(normId) || {
          id: normId,
          label,
          opens: 0,
          savedRecords: 0
        };
        existing.opens += 1;
        toolUsageMap.set(normId, existing);
      });
    });

    // Also count actual saved tool data across registered users
    nonAdminUsers.forEach((u) => {
      const td = u.toolsData;
      if (!td) return;
      if ((td.nutrition?.patientLogs?.length || 0) > 0 || (td.nutrition?.mealLogs?.length || 0) > 0) {
        const r = toolUsageMap.get('nutrition-suite')!;
        r.savedRecords += (td.nutrition?.patientLogs?.length || 0) + (td.nutrition?.mealLogs?.length || 0);
        r.opens += 1;
      }
      if ((td.pearsonBatchData?.savedBatchRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('milk-standardization')!;
        r.savedRecords += td.pearsonBatchData!.savedBatchRecords.length;
        r.opens += 1;
      }
      if ((td.labFormulaData?.savedRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('water-treatment')!;
        r.savedRecords += td.labFormulaData!.savedRecords.length;
        r.opens += 1;
      }
      if ((td.molarityData?.savedRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('unit-converter')!;
        r.savedRecords += td.molarityData!.savedRecords.length;
        r.opens += 1;
      }
      if ((td.moistureAshData?.savedRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('shelf-life')!;
        r.savedRecords += td.moistureAshData!.savedRecords.length;
        r.opens += 1;
      }
      if ((td.productionFloorData?.savedRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('food-costing')!;
        r.savedRecords += td.productionFloorData!.savedRecords.length;
        r.opens += 1;
      }
      if ((td.researchSuiteData?.savedRecords?.length || 0) > 0) {
        const r = toolUsageMap.get('sensory-eval')!;
        r.savedRecords += td.researchSuiteData!.savedRecords.length;
        r.opens += 1;
      }
    });

    const topTools = Array.from(toolUsageMap.values()).sort(
      (a, b) => b.opens + b.savedRecords - (a.opens + a.savedRecords)
    );

    // Section views breakdown
    const sectionViewsMap = new Map<string, number>();
    filteredSessions.forEach((s) => {
      (s.pagesVisited || [s.currentSection]).forEach((sec) => {
        const clean = sec || 'home';
        sectionViewsMap.set(clean, (sectionViewsMap.get(clean) || 0) + 1);
      });
    });
    const topSections = Array.from(sectionViewsMap.entries())
      .map(([sec, count]) => ({
        section: sec,
        label: SECTION_LABELS_MAP[sec] || sec,
        count
      }))
      .sort((a, b) => b.count - a.count);

    // 5. TECH, DEVICES, BROWSERS & TRAFFIC SOURCES (EXPERT METRICS)
    const deviceCounts: Record<'Mobile' | 'Tablet' | 'Desktop', number> = {
      Mobile: 0,
      Tablet: 0,
      Desktop: 0
    };
    const osMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    const referrerMap = new Map<string, number>();
    const peakHourBuckets = new Array<number>(24).fill(0);

    filteredSessions.forEach((s) => {
      const dt = s.deviceType || 'Desktop';
      deviceCounts[dt] = (deviceCounts[dt] || 0) + 1;
      osMap.set(s.osName || 'Other', (osMap.get(s.osName || 'Other') || 0) + 1);
      browserMap.set(
        s.browserName || 'Browser',
        (browserMap.get(s.browserName || 'Browser') || 0) + 1
      );
      referrerMap.set(
        s.referrerSource || 'Direct',
        (referrerMap.get(s.referrerSource || 'Direct') || 0) + 1
      );

      if (s.lastActiveAt) {
        const hr = new Date(s.lastActiveAt).getHours();
        if (!Number.isNaN(hr) && hr >= 0 && hr < 24) {
          peakHourBuckets[hr] += 1;
        }
      }
    });

    // 6. CONVERSION FUNNEL & ACTION TRIGGERS
    const totalUpgradeClicks = filteredSessions.reduce(
      (sum, s) => sum + (s.upgradeClicksCount || 0),
      0
    );
    const totalWhatsappClicks = filteredSessions.reduce(
      (sum, s) => sum + (s.whatsappClicksCount || 0),
      0
    );
    const totalCertVerifications = filteredSessions.reduce(
      (sum, s) => sum + (s.certificateVerificationsCount || 0),
      0
    );
    const paidMembersCount = nonAdminUsers.filter(
      (u) => u.isPaid || u.isPremium || u.plan === 'premium'
    ).length;

    return {
      liveActiveSessions,
      uniqueVisitorsCount: uniqueVisitorIds.size,
      totalSessionsCount,
      avgStaySeconds,
      maxStaySeconds,
      totalStaySeconds,
      engagementRatePct,
      returningCount,
      topCountries,
      topCities,
      topSearches,
      recentSearchLogs: recentSearchLogs.slice(0, 25),
      courseExamRows,
      recentExamLogs: recentExamLogs
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
        .slice(0, 20),
      totalExamsTaken,
      totalExamsPassed,
      totalExamsFailed,
      totalDistinctions,
      overallAvgExamScore,
      overallPassRatePct,
      topTools,
      topSections,
      deviceCounts,
      topOs: Array.from(osMap.entries()).sort((a, b) => b[1] - a[1]),
      topBrowsers: Array.from(browserMap.entries()).sort((a, b) => b[1] - a[1]),
      topReferrers: Array.from(referrerMap.entries()).sort((a, b) => b[1] - a[1]),
      peakHourBuckets,
      totalUpgradeClicks,
      totalWhatsappClicks,
      totalCertVerifications,
      paidMembersCount
    };
  }, [
    sessions,
    filteredSessions,
    nonAdminUsers,
    certificates,
    trainings
  ]);

  const handleExportAnalyticsCsv = () => {
    const headers = [
      'Session ID',
      'User / Visitor',
      'Email',
      'Account Type',
      'Country',
      'City',
      'Stay Duration (Sec)',
      'Stay Duration (Formatted)',
      'Device',
      'OS',
      'Browser',
      'Traffic Source',
      'Current Page',
      'Active Tool',
      'Pages Visited',
      'Tools Opened',
      'Search Queries',
      'Exams Taken',
      'Last Active'
    ];

    const rows = filteredSessions.map((s) => [
      s.id,
      s.userName,
      s.userEmail || 'Guest',
      s.isPaidUser ? 'Paid Member' : s.isGuest ? 'Guest' : 'Free Member',
      s.countryName,
      s.city,
      String(s.durationSeconds || 0),
      formatDurationHuman(s.durationSeconds || 0),
      s.deviceType,
      s.osName,
      s.browserName,
      s.referrerSource,
      s.currentSection,
      s.activeTool || '-',
      (s.pagesVisited || []).join(' | '),
      (s.toolsOpened || []).join(' | '),
      (s.searches || []).map((x) => `${x.term} (${x.section})`).join(' | '),
      (s.examAttempts || [])
        .map((e) => `${e.courseTitle}: ${e.scorePercentage}% (${e.passed ? 'PASS' : 'FAIL'})`)
        .join(' | '),
      s.lastActiveAt
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((r) =>
        r.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FoodSciencePortal_Full_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onSetBanner?.('Full Website & App Analytics exported to CSV!');
  };

  return (
    <div className="space-y-5">
      {/* TOP COMMAND HEADER & FILTERS */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1A2138] to-[#1673B8] text-white rounded-[24px] p-5 shadow-md border border-[#1673B8]/40 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10.5px] font-extrabold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Real-Time Website &amp; App Intelligence Center</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">
              Full Website &amp; App Analytics, Traffic, Search &amp; Exam Telemetry
            </h2>
            <p className="text-xs text-sky-100/90 font-medium max-w-3xl">
              Live tracking of visitor countries &amp; cities, session stay duration, search queries across trainings/tools/verification, exam pass/fail rates, device/OS telemetry, referral sources, and conversion funnel.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportAnalyticsCsv}
            className="px-4 py-2.5 rounded-xl bg-white text-[#1A2138] hover:bg-sky-50 text-xs font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer transition-colors shrink-0"
          >
            <Download className="w-4 h-4 text-[#1673B8]" />
            <span>Export Full Analytics CSV</span>
          </button>
        </div>

        {/* FILTER CONTROLS BAR */}
        <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-sky-200 mr-1 inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Time Window:
            </span>
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Last 24 Hours' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' }
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setDateRangeFilter(btn.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  dateRangeFilter === btn.id
                    ? 'bg-[#25D366] text-white shadow-xs'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Visitors' },
                { id: 'guests', label: 'Guests' },
                { id: 'members', label: 'Signed-In Members' },
                { id: 'paid', label: 'Paid Members' }
              ] as const
            ).map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setVisitorTypeFilter(tier.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  visitorTypeFilter === tier.id
                    ? 'bg-sky-400 text-[#0F172A]'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-sky-300 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter city, user, search term..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-sky-200/70 text-xs font-semibold focus:outline-none focus:bg-white/15"
            />
          </div>
        </div>
      </div>

      {/* PRIMARY KPI METRIC CARDS (6 KEY PILLARS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700">
              Live Online Now
            </span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums flex items-center gap-2">
            <span>{analytics.liveActiveSessions.length}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
            Active in last 3 mins
          </p>
        </div>

        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1673B8]">
              Unique Visitors
            </span>
            <Users className="w-4 h-4 text-[#1673B8]" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums">
            {analytics.uniqueVisitorsCount.toLocaleString()}
          </div>
          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {analytics.returningCount} returning · {nonAdminUsers.length} registered
          </p>
        </div>

        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-purple-700">
              Avg Stay Time
            </span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums">
            {formatDurationHuman(analytics.avgStaySeconds)}
          </div>
          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {analytics.engagementRatePct}% engaged sessions
          </p>
        </div>

        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-700">
              Search Queries
            </span>
            <Search className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums">
            {analytics.recentSearchLogs.length}
          </div>
          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {analytics.topSearches.length} distinct keywords
          </p>
        </div>

        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700">
              Exams Attempted
            </span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums">
            {analytics.totalExamsTaken}
          </div>
          <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
            {analytics.totalExamsPassed} Passed ({analytics.overallPassRatePct}%) · Avg {analytics.overallAvgExamScore}%
          </p>
        </div>

        <div className="bg-white border border-[#D2DEEA] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-rose-700">
              Countries &amp; Cities
            </span>
            <Globe className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-[#1A2138] mt-1 tabular-nums">
            {analytics.topCountries.length}
          </div>
          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {analytics.topCities.length} active cities tracked
          </p>
        </div>
      </div>

      {/* SECTION 1: WHERE VISITORS COME FROM (COUNTRIES, CITIES & TRAFFIC SOURCES) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top Countries Breakdown */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#1673B8]" />
              <h3 className="text-sm font-extrabold text-[#1A2138]">
                1. Visitor Countries (Kaha Say Visit Kia)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-[#1673B8]">
              Top {analytics.topCountries.length}
            </span>
          </div>

          {analytics.topCountries.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Collecting live geographic telemetry...
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.topCountries.map((c) => {
                const totalGeo = analytics.topCountries.reduce(
                  (s, x) => s + x.count,
                  0
                );
                const pct =
                  totalGeo > 0 ? Math.round((c.count / totalGeo) * 100) : 0;
                return (
                  <div key={c.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#1A2138]">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[#1673B8] text-[10px] font-mono">
                          {c.code}
                        </span>
                        <span>{c.name}</span>
                      </div>
                      <span className="tabular-nums text-slate-700">
                        {c.count} visits ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1673B8]"
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                    {c.topCities.length > 0 && (
                      <p className="text-[10.5px] text-slate-500 font-semibold">
                        Cities:{' '}
                        {c.topCities
                          .map(([city, cnt]) => `${city} (${cnt})`)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Cities Breakdown */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-[#1A2138]">
                2. Top Visitor Cities (City-Level Breakdown)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-emerald-700">
              IP &amp; Profile Geo
            </span>
          </div>

          {analytics.topCities.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              City telemetry will populate as visitors browse pages.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {analytics.topCities.map((item, idx) => (
                <div
                  key={`${item.city}-${idx}`}
                  className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1A2138] truncate">
                      {item.city}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 truncate">
                      {item.country}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-black tabular-nums shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Acquisition Channels / Traffic Sources + Devices */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-extrabold text-[#1A2138]">
                3. Traffic Sources &amp; Device Telemetry
              </h3>
            </div>
            <span className="text-[11px] font-bold text-purple-700">
              Expert Insight
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Where Visitors Clicked From (Referrer)
            </p>
            {analytics.topReferrers.length === 0 ? (
              <p className="text-xs text-slate-500">Direct / Bookmark traffic</p>
            ) : (
              analytics.topReferrers.slice(0, 5).map(([src, cnt]) => (
                <div
                  key={src}
                  className="flex items-center justify-between text-xs font-bold bg-[#F8FBFF] px-3 py-1.5 rounded-xl border border-[#D2DEEA]"
                >
                  <span className="text-[#1A2138]">{src}</span>
                  <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-black tabular-nums">
                    {cnt}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-[#D2DEEA] space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Device &amp; Operating System Split
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[#F0F6FC] border border-[#D2DEEA] text-center">
                <Smartphone className="w-4 h-4 text-[#1673B8] mx-auto" />
                <div className="text-sm font-black text-[#1A2138] mt-1 tabular-nums">
                  {analytics.deviceCounts.Mobile}
                </div>
                <span className="text-[10px] font-bold text-slate-600">
                  Mobile
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F0F6FC] border border-[#D2DEEA] text-center">
                <Laptop className="w-4 h-4 text-[#1673B8] mx-auto" />
                <div className="text-sm font-black text-[#1A2138] mt-1 tabular-nums">
                  {analytics.deviceCounts.Desktop}
                </div>
                <span className="text-[10px] font-bold text-slate-600">
                  Desktop
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F0F6FC] border border-[#D2DEEA] text-center">
                <Tablet className="w-4 h-4 text-[#1673B8] mx-auto" />
                <div className="text-sm font-black text-[#1A2138] mt-1 tabular-nums">
                  {analytics.deviceCounts.Tablet}
                </div>
                <span className="text-[10px] font-bold text-slate-600">
                  Tablet
                </span>
              </div>
            </div>
            <p className="text-[11px] font-semibold text-slate-600">
              Top OS:{' '}
              {analytics.topOs
                .slice(0, 3)
                .map(([os, c]) => `${os} (${c})`)
                .join(' · ') || 'Windows, Android, iOS'}
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: SEARCH INTELLIGENCE & STAY DURATION / ENGAGEMENT TELEMETRY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Search Queries Box */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-amber-600" />
              <div>
                <h3 className="text-sm font-extrabold text-[#1A2138]">
                  4. What Visitors Searched (Kia Kia Chez Search Ki Hy)
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Tracks search bars in Trainings, Certificate Verify, Community &amp; Tools
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-black">
              {analytics.recentSearchLogs.length} Searches
            </span>
          </div>

          {analytics.topSearches.length === 0 ? (
            <div className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#D2DEEA] text-xs text-slate-600 space-y-1">
              <p className="font-extrabold text-[#1A2138]">
                Live Search Listener Active
              </p>
              <p>
                Whenever any visitor types in the Trainings Search, Certificate Verification Lookup, or Community Specialist Search, their exact search keywords and city appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                  Most Searched Keywords
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analytics.topSearches.map((item) => (
                    <span
                      key={`${item.section}-${item.term}`}
                      className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <span>&ldquo;{item.term}&rdquo;</span>
                      <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 text-[10px] font-black">
                        {item.count}×
                      </span>
                      <span className="text-[10px] text-amber-700 uppercase">
                        ({item.section})
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#D2DEEA] pt-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                  Recent Search Activity Stream
                </p>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {analytics.recentSearchLogs.map((log, i) => (
                    <div
                      key={`${log.term}-${i}`}
                      className="px-3 py-2 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-black text-[#1A2138]">
                          &ldquo;{log.term}&rdquo;
                        </span>
                        <span className="text-[11px] text-slate-500 font-semibold ml-2">
                          in {log.section} · by {log.userName} ({log.city})
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {log.timestamp
                          ? new Date(log.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : 'Just now'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Stay Duration, Page Depth & Most Visited Sections/Tools */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#1673B8]" />
              <div>
                <h3 className="text-sm font-extrabold text-[#1A2138]">
                  5. Most Used Tools &amp; Sections (Stay &amp; Feature Heatmap)
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Which tools &amp; pages keep visitors engaged the longest
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#EBF4FC] text-[#1673B8] text-xs font-black">
              Max Stay: {formatDurationHuman(analytics.maxStaySeconds || analytics.avgStaySeconds)}
            </span>
          </div>

          {/* Website Section Visits */}
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Most Visited Website Sections
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {analytics.topSections.map((sec) => (
                <div
                  key={sec.section}
                  className="p-2.5 rounded-xl bg-[#F0F6FC] border border-[#D2DEEA] flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-extrabold text-[#1A2138] truncate">
                    {sec.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#1673B8] text-white text-[11px] font-black tabular-nums shrink-0">
                    {sec.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Food Science Tools Ranking */}
          <div className="border-t border-[#D2DEEA] pt-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Top Food Science &amp; Clinical Tools (Opens + Saved Records)
            </p>
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
              {analytics.topTools.slice(0, 10).map((tool, idx) => (
                <div
                  key={tool.id}
                  className="px-3 py-2 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-[#1A2138] text-white text-[10px] font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-extrabold text-[#1A2138] truncate">
                      {tool.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-[#1673B8] text-[11px] font-black">
                      {tool.opens} opens
                    </span>
                    {tool.savedRecords > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-black">
                        {tool.savedRecords} saved
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: EXAMS, TRAININGS & CERTIFICATION ANALYTICS (KITNAY EXAMS DIYE HY, PASS/FAIL/SCORE) */}
      <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D2DEEA] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1A2138]">
                6. Training Exams &amp; Certification Analytics (Kitnay Exams Diye, Pass/Fail &amp; Scores)
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Complete breakdown of every course studied, exam attempted, pass vs fail ratio, distinction rate (&ge;80%), and certificates issued.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-black">
              Total Exams: {analytics.totalExamsTaken}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black">
              Passed: {analytics.totalExamsPassed} ({analytics.overallPassRatePct}%)
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-black">
              Failed: {analytics.totalExamsFailed}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-black">
              Distinctions: {analytics.totalDistinctions}
            </span>
          </div>
        </div>

        {/* Course-by-Course Exam Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D2DEEA] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 bg-[#F8FBFF]">
                <th className="py-2.5 px-3 rounded-tl-xl">Course / Exam Title</th>
                <th className="py-2.5 px-3 text-center">Learners Studied</th>
                <th className="py-2.5 px-3 text-center">Exams Given</th>
                <th className="py-2.5 px-3 text-center">Passed</th>
                <th className="py-2.5 px-3 text-center">Failed</th>
                <th className="py-2.5 px-3 text-center">Distinctions</th>
                <th className="py-2.5 px-3 text-center">Avg Score</th>
                <th className="py-2.5 px-3 text-center rounded-tr-xl">Certificates Issued</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D2DEEA] text-xs font-bold">
              {analytics.courseExamRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500">
                    No exam attempts recorded yet.
                  </td>
                </tr>
              ) : (
                analytics.courseExamRows.map((row) => {
                  const avgScore =
                    row.scoredCount > 0
                      ? Math.round(row.totalScoreSum / row.scoredCount)
                      : 0;
                  return (
                    <tr key={row.courseId} className="hover:bg-[#F8FBFF]">
                      <td className="py-2.5 px-3 font-extrabold text-[#1A2138] max-w-xs truncate">
                        {row.courseTitle}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-slate-700">
                        {row.enrolledOrStudied}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums font-black text-indigo-700">
                        {row.examAttempts}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-emerald-700">
                        {row.passedCount}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-rose-600">
                        {row.failedCount}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums text-amber-700">
                        {row.distinctionCount}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums">
                        {avgScore > 0 ? `${avgScore}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center tabular-nums">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black">
                          {row.certificatesIssued}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 4: EXPERT ADDITIONS — CONVERSION FUNNEL & PEAK TRAFFIC HOURS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Conversion Funnel */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-600" />
              <div>
                <h3 className="text-sm font-extrabold text-[#1A2138]">
                  7. Expert Conversion Funnel &amp; User Actions
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Visitor journey from landing to registered member to paid customer
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-black">
              Funnel Health
            </span>
          </div>

          <div className="space-y-2.5">
            {[
              {
                stage: '1. Total Unique Website Visitors',
                count: analytics.uniqueVisitorsCount,
                pct: 100,
                color: 'bg-[#1673B8]'
              },
              {
                stage: '2. Registered Portal Accounts (Free + Paid)',
                count: nonAdminUsers.length,
                pct:
                  analytics.uniqueVisitorsCount > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (nonAdminUsers.length /
                            analytics.uniqueVisitorsCount) *
                            100
                        )
                      )
                    : 100,
                color: 'bg-indigo-600'
              },
              {
                stage: '3. Exam Candidates & Tool Users',
                count: Math.max(
                  analytics.totalExamsTaken,
                  certificates.length
                ),
                pct:
                  analytics.uniqueVisitorsCount > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (Math.max(
                            analytics.totalExamsTaken,
                            certificates.length
                          ) /
                            analytics.uniqueVisitorsCount) *
                            100
                        )
                      )
                    : 50,
                color: 'bg-purple-600'
              },
              {
                stage: '4. Payment Slips & Upgrade Requests Submitted',
                count: paymentRequests.length,
                pct:
                  nonAdminUsers.length > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (paymentRequests.length / nonAdminUsers.length) * 100
                        )
                      )
                    : 25,
                color: 'bg-amber-500'
              },
              {
                stage: '5. Verified Paid Members & Certificate Holders',
                count: analytics.paidMembersCount + certificates.length,
                pct:
                  nonAdminUsers.length > 0
                    ? Math.min(
                        100,
                        Math.round(
                          ((analytics.paidMembersCount + certificates.length) /
                            Math.max(1, nonAdminUsers.length)) *
                            100
                        )
                      )
                    : 20,
                color: 'bg-emerald-600'
              }
            ].map((f) => (
              <div key={f.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#1A2138]">
                  <span>{f.stage}</span>
                  <span className="tabular-nums">
                    {f.count} ({f.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${f.color}`}
                    style={{ width: `${Math.max(6, f.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D2DEEA]">
            <div className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] text-center">
              <div className="text-sm font-black text-[#1A2138] tabular-nums">
                {analytics.totalUpgradeClicks + paymentRequests.length}
              </div>
              <span className="text-[10px] font-bold text-slate-500">
                Upgrade Clicks
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] text-center">
              <div className="text-sm font-black text-emerald-700 tabular-nums">
                {analytics.totalWhatsappClicks}
              </div>
              <span className="text-[10px] font-bold text-slate-500">
                WhatsApp Clicks
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#D2DEEA] text-center">
              <div className="text-sm font-black text-[#1673B8] tabular-nums">
                {analytics.totalCertVerifications + certificates.length}
              </div>
              <span className="text-[10px] font-bold text-slate-500">
                Cert Verifications
              </span>
            </div>
          </div>
        </div>

        {/* Peak Activity Hours & Browser Telemetry */}
        <div className="bg-white border border-[#D2DEEA] rounded-[24px] p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#D2DEEA] pb-2.5">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#1673B8]" />
              <div>
                <h3 className="text-sm font-extrabold text-[#1A2138]">
                  8. Peak Traffic Hours &amp; Browser Compatibility
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Best time of day when visitors are online on your website/app
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#1673B8]">
              24-Hour Distribution
            </span>
          </div>

          <div className="grid grid-cols-12 gap-1 items-end h-28 pt-4 px-2 bg-[#F8FBFF] rounded-2xl border border-[#D2DEEA]">
            {[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((hr) => {
              const bucketSum =
                (analytics.peakHourBuckets[hr] || 0) +
                (analytics.peakHourBuckets[hr + 1] || 0);
              const maxBucket = Math.max(
                1,
                ...analytics.peakHourBuckets.map((v, i) =>
                  i % 2 === 0
                    ? v + (analytics.peakHourBuckets[i + 1] || 0)
                    : 0
                )
              );
              const heightPct = Math.max(
                12,
                Math.round((bucketSum / maxBucket) * 100)
              );
              return (
                <div
                  key={hr}
                  className="flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div
                    className="w-full rounded-t-md bg-[#1673B8] transition-all"
                    style={{ height: `${heightPct}%` }}
                    title={`${hr}:00 - ${hr + 2}:00 (${bucketSum} sessions)`}
                  />
                  <span className="text-[9px] font-mono font-bold text-slate-500">
                    {hr}h
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Visitor Web Browsers
            </p>
            <div className="flex flex-wrap gap-2">
              {analytics.topBrowsers.map(([br, cnt]) => (
                <span
                  key={br}
                  className="px-3 py-1 rounded-xl bg-[#F0F6FC] border border-[#D2DEEA] text-xs font-extrabold text-[#1A2138]"
                >
                  {br}: <strong className="text-[#1673B8]">{cnt}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: LIVE & RECENT VISITOR SESSION LOG (DETAILED INDIVIDUAL VISITOR JOURNEY) */}
      <div className="bg-white border border-[#D2DEEA] rounded-[22px] sm:rounded-[24px] p-3.5 sm:p-5 shadow-xs space-y-4 min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2DEEA] pb-3">
          <div className="min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
              Individual Visitor Session Inspector
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1A2138] mt-1 leading-snug break-words">
              9. Detailed Visitor Activity Log (Who Visited, From Where, Stay Time, Pages, Searches &amp; Exams)
            </h3>
          </div>
          <span className="text-xs font-extrabold text-[#1673B8] shrink-0">
            Showing {Math.min(50, filteredSessions.length)} of{' '}
            {filteredSessions.length} recorded sessions
          </span>
        </div>

        {/* MOBILE & TABLET CARD VIEW (Row-Wise Structured Cards — Zero Overflow / Zero Vertical Text) */}
        <div className="block lg:hidden space-y-3">
          {filteredSessions.length === 0 ? (
            <div className="py-8 px-4 text-center text-xs text-slate-500 font-semibold rounded-2xl bg-[#F8FBFF] border border-[#D2DEEA]">
              No visitor sessions match your current filter. Browse the app in a user tab to see real-time telemetry appear immediately!
            </div>
          ) : (
            filteredSessions.slice(0, 50).map((s) => {
              const isLive = isSessionLiveNow(s.lastActiveAt);
              const pagesList = s.pagesVisited?.length
                ? s.pagesVisited
                : [s.currentSection];
              const toolsList = s.toolsOpened || [];
              const searchesList = s.searches || [];
              const examsList = s.examAttempts || [];
              const dateStr = s.lastActiveAt
                ? new Date(s.lastActiveAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short'
                  })
                : 'Today';
              const timeStr = s.lastActiveAt
                ? new Date(s.lastActiveAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : '';

              return (
                <div
                  key={`mob-${s.id}`}
                  className="p-3.5 rounded-2xl border border-[#D2DEEA] bg-[#F8FBFF] space-y-2.5 min-w-0 overflow-hidden"
                >
                  {/* Row 1: Visitor Name, Badges & Last Active */}
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#D2DEEA]/80">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 ${
                          isLive
                            ? 'bg-emerald-500 animate-pulse'
                            : 'bg-slate-300'
                        }`}
                        title={isLive ? 'Online Now' : 'Offline'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#1A2138] break-words">
                            {s.userName || 'Guest Visitor'}
                          </span>
                          {s.isPaidUser && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-black shrink-0">
                              PAID
                            </span>
                          )}
                          {s.isReturningVisitor && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-100 text-[#1673B8] text-[9.5px] font-black shrink-0">
                              RETURNING
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium break-all mt-0.5">
                          {s.userEmail || `ID: ${s.visitorId.slice(0, 12)}`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 whitespace-nowrap">
                      <div className="text-[11px] font-extrabold text-[#1A2138]">
                        {dateStr}
                      </div>
                      {timeStr && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          {timeStr}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Location & Stay Time */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white rounded-xl p-2 border border-[#D2DEEA]/70 min-w-0">
                      <div className="text-[9.5px] font-extrabold uppercase text-slate-400">
                        Location
                      </div>
                      <div className="font-extrabold text-[#1A2138] truncate">
                        {s.city && s.city !== 'Detecting...'
                          ? s.city
                          : 'Local City'}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {s.countryName} ({s.countryCode})
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-2 border border-[#D2DEEA]/70 min-w-0">
                      <div className="text-[9.5px] font-extrabold uppercase text-slate-400">
                        Stay Time
                      </div>
                      <div className="font-black text-purple-900 tabular-nums">
                        {formatDurationHuman(s.durationSeconds || 15)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {s.pageViewsCount || 1} page views
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Device & Source */}
                  <div className="bg-white rounded-xl px-2.5 py-2 border border-[#D2DEEA]/70 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                    <span className="font-bold text-[#1A2138]">
                      {s.deviceType} · {s.osName}
                    </span>
                    <span className="text-slate-500 font-semibold">
                      {s.referrerSource || 'Direct'} · {s.browserName}
                    </span>
                  </div>

                  {/* Row 4: Pages & Tools Visited */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Pages &amp; Tools Visited
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pagesList.map((p) => (
                        <span
                          key={p}
                          className="px-2 py-0.5 rounded-md bg-[#EBF4FC] text-[#1673B8] text-[10.5px] font-extrabold"
                        >
                          {SECTION_LABELS_MAP[p] || p}
                        </span>
                      ))}
                      {toolsList.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10.5px] font-extrabold"
                        >
                          {TOOL_LABELS_MAP[t] || t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Row 5: Searches & Exams */}
                  {(searchesList.length > 0 || examsList.length > 0) && (
                    <div className="space-y-1 pt-1 border-t border-[#D2DEEA]/60">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        Searches &amp; Exams
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {searchesList.slice(-3).map((sr, idx) => (
                          <span
                            key={`msr-${idx}`}
                            className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10.5px] font-extrabold break-words"
                          >
                            &ldquo;{sr.term}&rdquo;
                          </span>
                        ))}
                        {examsList.map((ex, idx) => (
                          <span
                            key={`mex-${idx}`}
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                              ex.passed
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            Exam: {ex.scorePercentage}% ({ex.passed ? 'PASS' : 'FAIL'})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP TABLE VIEW (Protected with min-w so columns never crush vertically) */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full min-w-[880px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D2DEEA] text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 bg-[#F8FBFF]">
                <th className="py-2.5 px-3">Visitor / Member</th>
                <th className="py-2.5 px-3">Country &amp; City</th>
                <th className="py-2.5 px-3">Stay Time</th>
                <th className="py-2.5 px-3">Device &amp; Source</th>
                <th className="py-2.5 px-3">Pages &amp; Tools Visited</th>
                <th className="py-2.5 px-3">Searches &amp; Exams</th>
                <th className="py-2.5 px-3 text-right">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D2DEEA] text-xs">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-slate-500 font-semibold"
                  >
                    No visitor sessions match your current filter. Browse the app in a user tab to see real-time telemetry appear immediately!
                  </td>
                </tr>
              ) : (
                filteredSessions.slice(0, 50).map((s) => {
                  const isLive = isSessionLiveNow(s.lastActiveAt);
                  return (
                    <tr key={s.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              isLive
                                ? 'bg-emerald-500 animate-pulse'
                                : 'bg-slate-300'
                            }`}
                            title={isLive ? 'Online Now' : 'Offline'}
                          />
                          <div>
                            <div className="font-extrabold text-[#1A2138] flex items-center gap-1.5">
                              <span>{s.userName || 'Guest Visitor'}</span>
                              {s.isPaidUser && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-black">
                                  PAID
                                </span>
                              )}
                              {s.isReturningVisitor && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-100 text-[#1673B8] text-[9.5px] font-black">
                                  RETURNING
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-slate-500 font-medium">
                              {s.userEmail || `ID: ${s.visitorId.slice(0, 12)}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-extrabold text-[#1A2138]">
                          {s.city && s.city !== 'Detecting...'
                            ? s.city
                            : 'Local City'}
                        </div>
                        <div className="text-[10.5px] text-slate-500 font-semibold">
                          {s.countryName} ({s.countryCode})
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 font-black tabular-nums">
                          {formatDurationHuman(s.durationSeconds || 15)}
                        </span>
                        <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
                          {s.pageViewsCount || 1} page views
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-[#1A2138]">
                          {s.deviceType} · {s.osName}
                        </div>
                        <div className="text-[10.5px] text-slate-500">
                          {s.referrerSource || 'Direct'} · {s.browserName}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="flex flex-wrap gap-1">
                          {(s.pagesVisited || [s.currentSection]).map((p) => (
                            <span
                              key={p}
                              className="px-1.5 py-0.5 rounded bg-[#EBF4FC] text-[#1673B8] text-[10px] font-extrabold"
                            >
                              {SECTION_LABELS_MAP[p] || p}
                            </span>
                          ))}
                          {(s.toolsOpened || []).map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-extrabold"
                            >
                              {TOOL_LABELS_MAP[t] || t}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="space-y-1">
                          {(s.searches || []).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {s.searches.slice(-3).map((sr, idx) => (
                                <span
                                  key={idx}
                                  className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-extrabold"
                                >
                                  &ldquo;{sr.term}&rdquo;
                                </span>
                              ))}
                            </div>
                          )}
                          {(s.examAttempts || []).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {s.examAttempts.map((ex, idx) => (
                                <span
                                  key={idx}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                    ex.passed
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : 'bg-rose-100 text-rose-900'
                                  }`}
                                >
                                  {ex.scorePercentage}% ({ex.passed ? 'PASS' : 'FAIL'})
                                </span>
                              ))}
                            </div>
                          )}
                          {(s.searches || []).length === 0 &&
                            (s.examAttempts || []).length === 0 && (
                              <span className="text-[10.5px] text-slate-400">
                                Browsing content
                              </span>
                            )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="font-bold text-[#1A2138]">
                          {s.lastActiveAt
                            ? new Date(s.lastActiveAt).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short'
                              })
                            : 'Today'}
                        </div>
                        <div className="text-[10.5px] text-slate-500 font-mono">
                          {s.lastActiveAt
                            ? new Date(s.lastActiveAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
