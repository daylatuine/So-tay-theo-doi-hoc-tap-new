import {
  GradeStatus,
  StudentProfile,
  StudyTrackerState,
  Subject,
  SubjectMetrics,
} from '../types';

export const STORAGE_KEY = 'sotay_hoctap_tracker_v1';

export const EMPTY_PROFILE: StudentProfile = {
  fullName: '',
  className: '',
  studentId: '',
};

export const INITIAL_EMPTY_STATE: StudyTrackerState = {
  version: 1,
  profile: EMPTY_PROFILE,
  subjects: [],
};

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function isProfileSet(profile: StudentProfile): boolean {
  return Boolean(
    profile.fullName.trim() || profile.className.trim() || profile.studentId.trim()
  );
}

export function calculateSubjectMetrics(subject: Subject): SubjectMetrics {
  const { grades, weights, targetGrade, tasks } = subject;

  const components: Array<{ score: number | null; weight: number }> = [
    { score: grades.assignments, weight: weights.assignments },
    { score: grades.midterm, weight: weights.midterm },
    { score: grades.final, weight: weights.final },
  ];

  const totalWeight = weights.assignments + weights.midterm + weights.final;
  let earnedWeightedPoints = 0;
  let completedWeight = 0;

  for (const item of components) {
    if (item.score !== null && !Number.isNaN(item.score) && item.weight > 0) {
      earnedWeightedPoints += item.score * item.weight;
      completedWeight += item.weight;
    }
  }

  const currentAverage =
    completedWeight > 0 ? Number((earnedWeightedPoints / completedWeight).toFixed(2)) : null;

  const weightedCompletedPercent =
    totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0;
  const isComplete = totalWeight > 0 && completedWeight === totalWeight;

  const deltaToTarget =
    currentAverage !== null ? Number((currentAverage - targetGrade).toFixed(2)) : null;

  let neededOnRemaining: number | null = null;
  if (totalWeight > 0 && completedWeight < totalWeight) {
    const remainingWeight = totalWeight - completedWeight;
    const neededTotalPoints = targetGrade * totalWeight;
    const remainingPointsNeeded = neededTotalPoints - earnedWeightedPoints;
    neededOnRemaining = Number((remainingPointsNeeded / remainingWeight).toFixed(2));
  }

  let status: GradeStatus = 'ungraded';
  if (currentAverage !== null) {
    if (currentAverage >= targetGrade) {
      status = 'achieved';
    } else if (targetGrade - currentAverage <= 0.8) {
      status = 'close';
    } else {
      status = 'below';
    }
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const taskProgressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    currentAverage,
    weightedCompletedPercent,
    isComplete,
    deltaToTarget,
    neededOnRemaining,
    status,
    completedTasks,
    totalTasks,
    taskProgressPercent,
  };
}

export function loadStateFromStorage(): StudyTrackerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return INITIAL_EMPTY_STATE;
    }
    const parsed = JSON.parse(raw);
    return sanitizeImportedState(parsed);
  } catch {
    return INITIAL_EMPTY_STATE;
  }
}

export function saveStateToStorage(state: StudyTrackerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

function clampGrade(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num)) return null;
  return Math.min(10, Math.max(0, Number(num.toFixed(2))));
}

function sanitizeWeight(val: unknown, fallback: number): number {
  const num = Number(val);
  if (Number.isNaN(num) || num < 0 || num > 100) return fallback;
  return Math.round(num);
}

export function sanitizeImportedState(raw: unknown): StudyTrackerState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Dữ liệu JSON không đúng định dạng đối tượng.');
  }

  const obj = raw as Record<string, unknown>;
  const rawProfile = (obj.profile && typeof obj.profile === 'object'
    ? obj.profile
    : {}) as Record<string, unknown>;

  const profile: StudentProfile = {
    fullName: typeof rawProfile.fullName === 'string' ? rawProfile.fullName.trim() : '',
    className: typeof rawProfile.className === 'string' ? rawProfile.className.trim() : '',
    studentId: typeof rawProfile.studentId === 'string' ? rawProfile.studentId.trim() : '',
  };

  if (!Array.isArray(obj.subjects)) {
    throw new Error('Thiếu danh sách môn học (subjects) hợp lệ trong tệp JSON.');
  }

  const subjects: Subject[] = obj.subjects
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((s) => {
      const rawWeights = (s.weights && typeof s.weights === 'object'
        ? s.weights
        : {}) as Record<string, unknown>;
      const wAssign = sanitizeWeight(rawWeights.assignments, 20);
      const wMid = sanitizeWeight(rawWeights.midterm, 30);
      const wFinal = sanitizeWeight(rawWeights.final, 50);
      const sum = wAssign + wMid + wFinal;

      const weights =
        sum === 100
          ? { assignments: wAssign, midterm: wMid, final: wFinal }
          : { assignments: 20, midterm: 30, final: 50 };

      const rawGrades = (s.grades && typeof s.grades === 'object'
        ? s.grades
        : {}) as Record<string, unknown>;

      const totalWeeks: 15 | 16 = s.totalWeeks === 16 ? 16 : 15;

      const rawTasks = Array.isArray(s.tasks) ? s.tasks : [];
      const tasks = rawTasks
        .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
        .map((t) => {
          const wk = Number(t.week);
          return {
            id: typeof t.id === 'string' && t.id ? t.id : createId(),
            week:
              !Number.isNaN(wk) && wk >= 1 && wk <= totalWeeks ? Math.round(wk) : 1,
            title:
              typeof t.title === 'string' && t.title.trim()
                ? t.title.trim()
                : 'Nhiệm vụ học tập',
            completed: Boolean(t.completed),
            createdAt:
              typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
          };
        });

      const targetNum = Number(s.targetGrade);
      const targetGrade =
        !Number.isNaN(targetNum) && targetNum >= 0 && targetNum <= 10
          ? Number(targetNum.toFixed(2))
          : 8.0;

      return {
        id: typeof s.id === 'string' && s.id ? s.id : createId(),
        name:
          typeof s.name === 'string' && s.name.trim() ? s.name.trim() : 'Môn học mới',
        targetGrade,
        totalWeeks,
        weights,
        grades: {
          assignments: clampGrade(rawGrades.assignments),
          midterm: clampGrade(rawGrades.midterm),
          final: clampGrade(rawGrades.final),
        },
        tasks,
        createdAt:
          typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
      };
    });

  return {
    version: 1,
    profile,
    subjects,
  };
}
