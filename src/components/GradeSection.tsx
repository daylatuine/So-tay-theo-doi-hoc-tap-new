import React from 'react';
import { AlertCircle, CheckCircle2, Minus, Target, TrendingUp } from 'lucide-react';
import { GradeValues, Subject } from '../types';
import { calculateSubjectMetrics } from '../utils/calculations';

interface GradeSectionProps {
  subject: Subject;
  onUpdateGrades: (grades: GradeValues) => void;
}

export const GradeSection: React.FC<GradeSectionProps> = ({ subject, onUpdateGrades }) => {
  const metrics = calculateSubjectMetrics(subject);

  const handleGradeChange = (field: keyof GradeValues, rawValue: string) => {
    if (rawValue.trim() === '') {
      onUpdateGrades({
        ...subject.grades,
        [field]: null,
      });
      return;
    }

    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) return;

    const clamped = Math.min(10, Math.max(0, Number(parsed.toFixed(2))));
    onUpdateGrades({
      ...subject.grades,
      [field]: clamped,
    });
  };

  const statusMeta = (() => {
    switch (metrics.status) {
      case 'achieved':
        return {
          label: 'Đạt mục tiêu',
          className: 'text-emerald-700',
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />,
          barColor: 'bg-emerald-600',
        };
      case 'close':
        return {
          label: 'Sát mục tiêu',
          className: 'text-amber-700',
          icon: <TrendingUp className="h-4 w-4 text-amber-600 shrink-0" />,
          barColor: 'bg-amber-500',
        };
      case 'below':
        return {
          label: 'Cần cải thiện',
          className: 'text-red-700',
          icon: <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />,
          barColor: 'bg-red-600',
        };
      default:
        return {
          label: 'Chưa có điểm',
          className: 'text-slate-500',
          icon: <Minus className="h-4 w-4 text-slate-400 shrink-0" />,
          barColor: 'bg-slate-300',
        };
    }
  })();

  const gradeRows: Array<{
    key: keyof GradeValues;
    label: string;
    subtitle: string;
    weight: number;
  }> = [
    {
      key: 'assignments',
      label: 'Bài tập / Quá trình',
      subtitle: 'Chuyên cần, bài tập tuần, thực hành',
      weight: subject.weights.assignments,
    },
    {
      key: 'midterm',
      label: 'Thi giữa kỳ',
      subtitle: 'Kiểm tra đánh giá giữa học phần',
      weight: subject.weights.midterm,
    },
    {
      key: 'final',
      label: 'Thi cuối kỳ',
      subtitle: 'Bài thi kết thúc học phần',
      weight: subject.weights.final,
    },
  ];

  const currentPercent =
    metrics.currentAverage !== null ? Math.min(100, (metrics.currentAverage / 10) * 100) : 0;
  const targetPercent = Math.min(100, (subject.targetGrade / 10) * 100);

  return (
    <section aria-labelledby="grades-heading" className="border-b border-slate-200 pb-7">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 id="grades-heading" className="text-base font-semibold text-slate-900">
            Bảng điểm &amp; Mục tiêu
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhập điểm theo thang 10 để tự động tính điểm trung bình theo tỷ trọng môn học
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium">
          {statusMeta.icon}
          <span className={statusMeta.className}>{statusMeta.label}</span>
        </div>
      </div>

      {/* Average vs Target Comparison Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-4 px-5 rounded-xl bg-slate-50 border border-slate-200 mb-5">
        <div className="lg:col-span-4 flex items-baseline gap-6">
          <div>
            <div className="text-xs text-slate-500 mb-1">Trung bình hiện tại</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {metrics.currentAverage !== null ? metrics.currentAverage.toFixed(2) : '—'}
            </div>
          </div>

          <div className="h-9 w-px bg-slate-200" aria-hidden="true" />

          <div>
            <div className="text-xs text-slate-500 mb-1 flex items-center gap-1">
              <Target className="h-3.5 w-3.5 text-blue-700" />
              <span>Mục tiêu</span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
              {subject.targetGrade.toFixed(1)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              Đã nhập{' '}
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {metrics.weightedCompletedPercent}%
              </span>{' '}
              trọng số điểm
            </span>
            {metrics.deltaToTarget !== null && (
              <span
                className={`font-mono tabular-nums font-medium ${
                  metrics.deltaToTarget >= 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {metrics.deltaToTarget >= 0
                  ? `+${metrics.deltaToTarget.toFixed(2)} so với mục tiêu`
                  : `${metrics.deltaToTarget.toFixed(2)} so với mục tiêu`}
              </span>
            )}
          </div>

          <div className="relative h-2.5 w-full rounded-full bg-slate-200 overflow-visible">
            <div
              className={`h-full rounded-full transition-all duration-200 ${statusMeta.barColor}`}
              style={{ width: `${currentPercent}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-700 rounded-full"
              style={{ left: `${targetPercent}%` }}
              title={`Mục tiêu: ${subject.targetGrade.toFixed(1)}`}
            />
          </div>

          <div className="text-xs text-slate-500">
            {metrics.neededOnRemaining !== null ? (
              metrics.neededOnRemaining <= 0 ? (
                <span>
                  Bạn đã đủ điểm tích lũy để chắc chắn vượt mục tiêu{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {subject.targetGrade.toFixed(1)}
                  </span>
                  .
                </span>
              ) : metrics.neededOnRemaining > 10 ? (
                <span>
                  Với các cột điểm đã có, mục tiêu{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {subject.targetGrade.toFixed(1)}
                  </span>{' '}
                  hiện vượt quá thang điểm 10 tối đa (cần{' '}
                  <span className="font-mono tabular-nums font-medium text-red-600">
                    {metrics.neededOnRemaining.toFixed(2)}
                  </span>
                  ).
                </span>
              ) : (
                <span>
                  Cần đạt trung bình{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {metrics.neededOnRemaining.toFixed(2)}
                  </span>{' '}
                  điểm ở các phần còn lại để đạt mục tiêu{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {subject.targetGrade.toFixed(1)}
                  </span>
                  .
                </span>
              )
            ) : (
              <span>Đã hoàn tất nhập toàn bộ các cột điểm thành phần của môn học.</span>
            )}
          </div>
        </div>
      </div>

      {/* High-Density Tabular Grade Input Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-2.5 px-4">Thành phần điểm</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Tỷ trọng</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Điểm số (0 – 10)</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Đóng góp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {gradeRows.map((row) => {
              const val = subject.grades[row.key];
              const contribution =
                val !== null && row.weight > 0
                  ? ((val * row.weight) / 100).toFixed(2)
                  : '—';
              return (
                <tr key={row.key} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{row.label}</div>
                    <div className="text-xs text-slate-500">{row.subtitle}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.weight}%
                  </td>
                  <td className="py-3 px-4 text-right">
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      aria-label={`Điểm ${row.label}`}
                      value={val === null ? '' : val}
                      onChange={(e) => handleGradeChange(row.key, e.target.value)}
                      placeholder="—"
                      className="w-24 h-9 ml-auto rounded-lg border border-slate-300 bg-white px-2.5 text-right text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-800">
                    {contribution}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
