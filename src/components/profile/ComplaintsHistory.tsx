'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { FaAngleDown } from 'react-icons/fa';
import { RootState } from '@/store';
import { fetchComplaints } from '@/services/auth-service';
import EmptyComplaints from '../complaints/No-complaint';
import Select, { ActionMeta, SingleValue } from 'react-select';
import Loader from '@/components/loader-spinner/Loader';
import { Mail, X } from 'lucide-react';
import ReportComplaintForm from './reportComplaint';
// 👇 Import your form component

interface Complaint {
  id: string;
  category: string;
  date: string;
  status: string;
  description: string;
  images: string[];
  isNew: boolean;
  createdAt: Date;
  reply?: string;
  replyDate?: string | null;
  customerName?: string;
  replyTime?: string | null;
}

const filterOptions = [
  { value: 'This Month', label: 'This month' },
  { value: 'Last Month', label: 'Last month' },
  { value: 'Last 3 Months', label: 'Last 3 months' },
  { value: 'All', label: 'All' },
];

const complaintStatusClass = (status: string) =>
  `rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap md:px-6 md:text-sm ${status === 'Closed'
    ? 'bg-[#FFE0D7] text-[#FF6338]'
    : status === 'Opened'
      ? 'bg-[#DBEAFE] text-[#3B82F6]'
      : 'bg-gray-200 text-gray-800'
  }`;

