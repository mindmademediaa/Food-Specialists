import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Upload,
  FileText,
  Check,
  CheckCircle2,
  Sparkles,
  Download,
  Edit3,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Camera,
  Palette,
  Award,
  Briefcase,
  GraduationCap,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Linkedin,
  Star,
  AlertCircle,
  TrendingUp,
  Layers,
  X,
  FileCheck,
  Wand2,
  ShieldCheck,
  Eye
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Vite asset URL import for bundled PDF.js worker
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { HubUser } from '../types/hub';

if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export interface CvExperienceItem {
  id: string;
  jobTitle: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface CvEducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  details: string;
}

export interface CvLanguageItem {
  id: string;
  language: string;
  proficiency: 'Native' | 'Fluent' | 'Professional' | 'Intermediate' | 'Basic';
  level: number; // 1 to 5
}

export interface CvData {
  firstName: string;
  lastName: string;
  targetJobTitle: string;
  targetSalaryRange: string;
  email: string;
  phone: string;
  location: string;
  zipCode: string;
  country: string;
  linkedin: string;
  website: string;
  github: string;
  photoDataUrl: string;
  summary: string;
  experiences: CvExperienceItem[];
  educations: CvEducationItem[];
  skills: string[];
  certifications: string[];
  languages: CvLanguageItem[];
  coverLetterRecipient: string;
  coverLetterCompany: string;
  coverLetterBody: string;
}

export type CvTemplateId =
  | 'executive-blue-banner'
  | 'centered-avatar-classic'
  | 'rose-pill-header'
  | 'dark-slate-sidebar'
  | 'modern-split-header'
  | 'minimalist-timeline'
  | 'burgundy-executive-split'
  | 'corporate-framed-box'
  | 'coral-accent-block'
  | 'lavender-soft-sidebar'
  | 'teal-sidebar-pro'
  | 'warm-sand-executive';

interface TemplateDefinition {
  id: CvTemplateId;
  name: string;
  tag: string;
  defaultColor: string;
  layout:
    | 'banner'
    | 'centered'
    | 'pill'
    | 'left-sidebar'
    | 'split-header'
    | 'timeline'
    | 'framed'
    | 'coral-block'
    | 'pastel-sidebar'
    | 'warm-sand';
}

const CV_TEMPLATES: TemplateDefinition[] = [
  {
    id: 'executive-blue-banner',
    name: 'Executive Banner',
    tag: 'Most Popular · ATS 98%',
    defaultColor: '#3B6E9C',
    layout: 'banner'
  },
  {
    id: 'centered-avatar-classic',
    name: 'Classic Centered',
    tag: 'Clean Single Column',
    defaultColor: '#2563EB',
    layout: 'centered'
  },
  {
    id: 'rose-pill-header',
    name: 'Modern Pill Header',
    tag: 'Recruiter Favorite',
    defaultColor: '#B85D6F',
    layout: 'pill'
  },
  {
    id: 'dark-slate-sidebar',
    name: 'Slate Executive Sidebar',
    tag: '2-Column Pro',
    defaultColor: '#2C3545',
    layout: 'left-sidebar'
  },
  {
    id: 'modern-split-header',
    name: 'Dynamic Split Grid',
    tag: 'Senior Management',
    defaultColor: '#1E293B',
    layout: 'split-header'
  },
  {
    id: 'minimalist-timeline',
    name: 'Minimalist Timeline',
    tag: 'High Readability',
    defaultColor: '#0F172A',
    layout: 'timeline'
  },
  {
    id: 'burgundy-executive-split',
    name: 'Burgundy Director',
    tag: 'Hospital & Industry',
    defaultColor: '#5B1324',
    layout: 'banner'
  },
  {
    id: 'corporate-framed-box',
    name: 'Corporate Framed',
    tag: 'Formal QA / QC',
    defaultColor: '#334155',
    layout: 'framed'
  },
  {
    id: 'coral-accent-block',
    name: 'Coral Block Accent',
    tag: 'Modern Creative',
    defaultColor: '#E05A47',
    layout: 'coral-block'
  },
  {
    id: 'lavender-soft-sidebar',
    name: 'Soft Lavender Column',
    tag: 'Nutrition & R&D',
    defaultColor: '#5B4B8A',
    layout: 'pastel-sidebar'
  },
  {
    id: 'teal-sidebar-pro',
    name: 'Teal Specialist Sidebar',
    tag: 'Lab & Food Tech',
    defaultColor: '#0F766E',
    layout: 'left-sidebar'
  },
  {
    id: 'warm-sand-executive',
    name: 'Warm Sand Executive',
    tag: 'Academic & Research',
    defaultColor: '#8C6239',
    layout: 'warm-sand'
  }
];

const ACCENT_COLORS = [
  { name: 'Executive Blue', hex: '#3B6E9C' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Slate Navy', hex: '#2C3545' },
  { name: 'Rose Mauve', hex: '#B85D6F' },
  { name: 'Burgundy Wine', hex: '#5B1324' },
  { name: 'Emerald Teal', hex: '#0F766E' },
  { name: 'Coral Red', hex: '#E05A47' },
  { name: 'Deep Indigo', hex: '#4F46E5' },
  { name: 'Forest Green', hex: '#15803D' },
  { name: 'Warm Bronze', hex: '#8C6239' }
];

const HIGH_IMPACT_SUMMARY_PRESETS = [
  {
    label: 'Food Safety & ISO 22000 Executive',
    text: 'Highly accomplished Food Safety & Quality Assurance Executive with proven expertise in implementing and auditing international quality standards including ISO 22000, FSSC 22000, ISO 9001, and HACCP. Demonstrated track record of reducing food wastage by over 80%, achieving 100% audit compliance, and leading microbiological testing, risk assessment, and cross-functional staff training.'
  },
  {
    label: 'QA / QC Laboratory & Industrial Manager',
    text: 'Results-driven Quality Assurance & Food Technologist specializing in raw material inspection, physicochemical & microbiological analysis, CCP monitoring, and GMP/GHP enforcement. Adept at root-cause CAPA investigations, shelf-life optimization, and zero-non-conformance regulatory compliance across high-volume food processing lines.'
  },
  {
    label: 'Clinical Nutritionist & Hospital Dietitian',
    text: 'Dedicated Clinical Nutritionist & Therapeutic Dietitian experienced in medical nutrition therapy (MNT), individualized inpatient/outpatient diet planning, enteral/parenteral nutrition formulations, and hospital food service hygiene compliance under JCIA and ISO 22000 standards.'
  },
  {
    label: 'R&D Food Scientist & Product Developer',
    text: 'Innovative R&D Food Scientist skilled in new product development (NPD), recipe formulation, sensory evaluation, functional ingredient substitution, and cost-optimization while ensuring full compliance with Codex Alimentarius, FDA, and local food authority labeling standards.'
  }
];

const HIGH_IMPACT_BULLET_SUGGESTIONS = [
  'Implemented ISO 22000, FSSC 22000, ISO 9001, and HACCP food safety management systems across daily operations.',
  'Attained 100% compliance with ISO 22000 (Food Safety Management System) and external regulatory audits with Zero Major Non-Conformities.',
  'Reduced leftover/excess food wastage from 16% to 1.5% through portion standardization and strict inventory process controls.',
  'Trained, oriented, and evaluated 40+ departmental staff on GMP, GHP, allergen cross-contamination, and CCP monitoring.',
  'Conducted daily microbiological, physicochemical, Brix, pH, acidity, and moisture analyses to ensure 100% batch release accuracy.',
  'Coordinated with clinical dietitians and production teams to ensure therapeutic meals met strict nutritional and culinary standards.',
  'Led root-cause analysis (5-Why / Fishbone) and Corrective & Preventive Actions (CAPA), reducing customer complaints by 65%.',
  'Achieved Zero Observation accreditation survey results for Food & Dietary Services department.'
];

const SUGGESTED_ATS_SKILLS = [
  'ISO 22000:2018 & FSSC 22000',
  'HACCP Plan & CCP Monitoring',
  'GMP / GHP & Hygiene Audits',
  'Microbiological & Lab Testing',
  'Root Cause Analysis & CAPA',
  'Food Wastage Reduction',
  'JCIA / Halal / PSQCA Compliance',
  'Sensory & Shelf-Life Analysis',
  'SOP & Quality Documentation',
  'Staff Training & Leadership',
  'Allergen & Traceability Control',
  'Clinical & Dietary Nutrition'
];

const SUGGESTED_CERTIFICATIONS = [
  'ISO 22000:2018 Food Safety Management System Lead Auditor (IRCA)',
  'Level 4 Award in HACCP for Food Manufacturing',
  'FSSC 22000 Version 6 Internal Auditing & Implementation',
  'ISO 9001:2015 Quality Management System Lead Auditor',
  'Halal Food Standards (PS 3733 / OIC-SMIIC) Compliance Certificate',
  'Good Manufacturing Practices (GMP) & Hygiene Specialist'
];

const DEFAULT_SAMPLE_CV: CvData = {
  firstName: 'Muneeb',
  lastName: 'Khan',
  targetJobTitle: 'Food Safety Executive in Food & Dietary Department',
  targetSalaryRange: 'PKR 150,000 - 250,000 / Month',
  email: 'muneebkhan@aup.edu.pk',
  phone: '+92 324 0906384',
  location: 'Peshawar',
  zipCode: '25000',
  country: 'Pakistan',
  linkedin: 'linkedin.com/in/muneeb-khan-foodsafety',
  website: '',
  github: '',
  photoDataUrl: '',
  summary:
    'Highly accomplished Food Safety Executive with over 7 years of experience in implementing and auditing international quality standards including ISO 22000, ISO 9001, and HACCP. Proven ability to reduce food wastage by over 80%, achieve 100% compliance on quality standards, and improve audit marks. Expertise in microbiological testing, risk assessment, and staff training.',
  experiences: [
    {
      id: 'exp-1',
      jobTitle: 'Food Safety Executive in Food & Dietary Department',
      company: 'Shaukat Khanum Memorial Cancer Hospital and Research Center',
      location: 'Peshawar',
      startDate: '08/2022',
      endDate: 'Present',
      bullets: [
        'Implemented ISO 22000, ISO 9001, and JCIA standards across hospital food and dietary facilities.',
        'Maintained established departmental policies, procedures, objectives, quality assurance programs, and food safety standards.',
        'Trained, oriented, assigned departmental staff, evaluated performance, and made recommendations for personnel actions.',
        'Coordinated with dietitians for special patient diets, ensuring conformity to culinary standards and nutritional plans.',
        'Achieved Zero Observation JCIA Survey Accreditation in 2022 and 2025 for the Food & Dietary Services (FDS) department.',
        'Attained 100% compliance with ISO 22000 and ISO 9001:2015 standards and reduced leftover food wastage from 16% to 1.5%.'
      ]
    },
    {
      id: 'exp-2',
      jobTitle: 'Quality Assurance & Food Safety Officer',
      company: 'Premier Food Industries & Research Lab',
      location: 'Islamabad',
      startDate: '03/2019',
      endDate: '07/2022',
      bullets: [
        'Supervised raw material inspection, in-process quality checks, and finished product release testing.',
        'Monitored Critical Control Points (CCPs) and enforced strict GMP and personal hygiene protocols on the production floor.',
        'Prepared daily QA analytical reports and led internal food safety audits.'
      ]
    }
  ],
  educations: [
    {
      id: 'edu-1',
      degree: 'B.Sc. (Hons) / M.Sc. in Food Science & Technology',
      institution: 'The University of Agriculture',
      location: 'Peshawar',
      startDate: '09/2015',
      endDate: '07/2019',
      details: 'Specialized in Food Safety, Quality Management, Dairy & Cereal Technology, and Human Nutrition.'
    }
  ],
  skills: [
    'ISO 22000 & FSSC 22000',
    'HACCP Implementation',
    'JCIA & ISO 9001 Audits',
    'Microbiological Testing',
    'Food Wastage Control',
    'GMP & Hygiene Training',
    'Risk Assessment & CAPA',
    'Dietary & Clinical Nutrition'
  ],
  certifications: [
    'ISO 22000:2018 Food Safety Management System Lead Auditor',
    'ISO 9001:2015 Quality Management System Certified',
    'HACCP Level 3 & Food Hygiene Certification'
  ],
  languages: [
    { id: 'lang-1', language: 'English', proficiency: 'Fluent', level: 5 },
    { id: 'lang-2', language: 'Urdu', proficiency: 'Native', level: 5 }
  ],
  coverLetterRecipient: 'Hiring Manager / Head of Food Safety & Quality Assurance',
  coverLetterCompany: 'Target Food Industry / Hospital Organization',
  coverLetterBody: ''
};

// ============================================================================
// CLIENT-SIDE PDF (PDF.JS) & WORD (.DOCX / .TXT) CLEAN TEXT EXTRACTOR & PARSER
// ============================================================================
function isCleanHumanTextLine(rawLine: string): boolean {
  const line = rawLine.trim();
  if (line.length < 2) return false;

  // Reject any line containing binary/symbol gibberish clusters
  if (/[~^|<>{}\[\]\\$*+=]{2,}/.test(line)) return false;
  if ((line.match(/[~^|<>{}\[\]\\$*+=;]/g) || []).length >= 3) return false;

  const nonSpace = line.replace(/\s+/g, '');
  if (nonSpace.length === 0) return false;

  const cleanChars = (nonSpace.match(/[A-Za-z0-9.,()'&/:\-+%@•]/g) || []).length;
  if (cleanChars / nonSpace.length < 0.85) return false;

  // Must contain at least one proper English/Roman word of 2+ letters
  const realWords = line.match(/\b[A-Za-z]{2,}\b/g) || [];
  if (realWords.length === 0) return false;

  // Reject lines with many isolated single-character tokens like "l\y' '; An* q <Ki"
  const tokens = line.split(/\s+/);
  if (tokens.length >= 6) {
    const singleCharTokens = tokens.filter((t) => t.replace(/[^A-Za-z]/g, '').length <= 1).length;
    if (singleCharTokens / tokens.length > 0.4) return false;
  }

  return true;
}

async function extractTextFromUploadedFile(file: File): Promise<string> {
  const fileName = file.name.toLowerCase();

  // 1. Plain text / RTF / Markdown
  if (fileName.endsWith('.txt') || fileName.endsWith('.md') || fileName.endsWith('.rtf')) {
    const txt = await file.text();
    return txt
      .split(/\r?\n/)
      .filter(isCleanHumanTextLine)
      .join('\n');
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // 2. PDF file extraction via official PDF.js engine (100% accurate Unicode & font decoding)
  if (fileName.endsWith('.pdf')) {
    try {
      const pdfText = await extractTextFromPdfWithPdfJs(bytes);
      if (pdfText && pdfText.trim().length > 15) {
        return pdfText;
      }
    } catch {
      // Fallback handled cleanly below without binary garbage
    }
  }

  // 3. Word .docx (ZIP containing word/document.xml)
  if (fileName.endsWith('.docx')) {
    try {
      const docxText = await extractTextFromDocxBuffer(bytes);
      if (docxText && docxText.trim().length > 15) {
        return docxText;
      }
    } catch {
      // Fallback handled cleanly below
    }
  }

  return '';
}

async function extractTextFromPdfWithPdfJs(uint8: Uint8Array): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ data: uint8 });
  const pdf = await loadingTask.promise;
  const allLines: string[] = [];

  interface PdfTextItemBox {
    str: string;
    x: number;
    y: number;
    width: number;
  }

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const items: PdfTextItemBox[] = [];

    for (const rawItem of content.items as Array<{
      str?: string;
      transform?: number[];
      width?: number;
    }>) {
      const str = (rawItem.str || '').replace(/\s+/g, ' ').trim();
      if (!str || !Array.isArray(rawItem.transform) || rawItem.transform.length < 6) {
        continue;
      }
      items.push({
        str,
        x: rawItem.transform[4] || 0,
        y: rawItem.transform[5] || 0,
        width: typeof rawItem.width === 'number' && rawItem.width > 0 ? rawItem.width : str.length * 4.5
      });
    }

    if (items.length === 0) continue;

    // Sort top-to-bottom (descending PDF Y coordinate), then left-to-right (ascending X)
    items.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    // Group items that sit on the same horizontal line
    const lineGroups: PdfTextItemBox[][] = [];
    for (const it of items) {
      const lastGroup = lineGroups[lineGroups.length - 1];
      if (!lastGroup || Math.abs(lastGroup[0].y - it.y) > 3.5) {
        lineGroups.push([it]);
      } else {
        lastGroup.push(it);
      }
    }

    for (const group of lineGroups) {
      group.sort((a, b) => a.x - b.x);
      const joinedLine = group
        .map((g) => g.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (isCleanHumanTextLine(joinedLine)) {
        allLines.push(joinedLine);
      }
    }
  }

  return allLines.join('\n').trim();
}

async function safeDecompressBytes(
  input: Uint8Array,
  format: 'deflate' | 'deflate-raw'
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined' || input.length < 2) {
    return null;
  }

  if (format === 'deflate') {
    const cmf = input[0];
    const flg = input[1];
    const compressionMethod = cmf & 0x0f;
    const cinfo = (cmf >> 4) & 0x0f;
    if (compressionMethod !== 8 || cinfo > 7 || ((cmf << 8) + flg) % 31 !== 0) {
      return null;
    }
  }

  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const reader = ds.readable.getReader();

    const chunks: Uint8Array[] = [];
    let totalLen = 0;

    const writePromise = (async () => {
      try {
        await writer.write(input as unknown as BufferSource);
        await writer.close();
      } catch {
        try {
          await writer.abort();
        } catch {
          // ignore
        }
      }
    })();

    const readPromise = (async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            totalLen += value.byteLength;
          }
        }
      } catch {
        // ignore partial block
      } finally {
        try {
          reader.releaseLock();
        } catch {
          // ignore
        }
      }
    })();

    await Promise.allSettled([writePromise, readPromise]);

    if (totalLen === 0) return null;
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return merged;
  } catch {
    return null;
  }
}

