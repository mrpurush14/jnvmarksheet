import {
  ActivitySubjectInput,
  ComputedActivityRow,
  ComputedMarksheetSummary,
  ComputedScholasticRow,
  MarksheetRecord,
  SchoolSettings,
  ScholasticSubjectInput,
} from '../types/marksheet';

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function computeGrade(marksOutOf100: number): string {
  const rounded = Math.round(marksOutOf100);
  if (rounded >= 91) return 'A1';
  if (rounded >= 81) return 'A2';
  if (rounded >= 71) return 'B1';
  if (rounded >= 61) return 'B2';
  if (rounded >= 51) return 'C1';
  if (rounded >= 41) return 'C2';
  if (rounded >= 33) return 'D';
  return 'E';
}

export function computeAvgPwt(pwtA: number, pwtB: number): number {
  // Two tests out of 40 each -> average out of 40 -> scaled to 20 = (a + b) / 4
  return round1((pwtA + pwtB) / 4);
}

export function computeConverted50(raw80: number): number {
  return Math.round((raw80 * 50) / 80);
}

export function computeScholasticRow(sub: ScholasticSubjectInput): ComputedScholasticRow {
  const t1Pwt1 = clampNum(sub.term1.pwt1, 0, 40);
  const t1Pwt2 = clampNum(sub.term1.pwt2, 0, 40);
  const t1AvgPwt = computeAvgPwt(t1Pwt1, t1Pwt2);
  const t1Multiple = clampNum(sub.term1.multiple, 0, 10);
  const t1Portfolio = clampNum(sub.term1.portfolio, 0, 10);
  const t1Enrichment = clampNum(sub.term1.enrichment, 0, 10);
  const t1HalfYearly80 = clampNum(sub.term1.halfYearly80, 0, 80);
  const t1HalfYearly50 = computeConverted50(t1HalfYearly80);
  const t1Total = Math.round(t1AvgPwt + t1Multiple + t1Portfolio + t1Enrichment + t1HalfYearly50);

  const t2Pwt3 = clampNum(sub.term2.pwt3, 0, 40);
  const t2Pwt4 = clampNum(sub.term2.pwt4, 0, 40);
  const t2AvgPwt = computeAvgPwt(t2Pwt3, t2Pwt4);
  const t2Multiple = clampNum(sub.term2.multiple, 0, 10);
  const t2Portfolio = clampNum(sub.term2.portfolio, 0, 10);
  const t2Enrichment = clampNum(sub.term2.enrichment, 0, 10);
  const t2Yearly80 = clampNum(sub.term2.yearly80, 0, 80);
  const t2Yearly50 = computeConverted50(t2Yearly80);
  const t2Total = Math.round(t2AvgPwt + t2Multiple + t2Portfolio + t2Enrichment + t2Yearly50);

  const weight40 = Math.round(t1Total * 0.4);
  const weight60 = Math.round(t2Total * 0.6);
  const overallMarks = weight40 + weight60;
  const overallGrade = computeGrade(overallMarks);

  return {
    name: sub.name,
    t1Pwt1,
    t1Pwt2,
    t1AvgPwt,
    t1Multiple,
    t1Portfolio,
    t1Enrichment,
    t1HalfYearly80,
    t1HalfYearly50,
    t1Total,
    t2Pwt3,
    t2Pwt4,
    t2AvgPwt,
    t2Multiple,
    t2Portfolio,
    t2Enrichment,
    t2Yearly80,
    t2Yearly50,
    t2Total,
    weight40,
    weight60,
    overallMarks,
    overallGrade,
  };
}

