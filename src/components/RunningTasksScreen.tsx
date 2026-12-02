import React from 'react';
import { ArrowLeft, Cpu } from 'lucide-react';
import type { RunningProcessItem } from '../synrix/storage';

interface RunningTasksScreenProps {
  tasks: readonly RunningProcessItem[];
  onToggleTask: (pid: number) => void;
  onBack: () => void;
}

/**
 * Экран "Running Tasks" — список активных процессов среды SYNRIX (имитация) в стиле Glassmorphism.
 */
export const RunningTasksScreen: React.FC<RunningTasksScreenProps> = ({
  tasks,
  onToggleTask,
  onBack,
}) => {
  return (
    <section
      aria-label="Активные процессы (Running Tasks)"
      className="flex flex-1 flex-col overflow-y-auto px-4 py-5 font-mono sm:px-6 animate-[fadeIn_180ms_ease-out]"
    >
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад"
            className="synrix-glass-card flex h-10 w-10 items-center justify-center rounded-[10px] border text-[#E9EAF4] transition-all hover:border-[#E9EAF4]/40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div>
            <h1 className="text-lg font-bold tracking-[0.08em] text-[#E9EAF4]">
              RUNNING TASKS
            </h1>
            <p className="text-xs text-[#64748B]">
              Активные фоновые процессы среды SYNRIX
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.pid}
              className={[
                'flex items-center gap-3.5 rounded-[14px] border p-4 transition-all',
                task.isRunning
                  ? 'synrix-glass-card border-[#E9EAF4]/30'
                  : 'synrix-glass-card-muted border-[#E9EAF4]/16',
              ].join(' ')}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E9EAF4]/22 bg-[#050810]/60">
                <Cpu className="h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={[
                      'h-2 w-2 shrink-0 rounded-full',
                      task.isRunning ? 'bg-[#34D399]' : 'bg-[#64748B]',
                    ].join(' ')}
                  />
                  <span className="truncate text-sm font-semibold text-[#E9EAF4]">
                    {task.name} · PID {task.pid}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs text-[#64748B]">
                  {task.command} · CPU {task.cpuUsage} · {task.memoryUsage}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleTask(task.pid)}
                className="synrix-blue-shimmer shrink-0 rounded-[8px] border border-[#E9EAF4]/25 px-3 py-1.5 text-xs font-medium text-[#E9EAF4] transition-all"
              >
                {task.isRunning ? 'Стоп' : 'Пуск'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
