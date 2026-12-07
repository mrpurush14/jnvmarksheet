import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import { MarksheetRecord, UserRole } from '../types/marksheet';
import {
  CLASS_OPTIONS,
  computeMarksheetSummary,
  HOUSE_OPTIONS,
  SECTION_OPTIONS,
} from '../utils/calculations';

interface AnalyticsDashboardProps {
  marksheets: MarksheetRecord[];
  userRole: UserRole;
  assignedClass?: string;
  assignedSection?: string;
  onCreateNew: () => void;
  onOpenMarksheet: (record: MarksheetRecord) => void;
}

type AnalyticsTab = 'overview' | 'classwise' | 'housewise' | 'genderwise';

const GRADE_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D', 'E'] as const;

function normalizeHouseLabel(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Unassigned';
  const upper = trimmed.toUpperCase();
  if (upper === 'ARAWALI' || upper === 'ARAVALI') return 'Aravali';
  if (upper === 'NILGIRI') return 'Nilgiri';
  if (upper === 'SHIWALIK' || upper === 'SHIVALIK') return 'Shiwalik';
  if (upper === 'UDAIGIRI') return 'Udaigiri';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function classSortIndex(cls: string): number {
  const idx = CLASS_OPTIONS.indexOf(cls as (typeof CLASS_OPTIONS)[number]);
  return idx >= 0 ? idx : 999;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  marksheets,
  userRole,
  assignedClass = '',
  assignedSection = 'ALL',
  onCreateNew,
  onOpenMarksheet,
}) => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [selectedSession, setSelectedSession] = useState('ALL');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');
  const [selectedHouse, setSelectedHouse] = useState('ALL');
  const [selectedGender, setSelectedGender] = useState<'ALL' | 'Male' | 'Female'>('ALL');
  const [hoveredSession, setHoveredSession] = useState<string | null>(null);

  const classes = useMemo(
    () =>
      Array.from(new Set(marksheets.map((m) => m.className))).sort(
        (a, b) => classSortIndex(a) - classSortIndex(b) || a.localeCompare(b)
      ),
    [marksheets]
  );

  const sessions = useMemo(
    () => Array.from(new Set(marksheets.map((m) => m.academicSession))).sort(),
    [marksheets]
  );

  const houses = useMemo(() => {
    const set = new Set<string>(HOUSE_OPTIONS);
    marksheets.forEach((m) => {
      if (m.houseName) set.add(normalizeHouseLabel(m.houseName));
    });
    return Array.from(set);
  }, [marksheets]);

  const filtered = useMemo(() => {
    return marksheets.filter((m) => {
      if (selectedSession !== 'ALL' && m.academicSession !== selectedSession) return false;
      if (selectedClass !== 'ALL' && m.className !== selectedClass) return false;
      if (selectedSection !== 'ALL' && m.section !== selectedSection) return false;
      if (selectedHouse !== 'ALL' && normalizeHouseLabel(m.houseName) !== selectedHouse)
        return false;
      if (selectedGender !== 'ALL' && (m.gender || '') !== selectedGender) return false;
      return true;
    });
  }, [marksheets, selectedSession, selectedClass, selectedSection, selectedHouse, selectedGender]);

  // Cohort records filtered by active scope (for Class-wise / House-wise / Gender-wise comparisons)
  const sessionScoped = useMemo(() => {
    return marksheets.filter((m) => {
      if (selectedSession !== 'ALL' && m.academicSession !== selectedSession) return false;
      if (selectedClass !== 'ALL' && m.className !== selectedClass) return false;
      if (selectedSection !== 'ALL' && m.section !== selectedSection) return false;
      if (selectedHouse !== 'ALL' && normalizeHouseLabel(m.houseName) !== selectedHouse)
        return false;
      if (selectedGender !== 'ALL' && (m.gender || '') !== selectedGender) return false;
      return true;
    });
  }, [marksheets, selectedSession, selectedClass, selectedSection, selectedHouse, selectedGender]);

  const analytics = useMemo(() => {
    if (filtered.length === 0) return null;

    let totalPct = 0;
    let distinctionCount = 0;
    let passCount = 0;
    let totalAttPct = 0;
    const gradeCounts: Record<string, number> = Object.fromEntries(GRADE_ORDER.map((g) => [g, 0]));
    const subjectMap = new Map<
      string,
      { t1Sum: number; t2Sum: number; overallSum: number; count: number }
    >();
    const houseMap = new Map<string, { pctSum: number; count: number }>();

    const enriched = filtered.map((m) => {
      const summary = computeMarksheetSummary(m);
      totalPct += summary.overallPercentage;
      if (summary.overallGrade === 'A1' || summary.overallGrade === 'A2') {
        distinctionCount += 1;
      }
      if (summary.overallGrade !== 'E') {
        passCount += 1;
      }
      gradeCounts[summary.overallGrade] = (gradeCounts[summary.overallGrade] || 0) + 1;

      const avgAtt = (summary.term1AttendancePct + summary.term2AttendancePct) / 2;
      totalAttPct += avgAtt;

      summary.scholasticRows.forEach((r) => {
        const prev = subjectMap.get(r.name) || { t1Sum: 0, t2Sum: 0, overallSum: 0, count: 0 };
        subjectMap.set(r.name, {
          t1Sum: prev.t1Sum + r.t1Total,
          t2Sum: prev.t2Sum + r.t2Total,
          overallSum: prev.overallSum + r.overallMarks,
          count: prev.count + 1,
        });
      });

      const houseKey = normalizeHouseLabel(m.houseName);
      const hPrev = houseMap.get(houseKey) || { pctSum: 0, count: 0 };
      houseMap.set(houseKey, {
        pctSum: hPrev.pctSum + summary.overallPercentage,
        count: hPrev.count + 1,
      });

      return { record: m, summary, avgAtt };
    });

    const subjectStats = Array.from(subjectMap.entries())
      .map(([name, v]) => {
        const t1Avg = v.t1Sum / v.count;
        const t2Avg = v.t2Sum / v.count;
        const overallAvg = v.overallSum / v.count;
        return {
          name,
          t1Avg,
          t2Avg,
          overallAvg,
          delta: t2Avg - t1Avg,
          count: v.count,
        };
      })
      .sort((a, b) => b.overallAvg - a.overallAvg);

    const houseStats = Array.from(houseMap.entries())
      .map(([house, v]) => ({
        house,
        avgPct: v.pctSum / v.count,
        count: v.count,
      }))
      .sort((a, b) => b.avgPct - a.avgPct);

    const topPerformers = [...enriched]
      .sort((a, b) => b.summary.overallPercentage - a.summary.overallPercentage)
      .slice(0, 5);

    const needsSupport = enriched
      .filter((e) => e.summary.overallPercentage < 60 || e.avgAtt < 75)
      .sort((a, b) => a.summary.overallPercentage - b.summary.overallPercentage)
      .slice(0, 5);

    return {
      count: filtered.length,
      meanPct: totalPct / filtered.length,
      distinctionPct: (distinctionCount / filtered.length) * 100,
      passPct: (passCount / filtered.length) * 100,
      meanAttendance: totalAttPct / filtered.length,
      gradeCounts,
      subjectStats,
      houseStats,
      topPerformers,
      needsSupport,
    };
  }, [filtered]);

  // Class-wise breakdown
  const classBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        count: number;
        boys: number;
        girls: number;
        t1Sum: number;
        t2Sum: number;
        overallSum: number;
        distinctions: number;
        passes: number;
        attSum: number;
        topRecord: MarksheetRecord | null;
        topPct: number;
      }
    >();

    sessionScoped.forEach((m) => {
      const s = computeMarksheetSummary(m);
      const subCount = Math.max(1, s.scholasticRows.length);
      const t1Pct = (s.scholasticTotals.t1Total / (subCount * 100)) * 100;
      const t2Pct = (s.scholasticTotals.t2Total / (subCount * 100)) * 100;
      const avgAtt = (s.term1AttendancePct + s.term2AttendancePct) / 2;

      const cur = map.get(m.className) || {
        count: 0,
        boys: 0,
        girls: 0,
        t1Sum: 0,
        t2Sum: 0,
        overallSum: 0,
        distinctions: 0,
        passes: 0,
        attSum: 0,
        topRecord: null,
        topPct: -1,
      };

      cur.count += 1;
      if (m.gender === 'Male') cur.boys += 1;
      if (m.gender === 'Female') cur.girls += 1;
      cur.t1Sum += t1Pct;
      cur.t2Sum += t2Pct;
      cur.overallSum += s.overallPercentage;
      if (s.overallGrade === 'A1' || s.overallGrade === 'A2') cur.distinctions += 1;
      if (s.overallGrade !== 'E') cur.passes += 1;
      cur.attSum += avgAtt;
      if (s.overallPercentage > cur.topPct) {
        cur.topPct = s.overallPercentage;
        cur.topRecord = m;
      }
      map.set(m.className, cur);
    });

    return Array.from(map.entries())
      .sort((a, b) => classSortIndex(a[0]) - classSortIndex(b[0]) || a[0].localeCompare(b[0]))
      .map(([className, v]) => ({
        className,
        count: v.count,
        boys: v.boys,
        girls: v.girls,
        t1Mean: v.t1Sum / v.count,
        t2Mean: v.t2Sum / v.count,
        overallMean: v.overallSum / v.count,
        distinctionPct: (v.distinctions / v.count) * 100,
        passPct: (v.passes / v.count) * 100,
        attMean: v.attSum / v.count,
        topRecord: v.topRecord,
        topPct: v.topPct,
      }));
  }, [sessionScoped]);

  // House-wise breakdown
  const houseBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        count: number;
        boys: number;
        girls: number;
        t1Sum: number;
        t2Sum: number;
        overallSum: number;
        distinctions: number;
        passes: number;
        attSum: number;
        topRecord: MarksheetRecord | null;
        topPct: number;
      }
    >();

    sessionScoped.forEach((m) => {
      const h = normalizeHouseLabel(m.houseName);
      const s = computeMarksheetSummary(m);
      const subCount = Math.max(1, s.scholasticRows.length);
      const t1Pct = (s.scholasticTotals.t1Total / (subCount * 100)) * 100;
      const t2Pct = (s.scholasticTotals.t2Total / (subCount * 100)) * 100;
      const avgAtt = (s.term1AttendancePct + s.term2AttendancePct) / 2;

      const cur = map.get(h) || {
        count: 0,
        boys: 0,
        girls: 0,
        t1Sum: 0,
        t2Sum: 0,
        overallSum: 0,
        distinctions: 0,
        passes: 0,
        attSum: 0,
        topRecord: null,
        topPct: -1,
      };

      cur.count += 1;
      if (m.gender === 'Male') cur.boys += 1;
      if (m.gender === 'Female') cur.girls += 1;
      cur.t1Sum += t1Pct;
      cur.t2Sum += t2Pct;
      cur.overallSum += s.overallPercentage;
      if (s.overallGrade === 'A1' || s.overallGrade === 'A2') cur.distinctions += 1;
      if (s.overallGrade !== 'E') cur.passes += 1;
      cur.attSum += avgAtt;
      if (s.overallPercentage > cur.topPct) {
        cur.topPct = s.overallPercentage;
        cur.topRecord = m;
      }
      map.set(h, cur);
    });

    return Array.from(map.entries())
      .map(([house, v]) => ({
        house,
        count: v.count,
        boys: v.boys,
        girls: v.girls,
        t1Mean: v.t1Sum / v.count,
        t2Mean: v.t2Sum / v.count,
        overallMean: v.overallSum / v.count,
        distinctionPct: (v.distinctions / v.count) * 100,
        passPct: (v.passes / v.count) * 100,
        attMean: v.attSum / v.count,
        topRecord: v.topRecord,
        topPct: v.topPct,
      }))
      .sort((a, b) => b.overallMean - a.overallMean);
  }, [sessionScoped]);

  // Girls & Boys-wise breakdown
  const genderBreakdown = useMemo(() => {
    const buildGroup = (label: string, items: MarksheetRecord[]) => {
      if (items.length === 0) {
        return {
          label,
          count: 0,
          t1Mean: 0,
          t2Mean: 0,
          overallMean: 0,
          distinctionPct: 0,
          passPct: 0,
          attMean: 0,
          gradeCounts: Object.fromEntries(GRADE_ORDER.map((g) => [g, 0])) as Record<string, number>,
        };
      }
      let t1Sum = 0;
      let t2Sum = 0;
      let overallSum = 0;
      let distinctions = 0;
      let passes = 0;
      let attSum = 0;
      const gradeCounts: Record<string, number> = Object.fromEntries(
        GRADE_ORDER.map((g) => [g, 0])
      );

      items.forEach((m) => {
        const s = computeMarksheetSummary(m);
        const subCount = Math.max(1, s.scholasticRows.length);
        t1Sum += (s.scholasticTotals.t1Total / (subCount * 100)) * 100;
        t2Sum += (s.scholasticTotals.t2Total / (subCount * 100)) * 100;
        overallSum += s.overallPercentage;
        if (s.overallGrade === 'A1' || s.overallGrade === 'A2') distinctions += 1;
        if (s.overallGrade !== 'E') passes += 1;
        attSum += (s.term1AttendancePct + s.term2AttendancePct) / 2;
        gradeCounts[s.overallGrade] = (gradeCounts[s.overallGrade] || 0) + 1;
      });

      return {
        label,
        count: items.length,
        t1Mean: t1Sum / items.length,
        t2Mean: t2Sum / items.length,
        overallMean: overallSum / items.length,
        distinctionPct: (distinctions / items.length) * 100,
        passPct: (passes / items.length) * 100,
        attMean: attSum / items.length,
        gradeCounts,
      };
    };

    const boysList = sessionScoped.filter((m) => m.gender === 'Male');
    const girlsList = sessionScoped.filter((m) => m.gender === 'Female');
    const unspecifiedCount = sessionScoped.filter((m) => !m.gender).length;

    const subjectGenderMap = new Map<
      string,
      { boySum: number; boyCount: number; girlSum: number; girlCount: number }
    >();

    sessionScoped.forEach((m) => {
      if (m.gender !== 'Male' && m.gender !== 'Female') return;
      const s = computeMarksheetSummary(m);
      s.scholasticRows.forEach((r) => {
        const cur = subjectGenderMap.get(r.name) || {
          boySum: 0,
          boyCount: 0,
          girlSum: 0,
          girlCount: 0,
        };
        if (m.gender === 'Male') {
          cur.boySum += r.overallMarks;
          cur.boyCount += 1;
        } else {
          cur.girlSum += r.overallMarks;
          cur.girlCount += 1;
        }
        subjectGenderMap.set(r.name, cur);
      });
    });

    const subjectComparison = Array.from(subjectGenderMap.entries())
      .map(([subject, v]) => ({
        subject,
        girlMean: v.girlCount > 0 ? v.girlSum / v.girlCount : null,
        boyMean: v.boyCount > 0 ? v.boySum / v.boyCount : null,
        girlCount: v.girlCount,
        boyCount: v.boyCount,
      }))
      .sort((a, b) => a.subject.localeCompare(b.subject));

    // Class-wise Boys vs Girls summary
    const classGenderMap = new Map<
      string,
      { boySum: number; boyCount: number; girlSum: number; girlCount: number }
    >();
    sessionScoped.forEach((m) => {
      if (m.gender !== 'Male' && m.gender !== 'Female') return;
      const s = computeMarksheetSummary(m);
      const cur = classGenderMap.get(m.className) || {
        boySum: 0,
        boyCount: 0,
        girlSum: 0,
        girlCount: 0,
      };
      if (m.gender === 'Male') {
        cur.boySum += s.overallPercentage;
        cur.boyCount += 1;
      } else {
        cur.girlSum += s.overallPercentage;
        cur.girlCount += 1;
      }
      classGenderMap.set(m.className, cur);
    });

    const classGenderRows = Array.from(classGenderMap.entries())
      .sort((a, b) => classSortIndex(a[0]) - classSortIndex(b[0]) || a[0].localeCompare(b[0]))
      .map(([className, v]) => ({
        className,
        girlMean: v.girlCount > 0 ? v.girlSum / v.girlCount : null,
        boyMean: v.boyCount > 0 ? v.boySum / v.boyCount : null,
        girlCount: v.girlCount,
        boyCount: v.boyCount,
      }));

    return {
      boys: buildGroup('Boys', boysList),
      girls: buildGroup('Girls', girlsList),
      unspecifiedCount,
      subjectComparison,
      classGenderRows,
    };
  }, [sessionScoped]);

  // Historical session trend uses class/house/gender filters across ALL sessions
  const sessionTrends = useMemo(() => {
    const map = new Map<string, { t1Sum: number; t2Sum: number; overallSum: number; count: number }>();
    marksheets
      .filter((m) => {
        if (selectedClass !== 'ALL' && m.className !== selectedClass) return false;
        if (selectedSection !== 'ALL' && m.section !== selectedSection) return false;
        if (selectedHouse !== 'ALL' && normalizeHouseLabel(m.houseName) !== selectedHouse)
          return false;
        if (selectedGender !== 'ALL' && (m.gender || '') !== selectedGender) return false;
        return true;
      })
      .forEach((m) => {
        const s = computeMarksheetSummary(m);
        const subCount = Math.max(1, s.scholasticRows.length);
        const t1Pct = (s.scholasticTotals.t1Total / (subCount * 100)) * 100;
        const t2Pct = (s.scholasticTotals.t2Total / (subCount * 100)) * 100;
        const prev = map.get(m.academicSession) || { t1Sum: 0, t2Sum: 0, overallSum: 0, count: 0 };
        map.set(m.academicSession, {
          t1Sum: prev.t1Sum + t1Pct,
          t2Sum: prev.t2Sum + t2Pct,
          overallSum: prev.overallSum + s.overallPercentage,
          count: prev.count + 1,
        });
      });

    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([session, v]) => ({
        session,
        t1Avg: v.t1Sum / v.count,
        t2Avg: v.t2Sum / v.count,
        overallAvg: v.overallSum / v.count,
        count: v.count,
      }));
  }, [marksheets, selectedClass, selectedSection, selectedHouse, selectedGender]);

  if (marksheets.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
        <BarChart3 className="w-9 h-9 text-slate-400 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-900">
          Historical Performance Analytics Will Appear Here
        </h2>
        <p className="mt-1.5 text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          Once teachers save student marksheets across academic sessions, this workspace computes
          overall school, class-wise, house-wise, and boys vs girls performance breakdowns.
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          Create First Marksheet
        </button>
      </div>
    );
  }

  const maxGradeCount = analytics
    ? Math.max(1, ...Object.values(analytics.gradeCounts))
    : 1;

  return (
    <div className="space-y-5">
      {/* Scope Controls + Analysis Mode Tabs */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {userRole === 'admin'
                ? 'Whole-School Academic Oversight & Multi-Dimension Analytics'
                : `Class ${assignedClass || 'Allotted'} Performance Analytics`}
            </h2>
            <p className="text-xs text-slate-500">
              Overall, Class-wise, House-wise, and Girls vs Boys performance breakdown
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Sessions</option>
              {sessions.map((s) => (
                <option key={s} value={s}>
                  Session {s}
                </option>
              ))}
            </select>

            {userRole === 'admin' ? (
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            ) : (
              <div className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md whitespace-nowrap">
                Class {assignedClass || '—'}
                {assignedSection && assignedSection !== 'ALL' ? `-${assignedSection}` : ''}
              </div>
            )}

            {(userRole === 'admin' || !assignedSection || assignedSection === 'ALL') && (
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Sections</option>
                {SECTION_OPTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedHouse}
              onChange={(e) => setSelectedHouse(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Houses</option>
              {houses.map((h) => (
                <option key={h} value={h}>
                  {h} House
                </option>
              ))}
            </select>

            <select
              value={selectedGender}
              onChange={(e) =>
                setSelectedGender(e.target.value as 'ALL' | 'Male' | 'Female')
              }
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">Boys &amp; Girls</option>
              <option value="Female">Girls Only</option>
              <option value="Male">Boys Only</option>
            </select>
          </div>
        </div>

        {/* Segmented Analytics View Tabs */}
        <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-100">
          {(
            [
              { id: 'overview', label: 'Overall Summary' },
              { id: 'classwise', label: 'Class-wise Analysis' },
              { id: 'housewise', label: 'House-wise Analysis' },
              { id: 'genderwise', label: 'Girls & Boys Analysis' },
            ] as { id: AnalyticsTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!analytics ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-500">
          No marksheet records match the currently selected filters. Clear one or more filters above
          to inspect results.
        </div>
      ) : (
        <>
          {/* 4-Column KPI Strip (Always visible for current filter scope) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Evaluated Students</div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
                {analytics.count}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Pass rate {analytics.passPct.toFixed(1)}% (Grade D &amp; above)
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Overall Mean Score</div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
                {analytics.meanPct.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                40% Term-1 &amp; 60% Term-2 weighted
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Distinction Rate (A1 / A2)</div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-emerald-700">
                {analytics.distinctionPct.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Students scoring 81% or higher
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Mean Annual Attendance</div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
                {analytics.meanAttendance.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Combined Term-I &amp; Term-II average
              </div>
            </div>
          </div>

          {activeTab === 'overview' && (
            <>
              {/* Session Progression Chart + Grade Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Session-over-Session Historical Performance
                      </h3>
                      <p className="text-xs text-slate-500">
                        Scholastic Term-1, Term-2, and Overall cohort average (%)
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-0.5 bg-slate-400 inline-block" /> Term-1
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-0.5 bg-sky-600 inline-block" /> Term-2
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-0.5 bg-slate-900 inline-block" /> Overall
                      </span>
                    </div>
                  </div>

                  {sessionTrends.length <= 1 ? (
                    <div className="py-6 space-y-3">
                      <div className="text-xs text-slate-600">
                        Showing baseline metrics for session{' '}
                        <span className="font-mono-tabular font-semibold">
                          {sessionTrends[0]?.session || '—'}
                        </span>{' '}
                        ({sessionTrends[0]?.count || 0} records). Multi-session trend lines will plot
                        automatically as records from additional academic sessions are stored.
                      </div>
                      {sessionTrends[0] && (
                        <div className="grid grid-cols-3 gap-3 pt-2">
                          <div className="border border-slate-200 rounded p-3">
                            <div className="text-[11px] text-slate-500">Term-1 Mean</div>
                            <div className="text-lg font-bold font-mono-tabular text-slate-700">
                              {sessionTrends[0].t1Avg.toFixed(1)}%
                            </div>
                          </div>
                          <div className="border border-slate-200 rounded p-3">
                            <div className="text-[11px] text-slate-500">Term-2 Mean</div>
                            <div className="text-lg font-bold font-mono-tabular text-sky-700">
                              {sessionTrends[0].t2Avg.toFixed(1)}%
                            </div>
                          </div>
                          <div className="border border-slate-200 rounded p-3">
                            <div className="text-[11px] text-slate-500">Overall Weighted</div>
                            <div className="text-lg font-bold font-mono-tabular text-slate-900">
                              {sessionTrends[0].overallAvg.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="relative">
                      <svg viewBox="0 0 560 210" className="w-full h-52 overflow-visible">
                        {[20, 40, 60, 80, 100].map((tick) => {
                          const y = 175 - ((tick - 20) / 80) * 145;
                          return (
                            <g key={tick}>
                              <line
                                x1="40"
                                y1={y}
                                x2="540"
                                y2={y}
                                stroke="#e2e8f0"
                                strokeWidth="1"
                              />
                              <text
                                x="32"
                                y={y + 3}
                                textAnchor="end"
                                fontSize="10"
                                fill="#64748b"
                                fontFamily="IBM Plex Mono, monospace"
                              >
                                {tick}%
                              </text>
                            </g>
                          );
                        })}

                        {(() => {
                          const xStep =
                            sessionTrends.length > 1 ? 460 / (sessionTrends.length - 1) : 0;
                          const toX = (i: number) => 60 + i * xStep;
                          const toY = (pct: number) =>
                            175 - (Math.max(20, Math.min(100, pct)) - 20) * (145 / 80);

                          const buildPath = (picker: (p: (typeof sessionTrends)[number]) => number) =>
                            sessionTrends
                              .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(picker(pt))}`)
                              .join(' ');

                          return (
                            <>
                              <path
                                d={buildPath((p) => p.t1Avg)}
                                fill="none"
                                stroke="#94a3b8"
                                strokeWidth="2"
                                strokeDasharray="4 3"
                              />
                              <path
                                d={buildPath((p) => p.t2Avg)}
                                fill="none"
                                stroke="#0284c7"
                                strokeWidth="2"
                              />
                              <path
                                d={buildPath((p) => p.overallAvg)}
                                fill="none"
                                stroke="#0f172a"
                                strokeWidth="2.5"
                              />
                              {sessionTrends.map((pt, i) => {
                                const cx = toX(i);
                                const cy = toY(pt.overallAvg);
                                return (
                                  <g
                                    key={pt.session}
                                    onMouseEnter={() => setHoveredSession(pt.session)}
                                    onMouseLeave={() => setHoveredSession(null)}
                                    className="cursor-pointer"
                                  >
                                    <circle cx={cx} cy={cy} r="4.5" fill="#0f172a" />
                                    <text
                                      x={cx}
                                      y="196"
                                      textAnchor="middle"
                                      fontSize="10.5"
                                      fill="#334155"
                                      fontFamily="IBM Plex Mono, monospace"
                                    >
                                      {pt.session}
                                    </text>
                                  </g>
                                );
                              })}
                            </>
                          );
                        })()}
                      </svg>
                      {hoveredSession && (
                        <div className="mt-2 text-xs text-slate-700 font-mono-tabular">
                          {(() => {
                            const row = sessionTrends.find((s) => s.session === hoveredSession);
                            if (!row) return null;
                            return `Session ${row.session} (${row.count} students): Term-1 ${row.t1Avg.toFixed(1)}% · Term-2 ${row.t2Avg.toFixed(1)}% · Overall ${row.overallAvg.toFixed(1)}%`;
                          })()}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Grade Distribution */}
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-bold text-slate-900">Grade Distribution</h3>
                  <p className="text-xs text-slate-500 mb-4">8-point CBSE grading spread</p>
                  <div className="space-y-2.5">
                    {GRADE_ORDER.map((grade) => {
                      const count = analytics.gradeCounts[grade] || 0;
                      const pct = (count / maxGradeCount) * 100;
                      return (
                        <div
                          key={grade}
                          className="grid grid-cols-[30px_1fr_36px] items-center gap-2 text-xs"
                        >
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {grade}
                          </span>
                          <div className="h-2.5 bg-slate-100 rounded overflow-hidden">
                            <div
                              className={`h-full ${
                                grade === 'A1' || grade === 'A2'
                                  ? 'bg-emerald-600'
                                  : grade === 'E'
                                  ? 'bg-red-600'
                                  : 'bg-slate-800'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-right font-mono-tabular text-slate-600">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Subject Mastery & House/Top Performers */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-bold text-slate-900">
                    Subject Mastery &amp; Term-1 to Term-2 Progression
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Mean marks out of 100 across evaluated students
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3">Subject</th>
                          <th className="py-2 px-3 text-right">Term-1 Mean</th>
                          <th className="py-2 px-3 text-right">Term-2 Mean</th>
                          <th className="py-2 px-3 text-right">T1 → T2 Delta</th>
                          <th className="py-2 pl-3 text-right">Weighted Overall</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {analytics.subjectStats.map((sub) => (
                          <tr key={sub.name}>
                            <td className="py-2.5 pr-3 font-medium text-slate-900">{sub.name}</td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                              {sub.t1Avg.toFixed(1)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                              {sub.t2Avg.toFixed(1)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular">
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  sub.delta >= 0 ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {sub.delta >= 0 ? (
                                  <TrendingUp className="w-3 h-3" />
                                ) : (
                                  <TrendingDown className="w-3 h-3" />
                                )}
                                {sub.delta >= 0 ? '+' : ''}
                                {sub.delta.toFixed(1)}
                              </span>
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono-tabular font-bold text-slate-900">
                              {sub.overallAvg.toFixed(1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="bg-white border border-slate-200 rounded-lg p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-slate-900">House Averages</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('housewise')}
                        className="text-[11px] font-medium text-slate-600 hover:text-slate-900 underline"
                      >
                        Full Breakdown
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {analytics.houseStats.map((h) => (
                        <div
                          key={h.house}
                          className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0 last:pb-0"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">{h.house}</div>
                            <div className="text-[11px] text-slate-500">
                              {h.count} {h.count === 1 ? 'student' : 'students'}
                            </div>
                          </div>
                          <div className="font-mono-tabular font-bold text-slate-900">
                            {h.avgPct.toFixed(1)}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-5">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">Top Performers</h3>
                    <div className="space-y-2">
                      {analytics.topPerformers.map(({ record, summary }) => (
                        <button
                          key={record.id}
                          type="button"
                          onClick={() => onOpenMarksheet(record)}
                          className="w-full flex items-center justify-between text-left text-xs py-1.5 px-2 rounded hover:bg-slate-50 transition-colors"
                        >
                          <div className="truncate pr-2">
                            <span className="font-medium text-slate-900">{record.studentName}</span>
                            <span className="text-slate-400 mx-1">·</span>
                            <span className="text-slate-500">
                              {record.className}-{record.section}
                            </span>
                          </div>
                          <span className="font-mono-tabular font-bold text-emerald-700 shrink-0">
                            {summary.overallPercentage.toFixed(1)}% ({summary.overallGrade})
                          </span>
                        </button>
                      ))}
                    </div>

                    {analytics.needsSupport.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <h4 className="text-xs font-bold text-amber-800 mb-2">
                          Academic / Attendance Watchlist
                        </h4>
                        <div className="space-y-1.5">
                          {analytics.needsSupport.map(({ record, summary, avgAtt }) => (
                            <button
                              key={record.id}
                              type="button"
                              onClick={() => onOpenMarksheet(record)}
                              className="w-full flex items-center justify-between text-left text-xs py-1 px-2 rounded hover:bg-amber-50 transition-colors"
                            >
                              <span className="font-medium text-slate-800 truncate pr-2">
                                {record.studentName}
                              </span>
                              <span className="font-mono-tabular text-amber-700 shrink-0">
                                {summary.overallPercentage.toFixed(1)}% · Att {avgAtt.toFixed(0)}%
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* CLASS-WISE ANALYSIS TAB */}
          {activeTab === 'classwise' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Class-wise Academic Performance Comparison
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mean scores, Term-1 to Term-2 growth, distinction rates, and attendance across
                    classes
                  </p>
                </div>

                {/* Visual Horizontal Class Bars */}
                <div className="space-y-2.5 pt-1">
                  {classBreakdown.map((c) => (
                    <div
                      key={c.className}
                      className="grid grid-cols-[110px_1fr_130px] items-center gap-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (userRole === 'admin') {
                            setSelectedClass(c.className);
                            setActiveTab('overview');
                          }
                        }}
                        className="text-left font-semibold text-slate-800 hover:underline truncate"
                      >
                        Class {c.className}
                      </button>
                      <div className="h-3 bg-slate-100 rounded overflow-hidden">
                        <div
                          className="h-full bg-slate-900"
                          style={{ width: `${Math.min(100, Math.max(2, c.overallMean))}%` }}
                        />
                      </div>
                      <div className="text-right font-mono-tabular text-slate-700">
                        <span className="font-bold text-slate-900">
                          {c.overallMean.toFixed(1)}%
                        </span>{' '}
                        <span className="text-slate-400">({c.count})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Class</th>
                        <th className="py-2.5 px-3 text-right">Students</th>
                        <th className="py-2.5 px-3 text-right">Boys / Girls</th>
                        <th className="py-2.5 px-3 text-right">Term-1 Mean</th>
                        <th className="py-2.5 px-3 text-right">Term-2 Mean</th>
                        <th className="py-2.5 px-3 text-right">Overall Mean</th>
                        <th className="py-2.5 px-3 text-right">A1/A2 Dist.</th>
                        <th className="py-2.5 px-3 text-right">Pass %</th>
                        <th className="py-2.5 px-3 text-right">Attendance</th>
                        <th className="py-2.5 px-4">Class Topper</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {classBreakdown.map((c) => (
                        <tr key={c.className} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-bold text-slate-900">
                            Class {c.className}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                            {c.count}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {c.boys}B / {c.girls}G
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {c.t1Mean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-sky-700">
                            {c.t2Mean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900">
                            {c.overallMean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-emerald-700 font-semibold">
                            {c.distinctionPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular">
                            {c.passPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {c.attMean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-4">
                            {c.topRecord ? (
                              <button
                                type="button"
                                onClick={() => onOpenMarksheet(c.topRecord!)}
                                className="text-left hover:underline font-medium text-slate-800"
                              >
                                {c.topRecord.studentName}{' '}
                                <span className="font-mono-tabular text-emerald-700">
                                  ({c.topPct.toFixed(1)}%)
                                </span>
                              </button>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* HOUSE-WISE ANALYSIS TAB */}
          {activeTab === 'housewise' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {houseBreakdown.map((h, index) => (
                  <div
                    key={h.house}
                    className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{h.house} House</span>
                      <span className="text-[11px] font-mono-tabular font-semibold text-slate-500">
                        Rank #{index + 1}
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono-tabular text-slate-900">
                      {h.overallMean.toFixed(1)}%
                    </div>
                    <div className="h-2 bg-slate-100 rounded overflow-hidden">
                      <div
                        className="h-full bg-slate-900"
                        style={{ width: `${Math.min(100, Math.max(2, h.overallMean))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-tabular pt-1">
                      <span>
                        {h.count} students ({h.boys}B / {h.girls}G)
                      </span>
                      <span className="text-emerald-700 font-semibold">
                        A1/A2: {h.distinctionPct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Rank</th>
                        <th className="py-2.5 px-4">House</th>
                        <th className="py-2.5 px-3 text-right">Students</th>
                        <th className="py-2.5 px-3 text-right">Boys / Girls</th>
                        <th className="py-2.5 px-3 text-right">Term-1 Mean</th>
                        <th className="py-2.5 px-3 text-right">Term-2 Mean</th>
                        <th className="py-2.5 px-3 text-right">Overall Mean</th>
                        <th className="py-2.5 px-3 text-right">A1/A2 Dist.</th>
                        <th className="py-2.5 px-3 text-right">Attendance</th>
                        <th className="py-2.5 px-4">House Topper</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {houseBreakdown.map((h, idx) => (
                        <tr key={h.house} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-mono-tabular font-bold text-slate-500">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-900">{h.house}</td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
                            {h.count}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {h.boys}B / {h.girls}G
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {h.t1Mean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-sky-700">
                            {h.t2Mean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-slate-900">
                            {h.overallMean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-emerald-700 font-semibold">
                            {h.distinctionPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                            {h.attMean.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-4">
                            {h.topRecord ? (
                              <button
                                type="button"
                                onClick={() => onOpenMarksheet(h.topRecord!)}
                                className="text-left hover:underline font-medium text-slate-800"
                              >
                                {h.topRecord.studentName} (Class {h.topRecord.className}) ·{' '}
                                <span className="font-mono-tabular text-emerald-700">
                                  {h.topPct.toFixed(1)}%
                                </span>
                              </button>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* GIRLS & BOYS-WISE ANALYSIS TAB */}
          {activeTab === 'genderwise' && (
            <div className="space-y-5">
              {genderBreakdown.unspecifiedCount > 0 && (
                <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                  Note: <strong className="font-mono-tabular">{genderBreakdown.unspecifiedCount}</strong>{' '}
                  saved marksheet{genderBreakdown.unspecifiedCount === 1 ? '' : 's'} do not have
                  Gender set yet. Open those records in Marksheet Studio to select Boy or Girl so
                  they appear in this comparison.
                </div>
              )}

              {/* Side-by-side Girls vs Boys Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[genderBreakdown.girls, genderBreakdown.boys].map((grp) => (
                  <div
                    key={grp.label}
                    className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {grp.label} Cohort Performance
                        </h3>
                        <p className="text-xs text-slate-500">
                          {grp.count} {grp.count === 1 ? 'student' : 'students'} evaluated
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold font-mono-tabular text-slate-900">
                          {grp.count > 0 ? `${grp.overallMean.toFixed(1)}%` : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500">Weighted Overall Mean</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-3 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                        <div className="text-[11px] text-slate-500">Term-1</div>
                        <div className="font-mono-tabular font-bold text-slate-900 mt-0.5">
                          {grp.count > 0 ? `${grp.t1Mean.toFixed(1)}%` : '—'}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                        <div className="text-[11px] text-slate-500">Term-2</div>
                        <div className="font-mono-tabular font-bold text-sky-700 mt-0.5">
                          {grp.count > 0 ? `${grp.t2Mean.toFixed(1)}%` : '—'}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                        <div className="text-[11px] text-slate-500">A1/A2 Rate</div>
                        <div className="font-mono-tabular font-bold text-emerald-700 mt-0.5">
                          {grp.count > 0 ? `${grp.distinctionPct.toFixed(1)}%` : '—'}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                        <div className="text-[11px] text-slate-500">Attendance</div>
                        <div className="font-mono-tabular font-bold text-slate-900 mt-0.5">
                          {grp.count > 0 ? `${grp.attMean.toFixed(1)}%` : '—'}
                        </div>
                      </div>
                    </div>

                    {/* Grade Spread */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-600">
                        Grade Breakdown (A1–E)
                      </div>
                      <div className="grid grid-cols-8 gap-1.5 text-center text-[11px] font-mono-tabular">
                        {GRADE_ORDER.map((g) => (
                          <div key={g} className="border border-slate-200 rounded py-1 bg-slate-50">
                            <div className="text-slate-500">{g}</div>
                            <div className="font-bold text-slate-900">{grp.gradeCounts[g] || 0}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Class-wise & Subject-wise Boys vs Girls Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    Class-wise Girls vs Boys Average
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">
                    Weighted overall percentage comparison per class
                  </p>
                  {genderBreakdown.classGenderRows.length === 0 ? (
                    <div className="text-xs text-slate-500 py-6 text-center">
                      No gender-tagged student marksheets in this filter scope.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3">Class</th>
                            <th className="py-2 px-3 text-right">Girls Mean</th>
                            <th className="py-2 px-3 text-right">Boys Mean</th>
                            <th className="py-2 pl-3 text-right">Diff (G - B)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {genderBreakdown.classGenderRows.map((row) => {
                            const diff =
                              row.girlMean !== null && row.boyMean !== null
                                ? row.girlMean - row.boyMean
                                : null;
                            return (
                              <tr key={row.className}>
                                <td className="py-2 pr-3 font-semibold text-slate-900">
                                  Class {row.className}
                                </td>
                                <td className="py-2 px-3 text-right font-mono-tabular">
                                  {row.girlMean !== null
                                    ? `${row.girlMean.toFixed(1)}% (${row.girlCount})`
                                    : '—'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono-tabular">
                                  {row.boyMean !== null
                                    ? `${row.boyMean.toFixed(1)}% (${row.boyCount})`
                                    : '—'}
                                </td>
                                <td className="py-2 pl-3 text-right font-mono-tabular font-semibold">
                                  {diff !== null
                                    ? `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    Subject-wise Girls vs Boys Mean (out of 100)
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">
                    Subject mastery comparison across Boys &amp; Girls
                  </p>
                  {genderBreakdown.subjectComparison.length === 0 ? (
                    <div className="text-xs text-slate-500 py-6 text-center">
                      No gender-tagged student marksheets in this filter scope.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3">Subject</th>
                            <th className="py-2 px-3 text-right">Girls Mean</th>
                            <th className="py-2 px-3 text-right">Boys Mean</th>
                            <th className="py-2 pl-3 text-right">Diff (G - B)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {genderBreakdown.subjectComparison.map((row) => {
                            const diff =
                              row.girlMean !== null && row.boyMean !== null
                                ? row.girlMean - row.boyMean
                                : null;
                            return (
                              <tr key={row.subject}>
                                <td className="py-2 pr-3 font-medium text-slate-900">
                                  {row.subject}
                                </td>
                                <td className="py-2 px-3 text-right font-mono-tabular">
                                  {row.girlMean !== null ? row.girlMean.toFixed(1) : '—'}
                                </td>
                                <td className="py-2 px-3 text-right font-mono-tabular">
                                  {row.boyMean !== null ? row.boyMean.toFixed(1) : '—'}
                                </td>
                                <td className="py-2 pl-3 text-right font-mono-tabular font-semibold">
                                  {diff !== null
                                    ? `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