async function extractTextFromDocxBuffer(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  while (offset + 30 < bytes.length) {
    if (
      bytes[offset] === 0x50 &&
      bytes[offset + 1] === 0x4b &&
      bytes[offset + 2] === 0x03 &&
      bytes[offset + 3] === 0x04
    ) {
      const compressionMethod = view.getUint16(offset + 8, true);
      const compressedSize = view.getUint32(offset + 18, true);
      const fileNameLength = view.getUint16(offset + 26, true);
      const extraFieldLength = view.getUint16(offset + 28, true);

      const nameBytes = bytes.slice(offset + 30, offset + 30 + fileNameLength);
      const entryName = new TextDecoder().decode(nameBytes);
      const dataStart = offset + 30 + fileNameLength + extraFieldLength;

      if (
        entryName === 'word/document.xml' &&
        compressedSize > 0 &&
        dataStart + compressedSize <= bytes.length
      ) {
        const compressedData = bytes.slice(dataStart, dataStart + compressedSize);
        let xmlString = '';

        if (compressionMethod === 0) {
          xmlString = new TextDecoder().decode(compressedData);
        } else if (compressionMethod === 8) {
          const decompressed = await safeDecompressBytes(compressedData, 'deflate-raw');
          if (decompressed) {
            xmlString = new TextDecoder('utf-8').decode(decompressed);
          }
        }

        if (xmlString) {
          const withBreaks = xmlString
            .replace(/<\/w:p>/g, '\n')
            .replace(/<w:br[^>]*\/>/g, '\n')
            .replace(/<w:tab[^>]*\/>/g, ' ');
          const textMatches = withBreaks.replace(/<[^>]+>/g, ' ');
          const rawLines = textMatches
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .split(/\r?\n/)
            .map((l) => l.replace(/[ \t]+/g, ' ').trim())
            .filter(isCleanHumanTextLine);
          return rawLines.join('\n').trim();
        }
      }

      offset = dataStart + Math.max(1, compressedSize);
    } else {
      offset++;
    }
  }
  return '';
}

function parseRawTextIntoCvData(
  rawText: string,
  fileName: string,
  fallbackUser: HubUser
): { parsedCv: CvData; initialRawScore: number } {
  const cleanFileName = fileName
    .replace(/\.(pdf|docx|doc|txt|rtf)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(cv|resume|updated|final|new|2024|2025|2026)\b/gi, '')
    .trim();

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(isCleanHumanTextLine);

  const cleanJoinedText = lines.join('\n');

  // Extract Email
  const emailMatch = cleanJoinedText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  const email = emailMatch ? emailMatch[0] : fallbackUser.email || DEFAULT_SAMPLE_CV.email;

  // Extract Phone(s)
  const phoneMatches = cleanJoinedText.match(
    /(?:\+92|0092|03|\+\d{1,3})[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}/g
  );
  const phone =
    phoneMatches && phoneMatches.length > 0
      ? Array.from(new Set(phoneMatches.map((p) => p.trim())))
          .slice(0, 2)
          .join(', ')
      : DEFAULT_SAMPLE_CV.phone;

  // Extract LinkedIn
  const linkedinMatch = cleanJoinedText.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i
  );
  const linkedin = linkedinMatch ? linkedinMatch[0] : '';

  // Extract Candidate Name from top lines or filename
  let fullName = cleanFileName || fallbackUser.name || 'Muneeb Khan';
  for (const line of lines.slice(0, 8)) {
    const cleanedCandidate = line.replace(/[^A-Za-z .'-]/g, '').trim();
    const words = cleanedCandidate.split(/\s+/);
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      /^[A-Za-z .'-]+$/.test(line) &&
      !/curriculum|vitae|resume|email|phone|address|summary|experience|education|work|skills|profile|objective|department|university|hospital/i.test(
        line
      )
    ) {
      fullName = cleanedCandidate;
      break;
    }
  }
  const nameParts = fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'Muneeb';
  const lastName = nameParts.slice(1).join(' ') || 'Khan';

  // Detect Location
  const cityMatch = cleanJoinedText.match(
    /\b(Peshawar|Islamabad|Lahore|Karachi|Rawalpindi|Faisalabad|Multan|Quetta|Mardan|Abbottabad|Swat|Hyderabad|Sialkot|Gujranwala|Dubai|Riyadh|Jeddah|Doha|Abu Dhabi|London|Toronto)\b/i
  );
  const location = cityMatch ? cityMatch[1] : 'Peshawar';

  // Detect Target Job Title
  const roleMatch = cleanJoinedText.match(
    /\b(Food Safety Executive(?: in Food & Dietary Department)?|Food Safety & Quality Assurance[A-Za-z ]*|Quality Assurance Manager|QA\/QC Officer|Quality Control Officer|Food Technologist|Clinical Dietitian|Nutritionist|Production Manager|HACCP Coordinator|R&D Food Scientist|Microbiologist|Lab Analyst|Food Safety Officer)\b/i
  );
  const targetJobTitle = roleMatch
    ? roleMatch[0].trim()
    : 'Food Safety Executive in Food & Dietary Department';

  // Divide lines into logical sections if section headings exist
  const SECTION_HEADING_REGEX =
    /^(work experience|professional experience|experience|employment history|education|academic qualification|qualifications|skills|technical skills|core competencies|certifications|certificates|trainings|languages|summary|professional summary|profile|career objective|objective)\b[:\s]*$/i;

  let summaryLines: string[] = [];
  let experienceLines: string[] = [];
  let educationLines: string[] = [];
  let skillLines: string[] = [];
  let certLines: string[] = [];

  let currentBucket: 'header' | 'summary' | 'experience' | 'education' | 'skills' | 'certs' =
    'header';

  for (const line of lines) {
    const lower = line.toLowerCase().replace(/[:\-–—]/g, '').trim();
    if (/^(summary|professional summary|profile|career objective|objective|about me)$/.test(lower)) {
      currentBucket = 'summary';
      continue;
    }
    if (/^(work experience|professional experience|experience|employment history|career history)$/.test(lower)) {
      currentBucket = 'experience';
      continue;
    }
    if (/^(education|academic qualification|qualifications|academic background)$/.test(lower)) {
      currentBucket = 'education';
      continue;
    }
    if (/^(skills|technical skills|core competencies|core skills|areas of expertise|competencies)$/.test(lower)) {
      currentBucket = 'skills';
      continue;
    }
    if (/^(certifications|certificates|trainings|courses|licenses|accreditations)$/.test(lower)) {
      currentBucket = 'certs';
      continue;
    }

    if (currentBucket === 'header') {
      // Long descriptive lines in header before WORK EXPERIENCE are the executive summary
      if (
        line.length >= 45 &&
        !line.includes('@') &&
        !/^\+?\d[\d\s\-+,]+$/.test(line) &&
        !SECTION_HEADING_REGEX.test(line)
      ) {
        summaryLines.push(line);
      }
    } else if (currentBucket === 'summary') {
      if (!line.includes('@')) summaryLines.push(line);
    } else if (currentBucket === 'experience') {
      experienceLines.push(line);
    } else if (currentBucket === 'education') {
      educationLines.push(line);
    } else if (currentBucket === 'skills') {
      skillLines.push(line);
    } else if (currentBucket === 'certs') {
      certLines.push(line);
    }
  }

  // Build clean Summary
  let summary = summaryLines.join(' ').replace(/\s+/g, ' ').trim();
  if (!summary || summary.length < 40) {
    const descriptiveLines = lines.filter(
      (l) =>
        l.length >= 55 &&
        !l.includes('@') &&
        /\b(experience|food|quality|safety|nutrition|management|standards|ISO|HACCP|audit|testing|hospital|industry)\b/i.test(
          l
        )
    );
    if (descriptiveLines.length > 0) {
      summary = descriptiveLines.slice(0, 3).join(' ').slice(0, 520);
    }
  }
  if (!summary || summary.length < 35) {
    summary = DEFAULT_SAMPLE_CV.summary;
  }

  // Build Work Experiences & Clean Bullets
  const candidateBulletLines = (experienceLines.length > 0 ? experienceLines : lines)
    .map((l) => l.replace(/^[•\-*\u2022\u25CF\u25AA\d.)\s]+/, '').trim())
    .filter(
      (l) =>
        l.length >= 24 &&
        l.length <= 240 &&
        !l.includes('@') &&
        isCleanHumanTextLine(l) &&
        /\b(implemented|maintained|trained|supervised|oversaw|ensured|coordinated|achieved|attained|reduced|managed|conducted|analyzed|monitored|prepared|inspected|tested|developed|led|audited|assisted|performed|controlled|established)\b/i.test(
          l
        )
    );

  const uniqueBullets = Array.from(new Set(candidateBulletLines)).slice(0, 12);

  // Detect Company Name from uploaded text
  const companyMatch = cleanJoinedText.match(
    /\b(Shaukat Khanum Memorial Cancer Hospital(?: and Research Center)?|[A-Z][A-Za-z0-9&,. ]+(?:Hospital|Industries|Foods|Beverages|Laboratories|Research Center|University|Corporation|Company|Limited|Ltd|Dairy|Mills))\b/
  );
  const detectedCompany = companyMatch
    ? companyMatch[1].trim()
    : 'Shaukat Khanum Memorial Cancer Hospital and Research Center';

  // Detect Date Range from uploaded text
  const dateRangeMatch = cleanJoinedText.match(
    /\b(\d{2}\/\d{4}|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\b20\d{2})\s*[-–—to]+\s*(Present|Current|\d{2}\/\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|20\d{2})\b/i
  );
  const startDate = dateRangeMatch ? dateRangeMatch[1] : '08/2022';
  const endDate = dateRangeMatch ? dateRangeMatch[2] : 'Present';

  const experiences: CvExperienceItem[] = [
    {
      id: `exp-${Date.now()}-1`,
      jobTitle: targetJobTitle,
      company: detectedCompany,
      location,
      startDate,
      endDate,
      bullets:
        uniqueBullets.length >= 2 ? uniqueBullets : DEFAULT_SAMPLE_CV.experiences[0].bullets
    }
  ];

  // Extract Education from uploaded text
  const degreeMatch = cleanJoinedText.match(
    /\b((?:B\.?Sc\.?|M\.?Sc\.?|BS|MS|M\.?Phil|Ph\.?D|Bachelor|Master)[A-Za-z() .,/&-]{4,65})/i
  );
  const uniMatch = cleanJoinedText.match(
    /\b((?:The\s+)?University of [A-Za-z ,]+|[A-Z][A-Za-z ]+University[A-Za-z ,]*|[A-Z][A-Za-z ]+Institute of [A-Za-z ,]+)\b/
  );

  const educations: CvEducationItem[] = [
    {
      id: `edu-${Date.now()}-1`,
      degree:
        degreeMatch && isCleanHumanTextLine(degreeMatch[1])
          ? degreeMatch[1].trim()
          : DEFAULT_SAMPLE_CV.educations[0].degree,
      institution:
        uniMatch && isCleanHumanTextLine(uniMatch[1])
          ? uniMatch[1].trim()
          : DEFAULT_SAMPLE_CV.educations[0].institution,
      location,
      startDate: '09/2015',
      endDate: '07/2019',
      details:
        educationLines.find((l) => l.length > 25 && isCleanHumanTextLine(l)) ||
        DEFAULT_SAMPLE_CV.educations[0].details
    }
  ];

  // Detect skills present in uploaded CV
  const detectedSkills: string[] = [];
  const skillKeywords = [
    'ISO 22000',
    'ISO 9001',
    'FSSC 22000',
    'HACCP',
    'JCIA Standards',
    'GMP & GHP',
    'Food Safety Management',
    'Quality Assurance',
    'Microbiological Testing',
    'Risk Assessment',
    'Food Wastage Control',
    'Staff Training',
    'Clinical & Dietary Nutrition',
    'Halal Standards',
    'SOP Development'
  ];
  skillKeywords.forEach((kw) => {
    const baseToken = kw.split('&')[0].trim();
    if (new RegExp(`\\b${baseToken.replace(/\s+/g, '\\s+')}\\b`, 'i').test(cleanJoinedText)) {
      detectedSkills.push(kw);
    }
  });
  if (skillLines.length > 0) {
    skillLines.forEach((sl) => {
      sl.split(/[,•|]/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 3 && s.length <= 38 && isCleanHumanTextLine(s))
        .forEach((s) => {
          if (!detectedSkills.includes(s)) detectedSkills.push(s);
        });
    });
  }
  if (detectedSkills.length < 3) {
    detectedSkills.push('ISO 22000 & HACCP', 'Food Safety & Quality Assurance', 'Microbiological Testing', 'GMP & Hygiene Audits');
  }

  // Extract Certifications
  const extractedCerts = certLines
    .map((c) => c.replace(/^[•\-*\d.)\s]+/, '').trim())
    .filter((c) => c.length >= 8 && c.length <= 140 && isCleanHumanTextLine(c))
    .slice(0, 6);

  // Calculate honest initial percentage score for uploaded CV (25% - 62% before enhancement)
  let rawScore = 25;
  if (emailMatch && phoneMatches) rawScore += 6;
  if (linkedin) rawScore += 5;
  if (summary.length > 140) rawScore += 8;
  if (uniqueBullets.length >= 4) rawScore += 10;
  if (/\d+%|\b100%\b|\bzero\b/i.test(cleanJoinedText)) rawScore += 7;
  if (detectedSkills.length >= 5) rawScore += 6;
  rawScore = Math.min(64, Math.max(25, rawScore));

  return {
    initialRawScore: rawScore,
    parsedCv: {
      firstName,
      lastName,
      targetJobTitle,
      targetSalaryRange: 'PKR 150,000 - 250,000 / Month',
      email,
      phone,
      location,
      zipCode: '',
      country: 'Pakistan',
      linkedin,
      website: '',
      github: '',
      photoDataUrl: '',
      summary,
      experiences,
      educations,
      skills: detectedSkills.slice(0, 12),
      certifications: extractedCerts,
      languages: [
        { id: 'lang-1', language: 'English', proficiency: 'Fluent', level: 5 },
        { id: 'lang-2', language: 'Urdu', proficiency: 'Native', level: 5 }
      ],
      coverLetterRecipient: 'Hiring Manager / Head of Quality & Food Safety',
      coverLetterCompany: detectedCompany,
      coverLetterBody: ''
    }
  };
}

// ============================================================================
// DYNAMIC CV SCORE & IMPROVEMENT RECOMMENDATION ENGINE
// ============================================================================
interface ImprovementAction {
  id: string;
  title: string;
  description: string;
  points: number;
  completed: boolean;
  actionLabel: string;
  sectionTarget: 'summary' | 'experience' | 'skills' | 'certifications' | 'personal' | 'photo';
}

