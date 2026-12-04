import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { GradeSection } from './components/GradeSection';
import { ProfileModal } from './components/ProfileModal';
import { SubjectModal } from './components/SubjectModal';
import { WeeklyChecklist } from './components/WeeklyChecklist';
import {
  GradeValues,
  GradeWeights,
  StudentProfile,
  StudyTrackerState,
  Subject,
  WeeklyTask,
} from './types';
import {
  calculateSubjectMetrics,
  createId,
  isProfileSet,
  loadStateFromStorage,
  sanitizeImportedState,
  saveStateToStorage,
} from './utils/calculations';

type SubjectFilter = 'all' | 'achieved' | 'attention';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [state, setState] = useState<StudyTrackerState>(() => loadStateFromStorage());
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(() => {
    const initial = loadStateFromStorage();
    return initial.subjects.length > 0 ? initial.subjects[0].id : null;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SubjectFilter>('all');

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [pendingImportState, setPendingImportState] = useState<StudyTrackerState | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  // Ensure selectedSubjectId stays valid
  const activeSubject = useMemo(() => {
    if (state.subjects.length === 0) return null;
    return (
      state.subjects.find((s) => s.id === selectedSubjectId) ?? state.subjects[0]
    );
  }, [state.subjects, selectedSubjectId]);

  const profileConfigured = isProfileSet(state.profile);

  // Overall summary metrics
  const overviewMetrics = useMemo(() => {
    const totalSubjects = state.subjects.length;
    const metricsList = state.subjects.map((s) => ({
      subject: s,
      metrics: calculateSubjectMetrics(s),
    }));

    const gradedSubjects = metricsList.filter((m) => m.metrics.currentAverage !== null);
    const overallAverage =
      gradedSubjects.length > 0
        ? Number(
            (
              gradedSubjects.reduce(
                (acc, item) => acc + (item.metrics.currentAverage ?? 0),
                0
              ) / gradedSubjects.length
            ).toFixed(2)
          )
        : null;

    const achievedCount = metricsList.filter(
      (m) => m.metrics.status === 'achieved'
    ).length;

    const totalTasks = metricsList.reduce((acc, m) => acc + m.metrics.totalTasks, 0);
    const completedTasks = metricsList.reduce(
      (acc, m) => acc + m.metrics.completedTasks,
      0
    );
    const overallTaskPercent =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      totalSubjects,
      gradedCount: gradedSubjects.length,
      overallAverage,
      achievedCount,
      totalTasks,
      completedTasks,
      overallTaskPercent,
    };
  }, [state.subjects]);

  // Filtered sidebar subjects
  const filteredSubjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return state.subjects.filter((subject) => {
      const matchesQuery = !query || subject.name.toLowerCase().includes(query);
      if (!matchesQuery) return false;

      if (statusFilter === 'all') return true;
      const m = calculateSubjectMetrics(subject);
      if (statusFilter === 'achieved') return m.status === 'achieved';
      return m.status === 'close' || m.status === 'below';
    });
  }, [state.subjects, searchQuery, statusFilter]);

  // Handlers
  const handleSaveProfile = (profile: StudentProfile) => {
    setState((prev) => ({ ...prev, profile }));
    showToast('success', 'Đã lưu thông tin sinh viên.');
  };

  const handleOpenAddSubject = () => {
    setEditingSubject(null);
    setIsSubjectModalOpen(true);
  };

  const handleOpenEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setIsSubjectModalOpen(true);
  };

  const handleSaveSubject = (data: {
    name: string;
    targetGrade: number;
    totalWeeks: 15 | 16;
    weights: GradeWeights;
  }) => {
    if (editingSubject) {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === editingSubject.id
            ? {
                ...s,
                name: data.name,
                targetGrade: data.targetGrade,
                totalWeeks: data.totalWeeks,
                weights: data.weights,
              }
            : s
        ),
      }));
      showToast('success', `Đã cập nhật môn "${data.name}".`);
    } else {
      const newSubject: Subject = {
        id: createId(),
        name: data.name,
        targetGrade: data.targetGrade,
        totalWeeks: data.totalWeeks,
        weights: data.weights,
        grades: {
          assignments: null,
          midterm: null,
          final: null,
        },
        tasks: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        subjects: [...prev.subjects, newSubject],
      }));
      setSelectedSubjectId(newSubject.id);
      showToast('success', `Đã thêm môn "${data.name}".`);
    }
  };

  const handleConfirmDeleteSubject = () => {
    if (!subjectToDelete) return;
    const deletedName = subjectToDelete.name;
    setState((prev) => {
      const remaining = prev.subjects.filter((s) => s.id !== subjectToDelete.id);
      if (selectedSubjectId === subjectToDelete.id) {
        setSelectedSubjectId(remaining.length > 0 ? remaining[0].id : null);
      }
      return {
        ...prev,
        subjects: remaining,
      };
    });
    setSubjectToDelete(null);
    showToast('success', `Đã xóa môn "${deletedName}".`);
  };

  const handleUpdateSubjectGrades = (subjectId: string, grades: GradeValues) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, grades } : s
      ),
    }));
  };

  const handleUpdateSubjectTasks = (subjectId: string, tasks: WeeklyTask[]) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, tasks } : s
      ),
    }));
  };

  const handleExportJson = () => {
    const jsonString = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const dateSlug = new Date().toISOString().slice(0, 10);
    const idSlug = state.profile.studentId.trim()
      ? `-${state.profile.studentId.trim()}`
      : '';
    const link = document.createElement('a');
    link.href = url;
    link.download = `tien-do-hoc-tap${idSlug}-${dateSlug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', 'Đã tải xuống tệp sao lưu dữ liệu (JSON).');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const sanitized = sanitizeImportedState(parsed);

      const hasExistingData = profileConfigured || state.subjects.length > 0;
      if (hasExistingData) {
        setPendingImportState(sanitized);
      } else {
        setState(sanitized);
        setSelectedSubjectId(
          sanitized.subjects.length > 0 ? sanitized.subjects[0].id : null
        );
        showToast(
          'success',
          `Đã khôi phục ${sanitized.subjects.length} môn học từ tệp JSON.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại định dạng.';
      showToast('error', msg);
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImportState) return;
    setState(pendingImportState);
    setSelectedSubjectId(
      pendingImportState.subjects.length > 0 ? pendingImportState.subjects[0].id : null
    );
    showToast(
      'success',
      `Đã nhập dữ liệu thành công (${pendingImportState.subjects.length} môn học).`
    );
    setPendingImportState(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones (Brand — Nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#ho-so"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sổ Tay Học Tập
          </a>

          {/* Zone 2: Clean single-line nav links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#ho-so"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Hồ sơ
            </a>
            <a
              href="#tong-quan"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tổng quan
            </a>
            <a
              href="#mon-hoc"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Môn học
            </a>
            <a
              href="#lo-trinh"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lộ trình tuần
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenAddSubject}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Thêm môn học</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* 1. Student Profile Header & Backup Toolbar */}
        <section
          id="ho-so"
          aria-labelledby="profile-section-heading"
          className="rounded-xl border border-slate-200 bg-white px-5 py-5 sm:px-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                {profileConfigured ? (
                  <GraduationCap className="h-6 w-6 text-blue-700" />
                ) : (
                  <UserPlus className="h-6 w-6 text-slate-500" />
                )}
              </div>

              <div className="min-w-0">
                {profileConfigured ? (
                  <>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h1
                        id="profile-section-heading"
                        className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate"
                      >
                        {state.profile.fullName || 'Sinh viên'}
                      </h1>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
                      <span>
                        Lớp:{' '}
                        <strong className="font-medium text-slate-900">
                          {state.profile.className || 'Chưa cập nhật'}
                        </strong>
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        Mã sinh viên:{' '}
                        <strong className="font-mono font-medium text-slate-900">
                          {state.profile.studentId || 'Chưa cập nhật'}
                        </strong>
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <h1
                      id="profile-section-heading"
                      className="text-lg sm:text-xl font-bold tracking-tight text-slate-900"
                    >
                      Chưa thiết lập hồ sơ sinh viên
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Nhập họ và tên, lớp và mã sinh viên để cá nhân hóa bảng theo dõi học tập của bạn.
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Profile Edit + Export/Import JSON Controls */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  profileConfigured
                    ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {profileConfigured ? (
                  <>
                    <Pencil className="h-4 w-4 shrink-0" />
                    <span>Chỉnh sửa hồ sơ</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>Thiết lập hồ sơ</span>
                  </>
                )}
              </button>

              <div className="h-6 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Xuất dữ liệu (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Upload className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Nhập dữ liệu (JSON)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileSelected}
                className="hidden"
                aria-label="Chọn tệp sao lưu JSON để nhập dữ liệu"
              />
            </div>
          </div>
        </section>

        {/* 2. 4-Column Summary Strip */}
        <section
          id="tong-quan"
          aria-label="Tổng quan tiến độ học tập"
          className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden"
        >
          <div className="px-5 py-4">
            <div className="text-xs font-medium text-slate-500">Tổng số môn học</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {overviewMetrics.totalSubjects}
              </span>
              <span className="text-xs text-slate-500">môn</span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs font-medium text-slate-500">Điểm TB các môn</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {overviewMetrics.overallAverage !== null
                  ? overviewMetrics.overallAverage.toFixed(2)
                  : '—'}
              </span>
              <span className="text-xs text-slate-500">
                {overviewMetrics.gradedCount > 0
                  ? `/ ${overviewMetrics.gradedCount} môn có điểm`
                  : 'chưa có điểm'}
              </span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs font-medium text-slate-500">Môn đạt mục tiêu</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {overviewMetrics.totalSubjects > 0
                  ? `${overviewMetrics.achievedCount}/${overviewMetrics.totalSubjects}`
                  : '—'}
              </span>
              <span className="text-xs text-slate-500">môn</span>
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-xs font-medium text-slate-500">Tiến độ nhiệm vụ</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-blue-700">
                {overviewMetrics.overallTaskPercent}%
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                ({overviewMetrics.completedTasks}/{overviewMetrics.totalTasks})
              </span>
            </div>
          </div>
        </section>

        {/* 3. Main Content: Blank Initial State OR Two-Column Subject Workspace */}
        {state.subjects.length === 0 ? (
          <section
            id="mon-hoc"
            aria-label="Bắt đầu sử dụng"
            className="rounded-xl border border-slate-200 bg-white px-6 py-14 sm:py-16 text-center"
          >
            <div className="mx-auto max-w-lg">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-blue-700">
                <BookOpen className="h-7 w-7" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Bắt đầu bảng theo dõi học tập của bạn
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Hiện chưa có môn học nào được lưu. Hãy thêm môn học đầu tiên để nhập điểm mục tiêu,
                điểm thành phần và lập danh sách nhiệm vụ ôn tập từ Tuần 1 đến Tuần 15/16.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenAddSubject}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Thêm môn học đầu tiên</span>
                </button>

                {!profileConfigured && (
                  <button
                    type="button"
                    onClick={() => setIsProfileModalOpen(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <UserCheck className="h-4 w-4 text-slate-500" />
                    <span>Thiết lập hồ sơ cá nhân</span>
                  </button>
                )}
              </div>

              <p className="mt-6 text-xs text-slate-400">
                Mọi thông tin đều được lưu tự động trên trình duyệt của bạn và có thể sao lưu bất kỳ lúc nào qua tệp JSON.
              </p>
            </div>
          </section>
        ) : (
          <div
            id="mon-hoc"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Sidebar: Subject List & Filter */}
            <aside
              aria-label="Danh sách môn học"
              className="lg:col-span-4 xl:col-span-3 rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="p-4 border-b border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Danh sách môn học ({state.subjects.length})
                  </h2>
                  <button
                    type="button"
                    onClick={handleOpenAddSubject}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
                  >
                    + Thêm mới
                  </button>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên môn học..."
                    aria-label="Tìm tên môn học"
                    className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('achieved')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === 'achieved'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Đạt
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('attention')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === 'attention'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cần cố gắng
                  </button>
                </div>
              </div>

              {filteredSubjects.length > 0 ? (
                <ul className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto subtle-scroll">
                  {filteredSubjects.map((subject) => {
                    const m = calculateSubjectMetrics(subject);
                    const isSelected = activeSubject?.id === subject.id;

                    const statusLabel = (() => {
                      switch (m.status) {
                        case 'achieved':
                          return (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Đạt</span>
                            </span>
                          );
                        case 'close':
                          return (
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <TrendingUp className="h-3.5 w-3.5" />
                              <span>Sát mục tiêu</span>
                            </span>
                          );
                        case 'below':
                          return (
                            <span className="inline-flex items-center gap-1 text-red-700">
                              <AlertCircle className="h-3.5 w-3.5" />
                              <span>Dưới mục tiêu</span>
                            </span>
                          );
                        default:
                          return (
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <Minus className="h-3.5 w-3.5" />
                              <span>Chưa có điểm</span>
                            </span>
                          );
                      }
                    })();

                    return (
                      <li key={subject.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedSubjectId(subject.id)}
                          className={`w-full text-left px-4 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                            isSelected
                              ? 'bg-blue-50/75 text-slate-900'
                              : 'bg-white hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm font-semibold leading-snug line-clamp-2 ${
                                isSelected ? 'text-blue-900' : 'text-slate-900'
                              }`}
                            >
                              {subject.name}
                            </span>
                            <span className="text-xs font-mono tabular-nums font-semibold text-slate-800 shrink-0">
                              {m.currentAverage !== null
                                ? m.currentAverage.toFixed(2)
                                : '—'}
                            </span>
                          </div>

                          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500 font-mono tabular-nums">
                              Mục tiêu {subject.targetGrade.toFixed(1)}
                            </span>
                            {statusLabel}
                          </div>

                          <div className="mt-2.5 flex items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-200 ${
                                  isSelected ? 'bg-blue-700' : 'bg-slate-500'
                                }`}
                                style={{ width: `${m.taskProgressPercent}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                              {m.completedTasks}/{m.totalTasks}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm text-slate-500">Không tìm thấy môn học phù hợp.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                    className="mt-2 text-xs font-medium text-blue-700 hover:underline"
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              )}
            </aside>

            {/* Right Main Viewport: Active Subject Details */}
            {activeSubject && (
              <div
                id="lo-trinh"
                className="lg:col-span-8 xl:col-span-9 rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
              >
                {/* Subject Header */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-6 mb-6">
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {activeSubject.name}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500">
                      <span>
                        Mục tiêu:{' '}
                        <strong className="font-mono tabular-nums text-slate-800">
                          {activeSubject.targetGrade.toFixed(1)}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Lộ trình {activeSubject.totalWeeks} tuần</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Tỷ trọng {activeSubject.weights.assignments}/
                        {activeSubject.weights.midterm}/{activeSubject.weights.final}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEditSubject(activeSubject)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <Pencil className="h-4 w-4 text-slate-500" />
                      <span>Sửa môn học</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubjectToDelete(activeSubject)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>

                {/* Grades & Target Calculation */}
                <GradeSection
                  subject={activeSubject}
                  onUpdateGrades={(grades) =>
                    handleUpdateSubjectGrades(activeSubject.id, grades)
                  }
                />

                {/* Weekly Progress & Checklist (Week 1 to Week 15/16) */}
                <WeeklyChecklist
                  subject={activeSubject}
                  onUpdateTasks={(tasks) =>
                    handleUpdateSubjectTasks(activeSubject.id, tasks)
                  }
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        initialProfile={state.profile}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />

      <SubjectModal
        isOpen={isSubjectModalOpen}
        editingSubject={editingSubject}
        onClose={() => {
          setIsSubjectModalOpen(false);
          setEditingSubject(null);
        }}
        onSave={handleSaveSubject}
      />

      <ConfirmModal
        isOpen={Boolean(subjectToDelete)}
        title="Xóa môn học này?"
        description={
          subjectToDelete
            ? `Toàn bộ điểm số và nhiệm vụ theo tuần của môn "${subjectToDelete.name}" sẽ bị xóa khỏi trình duyệt.`
            : ''
        }
        confirmLabel="Xóa môn học"
        destructive
        onConfirm={handleConfirmDeleteSubject}
        onCancel={() => setSubjectToDelete(null)}
      />

      <ConfirmModal
        isOpen={Boolean(pendingImportState)}
        title="Ghi đè dữ liệu hiện tại?"
        description={
          pendingImportState
            ? `Tệp sao lưu chứa ${pendingImportState.subjects.length} môn học. Nhập dữ liệu mới sẽ thay thế toàn bộ hồ sơ và môn học hiện có trên trình duyệt.`
            : ''
        }
        confirmLabel="Xác nhận nhập dữ liệu"
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingImportState(null)}
      />

      {/* Non-intrusive Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-md transition-all ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-white text-slate-900'
              : 'border-red-200 bg-white text-red-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
