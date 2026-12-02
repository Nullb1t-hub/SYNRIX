import React from 'react';
import { Download } from 'lucide-react';

interface CodeViewerProps {
  filePath: string;
  fileName: string;
  code: string;
}

/**
 * Просмотрщик сгенерированных файлов Android-проекта в стиле Glassmorphism.
 */
export const CodeViewer: React.FC<CodeViewerProps> = ({
  filePath,
  fileName,
  code,
}) => {
  const lines = code.split('\n');

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label={`Исходный код ${fileName}`}
      className="flex flex-1 flex-col overflow-hidden bg-[#050810] font-mono"
    >
      <div className="synrix-glass-panel flex items-center justify-between gap-4 border-b px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 text-xs text-[#94A3B8]">
          <span className="truncate font-medium text-[#E9EAF4]">{filePath}</span>
          <span aria-hidden="true" className="text-[#475569]">·</span>
          <span className="shrink-0 tabular-nums text-[#64748B]">
            {lines.length} строк
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="synrix-blue-shimmer flex shrink-0 items-center gap-2 rounded-[8px] border border-[#E9EAF4]/25 px-3 py-1.5 text-xs font-medium text-[#E9EAF4] whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Скачать {fileName}</span>
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="synrix-glass-card mx-auto max-w-5xl rounded-[14px] border p-4 overflow-x-auto">
          <table className="w-full border-collapse text-[13px] leading-6">
            <tbody>
              {lines.map((line, index) => {
                const trimmed = line.trimStart();
                const isComment =
                  trimmed.startsWith('//') ||
                  trimmed.startsWith('/*') ||
                  trimmed.startsWith('*');
                return (
                  <tr key={index} className="hover:bg-[#E9EAF4]/6">
                    <td className="w-12 select-none pr-4 text-right align-top tabular-nums text-[#475569]">
                      {index + 1}
                    </td>
                    <td
                      className={[
                        'whitespace-pre font-mono',
                        isComment ? 'text-[#64748B]' : 'text-[#E9EAF4]',
                      ].join(' ')}
                    >
                      {line.length > 0 ? line : ' '}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
