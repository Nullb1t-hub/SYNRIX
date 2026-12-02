import React, { useState } from 'react';

interface RenameProjectModalProps {
  initialName: string;
  onCancel: () => void;
  onSave: (newName: string) => void;
}

/**
 * Модальное окно переименования проекта в стиле Glassmorphism.
 */
export const RenameProjectModal: React.FC<RenameProjectModalProps> = ({
  initialName,
  onCancel,
  onSave,
}) => {
  const [draft, setDraft] = useState(initialName);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (cleaned) {
      onSave(cleaned);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050A]/75 px-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-project-title"
        onClick={(e) => e.stopPropagation()}
        className="synrix-glass-card w-full max-w-md rounded-[16px] border p-5 font-mono shadow-2xl animate-[fadeIn_160ms_ease-out]"
      >
        <h2
          id="rename-project-title"
          className="text-base font-semibold text-[#E9EAF4]"
        >
          Переименовать проект
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="rename-project-input"
              className="block text-xs text-[#94A3B8]"
            >
              Название проекта
            </label>
            <input
              id="rename-project-input"
              type="text"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full rounded-[10px] border border-[#E9EAF4]/22 bg-[#050810]/75 px-3 py-2.5 text-[13px] text-[#E9EAF4] focus:border-[#E9EAF4]/45 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-[8px] border border-[#E9EAF4]/18 bg-transparent px-3.5 py-2 text-xs text-[#94A3B8] transition-colors hover:bg-[#E9EAF4]/8 hover:text-[#E9EAF4]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!draft.trim()}
              className="synrix-blue-shimmer rounded-[8px] border border-[#E9EAF4]/25 px-4 py-2 text-xs font-medium text-[#E9EAF4] transition-all disabled:opacity-50"
            >
              Сохранить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
