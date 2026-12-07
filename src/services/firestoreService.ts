import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_BOOTSTRAP_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import {
  FIELD_LIMITS,
  MarksheetRecord,
  SchoolSettings,
  StudentRecord,
  TeacherInvite,
  TeacherWithEmail,
  UserProfile,
  UserRole,
} from '../types/marksheet';
import { computeMarksheetSummary, DEFAULT_SCHOOL_SETTINGS } from '../utils/calculations';
import {
  CertificateVerificationDoc,
  computeCertificateDigest,
} from '../utils/verification';

function trimBounded(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

async function findClaimableInvite(email: string): Promise<TeacherInvite | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const q = query(
    collection(db, 'teacher_invites'),
    where('email', '==', normalized),
    limit(5)
  );
  const snap = await getDocs(q);
  const invites = snap.docs.map((d) => d.data() as TeacherInvite);
  return invites.find((inv) => inv.status === 'invited') ?? null;
}

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const isBootstrapAdmin =
    user.emailVerified && user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

  try {
    const existingSnap = await getDoc(doc(db, 'users', uid));
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as UserProfile;
      // Ensure private PII doc exists / stays synced
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (!privSnap.exists() && user.email) {
        await setDoc(doc(db, 'users', uid, 'private', 'info'), {
          uid,
          email: trimBounded(user.email, 254),
          updatedAt: serverTimestamp(),
        });
      }
      if (isBootstrapAdmin && existingData.role !== 'admin') {
        await updateDoc(doc(db, 'users', uid), {
          role: 'admin',
          assignedClass: existingData.assignedClass || 'ALL',
          assignedSection: existingData.assignedSection || 'ALL',
          updatedAt: serverTimestamp(),
        });
        return { ...existingData, role: 'admin' };
      }

      if (existingData.role === 'pending' && user.email && user.emailVerified) {
        const invite = await findClaimableInvite(user.email);
        if (invite) {
          const nextName = trimBounded(invite.displayName || existingData.displayName, 120);
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', uid), {
            role: invite.role,
            assignedClass: invite.assignedClass,
            assignedSection: invite.assignedSection,
            inviteId: invite.inviteId,
            displayName: nextName,
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'teacher_invites', invite.inviteId), {
            status: 'claimed',
            claimedBy: uid,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          return {
            ...existingData,
            displayName: nextName,
            role: invite.role,
            assignedClass: invite.assignedClass,
            assignedSection: invite.assignedSection,
            inviteId: invite.inviteId,
          };
        }
      }

      return existingData;
    }

    const displayName = trimBounded(user.displayName || user.email?.split('@')[0] || 'Teacher', 120);
    if (!isBootstrapAdmin && user.email && user.emailVerified) {
      const invite = await findClaimableInvite(user.email);
      if (invite) {
        const assignedName = trimBounded(invite.displayName || displayName, 120);
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', uid), {
          uid,
          displayName: assignedName,
          role: invite.role,
          assignedClass: invite.assignedClass,
          assignedSection: invite.assignedSection,
          inviteId: invite.inviteId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', uid, 'private', 'info'), {
          uid,
          email: trimBounded(user.email, 254),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'teacher_invites', invite.inviteId), {
          status: 'claimed',
          claimedBy: uid,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return {
          uid,
          displayName: assignedName,
          role: invite.role,
          assignedClass: invite.assignedClass,
          assignedSection: invite.assignedSection,
          inviteId: invite.inviteId,
        };
      }
    }

    const initialRole: UserRole = isBootstrapAdmin ? 'admin' : 'pending';
    const batch = writeBatch(db);

    batch.set(doc(db, 'users', uid), {
      uid,
      displayName,
      role: initialRole,
      assignedClass: isBootstrapAdmin ? 'ALL' : '',
      assignedSection: isBootstrapAdmin ? 'ALL' : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: trimBounded(user.email || 'unknown@school.edu', 254),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      uid,
      displayName,
      role: initialRole,
      assignedClass: isBootstrapAdmin ? 'ALL' : '',
      assignedSection: isBootstrapAdmin ? 'ALL' : '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} & ${privatePath}`);
  }
}

