'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UseFormRegister, FieldErrors } from 'react-hook-form';
import { FaAngleDown } from 'react-icons/fa';
import type { FormData } from '../PersonalDetailsForm';

export const cardClass = 'rounded-[16px] border border-[#E4E1F5] bg-white p-4 sm:p-6';
export const cardTitleClass = 'font-semibold text-[14px] md:text-[17.5px] text-[#111827]';
export const cardSubTitleClass = 'text-[12px] md:text-[14px] text-[#4B5563] mt-0.5';
export const labelClass = 'block text-[12px] md:text-[14px] font-medium text-[#111827] mb-1.5';
export const fieldBase =
  'h-[42px] w-full rounded-full border border-[#E4E1F5] bg-[#F8F7FF] px-4 text-xs sm:text-sm text-[#111827] outline-none transition placeholder:text-[#8787AC] focus:border-[#FF6232]';
export const fieldReadOnly = `${fieldBase} cursor-not-allowed focus:border-[#E4E1F5]`;
export const codeBoxClass = 'w-[78px] sm:w-[84px] shrink-0';
export const gridClass = 'grid grid-cols-1 md:grid-cols-2 gap-x-4 lg:gap-x-5 gap-y-4 mt-5';
export const errorClass = 'text-red-500 text-xs mt-1';
export const phoneCodeDropdownClass =
  'h-[42px]! rounded-full! border-[#E4E1F5]! bg-[#F8F7FF]! px-3! py-0! text-xs! sm:text-sm! focus:ring-0! focus:border-[#FF6232]!';

const btnBase =
  'px-5 sm:px-6 h-[38px] sm:h-[40px] text-[12px] md:text-[16px] font-medium rounded-full leading-none transition';
export const primaryBtn = (disabled: boolean) =>
  `${btnBase} ${disabled ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed' : 'bg-[#FF6232] text-white hover:bg-[#F0521F] cursor-pointer'}`;
export const secondaryBtn = (disabled: boolean) =>
  `${btnBase} ${disabled ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed' : 'bg-[#5A6472] text-white hover:bg-[#4B5563] cursor-pointer'}`;

export const LOCKED_MESSAGE = 'Personal and company details cannot be edited.';

export const LockedTooltip = ({
  locked,
  children,
  className = '',
  message = LOCKED_MESSAGE,
}: {
  locked: boolean;
  children: React.ReactNode;
  className?: string;
  message?: string;
}) => (
  <div className={`relative group ${className}`}>
    {children}
    {locked && (
      <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-8 z-30 whitespace-nowrap rounded-md bg-gray-800 px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        {message}
      </span>
    )}
  </div>
);

interface CustomDropdownProps {
  register: UseFormRegister<FormData>;
  name: keyof FormData;
  value: string;
  errors?: FieldErrors<FormData>;
  options: { value: string; label: string; countryCode?: string }[];
  placeholder: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export const CustomDropdown = ({ register, name, value, errors, options, placeholder, onChange, disabled }: CustomDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    if (disabled) return;
    onChange(optionValue);
    setIsOpen(false);
  };

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className="relative cursor-pointer" ref={dropdownRef}>
      <input type="hidden" {...register(name)} value={value} />
      <div
        className={`border border-[#E4E1F5] bg-[#F8F7FF] rounded-full pl-4 pr-8 w-full h-[42px] text-xs sm:text-sm text-[#111827] flex items-center justify-between ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span>{value ? selectedOption?.label || placeholder : placeholder}</span>
        <FaAngleDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111827] text-xs pointer-events-none" />
      </div>
      {isOpen && (
        <ul className="absolute z-10 w-full min-w-[80px] bg-white border border-[#E4E1F5] rounded-xl mt-1 max-h-48 overflow-y-auto shadow-lg">
          {options.map((option) => (
            <li
              key={option.value}
              className={`px-3 py-2 text-xs sm:text-sm cursor-pointer hover:bg-[#FFF4F0] ${option.value === value ? 'text-[#FF6232] font-medium' : ''}`}
              onClick={() => handleSelect(option.value)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
      <p className="text-red-500 text-xs mt-1">{errors?.[name]?.message}</p>
    </div>
  );
};
