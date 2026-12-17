'use client';

import React from 'react';

interface EmptyComplaintsProps {
  onReportClick?: () => void;
}

const EmptyComplaints = ({ onReportClick }: EmptyComplaintsProps) => {
  return (
    <div className="flex w-full items-center justify-center p-4 md:p-8">
      <div className="flex w-full max-w-[1000px] flex-col items-center justify-center rounded-xl border border-[#E4E1F5] bg-white px-6 py-16 md:py-20 text-center">

        {/* Icon Container */}
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF3EB] md:mb-6 md:h-20 md:w-20">
          <svg
            className="h-7 w-7 text-[#FF6B35] md:h-10 md:w-10"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        {/* Text Content */}
        <h2 className="mb-2 text-base font-bold text-[#1A1A1A] md:mb-3 md:text-2xl">
          No complaints found
        </h2>
        <p className="mb-6 max-w-[500px] text-xs text-[#717171] md:mb-8 md:text-base">
          You haven't submitted any complaints yet. If you ever experience an issue with an order, you can report it here.
        </p>

        {/* Action Button */}
        <button
          type="button"
          onClick={onReportClick}
          className="w-full max-w-[220px] rounded-full bg-[#FF6338] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#E85D24] md:w-auto md:max-w-none md:px-8 md:py-3 md:text-sm"
        >
          Report a Complaint
        </button>

      </div>
    </div>
  );
};

export default EmptyComplaints;