export async function fetchAllTeachers(): Promise<TeacherWithEmail[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    const profiles = snap.docs.map((d) => d.data() as UserProfile);

    const teachers = await Promise.all(
      profiles.map(async (p) => {
        try {
          const privSnap = await getDoc(doc(db, 'users', p.uid, 'private', 'info'));
          const email = privSnap.exists() ? String(privSnap.data().email || '') : '';
          return { ...p, email };
        } catch {
          return { ...p, email: '' };
        }
      })
    );
    return teachers;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchTeacherInvites(): Promise<TeacherInvite[]> {
  try {
    const q = query(collection(db, 'teacher_invites'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TeacherInvite);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teacher_invites');
  }
}

export async function createTeacherInvite(
  input: {
    email: string;
    displayName: string;
    assignedClass: string;
    assignedSection: string;
  },
  adminUid: string
): Promise<TeacherInvite> {
  const email = trimBounded(input.email, 254).toLowerCase();
  const displayName = trimBounded(input.displayName, 120) || email.split('@')[0] || 'Class Teacher';
  const assignedClass = trimBounded(input.assignedClass, 16) || 'VIII';
  const assignedSection = trimBounded(input.assignedSection, 8) || 'ALL';
  const inviteId = sanitizeId(`inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);

  try {
    const existingQ = query(
      collection(db, 'teacher_invites'),
      where('email', '==', email),
      limit(1)
    );
    const existingSnap = await getDocs(existingQ);
    if (!existingSnap.empty) {
      const existingInvite = existingSnap.docs[0].data() as TeacherInvite;
      await updateDoc(doc(db, 'teacher_invites', existingInvite.inviteId), {
        displayName,
        assignedClass,
        assignedSection,
        updatedAt: serverTimestamp(),
      });
      return {
        ...existingInvite,
        displayName,
        assignedClass,
        assignedSection,
      };
    }

    const payload: TeacherInvite = {
      inviteId,
      email,
      displayName,
      role: 'teacher',
      assignedClass,
      assignedSection,
      status: 'invited',
      claimedBy: '',
      createdBy: adminUid,
    };

    await setDoc(doc(db, 'teacher_invites', inviteId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teacher_invites/${inviteId}`);
  }
}

export async function updateTeacherInvite(
  inviteId: string,
  patch: { displayName: string; assignedClass: string; assignedSection: string }
): Promise<void> {
  const cleanId = sanitizeId(inviteId);
  try {
    await updateDoc(doc(db, 'teacher_invites', cleanId), {
      displayName: trimBounded(patch.displayName, 120) || 'Class Teacher',
      assignedClass: trimBounded(patch.assignedClass, 16) || 'VIII',
      assignedSection: trimBounded(patch.assignedSection, 8) || 'ALL',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `teacher_invites/${cleanId}`);
  }
}

export async function deleteTeacherInvite(inviteId: string): Promise<void> {
  const cleanId = sanitizeId(inviteId);
  try {
    await deleteDoc(doc(db, 'teacher_invites', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teacher_invites/${cleanId}`);
  }
}

export async function updateTeacherAccess(
  targetUid: string,
  role: UserRole,
  assignedClass: string,
  assignedSection: string,
  adminUid: string,
  displayName?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const updateData: Record<string, unknown> = {
      role,
      assignedClass: trimBounded(assignedClass, 16),
      assignedSection: trimBounded(assignedSection, 8) || 'ALL',
      updatedAt: serverTimestamp(),
    };
    if (displayName && displayName.trim()) {
      updateData.displayName = trimBounded(displayName, 120);
    }
    batch.update(doc(db, 'users', targetUid), updateData);
    if (role === 'admin') {
      batch.set(doc(db, 'admins', targetUid), {
        uid: targetUid,
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function fetchSchoolSettings(): Promise<SchoolSettings> {
  try {
    const snap = await getDoc(doc(db, 'school_settings', 'default'));
    if (!snap.exists()) {
      return DEFAULT_SCHOOL_SETTINGS;
    }
    return snap.data() as SchoolSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'school_settings/default');
  }
}

export async function saveSchoolSettings(settings: SchoolSettings, uid: string): Promise<void> {
  const payload = {
    affiliationNo: trimBounded(settings.affiliationNo, 32),
    schoolCode: trimBounded(settings.schoolCode, 32),
    samitiHeader: trimBounded(settings.samitiHeader, 240),
    schoolNameHi: trimBounded(settings.schoolNameHi, 160),
    addressHi: trimBounded(settings.addressHi, 200),
    schoolNameEn: trimBounded(settings.schoolNameEn, 160),
    addressEn: trimBounded(settings.addressEn, 200),
    website: trimBounded(settings.website, 200),
    email: trimBounded(settings.email, 160),
    defaultSession: trimBounded(settings.defaultSession, 16),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'school_settings', 'default');
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'school_settings/default');
  }
}

export async function fetchStudents(
  profile?: UserProfile,
  maxRows = 250
): Promise<StudentRecord[]> {
  try {
    if (profile && profile.role !== 'admin') {
      if (profile.role !== 'teacher' || !profile.assignedClass) {
        return [];
      }
      const constraints = [where('currentClass', '==', profile.assignedClass)];
      if (profile.assignedSection && profile.assignedSection !== 'ALL') {
        constraints.push(where('section', '==', profile.assignedSection));
      }
      const q = query(collection(db, 'students'), ...constraints, limit(maxRows));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ ...(d.data() as Omit<StudentRecord, 'id'>), id: d.id }))
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    }

    const q = query(collection(db, 'students'), orderBy('updatedAt', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<StudentRecord, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'students');
  }
}

export async function fetchMarksheets(
  profile?: UserProfile,
  maxRows = 300
): Promise<MarksheetRecord[]> {
  try {
    if (profile && profile.role !== 'admin') {
      if (profile.role !== 'teacher' || !profile.assignedClass) {
        return [];
      }
      const constraints = [where('className', '==', profile.assignedClass)];
      if (profile.assignedSection && profile.assignedSection !== 'ALL') {
        constraints.push(where('section', '==', profile.assignedSection));
      }
      const q = query(collection(db, 'marksheets'), ...constraints, limit(maxRows));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ ...(d.data() as Omit<MarksheetRecord, 'id'>), id: d.id }))
        .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
    }

    const q = query(collection(db, 'marksheets'), orderBy('updatedAt', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<MarksheetRecord, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'marksheets');
  }
}

export async function saveStudentOnly(
  student: Omit<StudentRecord, 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  uid: string
): Promise<string> {
  const id = sanitizeId(student.id || `stu_${Date.now()}`);
  const ref = doc(db, 'students', id);
  try {
    const existing = await getDoc(ref);
    const common = {
      rollNo: trimBounded(student.rollNo, 24) || '0',
      apaarId: trimBounded(student.apaarId, 32),
      studentName: trimBounded(student.studentName, FIELD_LIMITS.MAX_NAME_LEN),
      motherName: trimBounded(student.motherName, FIELD_LIMITS.MAX_NAME_LEN),
      fatherName: trimBounded(student.fatherName, FIELD_LIMITS.MAX_NAME_LEN),
      dob: trimBounded(student.dob, 24),
      gender: student.gender || '',
      houseName: trimBounded(student.houseName, 40),
      currentClass: trimBounded(student.currentClass, 16),
      section: trimBounded(student.section, 8),
      photoDataUrl: (student.photoDataUrl || '').slice(0, FIELD_LIMITS.MAX_PHOTO_LEN),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ...common,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `students/${id}`);
  }
}

export async function saveMarksheetWithStudent(
  marksheet: MarksheetRecord,
  uid: string
): Promise<{ studentId: string; marksheetId: string }> {
  const studentId = sanitizeId(marksheet.studentId || `stu_${Date.now()}`);
  const marksheetId = sanitizeId(marksheet.id || `ms_${Date.now()}`);
  const summary = computeMarksheetSummary(marksheet);

  const boundedScholastic = marksheet.scholasticSubjects
    .slice(0, FIELD_LIMITS.MAX_SCHOLASTIC_SUBJECTS)
    .map((s) => ({
      name: trimBounded(s.name, 60) || 'Subject',
      term1: {
        pwt1: Number(s.term1.pwt1) || 0,
        pwt2: Number(s.term1.pwt2) || 0,
        multiple: Number(s.term1.multiple) || 0,
        portfolio: Number(s.term1.portfolio) || 0,
        enrichment: Number(s.term1.enrichment) || 0,
        halfYearly80: Number(s.term1.halfYearly80) || 0,
      },
      term2: {
        pwt3: Number(s.term2.pwt3) || 0,
        pwt4: Number(s.term2.pwt4) || 0,
        multiple: Number(s.term2.multiple) || 0,
        portfolio: Number(s.term2.portfolio) || 0,
        enrichment: Number(s.term2.enrichment) || 0,
        yearly80: Number(s.term2.yearly80) || 0,
      },
    }));

  const boundedActivities = marksheet.activitySubjects
    .slice(0, FIELD_LIMITS.MAX_ACTIVITY_SUBJECTS)
    .map((a) => ({
      name: trimBounded(a.name, 60) || 'Activity',
      term1: {
        activityNotebook: Number(a.term1.activityNotebook) || 0,
        portfolio: Number(a.term1.portfolio) || 0,
        project: Number(a.term1.project) || 0,
        demonstration: Number(a.term1.demonstration) || 0,
        oral: Number(a.term1.oral) || 0,
        halfYearly50: Number(a.term1.halfYearly50) || 0,
      },
      term2: {
        activityNotebook: Number(a.term2.activityNotebook) || 0,
        portfolio: Number(a.term2.portfolio) || 0,
        project: Number(a.term2.project) || 0,
        demonstration: Number(a.term2.demonstration) || 0,
        oral: Number(a.term2.oral) || 0,
        yearly50: Number(a.term2.yearly50) || 0,
      },
    }));

  const studentCommon = {
    rollNo: trimBounded(marksheet.rollNo, 24) || '0',
    apaarId: trimBounded(marksheet.apaarId, 32),
    studentName: trimBounded(marksheet.studentName, FIELD_LIMITS.MAX_NAME_LEN) || 'Unnamed Student',
    motherName: trimBounded(marksheet.motherName, FIELD_LIMITS.MAX_NAME_LEN),
    fatherName: trimBounded(marksheet.fatherName, FIELD_LIMITS.MAX_NAME_LEN),
    dob: trimBounded(marksheet.dob, 24),
    gender: marksheet.gender || '',
    houseName: trimBounded(marksheet.houseName, 40),
    currentClass: trimBounded(marksheet.className, 16) || 'VIII',
    section: trimBounded(marksheet.section, 8) || 'A',
    photoDataUrl: (marksheet.photoDataUrl || '').slice(0, FIELD_LIMITS.MAX_PHOTO_LEN),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  const marksheetCommon = {
    academicSession: trimBounded(marksheet.academicSession, 16) || '2025-26',
    className: trimBounded(marksheet.className, 16) || 'VIII',
    section: trimBounded(marksheet.section, 8) || 'A',
    rollNo: studentCommon.rollNo,
    apaarId: studentCommon.apaarId,
    studentName: studentCommon.studentName,
    motherName: studentCommon.motherName,
    fatherName: studentCommon.fatherName,
    dob: studentCommon.dob,
    gender: studentCommon.gender,
    houseName: studentCommon.houseName,
    photoDataUrl: studentCommon.photoDataUrl,
    scholasticSubjects: boundedScholastic,
    activitySubjects: boundedActivities,
    coScholastic: {
      term1Community: marksheet.coScholastic.term1Community,
      term1Discipline: marksheet.coScholastic.term1Discipline,
      term2Community: marksheet.coScholastic.term2Community,
      term2Discipline: marksheet.coScholastic.term2Discipline,
    },
    outstandingAchievement: trimBounded(
      marksheet.outstandingAchievement,
      FIELD_LIMITS.MAX_ACHIEVEMENT_LEN
    ),
    resultText: trimBounded(marksheet.resultText, FIELD_LIMITS.MAX_RESULT_LEN),
    issueDate: trimBounded(marksheet.issueDate, 24),
    attendance: {
      term1WorkingDays: Number(marksheet.attendance.term1WorkingDays) || 0,
      term1Attended: Number(marksheet.attendance.term1Attended) || 0,
      term2WorkingDays: Number(marksheet.attendance.term2WorkingDays) || 0,
      term2Attended: Number(marksheet.attendance.term2Attended) || 0,
    },
    maxMarks: summary.maxMarks,
    obtainedMarks: summary.obtainedMarks,
    overallPercentage: summary.overallPercentage,
    overallGrade: summary.overallGrade,
    teacherSignatureUrl: (marksheet.teacherSignatureUrl || '').slice(0, FIELD_LIMITS.MAX_SIG_LEN),
    principalSignatureUrl: (marksheet.principalSignatureUrl || '').slice(
      0,
      FIELD_LIMITS.MAX_SIG_LEN
    ),
    status: marksheet.status,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const studentRef = doc(db, 'students', studentId);
    const msRef = doc(db, 'marksheets', marksheetId);
    const verRef = doc(db, 'certificate_verifications', marksheetId);
    const [studentSnap, msSnap, verSnap] = await Promise.all([
      getDoc(studentRef),
      getDoc(msRef),
      getDoc(verRef),
    ]);

    const batch = writeBatch(db);
    if (studentSnap.exists()) {
      batch.update(studentRef, studentCommon);
    } else {
      batch.set(studentRef, {
        ...studentCommon,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }

    if (msSnap.exists()) {
      batch.update(msRef, marksheetCommon);
    } else {
      batch.set(msRef, {
        ...marksheetCommon,
        studentId,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }

    const digest = computeCertificateDigest(
      { ...marksheet, id: marksheetId, studentId },
      summary
    );
    const verPayload = {
      certId: marksheetId,
      rollNo: studentCommon.rollNo,
      academicSession: marksheetCommon.academicSession,
      className: marksheetCommon.className,
      section: marksheetCommon.section,
      maxMarks: summary.maxMarks,
      obtainedMarks: summary.obtainedMarks,
      overallGrade: summary.overallGrade,
      digest,
      status: marksheetCommon.status,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };

    if (verSnap.exists()) {
      batch.update(verRef, verPayload);
    } else {
      batch.set(verRef, verPayload);
    }

    await batch.commit();
    return { studentId, marksheetId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `marksheets/${marksheetId}`);
  }
}

export async function fetchCertificateVerification(
  certId: string
): Promise<CertificateVerificationDoc | null> {
  const cleanId = sanitizeId(certId);
  try {
    const snap = await getDoc(doc(db, 'certificate_verifications', cleanId));
    if (!snap.exists()) return null;
    return snap.data() as CertificateVerificationDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `certificate_verifications/${cleanId}`);
  }
}

export async function fetchMarksheetById(
  marksheetId: string
): Promise<MarksheetRecord | null> {
  const cleanId = sanitizeId(marksheetId);
  try {
    const snap = await getDoc(doc(db, 'marksheets', cleanId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Omit<MarksheetRecord, 'id'>), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `marksheets/${cleanId}`);
  }
}

export async function deleteMarksheetRecord(marksheetId: string): Promise<void> {
  try {
    const verRef = doc(db, 'certificate_verifications', marksheetId);
    const verSnap = await getDoc(verRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'marksheets', marksheetId));
    if (verSnap.exists()) {
      batch.delete(verRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `marksheets/${marksheetId}`);
  }
}

export async function deleteStudentRecord(studentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${studentId}`);
  }
}

export function compressImageToDataUrl(
  file: File,
  maxWidth = 320,
  maxChars = 110000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.85;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxChars && quality > 0.3) {
          quality -= 0.15;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl.slice(0, maxChars));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
