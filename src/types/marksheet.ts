export type UserRole = 'pending' | 'teacher' | 'admin';
export type StudentGender = '' | 'Male' | 'Female';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  assignedClass: string;
  assignedSection: string;
  inviteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherInvite {
  inviteId: string;
  email: string;
  displayName: string;
  role: 'teacher';
  assignedClass: string;
  assignedSection: string;
  status: 'invited' | 'claimed';
  claimedBy: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherWithEmail extends UserProfile {
  email: string;
}

export interface SchoolSettings {
  affiliationNo: string;
  schoolCode: string;
  samitiHeader: string;
  schoolNameHi: string;
  addressHi: string;
  schoolNameEn: string;
  addressEn: string;
  website: string;
  email: string;
  defaultSession: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface ScholasticTerm1Input {
  pwt1: number; // Max 40
  pwt2: number; // Max 40
  multiple: number; // Max 10
  portfolio: number; // Max 10
  enrichment: number; // Max 10
  halfYearly80: number; // Max 80
}

export interface ScholasticTerm2Input {
  pwt3: number; // Max 40
  pwt4: number; // Max 40
  multiple: number; // Max 10
  portfolio: number; // Max 10
  enrichment: number; // Max 10
  yearly80: number; // Max 80
}

export interface ScholasticSubjectInput {
  name: string;
  term1: ScholasticTerm1Input;
  term2: ScholasticTerm2Input;
}

export interface ActivityTerm1Input {
  activityNotebook: number; // Max 10
  portfolio: number; // Max 10
  project: number; // Max 10
  demonstration: number; // Max 10
  oral: number; // Max 10
  halfYearly50: number; // Max 50
}

export interface ActivityTerm2Input {
  activityNotebook: number; // Max 10
  portfolio: number; // Max 10
  project: number; // Max 10
  demonstration: number; // Max 10
  oral: number; // Max 10
  yearly50: number; // Max 50
}

export interface ActivitySubjectInput {
  name: string;
  term1: ActivityTerm1Input;
  term2: ActivityTerm2Input;
}

export type CoScholasticGrade = 'A' | 'B' | 'C';

export interface CoScholasticGrading {
  term1Community: CoScholasticGrade;
  term1Discipline: CoScholasticGrade;
  term2Community: CoScholasticGrade;
  term2Discipline: CoScholasticGrade;
}

export interface AttendanceRecord {
  term1WorkingDays: number;
  term1Attended: number;
  term2WorkingDays: number;
  term2Attended: number;
}

export interface StudentRecord {
  id: string;
  rollNo: string;
  apaarId: string;
  studentName: string;
  motherName: string;
  fatherName: string;
  dob: string;
  gender?: StudentGender;
  houseName: string;
  currentClass: string;
  section: string;
  photoDataUrl: string;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MarksheetStatus = 'draft' | 'finalized';

export interface MarksheetRecord {
  id: string;
  studentId: string;
  academicSession: string;
  className: string;
  section: string;
  rollNo: string;
  apaarId: string;
  studentName: string;
  motherName: string;
  fatherName: string;
  dob: string;
  gender?: StudentGender;
  houseName: string;
  photoDataUrl: string;
  scholasticSubjects: ScholasticSubjectInput[];
  activitySubjects: ActivitySubjectInput[];
  coScholastic: CoScholasticGrading;
  outstandingAchievement: string;
  resultText: string;
  issueDate: string;
  attendance: AttendanceRecord;
  maxMarks: number;
  obtainedMarks: number;
  overallPercentage: number;
  overallGrade: string;
  teacherSignatureUrl: string;
  principalSignatureUrl: string;
  status: MarksheetStatus;
  createdBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComputedScholasticRow {
  name: string;
  t1Pwt1: number;
  t1Pwt2: number;
  t1AvgPwt: number;
  t1Multiple: number;
  t1Portfolio: number;
  t1Enrichment: number;
  t1HalfYearly80: number;
  t1HalfYearly50: number;
  t1Total: number;
  t2Pwt3: number;
  t2Pwt4: number;
  t2AvgPwt: number;
  t2Multiple: number;
  t2Portfolio: number;
  t2Enrichment: number;
  t2Yearly80: number;
  t2Yearly50: number;
  t2Total: number;
  weight40: number;
  weight60: number;
  overallMarks: number;
  overallGrade: string;
}

export interface ComputedActivityRow {
  name: string;
  t1Notebook: number;
  t1Portfolio: number;
  t1Project: number;
  t1Demo: number;
  t1Oral: number;
  t1HalfYearly50: number;
  t1Total: number;
  t2Notebook: number;
  t2Portfolio: number;
  t2Project: number;
  t2Demo: number;
  t2Oral: number;
  t2Yearly50: number;
  t2Total: number;
  weight40: number;
  weight60: number;
  overallMarks: number;
  overallGrade: string;
}

export interface ComputedMarksheetSummary {
  scholasticRows: ComputedScholasticRow[];
  scholasticTotals: {
    t1Pwt1: number;
    t1Pwt2: number;
    t1AvgPwt: number;
    t1Multiple: number;
    t1Portfolio: number;
    t1Enrichment: number;
    t1HalfYearly80: number;
    t1HalfYearly50: number;
    t1Total: number;
    t2Pwt3: number;
    t2Pwt4: number;
    t2AvgPwt: number;
    t2Multiple: number;
    t2Portfolio: number;
    t2Enrichment: number;
    t2Yearly80: number;
    t2Yearly50: number;
    t2Total: number;
    weight40: number;
    weight60: number;
    overallMarks: number;
  };
  activityRows: ComputedActivityRow[];
  activityTotals: {
    t1Notebook: number;
    t1Portfolio: number;
    t1Project: number;
    t1Demo: number;
    t1Oral: number;
    t1HalfYearly50: number;
    t1Total: number;
    t2Notebook: number;
    t2Portfolio: number;
    t2Project: number;
    t2Demo: number;
    t2Oral: number;
    t2Yearly50: number;
    t2Total: number;
    weight40: number;
    weight60: number;
    overallMarks: number;
  };
  maxMarks: number;
  obtainedMarks: number;
  overallPercentage: number;
  overallGrade: string;
  term1AttendancePct: number;
  term2AttendancePct: number;
}

export const FIELD_LIMITS = {
  MAX_SCHOLASTIC_SUBJECTS: 12,
  MAX_ACTIVITY_SUBJECTS: 8,
  MAX_ACHIEVEMENT_LEN: 400,
  MAX_RESULT_LEN: 120,
  MAX_NAME_LEN: 120,
  MAX_PHOTO_LEN: 160000,
  MAX_SIG_LEN: 120000,
} as const;
