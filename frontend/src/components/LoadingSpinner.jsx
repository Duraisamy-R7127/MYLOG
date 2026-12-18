import React from 'react';

const LoadingSpinner = ({ label = 'Loading...', variant = 'spinner' }) => {
  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="mylog-card p-5 space-y-3">
            <div className="flex justify-between">
              <div className="mylog-skeleton h-5 w-20" />
              <div className="mylog-skeleton h-5 w-16 rounded-full" />
            </div>
            <div className="mylog-skeleton h-6 w-3/4" />
            <div className="mylog-skeleton h-4 w-full" />
            <div className="mylog-skeleton h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3.5">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-2 border-[#BAE6FD]" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#7E22CE] animate-spin" />
      </div>
      <p className="text-xs font-semibold tracking-wide text-slate-600">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