export function computeActivityRow(act: ActivitySubjectInput): ComputedActivityRow {
  const t1Notebook = clampNum(act.term1.activityNotebook, 0, 10);
  const t1Portfolio = clampNum(act.term1.portfolio, 0, 10);
  const t1Project = clampNum(act.term1.project, 0, 10);
  const t1Demo = clampNum(act.term1.demonstration, 0, 10);
  const t1Oral = clampNum(act.term1.oral, 0, 10);
  const t1HalfYearly50 = clampNum(act.term1.halfYearly50, 0, 50);
  const t1Total = Math.round(t1Notebook + t1Portfolio + t1Project + t1Demo + t1Oral + t1HalfYearly50);

  const t2Notebook = clampNum(act.term2.activityNotebook, 0, 10);
  const t2Portfolio = clampNum(act.term2.portfolio, 0, 10);
  const t2Project = clampNum(act.term2.project, 0, 10);
  const t2Demo = clampNum(act.term2.demonstration, 0, 10);
  const t2Oral = clampNum(act.term2.oral, 0, 10);
  const t2Yearly50 = clampNum(act.term2.yearly50, 0, 50);
  const t2Total = Math.round(t2Notebook + t2Portfolio + t2Project + t2Demo + t2Oral + t2Yearly50);

  const weight40 = Math.round(t1Total * 0.4);
  const weight60 = Math.round(t2Total * 0.6);
  const overallMarks = weight40 + weight60;
  const overallGrade = computeGrade(overallMarks);

  return {
    name: act.name,
    t1Notebook,
    t1Portfolio,
    t1Project,
    t1Demo,
    t1Oral,
    t1HalfYearly50,
    t1Total,
    t2Notebook,
    t2Portfolio,
    t2Project,
    t2Demo,
    t2Oral,
    t2Yearly50,
    t2Total,
    weight40,
    weight60,
    overallMarks,
    overallGrade,
  };
}

export function computeAttendancePct(attended: number, working: number): number {
  if (!Number.isFinite(working) || working <= 0) return 0;
  return Number(((clampNum(attended, 0, working) / working) * 100).toFixed(2));
}