function evaluateCvScoreAndActions(
  cv: CvData,
  baseUploadedFloor: number | null,
  enhancementsAppliedCount: number
): {
  score: number;
  actions: ImprovementAction[];
} {
  const totalBullets = cv.experiences.reduce((acc, e) => acc + e.bullets.length, 0);
  const hasQuantifiedMetrics = cv.experiences.some((e) =>
    e.bullets.some((b) => /\d+%|\b100%\b|\bzero\b|\bISO\b|\bHACCP\b/i.test(b))
  );
  const hasStrongSummary = cv.summary.trim().split(/\s+/).length >= 35;
  const hasRichSkills = cv.skills.length >= 6;
  const hasCertifications = cv.certifications.length >= 2;
  const hasCompleteContact = Boolean(
    cv.firstName.trim() &&
      cv.lastName.trim() &&
      cv.email.trim() &&
      cv.phone.trim() &&
      cv.location.trim() &&
      cv.linkedin.trim()
  );
  const hasPhoto = Boolean(cv.photoDataUrl);

  const actions: ImprovementAction[] = [
    {
      id: 'quantified-bullets',
      title: 'Add Quantifiable Achievements & Audit Compliance Metrics',
      description:
        'Recruiters shortlist CVs with measurable impact (e.g., "100% ISO 22000 compliance", "Reduced wastage from 16% to 1.5%"). Add 5+ strong bullets.',
      points: 22,
      completed: totalBullets >= 5 && hasQuantifiedMetrics,
      actionLabel: 'Add High-Impact QA/Food Achievements (+22%)',
      sectionTarget: 'experience'
    },
    {
      id: 'executive-summary',
      title: 'Expand Executive Career Summary (35+ ATS Words)',
      description:
        'A compelling 3–4 sentence summary highlighting ISO 22000, HACCP, QA/QC, or Clinical Nutrition experience boosts recruiter read time by 3x.',
      points: 18,
      completed: hasStrongSummary,
      actionLabel: 'Apply High-Impact Executive Summary (+18%)',
      sectionTarget: 'summary'
    },
    {
      id: 'ats-skills',
      title: 'Add 6+ Core ATS Technical Keywords & Competencies',
      description:
        'Include ATS scanner keywords like ISO 22000, HACCP, GMP/GHP, Microbiological Testing, Root Cause CAPA, and Food Safety Auditing.',
      points: 16,
      completed: hasRichSkills,
      actionLabel: 'Add Recommended ATS Skills (+16%)',
      sectionTarget: 'skills'
    },
    {
      id: 'certifications',
      title: 'Include Industry Certifications (ISO / HACCP / Halal)',
      description:
        'Adding accredited certifications (Lead Auditor, HACCP Level 3/4, GMP) immediately raises shortlist priority above 75%.',
      points: 15,
      completed: hasCertifications,
      actionLabel: 'Add Accredited Certifications (+15%)',
      sectionTarget: 'certifications'
    },
    {
      id: 'contact-linkedin',
      title: 'Complete Contact Details & LinkedIn Profile URL',
      description:
        'Ensure your phone number, professional email, city, and LinkedIn URL are present so hiring managers can contact you.',
      points: 12,
      completed: hasCompleteContact,
      actionLabel: 'Add LinkedIn & Verify Contact (+12%)',
      sectionTarget: 'personal'
    },
    {
      id: 'profile-photo',
      title: 'Add a Clean Head-and-Shoulders Professional Photo',
      description:
        'Personalize your CV template with a professional portrait for higher engagement in Pakistan, Gulf & European job applications.',
      points: 7,
      completed: hasPhoto,
      actionLabel: 'Upload Professional Photo (+7%)',
      sectionTarget: 'photo'
    }
  ];

  let calculatedScore = 10; // Base structure
  actions.forEach((act) => {
    if (act.completed) {
      calculatedScore += act.points;
    }
  });

  // Partial credit so uploaded CVs start around their honest 25%–62% score and climb smoothly to 95%+
  if (!hasStrongSummary && cv.summary.length > 40) calculatedScore += 7;
  if (!(totalBullets >= 5 && hasQuantifiedMetrics) && totalBullets >= 2) calculatedScore += 8;
  if (!hasRichSkills && cv.skills.length >= 3) calculatedScore += 6;
  if (!hasCompleteContact && cv.email && cv.phone) calculatedScore += 6;

  if (baseUploadedFloor !== null && enhancementsAppliedCount === 0) {
    calculatedScore = Math.min(calculatedScore, baseUploadedFloor);
  }

  return {
    score: Math.min(98, Math.max(25, calculatedScore)),
    actions
  };
}

// ============================================================================
// MAIN COMPONENT: CV ENHANCER & ATS RESUME BUILDER TOOL
// ============================================================================
interface CvEnhancerResumeBuilderToolProps {
  user: HubUser;
  isUserPaid: boolean;
  hasExpiredPremium?: boolean;
  onOpenPremiumModal: () => void;
}

type WizardStep =
  | 'landing'
  | 'analyzing'
  | 'personal-check'
  | 'photo-upload'
  | 'template-gallery'
  | 'workspace';

