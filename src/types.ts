export interface StudentProfile {
  fullName: string;
  className: string;
  studentId: string;
}

export interface GradeWeights {
  assignments: number; // % e.g. 20
  midterm: number;     // % e.g. 30
  final: number;       // % e.g. 50
}

export interface GradeValues {
  assignments: number | null;
  midterm: number | null;
  final: number | null;
}

export interface WeeklyTask {
  id: string;
  week: number; // 1..16
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  targetGrade: number; // 0..10
  totalWeeks: 15 | 16;
  weights: GradeWeights;
  grades: GradeValues;
  tasks: WeeklyTask[];
  createdAt: string;
}

export interface StudyTrackerState {
  version: number;
  profile: StudentProfile;
  subjects: Subject[];
}

export type GradeStatus = 'achieved' | 'close' | 'below' | 'ungraded';

export interface SubjectMetrics {
  currentAverage: number | null;
  weightedCompletedPercent: number;
  isComplete: boolean;
  deltaToTarget: number | null;
  neededOnRemaining: number | null;
  status: GradeStatus;
  completedTasks: number;
  totalTasks: number;
  taskProgressPercent: number;
}
