import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const Modal = ({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} mylog-card max-h-[90vh] flex flex-col overflow-hidden mylog-page-enter border-2 border-[#BAE6FD]`}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b border-[#BAE6FD]/60"
          style={{
            background: 'linear-gradient(90deg, #ffffff 0%, #f0f9ff 50%, #faf5ff 100%)',
          }}
        >
          <div>
            <h3 className="text-lg font-extrabold font-display text-slate-800">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-[#E0F2FE] transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto bg-white">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
