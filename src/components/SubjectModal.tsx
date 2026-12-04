import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GradeWeights, Subject } from '../types';

interface SubjectModalProps {
  isOpen: boolean;
  editingSubject: Subject | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    targetGrade: number;
    totalWeeks: 15 | 16;
    weights: GradeWeights;
  }) => void;
}

const WEIGHT_PRESETS: Array<{ label: string; weights: GradeWeights }> = [
  { label: '20% · 30% · 50%', weights: { assignments: 20, midterm: 30, final: 50 } },
  { label: '10% · 30% · 60%', weights: { assignments: 10, midterm: 30, final: 60 } },
  { label: '20% · 20% · 60%', weights: { assignments: 20, midterm: 20, final: 60 } },
];

export const SubjectModal: React.FC<SubjectModalProps> = ({
  isOpen,
  editingSubject,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [targetGrade, setTargetGrade] = useState('8.0');
  const [totalWeeks, setTotalWeeks] = useState<15 | 16>(15);
  const [wAssign, setWAssign] = useState(20);
  const [wMidterm, setWMidterm] = useState(30);
  const [wFinal, setWFinal] = useState(50);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (editingSubject) {
        setName(editingSubject.name);
        setTargetGrade(String(editingSubject.targetGrade));
        setTotalWeeks(editingSubject.totalWeeks);
        setWAssign(editingSubject.weights.assignments);
        setWMidterm(editingSubject.weights.midterm);
        setWFinal(editingSubject.weights.final);
      } else {
        setName('');
        setTargetGrade('8.0');
        setTotalWeeks(15);
        setWAssign(20);
        setWMidterm(30);
        setWFinal(50);
      }
      setError('');
    }
  }, [isOpen, editingSubject]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const weightSum = wAssign + wMidterm + wFinal;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên môn học.');
      return;
    }
    const parsedTarget = Number(targetGrade);
    if (Number.isNaN(parsedTarget) || parsedTarget < 0 || parsedTarget > 10) {
      setError('Điểm mục tiêu phải nằm trong khoảng từ 0.0 đến 10.0.');
      return;
    }
    if (weightSum !== 100) {
      setError('Tổng tỷ trọng điểm thành phần phải bằng 100%.');
      return;
    }

    onSave({
      name: name.trim(),
      targetGrade: Number(parsedTarget.toFixed(2)),
      totalWeeks,
      weights: {
        assignments: wAssign,
        midterm: wMidterm,
        final: wFinal,
      },
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="subject-modal-title" className="text-lg font-semibold text-slate-900">
            {editingSubject ? 'Chỉnh sửa môn học' : 'Thêm môn học mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="subject-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Tên môn học <span className="text-red-600">*</span>
            </label>
            <input
              id="subject-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ví dụ: Cấu trúc dữ liệu và giải thuật"
              className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="subject-target"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Điểm mục tiêu (Thang 10) <span className="text-red-600">*</span>
              </label>
              <input
                id="subject-target"
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={targetGrade}
                onChange={(e) => {
                  setTargetGrade(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Thời lượng học kỳ
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 h-11">
                <button
                  type="button"
                  onClick={() => setTotalWeeks(15)}
                  className={`rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    totalWeeks === 15
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  15 tuần
                </button>
                <button
                  type="button"
                  onClick={() => setTotalWeeks(16)}
                  className={`rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    totalWeeks === 16
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  16 tuần
                </button>
              </div>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-sm font-medium text-slate-700">
                Tỷ trọng điểm thành phần (%)
              </span>
              <div className="flex items-center gap-1.5">
                {WEIGHT_PRESETS.map((preset) => {
                  const isActive =
                    wAssign === preset.weights.assignments &&
                    wMidterm === preset.weights.midterm &&
                    wFinal === preset.weights.final;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setWAssign(preset.weights.assignments);
                        setWMidterm(preset.weights.midterm);
                        setWFinal(preset.weights.final);
                        setError('');
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 font-medium'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="weight-assign"
                  className="block text-xs text-slate-500 mb-1"
                >
                  Bài tập (%)
                </label>
                <input
                  id="weight-assign"
                  type="number"
                  min="0"
                  max="100"
                  value={wAssign}
                  onChange={(e) => {
                    setWAssign(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
                    if (error) setError('');
                  }}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="weight-midterm"
                  className="block text-xs text-slate-500 mb-1"
                >
                  Giữa kỳ (%)
                </label>
                <input
                  id="weight-midterm"
                  type="number"
                  min="0"
                  max="100"
                  value={wMidterm}
                  onChange={(e) => {
                    setWMidterm(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
                    if (error) setError('');
                  }}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="weight-final"
                  className="block text-xs text-slate-500 mb-1"
                >
                  Cuối kỳ (%)
                </label>
                <input
                  id="weight-final"
                  type="number"
                  min="0"
                  max="100"
                  value={wFinal}
                  onChange={(e) => {
                    setWFinal(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
                    if (error) setError('');
                  }}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-500">Tổng tỷ trọng yêu cầu là 100%</span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  weightSum === 100 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                Tổng: {weightSum}%
              </span>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 font-medium" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-blue-700 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {editingSubject ? 'Cập nhật môn học' : 'Thêm môn học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
