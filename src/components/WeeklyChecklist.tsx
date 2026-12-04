import React, { useState } from 'react';
import { Check, CheckSquare, Pencil, Plus, Square, Trash2, X } from 'lucide-react';
import { Subject, WeeklyTask } from '../types';
import { calculateSubjectMetrics, createId } from '../utils/calculations';

interface WeeklyChecklistProps {
  subject: Subject;
  onUpdateTasks: (tasks: WeeklyTask[]) => void;
}

export const WeeklyChecklist: React.FC<WeeklyChecklistProps> = ({
  subject,
  onUpdateTasks,
}) => {
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // Keep selectedWeek within bounds if user changes totalWeeks from 16 to 15
  const activeWeek = Math.min(selectedWeek, subject.totalWeeks);
  const metrics = calculateSubjectMetrics(subject);

  const weeks = Array.from({ length: subject.totalWeeks }, (_, i) => i + 1);

  const handleAddTask = (week: number, titleText: string) => {
    const trimmed = titleText.trim();
    if (!trimmed) return;
    const newTask: WeeklyTask = {
      id: createId(),
      week,
      title: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    onUpdateTasks([...subject.tasks, newTask]);
    setNewTaskTitle('');
  };

  const handleToggleTask = (taskId: string) => {
    onUpdateTasks(
      subject.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (taskId: string) => {
    onUpdateTasks(subject.tasks.filter((t) => t.id !== taskId));
  };

  const startEditTask = (task: WeeklyTask) => {
    setEditingTaskId(task.id);
    setEditingTitle(task.title);
  };

  const commitEditTask = (taskId: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onUpdateTasks(
        subject.tasks.map((t) => (t.id === taskId ? { ...t, title: trimmed } : t))
      );
    }
    setEditingTaskId(null);
    setEditingTitle('');
  };

  const renderTaskItem = (task: WeeklyTask) => {
    const isEditing = editingTaskId === task.id;
    return (
      <li
        key={task.id}
        className="group flex items-center justify-between gap-3 py-2.5 px-3.5 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => handleToggleTask(task.id)}
            aria-label={
              task.completed
                ? `Đánh dấu chưa hoàn thành: ${task.title}`
                : `Đánh dấu hoàn thành: ${task.title}`
            }
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {task.completed ? (
              <CheckSquare className="h-5 w-5 text-blue-700" />
            ) : (
              <Square className="h-5 w-5 text-slate-400" />
            )}
          </button>

          {isEditing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitEditTask(task.id);
              }}
              className="flex items-center gap-2 flex-1"
            >
              <input
                type="text"
                autoFocus
                value={editingTitle}
                onChange={(e) => setEditingTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditingTaskId(null);
                    setEditingTitle('');
                  }
                }}
                className="flex-1 h-9 rounded-md border border-blue-500 bg-white px-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="submit"
                aria-label="Lưu chỉnh sửa"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-blue-700 text-white hover:bg-blue-800"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Hủy chỉnh sửa"
                onClick={() => setEditingTaskId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <span
              onClick={() => handleToggleTask(task.id)}
              className={`text-sm cursor-pointer select-none break-words leading-snug ${
                task.completed ? 'line-through text-slate-400' : 'text-slate-800'
              }`}
            >
              {task.title}
            </span>
          )}
        </div>

        {!isEditing && (
          <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => startEditTask(task)}
              aria-label={`Sửa nhiệm vụ: ${task.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteTask(task.id)}
              aria-label={`Xóa nhiệm vụ: ${task.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </li>
    );
  };

  const tasksForActiveWeek = subject.tasks.filter((t) => t.week === activeWeek);

  return (
    <section aria-labelledby="weekly-heading" className="pt-7">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 id="weekly-heading" className="text-base font-semibold text-slate-900">
            Lộ trình &amp; Nhiệm vụ theo tuần ({subject.totalWeeks} tuần)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi bài đọc, bài tập và cột mốc ôn tập từ Tuần 1 đến Tuần {subject.totalWeeks}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'single'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Xem từng tuần
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Toàn bộ {subject.totalWeeks} tuần
          </button>
        </div>
      </div>

      {/* Overall Completion Progress Bar */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <span className="font-medium text-slate-700">Tiến độ hoàn thành môn học</span>
          <span className="font-mono tabular-nums text-slate-700">
            <strong className="text-slate-900">{metrics.completedTasks}</strong>/{metrics.totalTasks}{' '}
            nhiệm vụ · <strong className="text-blue-700">{metrics.taskProgressPercent}%</strong>
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-blue-700 transition-all duration-200"
            style={{ width: `${metrics.taskProgressPercent}%` }}
          />
        </div>
      </div>

      {viewMode === 'single' ? (
        <>
          {/* Week Selector Grid (1..15/16) */}
          <div
            className="grid grid-cols-4 sm:grid-cols-8 gap-2 mb-5"
            role="tablist"
            aria-label="Chọn tuần học"
          >
            {weeks.map((wk) => {
              const wkTasks = subject.tasks.filter((t) => t.week === wk);
              const wkDone = wkTasks.filter((t) => t.completed).length;
              const isAllDone = wkTasks.length > 0 && wkDone === wkTasks.length;
              const isSelected = activeWeek === wk;

              return (
                <button
                  key={wk}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedWeek(wk)}
                  className={`flex flex-col items-center justify-center rounded-lg border py-2 px-1.5 transition-colors min-h-[54px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : isAllDone
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900 hover:bg-emerald-50'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold whitespace-nowrap">Tuần {wk}</span>
                  <span
                    className={`mt-0.5 text-[11px] font-mono tabular-nums ${
                      isSelected
                        ? 'text-blue-700'
                        : isAllDone
                        ? 'text-emerald-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {wkTasks.length > 0 ? `${wkDone}/${wkTasks.length}` : '—'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Week Panel */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span>Tuần {activeWeek}</span>
                <span className="text-slate-400 font-normal" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-normal text-slate-500 font-mono tabular-nums">
                  {tasksForActiveWeek.filter((t) => t.completed).length}/
                  {tasksForActiveWeek.length} hoàn thành
                </span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddTask(activeWeek, newTaskTitle);
              }}
              className="flex items-center gap-2 p-3 border-b border-slate-200 bg-white"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder={`Thêm nhiệm vụ mới cho Tuần ${activeWeek}...`}
                aria-label={`Thêm nhiệm vụ mới cho Tuần ${activeWeek}`}
                className="flex-1 h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="submit"
                disabled={!newTaskTitle.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Plus className="h-4 w-4" />
                <span>Thêm</span>
              </button>
            </form>

            {tasksForActiveWeek.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {tasksForActiveWeek.map((task) => renderTaskItem(task))}
              </ul>
            ) : (
              <div className="py-10 px-4 text-center">
                <p className="text-sm text-slate-500">
                  Chưa có nhiệm vụ nào cho Tuần {activeWeek}.
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Nhập nội dung công việc ở ô phía trên để bắt đầu theo dõi.
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Full 15/16-Week Timeline List */
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
          {weeks.map((wk) => {
            const wkTasks = subject.tasks.filter((t) => t.week === wk);
            const wkDone = wkTasks.filter((t) => t.completed).length;

            return (
              <div key={wk}>
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/70">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800">Tuần {wk}</span>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {wkTasks.length > 0 ? `${wkDone}/${wkTasks.length} hoàn thành` : 'Trống'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedWeek(wk);
                      setViewMode('single');
                    }}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap"
                  >
                    + Thêm ở Tuần {wk}
                  </button>
                </div>

                {wkTasks.length > 0 && (
                  <ul className="divide-y divide-slate-100">
                    {wkTasks.map((task) => renderTaskItem(task))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
