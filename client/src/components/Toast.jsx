import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-[#3E6B2E] shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-[#C23B22] shrink-0" />,
    info: <Info className="w-5 h-5 text-[#B87B08] shrink-0" />,
  };

  const borderColors = {
    success: 'border-[#3E6B2E] bg-[#FDFBF7]',
    error: 'border-[#C23B22] bg-[#FDFBF7]',
    info: 'border-[#2A1F16] bg-[#FDFBF7]',
  };

  return (
    <div role="status" className="fixed bottom-20 right-4 left-4 md:left-auto z-50 animate-bounce-short">
      <div
        className={`flex items-start gap-3 p-4 rounded-md shadow-hard-xl border-3 ${borderColors[toast.type || 'info']
          } max-w-sm`}
      >
        {icons[toast.type || 'info']}
        <div className="flex-1 pr-2">
          {toast.title && <h5 className="text-xs font-bold font-display text-[#2A1F16] mb-0.5">{toast.title}</h5>}
          <p className="text-xs text-[#4E3C2D] font-medium leading-relaxed">{toast.message}</p>
        </div>
        <button
          aria-label="Dismiss" onClick={onClose}
          className="text-[#7A6652] hover:text-[#2A1F16] p-1 rounded hover:bg-[#F6EEDC] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