export function computeMarksheetSummary(
  marksheet: Pick<MarksheetRecord, 'scholasticSubjects' | 'activitySubjects' | 'attendance'>
): ComputedMarksheetSummary {
  const scholasticRows = marksheet.scholasticSubjects.map(computeScholasticRow);
  const activityRows = marksheet.activitySubjects.map(computeActivityRow);

  const scholasticTotals = scholasticRows.reduce(
    (acc, r) => ({
      t1Pwt1: round1(acc.t1Pwt1 + r.t1Pwt1),
      t1Pwt2: round1(acc.t1Pwt2 + r.t1Pwt2),
      t1AvgPwt: round1(acc.t1AvgPwt + r.t1AvgPwt),
      t1Multiple: round1(acc.t1Multiple + r.t1Multiple),
      t1Portfolio: round1(acc.t1Portfolio + r.t1Portfolio),
      t1Enrichment: round1(acc.t1Enrichment + r.t1Enrichment),
      t1HalfYearly80: round1(acc.t1HalfYearly80 + r.t1HalfYearly80),
      t1HalfYearly50: round1(acc.t1HalfYearly50 + r.t1HalfYearly50),
      t1Total: Math.round(acc.t1Total + r.t1Total),
      t2Pwt3: round1(acc.t2Pwt3 + r.t2Pwt3),
      t2Pwt4: round1(acc.t2Pwt4 + r.t2Pwt4),
      t2AvgPwt: round1(acc.t2AvgPwt + r.t2AvgPwt),
      t2Multiple: round1(acc.t2Multiple + r.t2Multiple),
      t2Portfolio: round1(acc.t2Portfolio + r.t2Portfolio),
      t2Enrichment: round1(acc.t2Enrichment + r.t2Enrichment),
      t2Yearly80: round1(acc.t2Yearly80 + r.t2Yearly80),
      t2Yearly50: round1(acc.t2Yearly50 + r.t2Yearly50),
      t2Total: Math.round(acc.t2Total + r.t2Total),
      weight40: Math.round(acc.weight40 + r.weight40),
      weight60: Math.round(acc.weight60 + r.weight60),
      overallMarks: Math.round(acc.overallMarks + r.overallMarks),
    }),
    {
      t1Pwt1: 0,
      t1Pwt2: 0,
      t1AvgPwt: 0,
      t1Multiple: 0,
      t1Portfolio: 0,
      t1Enrichment: 0,
      t1HalfYearly80: 0,
      t1HalfYearly50: 0,
      t1Total: 0,
      t2Pwt3: 0,
      t2Pwt4: 0,
      t2AvgPwt: 0,
      t2Multiple: 0,
      t2Portfolio: 0,
      t2Enrichment: 0,
      t2Yearly80: 0,
      t2Yearly50: 0,
      t2Total: 0,
      weight40: 0,
      weight60: 0,
      overallMarks: 0,
    }
  );

  const activityTotals = activityRows.reduce(
    (acc, r) => ({
      t1Notebook: round1(acc.t1Notebook + r.t1Notebook),
      t1Portfolio: round1(acc.t1Portfolio + r.t1Portfolio),
      t1Project: round1(acc.t1Project + r.t1Project),
      t1Demo: round1(acc.t1Demo + r.t1Demo),
      t1Oral: round1(acc.t1Oral + r.t1Oral),
      t1HalfYearly50: round1(acc.t1HalfYearly50 + r.t1HalfYearly50),
      t1Total: Math.round(acc.t1Total + r.t1Total),
      t2Notebook: round1(acc.t2Notebook + r.t2Notebook),
      t2Portfolio: round1(acc.t2Portfolio + r.t2Portfolio),
      t2Project: round1(acc.t2Project + r.t2Project),
      t2Demo: round1(acc.t2Demo + r.t2Demo),
      t2Oral: round1(acc.t2Oral + r.t2Oral),
      t2Yearly50: round1(acc.t2Yearly50 + r.t2Yearly50),
      t2Total: Math.round(acc.t2Total + r.t2Total),
      weight40: Math.round(acc.weight40 + r.weight40),
      weight60: Math.round(acc.weight60 + r.weight60),
      overallMarks: Math.round(acc.overallMarks + r.overallMarks),
    }),
    {
      t1Notebook: 0,
      t1Portfolio: 0,
      t1Project: 0,
      t1Demo: 0,
      t1Oral: 0,
      t1HalfYearly50: 0,
      t1Total: 0,
      t2Notebook: 0,
      t2Portfolio: 0,
      t2Project: 0,
      t2Demo: 0,
      t2Oral: 0,
      t2Yearly50: 0,
      t2Total: 0,
      weight40: 0,
      weight60: 0,
      overallMarks: 0,
    }
  );

  const maxMarks = (scholasticRows.length + activityRows.length) * 100;
  const obtainedMarks = scholasticTotals.overallMarks + activityTotals.overallMarks;
  const overallPercentage =
    maxMarks > 0 ? Number(((obtainedMarks / maxMarks) * 100).toFixed(2)) : 0;
  const overallGrade = computeGrade(overallPercentage);

  const term1AttendancePct = computeAttendancePct(
    marksheet.attendance.term1Attended,
    marksheet.attendance.term1WorkingDays
  );
  const term2AttendancePct = computeAttendancePct(
    marksheet.attendance.term2Attended,
    marksheet.attendance.term2WorkingDays
  );

  return {
    scholasticRows,
    scholasticTotals,
    activityRows,
    activityTotals,
    maxMarks,
    obtainedMarks,
    overallPercentage,
    overallGrade,
    term1AttendancePct,
    term2AttendancePct,
  };
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  affiliationNo: '440023',
  schoolCode: '14052',
  samitiHeader:
    'NAVODAYA VIDYALAYA SAMITI, MINISTRY OF EDUCATION, DEPARTMENT OF SCHOOL EDUCATION AND LITERACY, GOVT. OF INDIA',
  schoolNameHi: 'जवाहर नवोदय विद्यालय',
  addressHi: 'न्यायाधीश आवास के पास, तिलकवाड़ा, नर्मदा',
  schoolNameEn: 'JAWAHAR NAVODAYA VIDYALAYA',
  addressEn: 'Near Judge Quarters, Tilakwada, Narmada',
  website: 'www.navodaya.gov.in/nvs/nvs-school/NARMADA/en/home',
  email: 'jnvnarmada@gmail.com',
  defaultSession: '2025-26',
};

export const CLASS_OPTIONS = [
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI Science',
  'XI Arts',
] as const;

export const SECTION_OPTIONS = ['A', 'B'] as const;

export const HOUSE_OPTIONS = ['Aravali', 'Nilgiri', 'Shiwalik', 'Udaigiri'] as const;

