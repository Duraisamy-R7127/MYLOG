import React from 'react';
import { Plus } from 'lucide-react';

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => {
  return (
    <div className="mylog-card mylog-card-sky p-12 flex flex-col items-center justify-center text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E0F2FE] via-[#F3E8FF] to-[#FEF9C3] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center mb-4 shadow-md">
          <Icon className="w-8 h-8" />
        </div>
      )}
      <h3 className="text-lg font-extrabold font-display text-slate-800 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-600 max-w-md mb-6 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button onClick={onAction} className="mylog-btn-primary inline-flex items-center gap-2">
          <Plus className="w-4 h-4" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

export default EmptyState;