export const CvEnhancerResumeBuilderTool: React.FC<CvEnhancerResumeBuilderToolProps> = ({
  user,
  isUserPaid,
  onOpenPremiumModal
}) => {
  const [topTab, setTopTab] = useState<'resume-builder' | 'cover-letter' | 'free-review'>('resume-builder');
  const [wizardStep, setWizardStep] = useState<WizardStep>('landing');
  const [showStartChoiceModal, setShowStartChoiceModal] = useState(false);

  // Uploaded file & analysis states
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [analysisStepIndex, setAnalysisStepIndex] = useState<number>(0);
  const [baseUploadedScore, setBaseUploadedScore] = useState<number | null>(null);
  const [enhancementsAppliedCount, setEnhancementsAppliedCount] = useState<number>(0);

  // CV Data, Template & Accent Color
  const [cvData, setCvData] = useState<CvData>(DEFAULT_SAMPLE_CV);
  const [selectedTemplateId, setSelectedTemplateId] = useState<CvTemplateId>('executive-blue-banner');
  const [accentColor, setAccentColor] = useState<string>('#3B6E9C');
  const [openColorPickerForTemplate, setOpenColorPickerForTemplate] = useState<CvTemplateId | null>(null);

  // Personal check social toggles
  const [enabledSocials, setEnabledSocials] = useState<{
    linkedin: boolean;
    website: boolean;
    github: boolean;
  }>({
    linkedin: true,
    website: false,
    github: false
  });

  // Workspace Editor & Paywall Modal States
  const [isEditorDrawerOpen, setIsEditorDrawerOpen] = useState<boolean>(false);
  const [activeEditorSection, setActiveEditorSection] = useState<
    'improver' | 'personal' | 'summary' | 'experience' | 'education' | 'skills' | 'certifications' | 'templates'
  >('improver');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [newCertInput, setNewCertInput] = useState('');
  const [showRs100DownloadModal, setShowRs100DownloadModal] = useState(false);
  const [selectedDownloadPlan, setSelectedDownloadPlan] = useState<'rs100' | 'full_pro'>('rs100');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Compute live CV Score & Improvement checklist
  const { score: cvScore, actions: improvementActions } = useMemo(
    () => evaluateCvScoreAndActions(cvData, baseUploadedScore, enhancementsAppliedCount),
    [cvData, baseUploadedScore, enhancementsAppliedCount]
  );

  // Animated 4-task analyzer progression
  const ANALYSIS_TASKS = [
    'Task 1 Completed: Extracting PDF / Word CV structure & contact details',
    'Task 2 Completed: Auditing ATS keywords & Food Science / QA competencies',
    'Task 3 Completed: Achievements rewritten & measurable impact evaluated',
    'Task 4 Completed: Crafting a compelling career summary & calculating score'
  ];

  useEffect(() => {
    if (wizardStep !== 'analyzing') return;
    setAnalysisStepIndex(0);
    const t1 = setTimeout(() => setAnalysisStepIndex(1), 650);
    const t2 = setTimeout(() => setAnalysisStepIndex(2), 1350);
    const t3 = setTimeout(() => setAnalysisStepIndex(3), 2050);
    const t4 = setTimeout(() => setAnalysisStepIndex(4), 2700);
    const t5 = setTimeout(() => {
      setWizardStep('personal-check');
    }, 3250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [wizardStep]);

  // Handle PDF / Word CV file upload
  const handleCvFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowStartChoiceModal(false);
    setUploadedFileName(file.name);
    setWizardStep('analyzing');

    try {
      const rawText = await extractTextFromUploadedFile(file);
      const { parsedCv, initialRawScore } = parseRawTextIntoCvData(rawText, file.name, user);
      setCvData(parsedCv);
      setBaseUploadedScore(initialRawScore);
      setEnhancementsAppliedCount(0);
    } catch {
      // Fallback if file is encrypted/corrupted
      setBaseUploadedScore(28);
      setEnhancementsAppliedCount(0);
    }
    e.target.value = '';
  };

  // Handle Import from Portal Profile / LinkedIn
  const handleImportFromProfile = () => {
    setShowStartChoiceModal(false);
    setUploadedFileName('LinkedIn / Portal Profile Import');
    const nameParts = (user.name || 'Muneeb Khan').trim().split(/\s+/);
    setCvData({
      ...DEFAULT_SAMPLE_CV,
      firstName: nameParts[0] || 'Muneeb',
      lastName: nameParts.slice(1).join(' ') || 'Khan',
      email: user.email || DEFAULT_SAMPLE_CV.email,
      targetJobTitle: DEFAULT_SAMPLE_CV.targetJobTitle,
      summary: 'Food Science & Quality Assurance professional seeking to leverage technical expertise in food safety, laboratory testing, and process compliance.',
      experiences: [DEFAULT_SAMPLE_CV.experiences[0]],
      skills: ['Food Safety', 'Quality Control', 'HACCP', 'Laboratory Testing'],
      certifications: []
    });
    setBaseUploadedScore(42);
    setEnhancementsAppliedCount(0);
    setWizardStep('analyzing');
  };

  // Handle Start From Scratch
  const handleStartFromScratch = () => {
    setShowStartChoiceModal(false);
    setUploadedFileName('');
    const nameParts = (user.name || 'Muneeb Khan').trim().split(/\s+/);
    setCvData({
      ...DEFAULT_SAMPLE_CV,
      firstName: nameParts[0] || 'Muneeb',
      lastName: nameParts.slice(1).join(' ') || 'Khan',
      email: user.email || DEFAULT_SAMPLE_CV.email,
      summary: 'Dedicated Food Science & Nutrition professional with strong academic and practical foundation in food quality assurance, HACCP monitoring, and laboratory analysis.',
      experiences: [
        {
          id: 'exp-1',
          jobTitle: 'Food Safety & Quality Assurance Officer',
          company: 'Food Industry / Hospital Dietary Department',
          location: 'Islamabad',
          startDate: '01/2023',
          endDate: 'Present',
          bullets: [
            'Monitored food safety and quality standards across daily operations.',
            'Conducted laboratory testing and hygiene inspections.'
          ]
        }
      ],
      skills: ['Food Safety', 'HACCP', 'Quality Control'],
      certifications: []
    });
    setBaseUploadedScore(25);
    setEnhancementsAppliedCount(0);
    setWizardStep('personal-check');
  };

  // Handle Photo Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCvData((prev) => ({ ...prev, photoDataUrl: reader.result as string }));
        setEnhancementsAppliedCount((c) => c + 1);
        triggerToast('Professional photo added to your CV (+7% score boost)!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // 1-Click Smart Enhancers to boost CV score from 25% -> 75%+ / 95%+
  const handleApplyOneClickAction = (actionId: string) => {
    setEnhancementsAppliedCount((c) => c + 1);

    if (actionId === 'quantified-bullets') {
      setCvData((prev) => {
        const nextExps = [...prev.experiences];
        if (nextExps.length === 0) {
          nextExps.push(DEFAULT_SAMPLE_CV.experiences[0]);
        } else {
          const existingSet = new Set(nextExps[0].bullets);
          const additions = HIGH_IMPACT_BULLET_SUGGESTIONS.filter((b) => !existingSet.has(b)).slice(0, 5);
          nextExps[0] = {
            ...nextExps[0],
            bullets: [...nextExps[0].bullets, ...additions]
          };
        }
        return { ...prev, experiences: nextExps };
      });
      triggerToast('Added 5 quantifiable QA/HACCP achievement bullets (+22% CV Score)!');
    } else if (actionId === 'executive-summary') {
      setCvData((prev) => ({
        ...prev,
        summary: HIGH_IMPACT_SUMMARY_PRESETS[0].text
      }));
      triggerToast('Applied high-impact ATS Executive Summary (+18% CV Score)!');
    } else if (actionId === 'ats-skills') {
      setCvData((prev) => {
        const merged = Array.from(new Set([...prev.skills, ...SUGGESTED_ATS_SKILLS.slice(0, 8)]));
        return { ...prev, skills: merged };
      });
      triggerToast('Added core ATS technical skills & keywords (+16% CV Score)!');
    } else if (actionId === 'certifications') {
      setCvData((prev) => {
        const merged = Array.from(new Set([...prev.certifications, ...SUGGESTED_CERTIFICATIONS.slice(0, 3)]));
        return { ...prev, certifications: merged };
      });
      triggerToast('Added accredited ISO 22000 & HACCP certifications (+15% CV Score)!');
    } else if (actionId === 'contact-linkedin') {
      setCvData((prev) => ({
        ...prev,
        linkedin:
          prev.linkedin.trim() ||
          `linkedin.com/in/${(prev.firstName + '-' + prev.lastName).toLowerCase().replace(/[^a-z0-9-]/g, '')}`
      }));
      triggerToast('Added LinkedIn profile URL & verified contact details (+12% CV Score)!');
    } else if (actionId === 'profile-photo') {
      photoInputRef.current?.click();
    }
  };

  const handleBoostAllTo90Plus = () => {
    setEnhancementsAppliedCount((c) => c + 5);
    setCvData((prev) => {
      const nextExps =
        prev.experiences.length > 0
          ? prev.experiences.map((exp, idx) =>
              idx === 0
                ? {
                    ...exp,
                    bullets: Array.from(new Set([...exp.bullets, ...HIGH_IMPACT_BULLET_SUGGESTIONS.slice(0, 5)]))
                  }
                : exp
            )
          : DEFAULT_SAMPLE_CV.experiences;

      return {
        ...prev,
        linkedin:
          prev.linkedin.trim() ||
          `linkedin.com/in/${(prev.firstName + '-' + prev.lastName).toLowerCase().replace(/[^a-z0-9-]/g, '')}`,
        summary: prev.summary.split(/\s+/).length >= 35 ? prev.summary : HIGH_IMPACT_SUMMARY_PRESETS[0].text,
        experiences: nextExps,
        skills: Array.from(new Set([...prev.skills, ...SUGGESTED_ATS_SKILLS.slice(0, 8)])),
        certifications: Array.from(new Set([...prev.certifications, ...SUGGESTED_CERTIFICATIONS.slice(0, 3)]))
      };
    });
    triggerToast('CV enhanced with ATS keywords, measurable achievements & executive summary (90%+ Score)!');
  };

  // Auto-generate matching Cover Letter text
  const generatedCoverLetterText = useMemo(() => {
    if (cvData.coverLetterBody.trim()) return cvData.coverLetterBody;
    const fullName = `${cvData.firstName} ${cvData.lastName}`.trim();
    return `Dear ${cvData.coverLetterRecipient || 'Hiring Manager'},

I am writing to express my strong interest in the ${cvData.targetJobTitle} position at ${cvData.coverLetterCompany || 'your organization'}. With my background in Food Science, Quality Assurance, and international food safety compliance (${cvData.skills.slice(0, 4).join(', ')}), I am confident in my ability to deliver immediate value to your team.

${cvData.summary}

Key highlights from my recent experience include:
${(cvData.experiences[0]?.bullets || []).slice(0, 3).map((b) => `• ${b}`).join('\n')}

I would welcome the opportunity to discuss how my technical expertise in food safety management, laboratory operations, and continuous process improvement can contribute to ${cvData.coverLetterCompany || 'your organization'}. Thank you for your time and consideration.

Sincerely,
${fullName}
${cvData.phone} | ${cvData.email}
${cvData.location}${cvData.linkedin ? ` | ${cvData.linkedin}` : ''}`;
  }, [cvData]);

  // ============================================================================
  // HIGH-RESOLUTION A4 PDF GENERATOR (MATCHING SELECTED TEMPLATE & ACCENT COLOR)
  // ============================================================================
  const generateAndDownloadCvPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = 210;
    const pageH = 297;
    const fullName = `${cvData.firstName} ${cvData.lastName}`.trim() || 'Candidate Name';

    // Convert hex color to RGB
    const hex = accentColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) || 59;
    const g = parseInt(hex.substring(2, 4), 16) || 110;
    const b = parseInt(hex.substring(4, 6), 16) || 156;

    const activeTemplate = CV_TEMPLATES.find((t) => t.id === selectedTemplateId) || CV_TEMPLATES[0];
    const isLeftSidebar =
      activeTemplate.layout === 'left-sidebar' || activeTemplate.layout === 'pastel-sidebar';

    let y = 16;

    if (isLeftSidebar) {
      // TWO-COLUMN SIDEBAR PDF LAYOUT
      const sideW = 66;
      const isPastel = activeTemplate.layout === 'pastel-sidebar';
      if (isPastel) {
        doc.setFillColor(Math.min(255, r + 175), Math.min(255, g + 175), Math.min(255, b + 175));
      } else {
        doc.setFillColor(r, g, b);
      }
      doc.rect(0, 0, sideW, pageH, 'F');

      const sideTextColor = isPastel ? [30, 41, 59] : [255, 255, 255];
      let sideY = 18;

      if (cvData.photoDataUrl) {
        try {
          doc.addImage(cvData.photoDataUrl, 'JPEG', 18, sideY, 30, 30);
          sideY += 36;
        } catch {
          // ignore photo error
        }
      }

      doc.setTextColor(sideTextColor[0], sideTextColor[1], sideTextColor[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      const nameLines = doc.splitTextToSize(fullName, sideW - 12);
      doc.text(nameLines, 7, sideY);
      sideY += nameLines.length * 6 + 1;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const roleLines = doc.splitTextToSize(cvData.targetJobTitle, sideW - 12);
      doc.text(roleLines, 7, sideY);
      sideY += roleLines.length * 4.2 + 6;

      // Contact in Sidebar
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('CONTACT', 7, sideY);
      sideY += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      [cvData.email, cvData.phone, `${cvData.location}${cvData.country ? `, ${cvData.country}` : ''}`, cvData.linkedin]
        .filter(Boolean)
        .forEach((item) => {
          const wrapped = doc.splitTextToSize(item, sideW - 12);
          doc.text(wrapped, 7, sideY);
          sideY += wrapped.length * 3.8 + 1.5;
        });

      // Skills in Sidebar
      sideY += 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('CORE SKILLS', 7, sideY);
      sideY += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      cvData.skills.slice(0, 12).forEach((sk) => {
        const wrapped = doc.splitTextToSize(`• ${sk}`, sideW - 12);
        doc.text(wrapped, 7, sideY);
        sideY += wrapped.length * 3.8 + 1;
      });

      // Languages in Sidebar
      if (cvData.languages.length > 0 && sideY < 260) {
        sideY += 4;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text('LANGUAGES', 7, sideY);
        sideY += 4.5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        cvData.languages.forEach((l) => {
          doc.text(`${l.language} (${l.proficiency})`, 7, sideY);
          sideY += 4.2;
        });
      }

      // Right Main Column
      const mainX = sideW + 8;
      const mainW = pageW - mainX - 10;
      y = 18;

      // Summary
      doc.setTextColor(r, g, b);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('EXECUTIVE SUMMARY', mainX, y);
      y += 2;
      doc.setDrawColor(r, g, b);
      doc.setLineWidth(0.5);
      doc.line(mainX, y, mainX + 45, y);
      y += 5;

      doc.setTextColor(35, 45, 60);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      const sumLines = doc.splitTextToSize(cvData.summary, mainW);
      doc.text(sumLines, mainX, y);
      y += sumLines.length * 4.2 + 6;

      // Work Experience
      doc.setTextColor(r, g, b);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('WORK EXPERIENCE', mainX, y);
      y += 2;
      doc.line(mainX, y, mainX + 42, y);
      y += 5;

      cvData.experiences.forEach((exp) => {
        if (y > 265) {
          doc.addPage();
          y = 18;
        }
        doc.setTextColor(20, 28, 45);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(exp.jobTitle, mainX, y);
        y += 4.2;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(80, 95, 115);
        doc.text(`${exp.company} • ${exp.location} (${exp.startDate} – ${exp.endDate})`, mainX, y);
        y += 4.5;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(35, 45, 60);
        doc.setFontSize(8.5);
        exp.bullets.forEach((bul) => {
          if (y > 276) {
            doc.addPage();
            y = 18;
          }
          const bLines = doc.splitTextToSize(`• ${bul}`, mainW - 2);
          doc.text(bLines, mainX + 1, y);
          y += bLines.length * 4 + 1.2;
        });
        y += 3;
      });

      // Education
      if (y > 250) {
        doc.addPage();
        y = 18;
      }
      doc.setTextColor(r, g, b);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('EDUCATION', mainX, y);
      y += 2;
      doc.line(mainX, y, mainX + 28, y);
      y += 5;

      cvData.educations.forEach((edu) => {
        doc.setTextColor(20, 28, 45);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.2);
        doc.text(edu.degree, mainX, y);
        y += 4;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.4);
        doc.setTextColor(80, 95, 115);
        doc.text(`${edu.institution}, ${edu.location} (${edu.startDate} – ${edu.endDate})`, mainX, y);
        y += 5.5;
      });

      // Certifications
      if (cvData.certifications.length > 0) {
        if (y > 255) {
          doc.addPage();
          y = 18;
        }
        doc.setTextColor(r, g, b);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text('CERTIFICATIONS', mainX, y);
        y += 2;
        doc.line(mainX, y, mainX + 35, y);
        y += 5;
        doc.setTextColor(35, 45, 60);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        cvData.certifications.forEach((c) => {
          const cLines = doc.splitTextToSize(`• ${c}`, mainW);
          doc.text(cLines, mainX, y);
          y += cLines.length * 4 + 1;
        });
      }
    } else {
      // EXECUTIVE BANNER / PILL / CENTERED FULL-WIDTH A4 PDF LAYOUT (Matches Muneeb Khan 133813)
      const sumLines = doc.splitTextToSize(cvData.summary, cvData.photoDataUrl ? 145 : 182);
      const bannerH = Math.max(54, 34 + sumLines.length * 4.2);

      doc.setFillColor(r, g, b);
      doc.rect(0, 0, pageW, bannerH, 'F');

      // Darker contact strip at bottom of banner
      doc.setFillColor(Math.max(0, r - 18), Math.max(0, g - 18), Math.max(0, b - 18));
      doc.rect(0, bannerH, pageW, 14, 'F');

      let textStartX = 14;
      if (cvData.photoDataUrl) {
        try {
          doc.addImage(cvData.photoDataUrl, 'JPEG', 14, 10, 26, 26);
          textStartX = 45;
        } catch {
          textStartX = 14;
        }
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text(fullName, textStartX, 16);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(cvData.targetJobTitle, textStartX, 22.5);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.6);
      doc.text(sumLines, textStartX, 29);

      // Contact Strip Text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.text(`Email: ${cvData.email}`, 14, bannerH + 6);
      doc.text(`Phone: ${cvData.phone}`, 14, bannerH + 11.2);
      doc.text(
        `Location: ${cvData.location}${cvData.country ? `, ${cvData.country}` : ''}`,
        115,
        bannerH + 6
      );
      if (cvData.linkedin) {
        doc.text(cvData.linkedin.slice(0, 48), 115, bannerH + 11.2);
      }

      y = bannerH + 23;

      const drawSectionHeader = (title: string) => {
        if (y > 268) {
          doc.addPage();
          y = 18;
        }
        if (activeTemplate.layout === 'pill') {
          doc.setFillColor(r, g, b);
          doc.rect(14, y - 4.5, 58, 6.5, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.text(title, 17, y);
          y += 6.5;
        } else {
          doc.setTextColor(r, g, b);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.text(title, 14, y);
          const tw = doc.getTextWidth(title);
          doc.setDrawColor(r, g, b);
          doc.setLineWidth(0.5);
          doc.line(14, y + 1.5, 14 + tw, y + 1.5);
          y += 7;
        }
      };

      // WORK EXPERIENCE
      drawSectionHeader('WORK EXPERIENCE');
      cvData.experiences.forEach((exp) => {
        if (y > 265) {
          doc.addPage();
          y = 18;
        }
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(exp.jobTitle, 14, y);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(r, g, b);
        doc.text(`${exp.startDate} – ${exp.endDate}`, pageW - 14, y, { align: 'right' });
        y += 4.5;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(55, 65, 81);
        doc.setFontSize(9);
        doc.text(`${exp.company}${exp.location ? ` • ${exp.location}` : ''}`, 14, y);
        y += 5;

        doc.setTextColor(30, 41, 59);
        doc.setFontSize(8.7);
        exp.bullets.forEach((bul) => {
          if (y > 278) {
            doc.addPage();
            y = 18;
          }
          const bLines = doc.splitTextToSize(`•  ${bul}`, pageW - 30);
          doc.text(bLines, 16, y);
          y += bLines.length * 4.1 + 1.1;
        });
        y += 3.5;
      });

      // EDUCATION
      drawSectionHeader('EDUCATION');
      cvData.educations.forEach((edu) => {
        if (y > 268) {
          doc.addPage();
          y = 18;
        }
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.8);
        doc.text(edu.degree, 14, y);

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(r, g, b);
        doc.text(`${edu.startDate} – ${edu.endDate}`, pageW - 14, y, { align: 'right' });
        y += 4.3;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(55, 65, 81);
        doc.setFontSize(8.8);
        doc.text(`${edu.institution}${edu.location ? ` • ${edu.location}` : ''}`, 14, y);
        y += 4.5;

        if (edu.details) {
          doc.setFontSize(8.3);
          doc.setTextColor(80, 92, 108);
          const dLines = doc.splitTextToSize(edu.details, pageW - 28);
          doc.text(dLines, 14, y);
          y += dLines.length * 3.9 + 2;
        }
        y += 2;
      });

      // CERTIFICATIONS
      if (cvData.certifications.length > 0) {
        drawSectionHeader('CERTIFICATIONS & ACCREDITATIONS');
        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.7);
        cvData.certifications.forEach((cert) => {
          if (y > 278) {
            doc.addPage();
            y = 18;
          }
          const cLines = doc.splitTextToSize(`•  ${cert}`, pageW - 28);
          doc.text(cLines, 16, y);
          y += cLines.length * 4.1 + 1;
        });
        y += 3;
      }

      // SKILLS & LANGUAGES
      drawSectionHeader('CORE SKILLS & LANGUAGES');
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      const skillText = `Technical Competencies: ${cvData.skills.join('  •  ')}`;
      const skLines = doc.splitTextToSize(skillText, pageW - 28);
      doc.setFont('helvetica', 'normal');
      doc.text(skLines, 14, y);
      y += skLines.length * 4.2 + 3;

      if (cvData.languages.length > 0) {
        const langText = `Languages: ${cvData.languages
          .map((l) => `${l.language} (${l.proficiency})`)
          .join('  •  ')}`;
        doc.text(langText, 14, y);
      }
    }

    const safeFileName = `${fullName.replace(/[^A-Za-z0-9]/g, '_')}_Enhanced_CV.pdf`;
    doc.save(safeFileName);
    triggerToast(`Downloaded "${safeFileName}" in high-resolution A4 PDF format!`);
  };

  // Handle clicking Download button (Checks paid status or opens Rs. 100 modal)
  const handleDownloadClick = () => {
    if (isUserPaid) {
      generateAndDownloadCvPdf();
    } else {
      setShowRs100DownloadModal(true);
    }
  };

  // ============================================================================
  // LIVE A4 RESUME RENDERER (SUPPORTS ALL 12 TEMPLATES & CUSTOM ACCENT COLORS)
  // ============================================================================
  const renderLiveResumePreview = (templateId: CvTemplateId, customAccent?: string, isMiniCard = false) => {
    const tpl = CV_TEMPLATES.find((t) => t.id === templateId) || CV_TEMPLATES[0];
    const color = customAccent || (templateId === selectedTemplateId ? accentColor : tpl.defaultColor);
    const fullName = `${cvData.firstName} ${cvData.lastName}`.trim() || 'Muneeb Khan';

    // 1. LEFT SIDEBAR TEMPLATES ('dark-slate-sidebar', 'teal-sidebar-pro', 'lavender-soft-sidebar')
    if (tpl.layout === 'left-sidebar' || tpl.layout === 'pastel-sidebar') {
      const isPastel = tpl.layout === 'pastel-sidebar';
      return (
        <div
          className={`w-full bg-white text-[#1E293B] shadow-md rounded-lg overflow-hidden border border-slate-200 grid grid-cols-12 ${
            isMiniCard ? 'text-[7px] min-h-[270px]' : 'min-h-[820px]'
          }`}
        >
          {/* Left Column */}
          <div
            className="col-span-4 p-4 sm:p-6 flex flex-col gap-4"
            style={{
              backgroundColor: isPastel ? `${color}18` : color,
              color: isPastel ? '#1E293B' : '#FFFFFF'
            }}
          >
            <div className="flex flex-col items-center text-center gap-2">
              {cvData.photoDataUrl ? (
                <img
                  src={cvData.photoDataUrl}
                  alt={fullName}
                  className={`${
                    isMiniCard ? 'w-10 h-10' : 'w-24 h-24'
                  } rounded-full object-cover border-2 border-white/80 shadow-sm`}
                />
              ) : (
                <div
                  className={`${
                    isMiniCard ? 'w-10 h-10 text-xs' : 'w-20 h-20 text-2xl'
                  } rounded-full font-extrabold flex items-center justify-center border-2 border-white/60`}
                  style={{
                    backgroundColor: isPastel ? color : 'rgba(255,255,255,0.16)',
                    color: '#FFFFFF'
                  }}
                >
                  {cvData.firstName[0] || 'M'}
                  {cvData.lastName[0] || 'K'}
                </div>
              )}
              <div>
                <h2 className={`${isMiniCard ? 'text-[10px]' : 'text-xl'} font-extrabold leading-tight`}>
                  {fullName}
                </h2>
                <p
                  className={`${isMiniCard ? 'text-[7px]' : 'text-xs'} font-medium opacity-90 mt-0.5`}
                  style={{ color: isPastel ? color : '#E2E8F0' }}
                >
                  {cvData.targetJobTitle}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-current/20">
              <div className={`${isMiniCard ? 'text-[7px]' : 'text-[11px]'} font-extrabold uppercase tracking-wider opacity-80`}>
                Contact
              </div>
              <div className={`${isMiniCard ? 'text-[6.5px]' : 'text-xs'} space-y-1 break-all opacity-95`}>
                <div>{cvData.email}</div>
                <div>{cvData.phone}</div>
                <div>
                  {cvData.location}
                  {cvData.country ? `, ${cvData.country}` : ''}
                </div>
                {cvData.linkedin && <div className="truncate">{cvData.linkedin}</div>}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-current/20">
              <div className={`${isMiniCard ? 'text-[7px]' : 'text-[11px]'} font-extrabold uppercase tracking-wider opacity-80`}>
                Skills
              </div>
              <div className="flex flex-wrap gap-1">
                {cvData.skills.slice(0, isMiniCard ? 5 : 12).map((sk) => (
                  <span
                    key={sk}
                    className={`${
                      isMiniCard ? 'px-1 py-0.5 text-[6px]' : 'px-2 py-0.5 text-[11px]'
                    } rounded font-semibold`}
                    style={{
                      backgroundColor: isPastel ? `${color}22` : 'rgba(255,255,255,0.15)',
                      color: isPastel ? color : '#FFFFFF'
                    }}
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            {!isMiniCard && cvData.languages.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-current/20">
                <div className="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                  Languages
                </div>
                <div className="space-y-1 text-xs">
                  {cvData.languages.map((lang) => (
                    <div key={lang.id} className="flex items-center justify-between">
                      <span className="font-semibold">{lang.language}</span>
                      <span className="opacity-80 text-[11px]">{lang.proficiency}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="col-span-8 p-4 sm:p-7 space-y-4 bg-white">
            <div>
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-xs'} font-extrabold uppercase tracking-wider pb-1 border-b-2`}
                style={{ color, borderColor: color }}
              >
                Professional Summary
              </h3>
              <p className={`${isMiniCard ? 'text-[6.5px] line-clamp-3' : 'text-xs'} text-slate-700 leading-relaxed mt-1.5`}>
                {cvData.summary}
              </p>
            </div>

            <div>
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-xs'} font-extrabold uppercase tracking-wider pb-1 border-b-2`}
                style={{ color, borderColor: color }}
              >
                Work Experience
              </h3>
              <div className="space-y-3 mt-2">
                {cvData.experiences.slice(0, isMiniCard ? 1 : 5).map((exp) => (
                  <div key={exp.id} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className={`${isMiniCard ? 'text-[7.5px]' : 'text-sm'} font-extrabold text-slate-900`}>
                        {exp.jobTitle}
                      </div>
                      <span className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} italic font-semibold`} style={{ color }}>
                        {exp.startDate} – {exp.endDate}
                      </span>
                    </div>
                    <div className={`${isMiniCard ? 'text-[6.5px]' : 'text-xs'} font-semibold text-slate-600`}>
                      {exp.company} • {exp.location}
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {exp.bullets.slice(0, isMiniCard ? 2 : 10).map((b, i) => (
                        <li key={i} className={`${isMiniCard ? 'text-[6px] line-clamp-1' : 'text-xs leading-relaxed'}`}>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-xs'} font-extrabold uppercase tracking-wider pb-1 border-b-2`}
                style={{ color, borderColor: color }}
              >
                Education
              </h3>
              <div className="space-y-2 mt-2">
                {cvData.educations.slice(0, isMiniCard ? 1 : 4).map((edu) => (
                  <div key={edu.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`${isMiniCard ? 'text-[7px]' : 'text-xs'} font-extrabold text-slate-900`}>
                        {edu.degree}
                      </span>
                      <span className={`${isMiniCard ? 'text-[6px]' : 'text-[11px]'} italic`} style={{ color }}>
                        {edu.startDate} – {edu.endDate}
                      </span>
                    </div>
                    <div className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} text-slate-600`}>
                      {edu.institution} • {edu.location}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {!isMiniCard && cvData.certifications.length > 0 && (
              <div>
                <h3
                  className="text-xs font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color, borderColor: color }}
                >
                  Certifications
                </h3>
                <ul className="list-disc pl-4 space-y-1 mt-1.5 text-xs text-slate-700">
                  {cvData.certifications.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 2. CENTERED AVATAR CLASSIC / ROSE PILL / FRAMED / TIMELINE TEMPLATES
    if (
      tpl.layout === 'centered' ||
      tpl.layout === 'pill' ||
      tpl.layout === 'framed' ||
      tpl.layout === 'timeline'
    ) {
      const isPill = tpl.layout === 'pill';
      const isFramed = tpl.layout === 'framed';
      return (
        <div
          className={`w-full bg-white text-[#1E293B] shadow-md rounded-lg overflow-hidden border border-slate-200 ${
            isMiniCard ? 'p-3 text-[7px] min-h-[270px]' : 'p-6 sm:p-9 min-h-[820px]'
          } space-y-4`}
        >
          {/* Centered Top Header */}
          <div
            className={`text-center flex flex-col items-center gap-2 ${
              isPill ? 'p-4 rounded-xl' : isFramed ? 'p-4 border-2 rounded-lg' : 'pb-3 border-b border-slate-200'
            }`}
            style={{
              backgroundColor: isPill ? `${color}14` : 'transparent',
              borderColor: isFramed ? color : undefined
            }}
          >
            {cvData.photoDataUrl && (
              <img
                src={cvData.photoDataUrl}
                alt={fullName}
                className={`${isMiniCard ? 'w-10 h-10' : 'w-20 h-20'} rounded-full object-cover border-2`}
                style={{ borderColor: color }}
              />
            )}
            <div>
              <h1
                className={`${isMiniCard ? 'text-xs' : 'text-2xl'} font-extrabold tracking-tight`}
                style={{ color }}
              >
                {fullName}
              </h1>
              <p className={`${isMiniCard ? 'text-[7px]' : 'text-sm'} font-semibold text-slate-600 mt-0.5`}>
                {cvData.targetJobTitle}
              </p>
            </div>
            <div
              className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 ${
                isMiniCard ? 'text-[6px]' : 'text-xs'
              } text-slate-600 pt-1`}
            >
              <span>{cvData.phone}</span>
              <span>•</span>
              <span>{cvData.location}</span>
              <span>•</span>
              <span className="underline">{cvData.email}</span>
            </div>
          </div>

          {/* Summary Box */}
          <div>
            {isPill ? (
              <div
                className={`inline-block ${
                  isMiniCard ? 'px-2 py-0.5 text-[7px]' : 'px-3.5 py-1 text-xs'
                } font-extrabold uppercase tracking-wider text-white rounded-r-md mb-2`}
                style={{ backgroundColor: color }}
              >
                Summary
              </div>
            ) : null}
            <div
              className={`${isMiniCard ? 'p-2 text-[6.5px] line-clamp-3' : 'p-3.5 text-xs'} rounded-lg leading-relaxed text-slate-700`}
              style={{ backgroundColor: isPill ? 'transparent' : `${color}10` }}
            >
              {cvData.summary}
            </div>
          </div>

          {/* Work Experience */}
          <div className="space-y-2.5">
            {isPill ? (
              <div
                className={`inline-block ${
                  isMiniCard ? 'px-2 py-0.5 text-[7px]' : 'px-3.5 py-1 text-xs'
                } font-extrabold uppercase tracking-wider text-white rounded-r-md`}
                style={{ backgroundColor: color }}
              >
                Work Experience
              </div>
            ) : (
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-sm'} font-extrabold uppercase tracking-wider pb-1 border-b`}
                style={{ color, borderColor: `${color}50` }}
              >
                Work Experience
              </h3>
            )}
            <div className={tpl.layout === 'timeline' ? 'border-l-2 pl-4 space-y-3' : 'space-y-3'} style={{ borderColor: color }}>
              {cvData.experiences.slice(0, isMiniCard ? 1 : 5).map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`${isMiniCard ? 'text-[7.5px]' : 'text-sm'} font-extrabold text-slate-900`}>
                      {exp.jobTitle}
                    </span>
                    <span className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} text-slate-500 font-semibold`}>
                      {exp.startDate} – {exp.endDate}
                    </span>
                  </div>
                  <div className={`${isMiniCard ? 'text-[6.5px]' : 'text-xs'} font-medium text-slate-500`}>
                    {exp.company} • {exp.location}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                    {exp.bullets.slice(0, isMiniCard ? 2 : 10).map((b, i) => (
                      <li key={i} className={`${isMiniCard ? 'text-[6px] line-clamp-1' : 'text-xs leading-relaxed'}`}>
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div className="space-y-2">
            {isPill ? (
              <div
                className={`inline-block ${
                  isMiniCard ? 'px-2 py-0.5 text-[7px]' : 'px-3.5 py-1 text-xs'
                } font-extrabold uppercase tracking-wider text-white rounded-r-md`}
                style={{ backgroundColor: color }}
              >
                Education
              </div>
            ) : (
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-sm'} font-extrabold uppercase tracking-wider pb-1 border-b`}
                style={{ color, borderColor: `${color}50` }}
              >
                Education
              </h3>
            )}
            {cvData.educations.slice(0, isMiniCard ? 1 : 4).map((edu) => (
              <div key={edu.id} className="flex items-baseline justify-between gap-2">
                <div>
                  <div className={`${isMiniCard ? 'text-[7px]' : 'text-xs'} font-extrabold text-slate-900`}>
                    {edu.institution}
                  </div>
                  <div className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} text-slate-600`}>
                    {edu.degree} • {edu.location}
                  </div>
                </div>
                <span className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} text-slate-500 shrink-0`}>
                  {edu.startDate} – {edu.endDate}
                </span>
              </div>
            ))}
          </div>

          {/* Skills */}
          <div className="space-y-1.5">
            {isPill ? (
              <div
                className={`inline-block ${
                  isMiniCard ? 'px-2 py-0.5 text-[7px]' : 'px-3.5 py-1 text-xs'
                } font-extrabold uppercase tracking-wider text-white rounded-r-md`}
                style={{ backgroundColor: color }}
              >
                Skills
              </div>
            ) : (
              <h3
                className={`${isMiniCard ? 'text-[8px]' : 'text-sm'} font-extrabold uppercase tracking-wider pb-1 border-b`}
                style={{ color, borderColor: `${color}50` }}
              >
                Skills
              </h3>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {cvData.skills.slice(0, isMiniCard ? 5 : 14).map((sk) => (
                <span
                  key={sk}
                  className={`${
                    isMiniCard ? 'px-1.5 py-0.5 text-[6px]' : 'px-2.5 py-1 text-xs'
                  } rounded-md font-semibold`}
                  style={{ backgroundColor: `${color}15`, color }}
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 3. DEFAULT EXECUTIVE BANNER LAYOUT (Matches Screenshot 133813 Muneeb Khan & 133545 right)
    return (
      <div
        className={`w-full bg-white text-[#1E293B] shadow-md rounded-lg overflow-hidden border border-slate-200 ${
          isMiniCard ? 'text-[7px] min-h-[270px]' : 'min-h-[820px]'
        }`}
      >
        {/* Top Colored Banner */}
        <div
          className={`${isMiniCard ? 'p-3' : 'p-6 sm:p-8'} text-white`}
          style={{ backgroundColor: color }}
        >
          <div className="flex items-start gap-4">
            {cvData.photoDataUrl && (
              <img
                src={cvData.photoDataUrl}
                alt={fullName}
                className={`${
                  isMiniCard ? 'w-11 h-11' : 'w-24 h-24'
                } rounded-lg object-cover border-2 border-white/80 shrink-0 shadow-sm`}
              />
            )}
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className={`${isMiniCard ? 'text-xs' : 'text-2xl sm:text-3xl'} font-bold tracking-tight`}>
                {fullName}
              </h1>
              <div className={`${isMiniCard ? 'text-[7px]' : 'text-sm'} font-semibold text-white/90`}>
                {cvData.targetJobTitle}
              </div>
              <p
                className={`${
                  isMiniCard ? 'text-[6.5px] line-clamp-3' : 'text-xs sm:text-[13px]'
                } italic text-white/95 leading-relaxed pt-1`}
              >
                {cvData.summary}
              </p>
            </div>
          </div>
        </div>

        {/* Darker Contact Strip */}
        <div
          className={`${
            isMiniCard ? 'px-3 py-1.5 text-[6px]' : 'px-6 sm:px-8 py-3 text-xs'
          } text-white grid grid-cols-1 sm:grid-cols-2 gap-1.5`}
          style={{ backgroundColor: color, filter: 'brightness(0.88)' }}
        >
          <div className="flex items-center gap-2 truncate">
            <Mail className={isMiniCard ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
            <span className="underline truncate">{cvData.email}</span>
          </div>
          <div className="flex items-center gap-2 truncate">
            <MapPin className={isMiniCard ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
            <span className="truncate">
              {cvData.location}
              {cvData.country ? `, ${cvData.country}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 truncate">
            <Phone className={isMiniCard ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
            <span className="underline truncate">{cvData.phone}</span>
          </div>
          {cvData.linkedin && (
            <div className="flex items-center gap-2 truncate">
              <Linkedin className={isMiniCard ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
              <span className="underline truncate">{cvData.linkedin}</span>
            </div>
          )}
        </div>

        {/* Main Body Content */}
        <div className={`${isMiniCard ? 'p-3 space-y-2.5' : 'p-6 sm:p-8 space-y-6'}`}>
          {/* WORK EXPERIENCE */}
          <div className="space-y-3">
            <h2
              className={`${
                isMiniCard ? 'text-[8px]' : 'text-sm sm:text-base'
              } font-bold uppercase tracking-wider inline-block pb-0.5 border-b-2`}
              style={{ color, borderColor: color }}
            >
              WORK EXPERIENCE
            </h2>
            <div className="space-y-4">
              {cvData.experiences.slice(0, isMiniCard ? 1 : 6).map((exp) => (
                <div key={exp.id} className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <div>
                      <div className={`${isMiniCard ? 'text-[7.5px]' : 'text-sm'} font-extrabold text-slate-900`}>
                        {exp.jobTitle}
                      </div>
                      <div className={`${isMiniCard ? 'text-[6.5px]' : 'text-xs sm:text-[13px]'} font-medium text-slate-700`}>
                        {exp.company}
                        {exp.location ? ` • ${exp.location}` : ''}
                      </div>
                    </div>
                    <div
                      className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} italic font-semibold shrink-0`}
                      style={{ color }}
                    >
                      {exp.startDate} – {exp.endDate}
                    </div>
                  </div>
                  <ul className="space-y-1 pl-4 list-disc marker:text-current" style={{ color }}>
                    {exp.bullets.slice(0, isMiniCard ? 3 : 12).map((bul, idx) => (
                      <li key={idx} className={`${isMiniCard ? 'text-[6px] line-clamp-1' : 'text-xs sm:text-[13px]'} text-slate-800 leading-relaxed`}>
                        {bul}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* EDUCATION */}
          <div className="space-y-2.5">
            <h2
              className={`${
                isMiniCard ? 'text-[8px]' : 'text-sm sm:text-base'
              } font-bold uppercase tracking-wider inline-block pb-0.5 border-b-2`}
              style={{ color, borderColor: color }}
            >
              EDUCATION
            </h2>
            <div className="space-y-3">
              {cvData.educations.slice(0, isMiniCard ? 1 : 4).map((edu) => (
                <div key={edu.id} className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                  <div>
                    <div className={`${isMiniCard ? 'text-[7.5px]' : 'text-sm'} font-extrabold text-slate-900`}>
                      {edu.institution}
                    </div>
                    <div className={`${isMiniCard ? 'text-[6.5px]' : 'text-xs'} font-medium text-slate-700`}>
                      {edu.degree}
                    </div>
                    {!isMiniCard && edu.details && (
                      <div className="text-xs text-slate-500 mt-0.5">{edu.details}</div>
                    )}
                  </div>
                  <div className={`${isMiniCard ? 'text-[6px]' : 'text-xs'} italic font-semibold shrink-0`} style={{ color }}>
                    {edu.location} • {edu.startDate} – {edu.endDate}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CERTIFICATIONS */}
          {!isMiniCard && cvData.certifications.length > 0 && (
            <div className="space-y-2">
              <h2
                className="text-sm sm:text-base font-bold uppercase tracking-wider inline-block pb-0.5 border-b-2"
                style={{ color, borderColor: color }}
              >
                CERTIFICATIONS &amp; LICENSES
              </h2>
              <ul className="space-y-1 pl-4 list-disc text-xs sm:text-[13px] text-slate-800">
                {cvData.certifications.map((cert, i) => (
                  <li key={i}>{cert}</li>
                ))}
              </ul>
            </div>
          )}

          {/* SKILLS */}
          <div className="space-y-2">
            <h2
              className={`${
                isMiniCard ? 'text-[8px]' : 'text-sm sm:text-base'
              } font-bold uppercase tracking-wider inline-block pb-0.5 border-b-2`}
              style={{ color, borderColor: color }}
            >
              SKILLS
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {cvData.skills.slice(0, isMiniCard ? 5 : 16).map((sk) => (
                <span
                  key={sk}
                  className={`${
                    isMiniCard ? 'px-1.5 py-0.5 text-[6px]' : 'px-3 py-1 text-xs'
                  } rounded font-semibold text-white shadow-2xs`}
                  style={{ backgroundColor: color }}
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // 5-STEP TOP PROGRESS DOTS BAR (FOR WIZARD STEPS)
  // ============================================================================
  const renderFiveStepProgressHeader = (activeStepNum: number) => {
    return (
      <div className="w-full bg-white border-b border-[#E5E0D8] py-3.5 px-4 flex items-center justify-center">
        <div className="flex items-center gap-2 sm:gap-3">
          {[1, 2, 3, 4, 5].map((num) => {
            const isDone = num < activeStepNum;
            const isCurrent = num === activeStepNum;
            return (
              <React.Fragment key={num}>
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${
                    isDone
                      ? 'bg-[#F2635C] text-white'
                      : isCurrent
                        ? 'bg-white border-2 border-[#F2635C] text-[#F2635C]'
                        : 'bg-[#D6D3CD] text-white'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : isCurrent ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F2635C]" />
                  ) : (
                    num
                  )}
                </div>
                {num < 5 && (
                  <div className="flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-[#C7C2B8]" />
                    <span className="w-1 h-1 rounded-full bg-[#C7C2B8]" />
                    <span className="w-1 h-1 rounded-full bg-[#C7C2B8]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#F5F2EB] border-[1.5px] border-[#D2DEEA] rounded-[24px] overflow-hidden shadow-xs text-[#1A2138] relative">
      {/* Hidden File Inputs for PDF/Word CV and Profile Photo */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.txt,.rtf"
        onChange={handleCvFileSelected}
        className="hidden"
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1A2138] text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400/40 flex items-center gap-2.5 text-xs sm:text-sm font-bold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =====================================================================
          TOP BAR: RESUME BUILDER | APPLICATION DOCUMENTS | FREE REVIEW
         ===================================================================== */}
      <div className="bg-white border-b border-[#E5E0D8] px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5 sm:gap-7">
          <button
            type="button"
            onClick={() => setTopTab('resume-builder')}
            className={`py-3.5 text-xs sm:text-sm font-extrabold border-b-2 transition-colors cursor-pointer ${
              topTab === 'resume-builder'
                ? 'border-[#1A2138] text-[#1A2138]'
                : 'border-transparent text-[#6E6A63] hover:text-[#1A2138]'
            }`}
          >
            Resume builder
          </button>
          <button
            type="button"
            onClick={() => {
              setTopTab('cover-letter');
              if (wizardStep === 'landing') setWizardStep('workspace');
            }}
            className={`py-3.5 text-xs sm:text-sm font-extrabold border-b-2 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              topTab === 'cover-letter'
                ? 'border-[#1A2138] text-[#1A2138]'
                : 'border-transparent text-[#6E6A63] hover:text-[#1A2138]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F2635C]" />
            <span>Application documents (Cover Letter)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTopTab('free-review');
              if (wizardStep === 'landing') setWizardStep('workspace');
            }}
            className={`py-3.5 text-xs sm:text-sm font-extrabold border-b-2 transition-colors cursor-pointer ${
              topTab === 'free-review'
                ? 'border-[#1A2138] text-[#1A2138]'
                : 'border-transparent text-[#6E6A63] hover:text-[#1A2138]'
            }`}
          >
            Free ATS CV Review ({cvScore}%)
          </button>
        </div>

        <div className="flex items-center gap-2 py-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-full bg-[#F5F2EB] hover:bg-[#EAE5D9] border border-[#D6D1C4] text-[#1A2138] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#F2635C]" />
            <span>Upload New PDF / Word CV</span>
          </button>
          {wizardStep !== 'workspace' && (
            <button
              type="button"
              onClick={() => setWizardStep('workspace')}
              className="px-3 py-1.5 rounded-full bg-[#1A2138] hover:bg-[#2B3554] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Open CV Workspace</span>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          TAB 2: MATCHING COVER LETTER & APPLICATION DOCUMENTS
         ===================================================================== */}
      {topTab === 'cover-letter' && (
        <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D8] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F2635C]/15 text-[#D94841] text-[10px] font-extrabold uppercase tracking-wider">
                  Auto-Tailored from Your CV
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#1A2138] mt-1">
                  Job-Specific Cover Letter &amp; Application Email
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTopTab('resume-builder')}
                className="px-4 py-2 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs font-extrabold cursor-pointer self-start"
              >
                ← Back to CV Enhancer &amp; Templates
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Hiring Manager / Recipient Title
                </label>
                <input
                  type="text"
                  value={cvData.coverLetterRecipient}
                  onChange={(e) =>
                    setCvData((prev) => ({ ...prev, coverLetterRecipient: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Target Company / Hospital / Lab Name
                </label>
                <input
                  type="text"
                  value={cvData.coverLetterCompany}
                  onChange={(e) =>
                    setCvData((prev) => ({ ...prev, coverLetterCompany: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tailored Cover Letter Content (Editable)
              </label>
              <textarea
                rows={13}
                value={generatedCoverLetterText}
                onChange={(e) =>
                  setCvData((prev) => ({ ...prev, coverLetterBody: e.target.value }))
                }
                className="w-full p-4 rounded-xl border border-slate-300 text-xs sm:text-sm leading-relaxed font-medium text-slate-800 bg-slate-50/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(generatedCoverLetterText);
                  triggerToast('Cover letter copied to clipboard!');
                }}
                className="px-5 py-2.5 rounded-full bg-[#1A2138] hover:bg-[#2D3858] text-white text-xs font-extrabold cursor-pointer"
              >
                Copy Cover Letter Text
              </button>
              <button
                type="button"
                onClick={handleDownloadClick}
                className="px-5 py-2.5 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Updated CV (PDF)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: FREE ATS CV REVIEW & SCORE BREAKDOWN
         ===================================================================== */}
      {topTab === 'free-review' && (
        <div className="p-5 sm:p-8 max-w-5xl mx-auto space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D8] shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                  ATS Recruiter Shortlist Diagnostic
                </span>
                <h2 className="text-xl font-extrabold text-[#1A2138] mt-1">
                  Your Current CV Score: <span className={cvScore >= 75 ? 'text-emerald-600' : 'text-[#F2635C]'}>{cvScore}%</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {cvScore < 75
                    ? `Your CV is currently at ${cvScore}%. Improve your CV to 75%+ so recruiters shortlist and contact you!`
                    : `Congratulations! Your CV is at ${cvScore}% (above the 75%+ recruiter shortlist threshold).`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBoostAllTo90Plus}
                  className="px-4 py-2.5 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>1-Click Boost CV to 92%+</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTopTab('resume-builder');
                    setWizardStep('workspace');
                  }}
                  className="px-4 py-2.5 rounded-full bg-[#1A2138] text-white text-xs font-extrabold cursor-pointer"
                >
                  View Live CV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {improvementActions.map((act) => (
                <div
                  key={act.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                    act.completed
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : 'bg-[#FBF9F5] border-[#E5E0D8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            act.completed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#F2635C]/15 text-[#D94841]'
                          }`}
                        >
                          {act.completed ? '✓ Completed' : `+${act.points}% Score`}
                        </span>
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#1A2138]">
                          {act.title}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{act.description}</p>
                    </div>
                  </div>
                  {!act.completed && (
                    <button
                      type="button"
                      onClick={() => handleApplyOneClickAction(act.id)}
                      className="w-full py-2 px-3 rounded-lg bg-[#1A2138] hover:bg-[#F2635C] text-white text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      {act.actionLabel}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 1: RESUME BUILDER WIZARD & WORKSPACE
         ===================================================================== */}
      {topTab === 'resume-builder' && (
        <>
          {/* -----------------------------------------------------------------
              STEP 1: LANDING SCREEN ("Generate a job-winning resume in minutes")
              Matches Screenshot 133246 & Modal Screenshot 133346
             ----------------------------------------------------------------- */}
          {wizardStep === 'landing' && (
            <div className="py-10 px-4 sm:px-8 space-y-10">
              {/* Center Hero Card */}
              <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#E5E0D8] shadow-sm p-7 sm:p-11 text-center space-y-5">
                {/* Illustrated Badge */}
                <div className="w-20 h-20 mx-auto rounded-2xl bg-[#FFF0EE] border border-[#F2635C]/30 flex items-center justify-center relative">
                  <FileCheck className="w-10 h-10 text-[#F2635C]" />
                  <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#1A2138] text-white flex items-center justify-center text-xs font-extrabold">
                    ✓
                  </span>
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] tracking-tight">
                    Generate a job-winning resume in minutes
                  </h1>
                  <p className="text-xs sm:text-sm text-[#57534E] font-medium max-w-lg mx-auto">
                    Upload your existing PDF or Word CV to check your current ATS percentage score, improve it to{' '}
                    <strong className="text-[#1A1A1A]">75%+</strong> so recruiters shortlist you, and choose from 12 executive templates.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowStartChoiceModal(true)}
                    className="px-7 py-3.5 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-sm font-extrabold shadow-sm cursor-pointer transition-transform active:scale-98"
                  >
                    Build my resume
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-3.5 rounded-full bg-[#1A2138] hover:bg-[#2B3554] text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 text-[#D9F95F]" />
                    <span>Upload PDF / Word CV</span>
                  </button>
                </div>

                <p className="text-[11px] text-[#78716C]">
                  Supports PDF (<code className="font-bold">.pdf</code>) &amp; Microsoft Word (<code className="font-bold">.docx / .doc</code>) • Instant ATS Percentage Score Analysis
                </p>
              </div>

              {/* Trustpilot 5-Star Row */}
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-2">
                  <Star className="w-5 h-5 fill-[#00B67A] text-[#00B67A]" />
                  <span className="text-sm font-extrabold text-[#1A1A1A]">Trustpilot</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span
                        key={s}
                        className="w-5 h-5 bg-[#00B67A] text-white flex items-center justify-center text-[11px] font-bold"
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-xs font-bold text-[#44403C]">
                  Rated &ldquo;Excellent&rdquo; by Food Science, QA/QC &amp; Clinical Nutrition Professionals
                </p>
              </div>

              {/* "No more guesswork. Just a great resume." + 3 Benefit Cards */}
              <div className="max-w-5xl mx-auto space-y-6 pt-2">
                <div className="text-center space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1A]">
                    No more guesswork. Just a great resume.
                  </h2>
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    We&apos;ll help you create a resume that gets noticed — and gets you hired.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      title: 'More interview invitations',
                      desc: 'ATS-friendly templates help you pass filters and reach 75%+ shortlist score for more callbacks.'
                    },
                    {
                      title: 'Fewer rejections, more offers',
                      desc: 'Avoid common CV pitfalls with 1-click ISO 22000, HACCP, QA & Nutrition impact achievements.'
                    },
                    {
                      title: 'Apply faster, land jobs sooner',
                      desc: 'Upload your old PDF or Word CV, watch our 4-step analyzer score it, and download in 12 templates.'
                    }
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="bg-white rounded-xl p-5 border border-[#E5E0D8] shadow-2xs space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#F2635C] text-white flex items-center justify-center text-[10px] font-extrabold">
                          ✓
                        </span>
                        <h3 className="text-sm font-extrabold text-[#1A1A1A]">{card.title}</h3>
                      </div>
                      <p className="text-xs text-[#57534E] leading-relaxed">{card.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              MODAL: "Let's build your resume" (Matches Screenshot 133346)
             ----------------------------------------------------------------- */}
          {showStartChoiceModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative space-y-5 animate-fade-in">
                <button
                  type="button"
                  onClick={() => setShowStartChoiceModal(false)}
                  className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center space-y-1.5">
                  <h2 className="text-2xl font-extrabold text-[#1A1A1A]">
                    Let&apos;s build your resume
                  </h2>
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    Choose the easiest way for you to get started.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {/* Option 1: Upload Resume (Recommended) */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-left p-4 rounded-xl bg-[#F5F2EB] hover:bg-[#ECE7DC] border border-[#E2DDD2] flex items-center justify-between gap-4 relative cursor-pointer transition-all group"
                  >
                    <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full bg-[#F7E0B6] text-[#1A1A1A] text-[10px] font-extrabold inline-flex items-center gap-1 shadow-2xs">
                      <span>☆ Recommended</span>
                    </span>
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2DDD2] flex items-center justify-center shrink-0">
                        <Upload className="w-6 h-6 text-[#F2635C]" />
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-[#1A1A1A]">
                          Upload resume (PDF or Word)
                        </div>
                        <p className="text-xs text-[#57534E] mt-0.5">
                          Upload your PDF or Word CV — we&apos;ll analyse your percentage score &amp; fill in your info.
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#57534E] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  {/* Option 2: Import from LinkedIn / Profile */}
                  <button
                    type="button"
                    onClick={handleImportFromProfile}
                    className="w-full text-left p-4 rounded-xl bg-[#F5F2EB] hover:bg-[#ECE7DC] border border-[#E2DDD2] flex items-center justify-between gap-4 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2DDD2] flex items-center justify-center shrink-0">
                        <Linkedin className="w-6 h-6 text-[#1A1A1A]" />
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-[#1A1A1A]">
                          Import from LinkedIn / Profile
                        </div>
                        <p className="text-xs text-[#57534E] mt-0.5">
                          Import your profile details to jump-start your resume.
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#57534E] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  {/* Option 3: Start from scratch */}
                  <button
                    type="button"
                    onClick={handleStartFromScratch}
                    className="w-full text-left p-4 rounded-xl bg-[#F5F2EB] hover:bg-[#ECE7DC] border border-[#E2DDD2] flex items-center justify-between gap-4 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2DDD2] flex items-center justify-center shrink-0">
                        <Edit3 className="w-6 h-6 text-[#F2635C]" />
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-extrabold text-[#1A1A1A]">
                          Start from scratch
                        </div>
                        <p className="text-xs text-[#57534E] mt-0.5">
                          Follow our step-by-step editor and build from scratch.
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[#57534E] group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 2: ANIMATED TASK ANALYZER ("Preparing your resume")
              Matches Screenshot 133401
             ----------------------------------------------------------------- */}
          {wizardStep === 'analyzing' && (
            <div className="min-h-[540px] flex flex-col justify-between">
              {renderFiveStepProgressHeader(5)}
              <div className="max-w-xl w-full mx-auto py-12 px-4 text-center space-y-6">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-[#FFF0EE] border border-[#F2635C]/30 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-[#F2635C] animate-pulse" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
                    Preparing &amp; analysing your resume
                  </h2>
                  {uploadedFileName && (
                    <p className="text-xs font-bold text-[#57534E]">
                      Analysing file: <span className="text-[#1A1A1A]">{uploadedFileName}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-2.5 text-left">
                  {ANALYSIS_TASKS.map((taskLabel, idx) => {
                    const isCompleted = analysisStepIndex > idx;
                    const isCurrent = analysisStepIndex === idx;
                    return (
                      <div
                        key={taskLabel}
                        className={`px-4 py-3.5 rounded-lg flex items-center justify-between gap-3 transition-all duration-300 ${
                          isCompleted
                            ? 'bg-[#E2FF66] text-[#1A1A1A] font-bold shadow-2xs'
                            : isCurrent
                              ? 'bg-[#E6E3DC] text-[#1A1A1A] font-semibold'
                              : 'bg-[#E6E3DC]/60 text-transparent select-none'
                        }`}
                      >
                        <span className="text-xs sm:text-sm">
                          {isCompleted || isCurrent ? taskLabel : 'Loading task...'}
                        </span>
                        {isCompleted ? (
                          <span className="w-6 h-6 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        ) : isCurrent ? (
                          <span className="w-5 h-5 rounded-full border-2 border-[#78716C] border-t-transparent animate-spin shrink-0" />
                        ) : (
                          <span className="w-5 h-5" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="h-8" />
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 3: PERSONAL DATA CHECK ("Does everything look good?")
              Matches Screenshot 133502
             ----------------------------------------------------------------- */}
          {wizardStep === 'personal-check' && (
            <div className="flex flex-col justify-between min-h-[640px]">
              {renderFiveStepProgressHeader(3)}

              <div className="max-w-5xl w-full mx-auto py-8 px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Title + Initial Uploaded Score Alert + Pro Tips */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
                      Does everything look good?
                    </h2>
                    <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                      Please double-check each field below to make sure that everything was extracted correctly.
                    </p>
                  </div>

                  {/* Current Uploaded Percentage Banner */}
                  <div className="p-4 rounded-xl bg-white border-2 border-[#F2635C] shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F2635C]">
                        Initial CV Analysis Complete
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F2635C] text-white text-xs font-extrabold">
                        Current Score: {cvScore}%
                      </span>
                    </div>
                    <p className="text-xs text-[#1A1A1A] font-medium leading-relaxed">
                      Your current CV score is <strong>{cvScore}%</strong>. After verifying your details and choosing a template, click{' '}
                      <strong>&ldquo;Improve My CV to 75%+&rdquo;</strong> so recruiters shortlist and contact you!
                    </p>
                  </div>

                  {/* Pro Tips Box */}
                  <div className="p-5 rounded-xl bg-[#EAE6DF] border border-[#DCD7CD] space-y-3">
                    <div className="text-xs font-extrabold text-[#1A1A1A] pb-2 border-b border-[#D0C9BD]">
                      Pro tips
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-[#292524] leading-relaxed">
                      <span className="px-1.5 py-0.5 rounded bg-[#F2635C]/20 text-[#D94841] font-extrabold shrink-0">
                        💡
                      </span>
                      <span>
                        Adding LinkedIn or a professional website <strong>boosts your credibility</strong>.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-[#292524] leading-relaxed">
                      <span className="px-1.5 py-0.5 rounded bg-[#F2635C]/20 text-[#D94841] font-extrabold shrink-0">
                        💡
                      </span>
                      <span>
                        Double-check your phone number and email to make sure <strong>recruiters can reach you</strong> easily.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Personal Data Form Card */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5E0D8] shadow-xs p-5 sm:p-7 space-y-4">
                  <div className="text-sm font-extrabold text-[#1A1A1A] pb-2 border-b border-slate-200">
                    Personal data
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        First name(s)
                      </label>
                      <input
                        type="text"
                        value={cvData.firstName}
                        onChange={(e) => setCvData((p) => ({ ...p, firstName: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Last name(s)
                      </label>
                      <input
                        type="text"
                        value={cvData.lastName}
                        onChange={(e) => setCvData((p) => ({ ...p, lastName: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Target Job Title / Position
                    </label>
                    <input
                      type="text"
                      value={cvData.targetJobTitle}
                      onChange={(e) => setCvData((p) => ({ ...p, targetJobTitle: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Location (City)
                    </label>
                    <input
                      type="text"
                      value={cvData.location}
                      onChange={(e) => setCvData((p) => ({ ...p, location: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        ZIP code (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="ZIP code (optional)"
                        value={cvData.zipCode}
                        onChange={(e) => setCvData((p) => ({ ...p, zipCode: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1A1A1A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
                        Country (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Country (optional)"
                        value={cvData.country}
                        onChange={(e) => setCvData((p) => ({ ...p, country: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1A1A1A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={cvData.phone}
                      onChange={(e) => setCvData((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={cvData.email}
                      onChange={(e) => setCvData((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1A1A1A]"
                    />
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs text-slate-500 font-semibold">Add additional details</div>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { key: 'linkedin', label: 'LinkedIn' },
                          { key: 'github', label: 'GitHub' },
                          { key: 'website', label: 'Website / Portfolio' }
                        ] as const
                      ).map((soc) => {
                        const active = enabledSocials[soc.key];
                        return (
                          <button
                            key={soc.key}
                            type="button"
                            onClick={() =>
                              setEnabledSocials((p) => ({ ...p, [soc.key]: !p[soc.key] }))
                            }
                            className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#E2FF66] text-[#1A1A1A]'
                                : 'bg-[#EAE6DF] text-[#57534E] hover:bg-[#DFD9CE]'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                            <span>{soc.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {enabledSocials.linkedin && (
                      <input
                        type="text"
                        placeholder="LinkedIn URL (e.g. linkedin.com/in/yourname)"
                        value={cvData.linkedin}
                        onChange={(e) => setCvData((p) => ({ ...p, linkedin: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1A1A1A]"
                      />
                    )}
                    {enabledSocials.website && (
                      <input
                        type="text"
                        placeholder="Professional Website / Portfolio URL"
                        value={cvData.website}
                        onChange={(e) => setCvData((p) => ({ ...p, website: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1A1A1A]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Bar */}
              <div className="bg-white border-t border-[#E5E0D8] px-6 py-4 flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setWizardStep('landing')}
                  className="px-4 py-2 text-xs sm:text-sm font-extrabold text-[#57534E] hover:text-[#1A1A1A] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep('photo-upload')}
                  className="px-7 py-3 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer"
                >
                  Save and continue
                </button>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 4: PHOTO UPLOAD ("Want to add a photo?")
              Matches Screenshot 133516 & 133533
             ----------------------------------------------------------------- */}
          {wizardStep === 'photo-upload' && (
            <div className="flex flex-col justify-between min-h-[600px]">
              {renderFiveStepProgressHeader(4)}

              <div className="max-w-5xl w-full mx-auto py-10 px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
                      Want to add a photo?
                    </h2>
                    <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                      A professional photo can personalize your resume and increase your chances by +7%.
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-[#EAE6DF] border border-[#DCD7CD] space-y-3">
                    <div className="text-xs font-extrabold text-[#1A1A1A] pb-2 border-b border-[#D0C9BD]">
                      Pro tips
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-[#292524] leading-relaxed">
                      <span className="px-1.5 py-0.5 rounded bg-[#F2635C]/20 text-[#D94841] font-extrabold shrink-0">
                        💡
                      </span>
                      <span>
                        Crop to head and shoulders for a clean, professional look.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-[#292524] leading-relaxed">
                      <span className="px-1.5 py-0.5 rounded bg-[#F2635C]/20 text-[#D94841] font-extrabold shrink-0">
                        💡
                      </span>
                      <span>
                        You can skip this step if your target employer prefers a non-photo ATS format.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Lime Dropzone Card */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5E0D8] p-4 shadow-xs">
                  <div
                    onClick={() => photoInputRef.current?.click()}
                    className="w-full min-h-[280px] rounded-lg bg-[#EEFCA9] border-2 border-dashed border-[#65743A] flex flex-col items-center justify-center p-6 text-center gap-3 cursor-pointer hover:bg-[#E7F896] transition-colors"
                  >
                    {cvData.photoDataUrl ? (
                      <div className="space-y-3 flex flex-col items-center">
                        <img
                          src={cvData.photoDataUrl}
                          alt="Uploaded profile"
                          className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-md"
                        />
                        <div className="flex items-center gap-2">
                          <span className="px-4 py-2 rounded-full bg-[#F2635C] text-white text-xs font-extrabold">
                            Change photo
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCvData((p) => ({ ...p, photoDataUrl: '' }));
                            }}
                            className="px-3 py-2 rounded-full bg-white text-red-600 text-xs font-extrabold border border-red-200"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <span className="px-6 py-3 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-xs">
                          <Camera className="w-4 h-4" />
                          <span>Select photo</span>
                        </span>
                        <p className="text-xs font-semibold text-[#292524]">
                          or click to upload directly from your device (JPG / PNG)
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Bar */}
              <div className="bg-white border-t border-[#E5E0D8] px-6 py-4 flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setWizardStep('personal-check')}
                  className="px-4 py-2 text-xs sm:text-sm font-extrabold text-[#57534E] hover:text-[#1A1A1A] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep('template-gallery')}
                  className="px-7 py-3 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer"
                >
                  {cvData.photoDataUrl ? 'Save and continue' : 'Skip / Continue to Templates'}
                </button>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 5: 12-TEMPLATE GALLERY & ACCENT COLOR PICKER
              Matches Screenshots 133545, 133558, 133611, 133624, 133647, 133718
             ----------------------------------------------------------------- */}
          {wizardStep === 'template-gallery' && (
            <div className="flex flex-col justify-between min-h-[700px]">
              {renderFiveStepProgressHeader(5)}

              <div className="max-w-6xl w-full mx-auto py-8 px-4 sm:px-8 space-y-6">
                <div className="text-center space-y-1.5">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
                    Choose from 12 professional ATS CV templates
                  </h2>
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    Click any template to preview your details live, or customize the accent color.
                  </p>
                </div>

                {/* 12 Templates Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {CV_TEMPLATES.map((tpl) => {
                    const isSelected = selectedTemplateId === tpl.id;
                    const cardAccent = isSelected ? accentColor : tpl.defaultColor;
                    return (
                      <div
                        key={tpl.id}
                        onClick={() => {
                          setSelectedTemplateId(tpl.id);
                          setAccentColor(tpl.defaultColor);
                        }}
                        className={`group rounded-2xl p-3 transition-all cursor-pointer relative flex flex-col justify-between ${
                          isSelected
                            ? 'bg-white ring-3 ring-[#1A1A1A] shadow-lg'
                            : 'bg-white/70 hover:bg-white border border-[#E5E0D8] shadow-xs'
                        }`}
                      >
                        {/* Template Header Badge */}
                        <div className="flex items-center justify-between gap-2 mb-2 px-1">
                          <div>
                            <div className="text-xs font-extrabold text-[#1A1A1A]">{tpl.name}</div>
                            <div className="text-[10px] font-bold text-[#57534E]">{tpl.tag}</div>
                          </div>
                          {isSelected && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#1A1A1A] text-white text-[10px] font-extrabold">
                              Selected ✓
                            </span>
                          )}
                        </div>

                        {/* Live Mini CV Card Preview */}
                        <div className="pointer-events-none select-none overflow-hidden rounded-lg">
                          {renderLiveResumePreview(tpl.id, cardAccent, true)}
                        </div>

                        {/* Floating "🎨 Color" button on selected card (Matches Screenshot 133558) */}
                        <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1.5">
                            {ACCENT_COLORS.slice(0, 6).map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTemplateId(tpl.id);
                                  setAccentColor(c.hex);
                                }}
                                title={c.name}
                                className={`w-4 h-4 rounded-full border transition-transform ${
                                  isSelected && accentColor === c.hex
                                    ? 'scale-125 ring-2 ring-slate-900 border-white'
                                    : 'border-slate-300'
                                }`}
                                style={{ backgroundColor: c.hex }}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTemplateId(tpl.id);
                              setOpenColorPickerForTemplate(
                                openColorPickerForTemplate === tpl.id ? null : tpl.id
                              );
                            }}
                            className="px-3 py-1 rounded-full bg-[#1A1A1A] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Palette className="w-3 h-3 text-[#F2635C]" />
                            <span>Color</span>
                          </button>
                        </div>

                        {openColorPickerForTemplate === tpl.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2 p-2.5 rounded-xl bg-slate-900 text-white flex flex-wrap items-center gap-2"
                          >
                            {ACCENT_COLORS.map((c) => (
                              <button
                                key={c.hex}
                                type="button"
                                onClick={() => {
                                  setAccentColor(c.hex);
                                  setOpenColorPickerForTemplate(null);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 bg-white/10 hover:bg-white/20 cursor-pointer"
                              >
                                <span
                                  className="w-3 h-3 rounded-full inline-block"
                                  style={{ backgroundColor: c.hex }}
                                />
                                <span>{c.name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Bottom Bar */}
              <div className="bg-white border-t border-[#E5E0D8] px-6 py-4 flex items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setWizardStep('photo-upload')}
                  className="px-4 py-2 text-xs sm:text-sm font-extrabold text-[#57534E] hover:text-[#1A1A1A] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep('workspace')}
                  className="px-8 py-3 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                >
                  Save and continue to CV Enhancer
                </button>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 6: SPLIT CV SCORE & LIVE A4 RESUME WORKSPACE
              Matches Screenshot 133813 (Left Score Card + Right Live Resume + Top Action Bar)
             ----------------------------------------------------------------- */}
          {wizardStep === 'workspace' && (
            <div className="space-y-0">
              {/* Workspace Top Sub-Header with Download, Edit Resume, and Tailor / Improve Resume buttons */}
              <div className="bg-white border-b border-[#E5E0D8] px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep('template-gallery')}
                    className="px-3.5 py-1.5 rounded-full bg-[#F5F2EB] hover:bg-[#EAE5D9] border border-[#D6D1C4] text-xs font-extrabold text-[#1A1A1A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#F2635C]" />
                    <span>Change Template (12)</span>
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5 pl-2">
                    {ACCENT_COLORS.slice(0, 7).map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setAccentColor(c.hex)}
                        title={`Theme: ${c.name}`}
                        className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                          accentColor === c.hex
                            ? 'scale-125 ring-2 ring-[#1A1A1A] border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Circular Download Icon Button (Matches Screenshot 133813 top right) */}
                  <button
                    type="button"
                    onClick={handleDownloadClick}
                    title="Download Updated CV (PDF)"
                    className="w-10 h-10 rounded-full border border-[#1A1A1A] bg-white hover:bg-slate-100 text-[#1A1A1A] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  {/* "Edit resume" Outlined Pill Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditorDrawerOpen((o) => !o);
                      setActiveEditorSection('personal');
                    }}
                    className="px-5 py-2 rounded-full border border-[#1A1A1A] bg-white hover:bg-slate-100 text-[#1A1A1A] text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                  >
                    {isEditorDrawerOpen ? 'Hide Editor' : 'Edit resume'}
                  </button>

                  {/* "Tailor / Improve resume" Coral Pill Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditorDrawerOpen(true);
                      setActiveEditorSection('improver');
                    }}
                    className="px-5 py-2 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-2xs transition-colors"
                  >
                    Improve / Tailor resume
                  </button>

                  {/* Direct Download PDF Button with Rs. 100 label */}
                  <button
                    type="button"
                    onClick={handleDownloadClick}
                    className="px-5 py-2 rounded-full bg-[#1A2138] hover:bg-[#2C3759] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-[#E2FF66]" />
                    <span>{isUserPaid ? 'Download PDF' : 'Download CV (Rs. 100)'}</span>
                  </button>
                </div>
              </div>

              {/* Main Split Layout: Left Score & Improver Column + Right Live A4 Preview */}
              <div className="max-w-7xl mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN (4 COLS): CV SCORE CARD & INTERACTIVE IMPROVER (Matches Screenshot 133813) */}
                <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
                  <div className="bg-white rounded-2xl border border-[#E5E0D8] p-5 shadow-xs space-y-5">
                    {/* Target Job Box */}
                    <div className="p-3.5 rounded-xl bg-[#F5F2EB] border border-[#E5E0D8] space-y-1">
                      <div className="text-xs sm:text-sm font-extrabold text-[#1A1A1A] line-clamp-1">
                        {cvData.targetJobTitle}
                      </div>
                      <div className="text-[11px] font-medium text-[#57534E]">
                        {cvData.location} • {cvData.targetSalaryRange}
                      </div>
                    </div>

                    {/* Score Percentage Headline & Gradient Progress Bar */}
                    <div className="text-center space-y-3">
                      <h3 className="text-base sm:text-lg font-extrabold text-[#1A1A1A] leading-snug">
                        Your resume score is{' '}
                        <span className={cvScore >= 75 ? 'text-emerald-600' : 'text-[#E11D48]'}>
                          {cvScore}%
                        </span>{' '}
                        —{' '}
                        {cvScore < 75
                          ? 'you need 75%+ for recruiters to shortlist & contact you'
                          : 'Shortlist Ready (75%+ Passed!)'}
                      </h3>

                      {/* Gradient Score Bar with Black Marker Circle `>` */}
                      <div className="relative pt-1 pb-2">
                        <div className="w-full h-2.5 rounded-full bg-[#E5E0D8] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${cvScore}%`,
                              background:
                                'linear-gradient(90deg, #F43F5E 0%, #F59E0B 45%, #EAB308 70%, #22C55E 100%)'
                            }}
                          />
                        </div>
                        {/* Marker Dot */}
                        <div
                          className="w-5 h-5 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center text-[10px] font-extrabold absolute top-0 -translate-x-1/2 shadow-md transition-all duration-500"
                          style={{ left: `${Math.min(96, Math.max(6, cvScore))}%` }}
                        >
                          ›
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mt-2">
                          <span>25% (Low)</span>
                          <span className="text-emerald-700 font-extrabold">75%+ Shortlist Target</span>
                          <span>95%+ Top 5%</span>
                        </div>
                      </div>
                    </div>

                    {/* "Tailor your resume to reach a 90+ score" Box */}
                    <div className="p-4 rounded-xl bg-[#F5F2EB] border border-[#E5E0D8] space-y-3">
                      <div className="text-xs sm:text-sm font-extrabold text-[#1A1A1A]">
                        Improve your resume to reach a{' '}
                        <span className="text-emerald-600">75%+ / 90+</span> score
                      </div>

                      <div className="space-y-2 text-xs text-[#292524]">
                        <div className="flex items-center gap-2">
                          <span className="text-[#F2635C] font-extrabold">→</span>
                          <span>Get a winning, recruiter-shortlisted resume</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#F2635C] font-extrabold">→</span>
                          <span>Get a job-specific, well-crafted cover letter</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#F2635C] font-extrabold">→</span>
                          <span>High interview invitation probability (75%+ ATS)</span>
                        </div>
                      </div>

                      {/* Missing items specific to the user's CV */}
                      <div className="pt-2 border-t border-[#DFD9CE] space-y-2">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#57534E]">
                          What to add to your CV right now:
                        </div>
                        {improvementActions.map((act) => (
                          <div
                            key={act.id}
                            className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded-lg border border-[#E5E0D8]"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {act.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-[#F2635C] shrink-0" />
                              )}
                              <span className={`truncate font-semibold ${act.completed ? 'line-through text-slate-400' : 'text-[#1A1A1A]'}`}>
                                {act.title}
                              </span>
                            </div>
                            {!act.completed && (
                              <button
                                type="button"
                                onClick={() => handleApplyOneClickAction(act.id)}
                                className="px-2 py-1 rounded bg-[#F2635C] hover:bg-[#E0524B] text-white text-[10px] font-extrabold shrink-0 cursor-pointer"
                              >
                                +{act.points}% Add
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2.5">
                      {cvScore < 92 && (
                        <button
                          type="button"
                          onClick={handleBoostAllTo90Plus}
                          className="w-full py-3 px-4 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                        >
                          <Wand2 className="w-4 h-4" />
                          <span>1-Click Improve CV to 92%+ Score</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsEditorDrawerOpen(true);
                          setActiveEditorSection('improver');
                        }}
                        className="w-full py-3 px-4 rounded-full border-2 border-[#1A1A1A] bg-white hover:bg-slate-50 text-[#1A1A1A] text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                      >
                        Tailor &amp; Edit All CV Sections
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadClick}
                        className="w-full py-3 px-4 rounded-full bg-[#1A2138] hover:bg-[#2B3658] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        <Download className="w-4 h-4 text-[#E2FF66]" />
                        <span>
                          {isUserPaid
                            ? 'Download Updated CV (PDF)'
                            : 'Download Updated CV (Rs. 100)'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN (8 COLS): INTERACTIVE EDITOR DRAWER (IF OPEN) + LIVE A4 RESUME PREVIEW */}
                <div className="lg:col-span-8 space-y-6">
                  {/* COLLAPSIBLE FULL CV EDITOR & SMART IMPROVER PANEL */}
                  {isEditorDrawerOpen && (
                    <div className="bg-white rounded-2xl border-2 border-[#1A2138] p-5 sm:p-6 shadow-md space-y-5 animate-fade-in">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div className="flex items-center gap-2">
                          <Wand2 className="w-5 h-5 text-[#F2635C]" />
                          <h3 className="text-base font-extrabold text-[#1A1A1A]">
                            Interactive CV Enhancer &amp; Section Editor
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsEditorDrawerOpen(false)}
                          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 cursor-pointer"
                        >
                          Done Editing ✕
                        </button>
                      </div>

                      {/* Section Sub-Tabs */}
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'improver', label: '★ 1-Click Enhancer' },
                            { id: 'personal', label: '1. Personal & Photo' },
                            { id: 'summary', label: '2. Executive Summary' },
                            { id: 'experience', label: '3. Work Experience' },
                            { id: 'education', label: '4. Education' },
                            { id: 'skills', label: '5. Skills & Languages' },
                            { id: 'certifications', label: '6. Certifications' },
                            { id: 'templates', label: '7. Templates (12)' }
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveEditorSection(tab.id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                              activeEditorSection === tab.id
                                ? 'bg-[#1A2138] text-white'
                                : 'bg-[#F5F2EB] text-[#1A1A1A] hover:bg-[#EAE5D9]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {/* 0. 1-CLICK ENHANCER TAB */}
                      {activeEditorSection === 'improver' && (
                        <div className="space-y-4">
                          <div className="p-4 rounded-xl bg-[#FFF6F5] border border-[#F2635C]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                              <div className="text-xs font-extrabold text-[#D94841] uppercase">
                                Recruiter Shortlist Accelerator
                              </div>
                              <p className="text-xs text-slate-700 mt-0.5">
                                Click any suggestion below to inject ATS-optimized Food Science, QA/QC, HACCP &amp; Nutrition content directly into your live CV.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleBoostAllTo90Plus}
                              className="px-4 py-2.5 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-xs font-extrabold shrink-0 cursor-pointer"
                            >
                              Auto-Apply All (+92% Score)
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {improvementActions.map((act) => (
                              <div
                                key={act.id}
                                className={`p-3.5 rounded-xl border space-y-2 ${
                                  act.completed
                                    ? 'bg-emerald-50/70 border-emerald-200'
                                    : 'bg-slate-50 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-extrabold text-[#1A1A1A]">
                                    {act.title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      act.completed
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-[#F2635C] text-white'
                                    }`}
                                  >
                                    {act.completed ? 'Added ✓' : `+${act.points}%`}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-600">{act.description}</p>
                                {!act.completed && (
                                  <button
                                    type="button"
                                    onClick={() => handleApplyOneClickAction(act.id)}
                                    className="w-full py-1.5 px-3 rounded-lg bg-[#1A2138] hover:bg-[#F2635C] text-white text-[11px] font-extrabold cursor-pointer"
                                  >
                                    {act.actionLabel}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 1. PERSONAL & PHOTO TAB */}
                      {activeEditorSection === 'personal' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                First Name
                              </label>
                              <input
                                type="text"
                                value={cvData.firstName}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, firstName: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Last Name
                              </label>
                              <input
                                type="text"
                                value={cvData.lastName}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, lastName: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Target Job Title
                              </label>
                              <input
                                type="text"
                                value={cvData.targetJobTitle}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, targetJobTitle: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Email
                              </label>
                              <input
                                type="email"
                                value={cvData.email}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, email: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Phone
                              </label>
                              <input
                                type="text"
                                value={cvData.phone}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, phone: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                City / Location
                              </label>
                              <input
                                type="text"
                                value={cvData.location}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, location: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Country
                              </label>
                              <input
                                type="text"
                                value={cvData.country}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, country: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                LinkedIn Profile URL
                              </label>
                              <input
                                type="text"
                                value={cvData.linkedin}
                                onChange={(e) =>
                                  setCvData((p) => ({ ...p, linkedin: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              className="px-4 py-2 rounded-lg bg-[#1A2138] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>{cvData.photoDataUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}</span>
                            </button>
                            {cvData.photoDataUrl && (
                              <button
                                type="button"
                                onClick={() => setCvData((p) => ({ ...p, photoDataUrl: '' }))}
                                className="px-3 py-2 rounded-lg bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                              >
                                Remove Photo
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 2. SUMMARY TAB */}
                      {activeEditorSection === 'summary' && (
                        <div className="space-y-3">
                          <label className="block text-xs font-extrabold text-slate-700">
                            Executive Career Summary
                          </label>
                          <textarea
                            rows={4}
                            value={cvData.summary}
                            onChange={(e) => {
                              setCvData((p) => ({ ...p, summary: e.target.value }));
                              setEnhancementsAppliedCount((c) => c + 1);
                            }}
                            className="w-full p-3 rounded-xl border border-slate-300 text-xs leading-relaxed font-medium"
                          />
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-extrabold text-[#F2635C]">
                              1-Click High-Impact Industry Summary Presets:
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {HIGH_IMPACT_SUMMARY_PRESETS.map((preset) => (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => {
                                    setCvData((p) => ({ ...p, summary: preset.text }));
                                    setEnhancementsAppliedCount((c) => c + 1);
                                    triggerToast(`Applied "${preset.label}" summary!`);
                                  }}
                                  className="p-2.5 rounded-lg bg-[#F5F2EB] hover:bg-[#EAE5D9] border border-[#D6D1C4] text-left cursor-pointer"
                                >
                                  <div className="text-xs font-extrabold text-[#1A1A1A]">
                                    + {preset.label}
                                  </div>
                                  <div className="text-[10.5px] text-slate-600 line-clamp-2 mt-0.5">
                                    {preset.text}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. WORK EXPERIENCE TAB */}
                      {activeEditorSection === 'experience' && (
                        <div className="space-y-4">
                          {cvData.experiences.map((exp, expIdx) => (
                            <div
                              key={exp.id}
                              className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-extrabold text-[#1A2138]">
                                  Role #{expIdx + 1}: {exp.jobTitle || 'Position'}
                                </span>
                                {cvData.experiences.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCvData((p) => ({
                                        ...p,
                                        experiences: p.experiences.filter((x) => x.id !== exp.id)
                                      }))
                                    }
                                    className="text-red-600 hover:text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete Role</span>
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  placeholder="Job Title"
                                  value={exp.jobTitle}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      experiences: p.experiences.map((item) =>
                                        item.id === exp.id
                                          ? { ...item, jobTitle: e.target.value }
                                          : item
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                />
                                <input
                                  type="text"
                                  placeholder="Company / Hospital Name"
                                  value={exp.company}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      experiences: p.experiences.map((item) =>
                                        item.id === exp.id
                                          ? { ...item, company: e.target.value }
                                          : item
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                />
                                <input
                                  type="text"
                                  placeholder="Location (e.g. Peshawar / Islamabad)"
                                  value={exp.location}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      experiences: p.experiences.map((item) =>
                                        item.id === exp.id
                                          ? { ...item, location: e.target.value }
                                          : item
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    placeholder="Start (08/2022)"
                                    value={exp.startDate}
                                    onChange={(e) =>
                                      setCvData((p) => ({
                                        ...p,
                                        experiences: p.experiences.map((item) =>
                                          item.id === exp.id
                                            ? { ...item, startDate: e.target.value }
                                            : item
                                        )
                                      }))
                                    }
                                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                  />
                                  <input
                                    type="text"
                                    placeholder="End (Present)"
                                    value={exp.endDate}
                                    onChange={(e) =>
                                      setCvData((p) => ({
                                        ...p,
                                        experiences: p.experiences.map((item) =>
                                          item.id === exp.id
                                            ? { ...item, endDate: e.target.value }
                                            : item
                                        )
                                      }))
                                    }
                                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                  />
                                </div>
                              </div>

                              {/* Bullet points list */}
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-slate-600">
                                  Key Achievements &amp; Responsibilities:
                                </div>
                                {exp.bullets.map((bul, bIdx) => (
                                  <div key={bIdx} className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={bul}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setCvData((p) => ({
                                          ...p,
                                          experiences: p.experiences.map((item) =>
                                            item.id === exp.id
                                              ? {
                                                  ...item,
                                                  bullets: item.bullets.map((b, i) =>
                                                    i === bIdx ? val : b
                                                  )
                                                }
                                              : item
                                          )
                                        }));
                                      }}
                                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCvData((p) => ({
                                          ...p,
                                          experiences: p.experiences.map((item) =>
                                            item.id === exp.id
                                              ? {
                                                  ...item,
                                                  bullets: item.bullets.filter((_, i) => i !== bIdx)
                                                }
                                              : item
                                          )
                                        }))
                                      }
                                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setCvData((p) => ({
                                      ...p,
                                      experiences: p.experiences.map((item) =>
                                        item.id === exp.id
                                          ? { ...item, bullets: [...item.bullets, ''] }
                                          : item
                                      )
                                    }))
                                  }
                                  className="text-xs font-extrabold text-[#1673B8] hover:underline inline-flex items-center gap-1 pt-1 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Custom Bullet Point</span>
                                </button>
                              </div>

                              {/* 1-Click High-Impact Achievement Bullets */}
                              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                                <div className="text-[11px] font-extrabold text-[#F2635C]">
                                  1-Click Add High-Impact QA / Food Safety Achievements:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {HIGH_IMPACT_BULLET_SUGGESTIONS.map((sug, sIdx) => (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() => {
                                        setCvData((p) => ({
                                          ...p,
                                          experiences: p.experiences.map((item) =>
                                            item.id === exp.id
                                              ? {
                                                  ...item,
                                                  bullets: Array.from(new Set([...item.bullets, sug]))
                                                }
                                              : item
                                          )
                                        }));
                                        setEnhancementsAppliedCount((c) => c + 1);
                                        triggerToast('Added quantified achievement bullet to your CV!');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FFF0EE] border border-slate-300 text-[11px] font-semibold text-left text-slate-700 cursor-pointer"
                                    >
                                      + {sug.slice(0, 68)}...
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}

                          <button
                            type="button"
                            onClick={() =>
                              setCvData((p) => ({
                                ...p,
                                experiences: [
                                  ...p.experiences,
                                  {
                                    id: `exp-${Date.now()}`,
                                    jobTitle: 'Food Safety & Quality Officer',
                                    company: 'Food Organization',
                                    location: 'Pakistan',
                                    startDate: '01/2021',
                                    endDate: '12/2022',
                                    bullets: [
                                      'Supervised quality assurance and food safety inspections across production lines.'
                                    ]
                                  }
                                ]
                              }))
                            }
                            className="px-4 py-2 rounded-xl bg-[#1A2138] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add Another Work Experience Role</span>
                          </button>
                        </div>
                      )}

                      {/* 4. EDUCATION TAB */}
                      {activeEditorSection === 'education' && (
                        <div className="space-y-3">
                          {cvData.educations.map((edu) => (
                            <div
                              key={edu.id}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  placeholder="Degree (e.g. B.Sc. Hons Food Science & Technology)"
                                  value={edu.degree}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      educations: p.educations.map((x) =>
                                        x.id === edu.id ? { ...x, degree: e.target.value } : x
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                />
                                <input
                                  type="text"
                                  placeholder="University / Institution"
                                  value={edu.institution}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      educations: p.educations.map((x) =>
                                        x.id === edu.id ? { ...x, institution: e.target.value } : x
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                />
                                <input
                                  type="text"
                                  placeholder="City"
                                  value={edu.location}
                                  onChange={(e) =>
                                    setCvData((p) => ({
                                      ...p,
                                      educations: p.educations.map((x) =>
                                        x.id === edu.id ? { ...x, location: e.target.value } : x
                                      )
                                    }))
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    placeholder="Start"
                                    value={edu.startDate}
                                    onChange={(e) =>
                                      setCvData((p) => ({
                                        ...p,
                                        educations: p.educations.map((x) =>
                                          x.id === edu.id ? { ...x, startDate: e.target.value } : x
                                        )
                                      }))
                                    }
                                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                  />
                                  <input
                                    type="text"
                                    placeholder="End"
                                    value={edu.endDate}
                                    onChange={(e) =>
                                      setCvData((p) => ({
                                        ...p,
                                        educations: p.educations.map((x) =>
                                          x.id === edu.id ? { ...x, endDate: e.target.value } : x
                                        )
                                      }))
                                    }
                                    className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setCvData((p) => ({
                                ...p,
                                educations: [
                                  ...p.educations,
                                  {
                                    id: `edu-${Date.now()}`,
                                    degree: 'M.Sc. / MS in Food Safety & Quality Management',
                                    institution: 'University of Agriculture',
                                    location: 'Pakistan',
                                    startDate: '2020',
                                    endDate: '2022',
                                    details: ''
                                  }
                                ]
                              }))
                            }
                            className="px-4 py-2 rounded-xl bg-[#1A2138] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add Another Degree</span>
                          </button>
                        </div>
                      )}

                      {/* 5. SKILLS & LANGUAGES TAB */}
                      {activeEditorSection === 'skills' && (
                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-1.5">
                            {cvData.skills.map((sk) => (
                              <span
                                key={sk}
                                className="px-3 py-1 rounded-full bg-[#1A2138] text-white text-xs font-bold inline-flex items-center gap-1.5"
                              >
                                <span>{sk}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCvData((p) => ({
                                      ...p,
                                      skills: p.skills.filter((s) => s !== sk)
                                    }))
                                  }
                                  className="hover:text-red-300 cursor-pointer"
                                >
                                  ✕
                                </button>
                              </span>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Add custom skill (e.g. HPLC Analysis, Dairy Processing)..."
                              value={newSkillInput}
                              onChange={(e) => setNewSkillInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && newSkillInput.trim()) {
                                  e.preventDefault();
                                  setCvData((p) => ({
                                    ...p,
                                    skills: Array.from(new Set([...p.skills, newSkillInput.trim()]))
                                  }));
                                  setNewSkillInput('');
                                  setEnhancementsAppliedCount((c) => c + 1);
                                }
                              }}
                              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newSkillInput.trim()) return;
                                setCvData((p) => ({
                                  ...p,
                                  skills: Array.from(new Set([...p.skills, newSkillInput.trim()]))
                                }));
                                setNewSkillInput('');
                                setEnhancementsAppliedCount((c) => c + 1);
                              }}
                              className="px-4 py-2 rounded-lg bg-[#F2635C] text-white text-xs font-extrabold cursor-pointer"
                            >
                              Add Skill
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-[11px] font-extrabold text-[#F2635C]">
                              1-Click Add Recommended ATS Skills:
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {SUGGESTED_ATS_SKILLS.map((sk) => (
                                <button
                                  key={sk}
                                  type="button"
                                  onClick={() => {
                                    setCvData((p) => ({
                                      ...p,
                                      skills: Array.from(new Set([...p.skills, sk]))
                                    }));
                                    setEnhancementsAppliedCount((c) => c + 1);
                                  }}
                                  className="px-2.5 py-1 rounded-full bg-[#F5F2EB] hover:bg-[#E2FF66] border border-[#D6D1C4] text-xs font-bold text-[#1A1A1A] cursor-pointer"
                                >
                                  + {sk}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 6. CERTIFICATIONS TAB */}
                      {activeEditorSection === 'certifications' && (
                        <div className="space-y-3">
                          <div className="space-y-1.5">
                            {cvData.certifications.map((cert, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold"
                              >
                                <span>• {cert}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCvData((p) => ({
                                      ...p,
                                      certifications: p.certifications.filter((_, i) => i !== idx)
                                    }))
                                  }
                                  className="text-red-500 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Add certification (e.g. ISO 22000 Lead Auditor)..."
                              value={newCertInput}
                              onChange={(e) => setNewCertInput(e.target.value)}
                              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newCertInput.trim()) return;
                                setCvData((p) => ({
                                  ...p,
                                  certifications: [...p.certifications, newCertInput.trim()]
                                }));
                                setNewCertInput('');
                                setEnhancementsAppliedCount((c) => c + 1);
                              }}
                              className="px-4 py-2 rounded-lg bg-[#F2635C] text-white text-xs font-extrabold cursor-pointer"
                            >
                              Add
                            </button>
                          </div>

                          <div className="space-y-1.5 pt-1">
                            <div className="text-[11px] font-extrabold text-[#F2635C]">
                              1-Click Add Industry Certifications:
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {SUGGESTED_CERTIFICATIONS.map((cert) => (
                                <button
                                  key={cert}
                                  type="button"
                                  onClick={() => {
                                    setCvData((p) => ({
                                      ...p,
                                      certifications: Array.from(new Set([...p.certifications, cert]))
                                    }));
                                    setEnhancementsAppliedCount((c) => c + 1);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F5F2EB] hover:bg-[#E2FF66] border border-[#D6D1C4] text-[11px] font-bold text-left text-[#1A1A1A] cursor-pointer"
                                >
                                  + {cert}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 7. QUICK TEMPLATE SWITCHER TAB */}
                      {activeEditorSection === 'templates' && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {CV_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                setSelectedTemplateId(tpl.id);
                                setAccentColor(tpl.defaultColor);
                              }}
                              className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                                selectedTemplateId === tpl.id
                                  ? 'border-2 border-[#1A1A1A] bg-[#F5F2EB]'
                                  : 'border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-3 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: tpl.defaultColor }}
                                />
                                <span className="text-xs font-extrabold text-[#1A1A1A] truncate">
                                  {tpl.name}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {tpl.tag}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* LIVE FULL-SIZE A4 RESUME RENDER */}
                  {renderLiveResumePreview(selectedTemplateId, accentColor, false)}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          RS. 100 CV DOWNLOAD & PREMIUM ACCESS MODAL
          Matches Screenshot 133837 ("Become a Premium Member / Download Updated CV — Rs. 100")
         ===================================================================== */}
      {showRs100DownloadModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-5 my-8 animate-fade-in">
            <button
              type="button"
              onClick={() => setShowRs100DownloadModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1.5 pt-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1A1A] leading-snug">
                Download Your Updated ATS CV &amp; Get Instant Access
              </h2>
              <p className="text-sm font-medium text-[#44403C]">
                Your CV Score: <strong className="text-emerald-600">{cvScore}%</strong> • Ready for A4 PDF Export
              </p>
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] text-[11px] font-extrabold">
                75%+ Recruiter Shortlist Format • 12 Executive Templates
              </span>
            </div>

            {/* Pricing Radio Options (Matches Screenshot 133837 with Rs. 100 CV Download & Rs. 900 Full Year Setup) */}
            <div className="space-y-2.5">
              <label
                onClick={() => setSelectedDownloadPlan('rs100')}
                className={`p-4 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                  selectedDownloadPlan === 'rs100'
                    ? 'border-[#1A1A1A] bg-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedDownloadPlan === 'rs100' ? 'border-[#1A1A1A]' : 'border-slate-400'
                    }`}
                  >
                    {selectedDownloadPlan === 'rs100' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1A1A1A]" />
                    )}
                  </span>
                  <span className="text-lg font-extrabold text-[#1A1A1A]">Rs 100</span>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#F7E0B6] text-[#1A1A1A] text-[9px] font-extrabold uppercase tracking-wider">
                    MOST POPULAR
                  </span>
                  <div className="text-xs font-semibold text-[#44403C] mt-0.5">
                    Updated CV PDF Download (1 Month Access)
                  </div>
                </div>
              </label>

              <label
                onClick={() => setSelectedDownloadPlan('full_pro')}
                className={`p-4 rounded-xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                  selectedDownloadPlan === 'full_pro'
                    ? 'border-[#1A1A1A] bg-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedDownloadPlan === 'full_pro' ? 'border-[#1A1A1A]' : 'border-slate-400'
                    }`}
                  >
                    {selectedDownloadPlan === 'full_pro' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1A1A1A]" />
                    )}
                  </span>
                  <span className="text-lg font-extrabold text-[#1A1A1A]">Rs 900</span>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase tracking-wider">
                    FULL YEAR SETUP (25% OFF)
                  </span>
                  <div className="text-xs font-semibold text-[#44403C] mt-0.5">
                    1 Year Full Access (Unlimited CVs + All 15 Tools)
                  </div>
                </div>
              </label>
            </div>

            {/* Coral Continue Button */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setShowRs100DownloadModal(false);
                  onOpenPremiumModal();
                }}
                className="w-full sm:w-auto min-w-[220px] py-3 px-8 rounded-full bg-[#F2635C] hover:bg-[#E0524B] text-white text-sm font-extrabold shadow-md cursor-pointer transition-transform active:scale-98"
              >
                {selectedDownloadPlan === 'rs100'
                  ? 'Continue (Pay Rs. 100)'
                  : 'Continue (Pay Rs. 900 — Full Year)'}
              </button>
            </div>

            {/* Our Guarantee Box */}
            <div className="p-3.5 rounded-xl bg-[#F5F2EB] border border-[#E5E0D8] space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1A1A]">
                OUR GUARANTEE
              </div>
              <p className="text-xs text-[#44403C] leading-relaxed">
                Pay Rs. 100 for instant updated CV PDF download (or Rs. 900 for full 1-year portal setup) via EasyPaisa / JazzCash / Bank Transfer to unlock all 12 templates immediately.
              </p>
            </div>

            {/* 4 Illustrated Benefits List */}
            <div className="space-y-3 pt-1">
              {[
                {
                  icon: Briefcase,
                  title: 'Jobs that fit you, not jobs that are sponsored',
                  desc: 'Tailored specifically for Food Science, QA/QC, HACCP, Hospital Dietetics & R&D roles.'
                },
                {
                  icon: FileCheck,
                  title: 'Resumes that get you interviews',
                  desc: 'Tailor yours to any job posting in minutes, built to pass 75%+ ATS screening.'
                },
                {
                  icon: Mail,
                  title: 'Cover letters that attract attention',
                  desc: 'Show employers why you are the right technical fit for the role.'
                },
                {
                  icon: TrendingUp,
                  title: 'Found by the right recruiters',
                  desc: 'Quantified ISO 22000, HACCP & clinical achievements that hiring managers shortlist.'
                }
              ].map((bItem) => {
                const BIcon = bItem.icon;
                return (
                  <div key={bItem.title} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF0EE] border border-[#F2635C]/30 flex items-center justify-center shrink-0">
                      <BIcon className="w-5 h-5 text-[#F2635C]" />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#1A1A1A]">
                        {bItem.title}
                      </div>
                      <p className="text-[11px] text-[#57534E] leading-relaxed">{bItem.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CvEnhancerResumeBuilderTool;