export const ALL_SCHOLASTIC_SUBJECT_OPTIONS = [
  'Hindi',
  'English',
  'Maths',
  'Science',
  'Social Science',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'Geography',
  'Economics',
  'Computer Science',
  'IT',
  'PET',
  'Yoga',
  'Kaushal Bodh',
  'Gujarati',
  'Sanskrit',
] as const;

export const ALL_ACTIVITY_SUBJECT_OPTIONS = [
  'Art Education',
  'Phy. Education',
  'PET',
  'Yoga',
  'Kaushal Bodh',
  'Work Experience',
] as const;

export function createScholasticSubject(name: string): ScholasticSubjectInput {
  return {
    name,
    term1: { pwt1: 0, pwt2: 0, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 0 },
    term2: { pwt3: 0, pwt4: 0, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 0 },
  };
}

export function createActivitySubject(name: string): ActivitySubjectInput {
  return {
    name,
    term1: {
      activityNotebook: 10,
      portfolio: 10,
      project: 10,
      demonstration: 10,
      oral: 10,
      halfYearly50: 40,
    },
    term2: {
      activityNotebook: 10,
      portfolio: 10,
      project: 10,
      demonstration: 10,
      oral: 10,
      yearly50: 40,
    },
  };
}

export function getClassPreset(className: string): {
  scholastic: string[];
  activities: string[];
  resultText: string;
} {
  switch (className) {
    case 'VI':
      return {
        scholastic: ['Hindi', 'English', 'Maths', 'Science', 'Social Science', 'Sanskrit'],
        activities: ['Art Education', 'Phy. Education', 'Kaushal Bodh'],
        resultText: 'PROMOTED TO CLASS : VII',
      };
    case 'VII':
      return {
        scholastic: ['Hindi', 'English', 'Maths', 'Science', 'Social Science', 'Sanskrit'],
        activities: ['Art Education', 'Phy. Education', 'Kaushal Bodh'],
        resultText: 'PROMOTED TO CLASS : VIII',
      };
    case 'VIII':
      return {
        scholastic: ['Hindi', 'English', 'Gujarati', 'Maths', 'Science', 'Social Science'],
        activities: ['Art Education', 'Phy. Education', 'Kaushal Bodh'],
        resultText: 'PROMOTED TO CLASS : IX',
      };
    case 'IX':
      return {
        scholastic: ['Hindi', 'English', 'Maths', 'Science', 'Social Science', 'IT'],
        activities: ['Art Education', 'PET', 'Yoga', 'Kaushal Bodh'],
        resultText: 'PROMOTED TO CLASS : X',
      };
    case 'X':
      return {
        scholastic: ['Hindi', 'English', 'Maths', 'Science', 'Social Science', 'IT'],
        activities: ['Art Education', 'PET', 'Yoga'],
        resultText: 'PASSED & PROMOTED TO CLASS : XI',
      };
    case 'XI Science':
      return {
        scholastic: ['English', 'Physics', 'Chemistry', 'Maths', 'Biology', 'Computer Science'],
        activities: ['PET', 'Yoga'],
        resultText: 'PROMOTED TO CLASS : XII Science',
      };
    case 'XI Arts':
      return {
        scholastic: ['English', 'Hindi', 'History', 'Geography', 'Economics', 'IT'],
        activities: ['PET', 'Yoga'],
        resultText: 'PROMOTED TO CLASS : XII Arts',
      };
    default:
      return {
        scholastic: ['Hindi', 'English', 'Maths', 'Science', 'Social Science'],
        activities: ['Art Education', 'PET', 'Kaushal Bodh'],
        resultText: 'PROMOTED',
      };
  }
}

