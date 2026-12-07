import React from 'react';
import { MarksheetRecord, SchoolSettings } from '../types/marksheet';
import { computeMarksheetSummary } from '../utils/calculations';
import { buildCertificateQrUrl, computeCertificateDigest } from '../utils/verification';
import { CertificateQrCode } from './CertificateQrCode';
import { CbseEmblem, NvsEmblem } from './SchoolEmblems';

interface PrintableMarksheetProps {
  marksheet: MarksheetRecord;
  schoolSettings: SchoolSettings;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

export const PrintableMarksheet: React.FC<PrintableMarksheetProps> = ({
  marksheet,
  schoolSettings,
  sheetRef,
}) => {
  const summary = computeMarksheetSummary(marksheet);
  const verifyDigest = computeCertificateDigest(marksheet, summary);
  const qrPayloadUrl = buildCertificateQrUrl(marksheet, summary);

  return (
    <div
      ref={sheetRef}
      className="marksheet-sheet bg-[#ffffff] text-[#000000] mx-auto select-none"
      style={{
        width: '794px',
        minHeight: '1123px',
        padding: '14px 16px',
        fontFamily: "'Plus Jakarta Sans', 'Noto Sans Devanagari', Arial, sans-serif",
        fontSize: '10.5px',
        lineHeight: 1.25,
        boxSizing: 'border-box',
      }}
    >
      <div
        className="certificate-frame border-[1.5px] border-[#000000] px-3.5 py-2.5 flex flex-col justify-between"
        style={{ minHeight: '1095px', boxSizing: 'border-box' }}
      >
        <div>
          {/* Top Affiliation Row */}
          <div className="flex items-center justify-between text-[9.5px] font-semibold tracking-tight pb-0.5">
            <div>CBSE AFFILIATION NO: {schoolSettings.affiliationNo || '—'}</div>
            <div>SCHOOL CODE : {schoolSettings.schoolCode || '—'}</div>
          </div>

          {/* Samiti Banner */}
          <div className="text-center text-[9.5px] font-semibold tracking-tight border-b border-[#000000] pb-1 mb-1.5">
            {schoolSettings.samitiHeader}
          </div>

          {/* School Header with Equal-Sized Dual Emblems at Both Ends */}
          <div className="grid grid-cols-[88px_1fr_88px] items-center gap-3 pb-2">
            <div className="flex items-center justify-center w-[88px] h-[88px]">
              <CbseEmblem className="w-[82px] h-[82px]" />
            </div>
            <div className="text-center">
              <div className="font-devanagari text-[20px] font-bold leading-tight text-[#000000]">
                {schoolSettings.schoolNameHi}
              </div>
              <div className="font-devanagari text-[11px] font-medium leading-tight mt-0.5 mb-1">
                {schoolSettings.addressHi}
              </div>
              <div className="text-[19px] font-bold tracking-wide uppercase leading-tight text-[#000000]">
                {schoolSettings.schoolNameEn}
              </div>
              <div className="text-[11px] font-semibold leading-tight mt-0.5">
                {schoolSettings.addressEn}
              </div>
              <div className="grid grid-cols-[88px_1fr] text-left text-[9.5px] mt-1 max-w-[430px] mx-auto">
                <span className="font-medium">website :</span>
                <span className="truncate">{schoolSettings.website}</span>
                <span className="font-medium">email :</span>
                <span className="truncate">{schoolSettings.email}</span>
              </div>
            </div>
            <div className="flex items-center justify-center w-[88px] h-[88px]">
              <NvsEmblem className="w-[82px] h-[82px]" />
            </div>
          </div>

      {/* Academic Session & Class Header */}
      <div className="text-center mb-1.5">
        <div className="text-[12px] font-bold tracking-wide">
          ACADEMIC SESSION : {marksheet.academicSession}
        </div>
        <div className="text-[12px] font-bold tracking-wide mt-0.5">
          REPORT CARD FOR CLASS -{' '}
          <span className="inline-block min-w-[34px] text-center">{marksheet.className}</span> :{' '}
          <span className="inline-block min-w-[20px] text-center">{marksheet.section}</span>
        </div>
      </div>

      {/* Student Profile & Photo */}
      <div className="grid grid-cols-[1fr_76px] gap-2 items-start mb-1.5 text-[10px]">
        <div className="space-y-0.5">
          <div className="grid grid-cols-[130px_1fr_105px_130px] items-center">
            <span className="font-medium">Roll No.</span>
            <span className="font-semibold tabular-nums">{marksheet.rollNo || '—'}</span>
            <span className="font-medium">APAAR ID :</span>
            <span className="font-semibold tabular-nums">{marksheet.apaarId || '—'}</span>
          </div>
          <div className="grid grid-cols-[130px_14px_1fr] items-center">
            <span className="font-medium">Student&apos;s Name</span>
            <span>:</span>
            <span className="font-semibold uppercase">{marksheet.studentName || '—'}</span>
          </div>
          <div className="grid grid-cols-[130px_14px_1fr] items-center">
            <span className="font-medium">Mother&apos;s Name</span>
            <span>:</span>
            <span className="font-semibold uppercase">{marksheet.motherName || '—'}</span>
          </div>
          <div className="grid grid-cols-[130px_14px_1fr] items-center">
            <span className="font-medium">Father&apos;s Name</span>
            <span>:</span>
            <span className="font-semibold uppercase">{marksheet.fatherName || '—'}</span>
          </div>
          <div className="grid grid-cols-[130px_14px_180px_105px_14px_1fr] items-center">
            <span className="font-medium">Date of Birth</span>
            <span>:</span>
            <span className="font-semibold tabular-nums">{marksheet.dob || '—'}</span>
            <span className="font-medium">Name of House</span>
            <span>:</span>
            <span className="font-semibold uppercase">{marksheet.houseName || '—'}</span>
          </div>
        </div>
        <div className="w-[74px] h-[88px] border border-[#000000] bg-[#f9fafb] flex items-center justify-center overflow-hidden">
          {marksheet.photoDataUrl ? (
            <img
              src={marksheet.photoDataUrl}
              alt={marksheet.studentName || 'Student Photo'}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="text-[8px] text-[#6b7280] text-center px-1">PHOTO</span>
          )}
        </div>
      </div>

      {/* Main Scholastic & Activity Grid (23 Columns: 1 Subject + 9 T1 + 9 T2 + 4 Overall) */}
      <table
        className="w-full border-collapse text-[9.2px] tabular-nums"
        style={{ tableLayout: 'fixed', borderColor: '#000000' }}
      >
        <colgroup>
          <col style={{ width: '88px' }} />
          {/* TERM-1 (9 cols) */}
          <col style={{ width: '24px' }} />
          <col style={{ width: '24px' }} />
          <col style={{ width: '30px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '27px' }} />
          <col style={{ width: '27px' }} />
          <col style={{ width: '26px' }} />
          {/* TERM-2 (9 cols) */}
          <col style={{ width: '24px' }} />
          <col style={{ width: '24px' }} />
          <col style={{ width: '30px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '23px' }} />
          <col style={{ width: '27px' }} />
          <col style={{ width: '27px' }} />
          <col style={{ width: '26px' }} />
          {/* OVERALL (4 cols) */}
          <col style={{ width: '32px' }} />
          <col style={{ width: '32px' }} />
          <col style={{ width: '42px' }} />
          <col style={{ width: '28px' }} />
        </colgroup>

        <thead>
          {/* Group Header Row */}
          <tr>
            <th
              rowSpan={2}
              className="border border-[#000000] bg-[#f3f4f6] px-1 py-1 text-center font-bold align-middle text-[10px]"
            >
              <div>Part A :</div>
              <div>Scholastic</div>
              <div>Areas :</div>
            </th>
            <th
              colSpan={9}
              className="border border-[#000000] bg-[#f3f4f6] py-0.5 text-center font-bold text-[10.5px]"
            >
              TERM-1
            </th>
            <th
              colSpan={9}
              className="border border-[#000000] bg-[#f3f4f6] py-0.5 text-center font-bold text-[10.5px]"
            >
              TERM-2
            </th>
            <th
              rowSpan={3}
              className="border border-[#000000] bg-[#f3f4f6] p-0.5 text-center font-semibold align-middle"
            >
              <div className="flex items-center justify-center w-full h-[132px] overflow-hidden">
                <span className="marksheet-vertical-text text-[7.3px] max-h-[128px]">
                  40% of Term - 1 Total marks
                </span>
              </div>
            </th>
            <th
              rowSpan={3}
              className="border border-[#000000] bg-[#f3f4f6] p-0.5 text-center font-semibold align-middle"
            >
              <div className="flex items-center justify-center w-full h-[132px] overflow-hidden">
                <span className="marksheet-vertical-text text-[7.3px] max-h-[128px]">
                  60% of Term - 2 Total marks
                </span>
              </div>
            </th>
            <th
              rowSpan={3}
              className="border border-[#000000] bg-[#f3f4f6] p-0.5 text-center font-semibold align-middle"
            >
              <div className="flex items-center justify-center w-full h-[132px] overflow-hidden">
                <span className="marksheet-vertical-text text-[7.2px] max-h-[128px]">
                  Over All marks (40% of Term-1 &amp; 60% of Term-2)
                </span>
              </div>
            </th>
            <th
              rowSpan={3}
              className="border border-[#000000] bg-[#f3f4f6] p-0.5 text-center font-semibold align-middle"
            >
              <div className="flex items-center justify-center w-full h-[132px] overflow-hidden">
                <span className="marksheet-vertical-text text-[7.8px] max-h-[128px]">
                  Over all Grade
                </span>
              </div>
            </th>
          </tr>

          {/* Vertical Column Labels Row */}
          <tr style={{ height: '110px' }}>
            {[
              'PWT - 1',
              'PWT - 2',
              'Weightage: Average of Both Periodic Tests',
              'Weightage of Multiple',
              'Weightage of Portfolio',
              'Weightage of Student',
              'Marks in Half Yearly Exam (80)',
              'Half Yearly Exam Marks (Converted)',
              'TOTAL MARKS',
              'PWT - 3',
              'PWT - 4',
              'Weightage: Average of Both Periodic Tests',
              'Weightage of Multiple',
              'Weightage of Portfolio',
              'Weightage of Student',
              'Yearly Exam Marks',
              'Yearly Exam Marks (Converted)',
              'TOTAL MARKS',
            ].map((label, idx) => (
              <th
                key={idx}
                className="border border-[#000000] bg-[#f9fafb] p-0.5 text-center font-medium align-middle"
              >
                <div className="flex items-center justify-center w-full h-[106px] overflow-hidden">
                  <span className="marksheet-vertical-text text-[7.2px] max-h-[104px]">
                    {label}
                  </span>
                </div>
              </th>
            ))}
          </tr>

          {/* Max Marks Row */}
          <tr className="bg-[#f3f4f6] font-semibold text-[8.5px]">
            <th className="border border-[#000000] px-1 py-0.5 text-left">Subject Name / MM</th>
            <th className="border border-[#000000] text-center">(40)</th>
            <th className="border border-[#000000] text-center">(40)</th>
            <th className="border border-[#000000] text-center">(20)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(80)</th>
            <th className="border border-[#000000] text-center">(50)</th>
            <th className="border border-[#000000] text-center">(100)</th>
            <th className="border border-[#000000] text-center">(40)</th>
            <th className="border border-[#000000] text-center">(40)</th>
            <th className="border border-[#000000] text-center">(20)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(10)</th>
            <th className="border border-[#000000] text-center">(80)</th>
            <th className="border border-[#000000] text-center">(50)</th>
            <th className="border border-[#000000] text-center">(100)</th>
          </tr>
        </thead>

        <tbody>
          {/* Scholastic Subjects */}
          {summary.scholasticRows.map((row, idx) => (
            <tr key={idx}>
              <td className="border border-[#000000] px-1 py-0.5 text-left font-medium truncate">
                {row.name}
              </td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1Pwt1}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1Pwt2}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1AvgPwt}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1Multiple}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1Portfolio}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1Enrichment}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1HalfYearly80}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t1HalfYearly50}</td>
              <td className="border border-[#000000] text-center py-0.5 font-semibold">
                {row.t1Total}
              </td>

              <td className="border border-[#000000] text-center py-0.5">{row.t2Pwt3}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Pwt4}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2AvgPwt}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Multiple}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Portfolio}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Enrichment}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Yearly80}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.t2Yearly50}</td>
              <td className="border border-[#000000] text-center py-0.5 font-semibold">
                {row.t2Total}
              </td>

              <td className="border border-[#000000] text-center py-0.5">{row.weight40}</td>
              <td className="border border-[#000000] text-center py-0.5">{row.weight60}</td>
              <td className="border border-[#000000] text-center py-0.5 font-bold">
                {row.overallMarks}
              </td>
              <td className="border border-[#000000] text-center py-0.5 font-bold">
                {row.overallGrade}
              </td>
            </tr>
          ))}

          {/* Scholastic Total Marks Row */}
          <tr className="bg-[#f3f4f6] font-bold">
            <td className="border border-[#000000] px-1 py-0.5 text-right">Total Marks</td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Pwt1}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Pwt2}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1AvgPwt}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Multiple}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Portfolio}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Enrichment}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1HalfYearly80}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1HalfYearly50}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t1Total}
            </td>

            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Pwt3}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Pwt4}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2AvgPwt}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Multiple}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Portfolio}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Enrichment}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Yearly80}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Yearly50}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.t2Total}
            </td>

            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.weight40}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.weight60}
            </td>
            <td className="border border-[#000000] text-center py-0.5">
              {summary.scholasticTotals.overallMarks}
            </td>
            <td className="border border-[#000000] text-center py-0.5">*</td>
          </tr>

          {/* Scholastic Areas Activities Section */}
          {summary.activityRows.length > 0 && (
            <>
              <tr style={{ height: '116px' }}>
                <th className="border border-[#000000] bg-[#f3f4f6] px-1 py-1 text-center font-semibold align-middle">
                  <div>Scholastic Areas</div>
                  <div>Activities</div>
                </th>
                {[
                  { label: 'Activity Note Book', span: 1 },
                  { label: 'Portfolio', span: 1 },
                  { label: 'Project', span: 1 },
                  { label: 'Demonstration/Teachers Observation Of Skills', span: 2 },
                  { label: 'Oral Presentation/ Viva Voce', span: 1 },
                  { label: 'Half Yearly Exam Marks', span: 2 },
                  { label: 'TOTAL MARKS', span: 1 },
                  { label: 'Activity Note Book', span: 1 },
                  { label: 'Portfolio', span: 1 },
                  { label: 'Project', span: 1 },
                  { label: 'Demonstration/Teachers Observation Of Skills', span: 2 },
                  { label: 'Oral Presentation/ Viva Voce', span: 1 },
                  { label: 'Yearly Exam Marks', span: 2 },
                  { label: 'TOTAL MARKS', span: 1 },
                ].map((col, idx) => (
                  <th
                    key={idx}
                    colSpan={col.span}
                    className="border border-[#000000] bg-[#f9fafb] p-0.5 font-medium align-middle"
                  >
                    <div className="flex items-center justify-center w-full h-[110px] overflow-hidden">
                      <span className="marksheet-vertical-text text-[7.2px] max-h-[108px]">
                        {col.label}
                      </span>
                    </div>
                  </th>
                ))}

                <th rowSpan={2} className="border border-[#000000] bg-[#f3f4f6] p-0.5 font-medium align-middle">
                  <div className="flex items-center justify-center w-full h-[126px] overflow-hidden">
                    <span className="marksheet-vertical-text text-[7.2px] max-h-[122px]">
                      40% of Term - 1 Total marks
                    </span>
                  </div>
                </th>
                <th rowSpan={2} className="border border-[#000000] bg-[#f3f4f6] p-0.5 font-medium align-middle">
                  <div className="flex items-center justify-center w-full h-[126px] overflow-hidden">
                    <span className="marksheet-vertical-text text-[7.2px] max-h-[122px]">
                      60% of Term - 2 Total marks
                    </span>
                  </div>
                </th>
                <th rowSpan={2} className="border border-[#000000] bg-[#f3f4f6] p-0.5 font-medium align-middle">
                  <div className="flex items-center justify-center w-full h-[126px] overflow-hidden">
                    <span className="marksheet-vertical-text text-[7.1px] max-h-[122px]">
                      Over All marks (40% of Term-1 &amp; 60% of Term-2)
                    </span>
                  </div>
                </th>
                <th rowSpan={2} className="border border-[#000000] bg-[#f3f4f6] p-0.5 font-medium align-middle">
                  <div className="flex items-center justify-center w-full h-[126px] overflow-hidden">
                    <span className="marksheet-vertical-text text-[7.6px] max-h-[122px]">
                      Over all Grade
                    </span>
                  </div>
                </th>
              </tr>

              <tr className="bg-[#f3f4f6] font-semibold text-[8.5px]">
                <th className="border border-[#000000] px-1 py-0.5 text-left">Subject Name / MM</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th colSpan={2} className="border border-[#000000] text-center">
                  (10)
                </th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th colSpan={2} className="border border-[#000000] text-center">
                  (50)
                </th>
                <th className="border border-[#000000] text-center">(100)</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th colSpan={2} className="border border-[#000000] text-center">
                  (10)
                </th>
                <th className="border border-[#000000] text-center">(10)</th>
                <th colSpan={2} className="border border-[#000000] text-center">
                  (50)
                </th>
                <th className="border border-[#000000] text-center">(100)</th>
              </tr>

              {summary.activityRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="border border-[#000000] px-1 py-0.5 text-left font-medium truncate">
                    {row.name}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t1Notebook}</td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t1Portfolio}</td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t1Project}</td>
                  <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                    {row.t1Demo}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t1Oral}</td>
                  <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                    {row.t1HalfYearly50}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5 font-semibold">
                    {row.t1Total}
                  </td>

                  <td className="border border-[#000000] text-center py-0.5">{row.t2Notebook}</td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t2Portfolio}</td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t2Project}</td>
                  <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                    {row.t2Demo}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5">{row.t2Oral}</td>
                  <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                    {row.t2Yearly50}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5 font-semibold">
                    {row.t2Total}
                  </td>

                  <td className="border border-[#000000] text-center py-0.5">{row.weight40}</td>
                  <td className="border border-[#000000] text-center py-0.5">{row.weight60}</td>
                  <td className="border border-[#000000] text-center py-0.5 font-bold">
                    {row.overallMarks}
                  </td>
                  <td className="border border-[#000000] text-center py-0.5 font-bold">
                    {row.overallGrade}
                  </td>
                </tr>
              ))}

              {/* Activities Total Marks Row */}
              <tr className="bg-[#f3f4f6] font-bold">
                <td className="border border-[#000000] px-1 py-0.5 text-right">Total Marks</td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Notebook}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Portfolio}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Project}
                </td>
                <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Demo}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Oral}
                </td>
                <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1HalfYearly50}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t1Total}
                </td>

                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Notebook}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Portfolio}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Project}
                </td>
                <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Demo}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Oral}
                </td>
                <td colSpan={2} className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Yearly50}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.t2Total}
                </td>

                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.weight40}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.weight60}
                </td>
                <td className="border border-[#000000] text-center py-0.5">
                  {summary.activityTotals.overallMarks}
                </td>
                <td className="border border-[#000000] text-center py-0.5">*</td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      {/* Overall Summary Strip */}
      <div className="grid grid-cols-[240px_1fr_90px_1fr_80px_36px_30px] items-center border-b border-[#000000] py-1 text-[10px] font-bold tabular-nums">
        <div className="text-center">OVERALL MARKS &amp; GRADE* :-</div>
        <div className="text-right pr-2">MAXIMUM MARKS :</div>
        <div className="text-center">{summary.maxMarks}</div>
        <div className="text-right pr-2">OBTAINED MARKS :</div>
        <div className="text-center">{summary.obtainedMarks}</div>
        <div className="text-center">{summary.obtainedMarks}</div>
        <div className="text-center">{summary.overallGrade}</div>
      </div>

      {/* Part B: Co-Scholastic Areas Grading */}
      <table
        className="w-full border-collapse text-[9.5px] mt-1.5"
        style={{ tableLayout: 'fixed' }}
      >
        <colgroup>
          <col style={{ width: '43%' }} />
          <col style={{ width: '7%' }} />
          <col style={{ width: '43%' }} />
          <col style={{ width: '7%' }} />
        </colgroup>
        <thead>
          <tr className="bg-[#f3f4f6] font-bold">
            <th className="border border-[#000000] px-1.5 py-0.5 text-left">
              Part B: Co-Scholastic Areas Grading (A-C) : Term-1
            </th>
            <th className="border border-[#000000] px-1 py-0.5 text-center">Grade</th>
            <th className="border border-[#000000] px-1.5 py-0.5 text-left">
              Part B: Co-Scholastic Areas Grading (A-C) : Term-2
            </th>
            <th className="border border-[#000000] px-1 py-0.5 text-center">Grade</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-[#000000] px-1.5 py-0.5 font-medium">
              Community Service / Pace Setting Activity
            </td>
            <td className="border border-[#000000] text-center font-bold">
              {marksheet.coScholastic.term1Community}
            </td>
            <td className="border border-[#000000] px-1.5 py-0.5 font-medium">
              Community Service / Pace Setting Activity
            </td>
            <td className="border border-[#000000] text-center font-bold">
              {marksheet.coScholastic.term2Community}
            </td>
          </tr>
          <tr>
            <td className="border border-[#000000] px-1.5 py-0.5 font-medium">Discipline</td>
            <td className="border border-[#000000] text-center font-bold">
              {marksheet.coScholastic.term1Discipline}
            </td>
            <td className="border border-[#000000] px-1.5 py-0.5 font-medium">Discipline</td>
            <td className="border border-[#000000] text-center font-bold">
              {marksheet.coScholastic.term2Discipline}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Part C: Outstanding Achievement */}
      <div className="border border-t-0 border-[#000000] px-1.5 py-1.5 text-[9.5px] min-h-[34px]">
        <span className="font-bold">Part C: Any Outstanding Achievement during the session : </span>
        <span>{marksheet.outstandingAchievement || '—'}</span>
      </div>
        </div>

      {/* Bottom 2-Column Section: Result/Instructions/QR & Part D Attendance/Signatures */}
      <div className="grid grid-cols-[1fr_325px] gap-2.5 mt-2 items-stretch">
        {/* Left: Result, Date, Grading Instructions + Left-Bottom Corner Verification QR */}
        <div className="flex flex-col justify-between gap-1.5">
          <div>
            <div className="grid grid-cols-[100px_1fr] items-center text-[11px] font-bold mb-1">
              <span>RESULT :</span>
              <span className="uppercase">{marksheet.resultText}</span>
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center text-[9.5px] font-semibold mb-1.5">
              <span>Date :</span>
              <span className="tabular-nums">{marksheet.issueDate}</span>
            </div>

            <div className="border border-[#000000] p-1.5 text-[8.3px] leading-[1.3]">
              <div>
                <span className="font-bold">Instructions: </span>
                <span>
                  A. Grading scale for scholastic areas : Grades are awarded on a 8 - point grading
                  scale as follows:
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-semibold">Marks Range &amp; Grade: </span>
                <span>
                  91-100 (A1), 81-90 (A2), 71-80 (B1), 61-70 (B2), 51-60 (C1), 41-50 (C2), 33-40 (D),
                  32 &amp; Below ( E : Needs improvement)
                </span>
              </div>
              <div className="mt-0.5">
                <span className="font-semibold">
                  B: Grading Scale for Co-Scholastic Area &amp; Discipline :-{' '}
                </span>
                <span>Grade - A : Outstanding, Grade-B : Very Good, Grade-C: Fair</span>
              </div>
            </div>
          </div>

          {/* Left Bottom Corner: Self-Certificate QR Verification */}
          <div className="flex items-end justify-start pt-0.5">
            <div className="inline-flex items-center gap-2 border border-[#000000] bg-[#ffffff] p-1">
              <CertificateQrCode value={qrPayloadUrl} size={56} />
              <div className="text-[7.5px] leading-[1.25] pr-1">
                <div className="font-bold uppercase tracking-wide text-[#000000]">
                  Certificate Verification
                </div>
                <div className="font-mono-tabular text-[#111827] mt-0.5">
                  ID: <span className="font-semibold">{marksheet.id}</span>
                </div>
                <div className="font-mono-tabular text-[#111827]">
                  Code: <span className="font-semibold">{verifyDigest}</span>
                </div>
                <div className="text-[7px] text-[#4b5563] mt-0.5">
                  Scan QR to verify authenticity
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Part D Attendance + Signatures */}
        <div className="flex flex-col justify-between">
          <div className="text-center font-bold text-[10.5px] mb-0.5">Part D : ATTENDANCE</div>
          <table className="w-full border-collapse text-[9.5px] tabular-nums">
            <thead>
              <tr className="bg-[#f3f4f6] font-semibold">
                <th className="border border-[#000000] px-1 py-0.5 text-center w-[38px]">Term</th>
                <th className="border border-[#000000] px-1 py-0.5 text-center">
                  Total No.of working days
                </th>
                <th className="border border-[#000000] px-1 py-0.5 text-center">
                  No.of days attended the school
                </th>
                <th className="border border-[#000000] px-1 py-0.5 text-center w-[66px]">
                  % Attendance
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-[#000000] text-center py-1 font-semibold">I</td>
                <td className="border border-[#000000] text-center py-1 font-semibold">
                  {marksheet.attendance.term1WorkingDays}
                </td>
                <td className="border border-[#000000] text-center py-1 font-semibold">
                  {marksheet.attendance.term1Attended}
                </td>
                <td className="border border-[#000000] text-center py-1 font-bold">
                  {summary.term1AttendancePct.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td className="border border-[#000000] text-center py-1 font-semibold">II</td>
                <td className="border border-[#000000] text-center py-1 font-semibold">
                  {marksheet.attendance.term2WorkingDays}
                </td>
                <td className="border border-[#000000] text-center py-1 font-semibold">
                  {marksheet.attendance.term2Attended}
                </td>
                <td className="border border-[#000000] text-center py-1 font-bold">
                  {summary.term2AttendancePct.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Signature Blocks */}
          <div className="grid grid-cols-2 gap-4 mt-4 text-center text-[9.5px] font-semibold">
            <div>
              <div className="h-[34px] flex items-end justify-center pb-0.5">
                {marksheet.teacherSignatureUrl ? (
                  <img
                    src={marksheet.teacherSignatureUrl}
                    alt="Class Teacher Signature"
                    className="max-h-[32px] object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
              </div>
              <div className="border-t border-[#9ca3af] pt-0.5">Signature of Class Teacher</div>
            </div>
            <div>
              <div className="h-[34px] flex items-end justify-center pb-0.5">
                {marksheet.principalSignatureUrl ? (
                  <img
                    src={marksheet.principalSignatureUrl}
                    alt="Principal Signature"
                    className="max-h-[32px] object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
              </div>
              <div className="border-t border-[#9ca3af] pt-0.5">Signature of Principal</div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
