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
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF3EB]">
          <svg
            className="h-10 w-10 text-[#FF6B35]"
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
        <h2 className="mb-3 text-xl font-bold text-[#1A1A1A] md:text-2xl">
          No complaints found
        </h2>
        <p className="mb-8 max-w-[500px] text-sm text-[#717171] md:text-base">
          You haven't submitted any complaints yet. If you ever experience an issue with an order, you can report it here.
        </p>

        {/* Action Button */}
        <button
          type="button"
          onClick={onReportClick}
          className="rounded-full bg-[#FF6338] px-8 py-3 text-sm font-medium text-white transition-colors hover:bg-[#E85D24]"
        >
          Report a Complaint
        </button>

      </div>
    </div>
  );
};

export default EmptyComplaints;