export function createBlankMarksheet(
  uid: string,
  defaultSession = '2025-26',
  className = 'VIII',
  section = 'A'
): MarksheetRecord {
  const id = `ms_${Date.now()}`;
  const studentId = `stu_${Date.now()}`;
  const preset = getClassPreset(className);
  const scholasticSubjects = preset.scholastic.map(createScholasticSubject);
  const activitySubjects = preset.activities.map(createActivitySubject);
  const maxMarks = (scholasticSubjects.length + activitySubjects.length) * 100;

  return {
    id,
    studentId,
    academicSession: defaultSession,
    className,
    section,
    rollNo: '',
    apaarId: '',
    studentName: '',
    motherName: '',
    fatherName: '',
    dob: '',
    gender: '',
    houseName: 'Aravali',
    photoDataUrl: '',
    scholasticSubjects,
    activitySubjects,
    coScholastic: {
      term1Community: 'A',
      term1Discipline: 'A',
      term2Community: 'A',
      term2Discipline: 'A',
    },
    outstandingAchievement: '',
    resultText: preset.resultText,
    issueDate: '30.03.2026',
    attendance: {
      term1WorkingDays: 105,
      term1Attended: 95,
      term2WorkingDays: 121,
      term2Attended: 115,
    },
    maxMarks,
    obtainedMarks: 0,
    overallPercentage: 0,
    overallGrade: 'E',
    teacherSignatureUrl: '',
    principalSignatureUrl: '',
    status: 'draft',
    createdBy: uid,
    updatedBy: uid,
  };
}

export function createSampleMarksheet(
  uid: string,
  className = 'VIII',
  section = 'A'
): MarksheetRecord {
  const base = createBlankMarksheet(uid, '2025-26', className, section);
  const preset = getClassPreset(className);
  const populated: MarksheetRecord = {
    ...base,
    rollNo: '826',
    apaarId: '181410848240',
    studentName: 'JAY VASAVA',
    motherName: 'JASUMATIBEN',
    fatherName: 'BHANGAD BHAI',
    dob: '01.08.2012',
    gender: 'Male',
    houseName: 'ARAWALI',
    className,
    section,
    resultText: preset.resultText,
    scholasticSubjects: [
      {
        name: 'Hindi',
        term1: { pwt1: 37, pwt2: 34, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 74 },
        term2: { pwt3: 39, pwt4: 38, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 73 },
      },
      {
        name: 'English',
        term1: { pwt1: 31, pwt2: 31, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 58 },
        term2: { pwt3: 29, pwt4: 29, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 61 },
      },
      {
        name: 'Gujarati',
        term1: { pwt1: 34, pwt2: 30, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 72 },
        term2: { pwt3: 36, pwt4: 33, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 69 },
      },
      {
        name: 'Mathematics',
        term1: { pwt1: 31, pwt2: 20, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 61 },
        term2: { pwt3: 25, pwt4: 31, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 51 },
      },
      {
        name: 'Science',
        term1: { pwt1: 28, pwt2: 31, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 50 },
        term2: { pwt3: 21, pwt4: 31, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 68 },
      },
      {
        name: 'Social Science',
        term1: { pwt1: 32, pwt2: 29, multiple: 10, portfolio: 10, enrichment: 10, halfYearly80: 65 },
        term2: { pwt3: 31, pwt4: 28, multiple: 10, portfolio: 10, enrichment: 10, yearly80: 66 },
      },
    ],
    activitySubjects: [
      {
        name: 'Art Education',
        term1: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 10,
          oral: 10,
          halfYearly50: 42,
        },
        term2: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 7.5,
          oral: 10,
          yearly50: 48,
        },
      },
      {
        name: 'Phy. Education',
        term1: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 10,
          oral: 10,
          halfYearly50: 41,
        },
        term2: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 10,
          oral: 10,
          yearly50: 42,
        },
      },
      {
        name: 'Kaushal Bodh',
        term1: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 10,
          oral: 10,
          halfYearly50: 33,
        },
        term2: {
          activityNotebook: 10,
          portfolio: 10,
          project: 10,
          demonstration: 10,
          oral: 10,
          yearly50: 45,
        },
      },
    ],
    coScholastic: {
      term1Community: 'A',
      term1Discipline: 'A',
      term2Community: 'A',
      term2Discipline: 'A',
    },
    outstandingAchievement:
      "Jay's positive attitude and willingness to help others make the classroom a better place.",
    issueDate: '30.03.2026',
    attendance: {
      term1WorkingDays: 105,
      term1Attended: 93,
      term2WorkingDays: 121,
      term2Attended: 115,
    },
  };

  const summary = computeMarksheetSummary(populated);
  return {
    ...populated,
    maxMarks: summary.maxMarks,
    obtainedMarks: summary.obtainedMarks,
    overallPercentage: summary.overallPercentage,
    overallGrade: summary.overallGrade,
  };
}