const ComplaintsHistory = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('This Month');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  // 👇 New state for the report complaint popup
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const { token, user } = useSelector((state: RootState) => state.auth);
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !token) {
      setError('Please log in to view complaints');
      setLoading(false);
      return;
    }

    const getComplaints = async () => {
      const startTime = Date.now();
      const minimumLoadTime = 2500;

      try {
        setLoading(true);
        const fetchedComplaints = await fetchComplaints({ userId, token });
        setComplaints(fetchedComplaints);
        setError(null);
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        setError(errorMessage);
      } finally {
        const elapsedTime = Date.now() - startTime;
        const remainingTime = Math.max(0, minimumLoadTime - elapsedTime);

        setTimeout(() => {
          setLoading(false);
        }, remainingTime);
      }
    };

    getComplaints();
  }, [userId, token]);

  useEffect(() => {
    if (selectedComplaint) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedComplaint]);

  const filteredComplaints = complaints.filter((complaint) => {
    const now = new Date();
    const complaintDate = complaint.createdAt;

    if (filter === 'This Month') {
      return (
        complaintDate.getMonth() === now.getMonth() &&
        complaintDate.getFullYear() === now.getFullYear()
      );
    } else if (filter === 'Last Month') {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1);
      return (
        complaintDate.getMonth() === lastMonth.getMonth() &&
        complaintDate.getFullYear() === lastMonth.getFullYear()
      );
    } else if (filter === 'Last 3 Months') {
      const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3);
      return complaintDate >= threeMonthsAgo;
    }
    return true;
  });

  const handleViewReply = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
  };

  const handleGoBack = () => {
    setSelectedComplaint(null);
  };

  const formatReplyTime = (replyTime: string | null | undefined): string => {
    if (!replyTime) return 'Not replied yet';

    const date = new Date(replyTime);

    const formattedDate = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Colombo',
    });

    const formattedTime = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Colombo',
    });

    return `${formattedDate} at ${formattedTime}`;
  };

  // Turns <br>, <br/>, <br /> into real newlines
  const normalizeDescription = (text: string): string =>
    (text || '').replace(/<br\s*\/?>/gi, '\n');

  const handleFilterChange = (
    newValue: SingleValue<{ value: string; label: string }>,
    _actionMeta: ActionMeta<{ value: string; label: string }>
  ): void => {
    if (newValue) {
      setFilterLoading(true);
      setFilter(newValue.value);

      setTimeout(() => {
        setFilterLoading(false);
      }, 300);
    }
  };

  const loadComplaints = useCallback(async () => {
    if (!userId || !token) {
      setError('Please log in to view complaints');
      setLoading(false);
      return;
    }

    const startTime = Date.now();
    const minimumLoadTime = 2500;

    try {
      setLoading(true);
      const fetchedComplaints = await fetchComplaints({ userId, token });
      setComplaints(fetchedComplaints);
      setError(null);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
    } finally {
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, minimumLoadTime - elapsedTime);
      setTimeout(() => {
        setLoading(false);
      }, remainingTime);
    }
  }, [userId, token]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="relative min-h-screen py-6 px-4 sm:px-6">
      <Loader isVisible={loading || filterLoading} />

      <div className="w-full max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h2 className="font-semibold text-xl md:text-2xl text-gray-900">Complaints</h2>

          {/* 👇 Added onClick to open the modal */}
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center gap-2 bg-[#FF5722] hover:bg-[#E64A19] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <span className="text-lg leading-none">+</span> Report a New Complaint
          </button>
        </div>

        {/* Filter Row */}
        <div className="flex flex-row justify-between items-center mb-6 rounded-xl px-2">
          <div className="text-sm md:text-base font-semibold text-gray-900">
            All ({String(filteredComplaints.length).padStart(2, '0')})
          </div>

          <div className="relative w-[130px] sm:w-[150px]">
            <Select
              instanceId="complaints-history-filter"
              options={filterOptions}
              value={filterOptions.find((option) => option.value === filter)}
              onChange={handleFilterChange}
              className="text-sm text-black"
              isSearchable={false}
              menuPortalTarget={typeof window !== 'undefined' ? document.body : null}
              menuPosition="fixed"
              styles={{
                control: (base) => ({
                  ...base,
                  border: 'none',
                  borderRadius: '9999px',
                  minHeight: '36px',
                  backgroundColor: '#F3F4F6',
                  cursor: 'pointer',
                  boxShadow: 'none',
                  padding: '0 8px',
                  ':hover': { backgroundColor: '#E5E7EB' },
                }),
                option: (base, { isFocused }) => ({
                  ...base,
                  cursor: 'pointer',
                  backgroundColor: isFocused ? '#F3F4F6' : 'white',
                  color: '#374151',
                  padding: '8px 12px',
                }),
                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                menu: (base) => ({
                  ...base,
                  marginTop: '4px',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  zIndex: 9999,
                  overflow: 'hidden',
                }),
                singleValue: (base) => ({
                  ...base,
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: '500',
                }),
                dropdownIndicator: (base) => ({
                  ...base,
                  color: '#6B7280',
                  padding: '0 4px',
                }),
                valueContainer: (base) => ({
                  ...base,
                  padding: '0 4px',
                  justifyContent: 'center',
                }),
                indicatorsContainer: (base) => ({
                  ...base,
                  paddingRight: '4px',
                }),
              }}
              components={{
                DropdownIndicator: () => <FaAngleDown className="text-[#6B7280] text-sm" />,
                IndicatorSeparator: () => null,
              }}
            />
          </div>
        </div>

        {/* Complaints List */}
        <div>
          {loading && <div className="text-center text-sm text-[#626D76]">Loading complaints...</div>}
          {!loading && !filterLoading && error && (
            <div className="text-center text-sm text-red-600">Error: {error}</div>
          )}
          {!loading && !filterLoading && !error && filteredComplaints.length === 0 && (
            <EmptyComplaints onReportClick={() => setIsReportModalOpen(true)} />
          )}

          {!loading && !filterLoading && !error && filteredComplaints.length > 0 && (
            <div className="space-y-5">
              {filteredComplaints.map((complaint) => (
                <div
                  key={complaint.id}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-sm"
                >
                  <div className="flex flex-col lg:flex-row justify-between items-start gap-4 mb-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-4 w-full lg:w-auto">
                      <div className="flex flex-col">
                        <span className="text-[13px] text-[#9CA3AF] mb-1">Complaint ID:</span>
                        <span className="text-[14px] font-semibold text-gray-900">#{complaint.id}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] text-[#9CA3AF] mb-1">Category:</span>
                        <span className="text-[14px] font-medium text-gray-800">{complaint.category}</span>
                      </div>

                      {/* Date — no longer shares a row with the status/button */}
                      <div className="flex flex-col">
                        <span className="text-[13px] text-[#9CA3AF] mb-1">Date:</span>
                        <span className="text-[14px] font-medium text-gray-800">{complaint.date}</span>
                      </div>
                    </div>

                    {/* Status + View Reply (desktop) */}
                    <div className="hidden items-center gap-3 self-end lg:self-start mt-2 lg:mt-0 md:flex">
                      <span className={complaintStatusClass(complaint.status)}>
                        {complaint.status || 'Unknown'}
                      </span>
                      {complaint.status === 'Closed' && (
                        <button
                          onClick={() => handleViewReply(complaint)}
                          className="px-4 py-1.5 text-sm rounded-full text-white cursor-pointer bg-[#FF5722] hover:bg-[#E64A19] transition-colors whitespace-nowrap"
                        >
                          View Reply
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Status + View Reply (mobile) — its own row, no overlap */}
                  <div className="mb-4 flex items-center justify-between gap-2 md:hidden">
                    <span className={complaintStatusClass(complaint.status)}>
                      {complaint.status || 'Unknown'}
                    </span>
                    {complaint.status === 'Closed' && (
                      <button
                        type="button"
                        onClick={() => handleViewReply(complaint)}
                        className="cursor-pointer whitespace-nowrap rounded-full bg-[#FF5722] px-2.5 py-1.5 text-xs text-white transition-colors hover:bg-[#E64A19]"
                      >
                        View Reply
                      </button>
                    )}
                  </div>

                  <p className="text-[14px] text-[#4B5563] whitespace-pre-wrap leading-relaxed mb-4">
                    {normalizeDescription(complaint.description)}
                  </p>

                  <div className="flex gap-3 flex-wrap">
                    {complaint.images.length > 0 &&
                      complaint.images.map((image, index) => (
                        <img
                          key={`${complaint.id}-image-${index}`}
                          src={image}
                          alt={`Complaint ${complaint.id} image ${index + 1}`}
                          className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-md border border-gray-200"
                        />
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reply Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-[560px]">
            <div className="flex flex-col items-center">
              <Mail color="#FF6338" size="26px" />
              <h3 className="text-lg font-semibold mb-4 text-gray-900">Reply for your complaint</h3>

              <div className="w-full border border-gray-200 bg-gray-50 rounded-lg p-5 mb-6 max-h-[40vh] font-[400] overflow-y-auto">
                <p className="text-sm text-[#1F2937] mb-3">
                  Dear {selectedComplaint.customerName || 'Customer'},
                </p>
                <p className="text-sm text-[#1F2937] mb-6 whitespace-pre-wrap leading-relaxed">
                  {selectedComplaint.reply || 'No reply available yet.'}
                </p>
                <p className="text-sm text-[#1F2937]">Sincerely,</p>
                <p className="text-sm text-[#1F2937] font-medium">Polygon Customer Support Team</p>
                <p className="text-xs text-[#1F2937] mt-2">
                  {formatReplyTime(selectedComplaint.replyTime)}
                </p>
              </div>

              <button
                onClick={handleGoBack}
                className="w-28 h-10 text-sm font-medium text-white rounded-2xl cursor-pointer hover:bg-gray-200 transition-colors"
                style={{ backgroundColor: '#596477' }}
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 👇 Report Complaint Modal */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="relative bg-white rounded-xl shadow-lg w-full max-w-[600px] max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsReportModalOpen(false)}
              className="absolute top-4 right-4 z-20 cursor-pointer p-1 rounded-full text-gray-500 hover:bg-gray-100 transition-colors"
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {/* 👇 Replace with your actual form component.
                Make sure your form accepts an `onClose` prop to close the popup after submit. */}
            <ReportComplaintForm
              onClose={() => setIsReportModalOpen(false)}
              onSuccess={() => {
                setIsReportModalOpen(false); // close popup
                loadComplaints();             // re-fetch backend data
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintsHistory;