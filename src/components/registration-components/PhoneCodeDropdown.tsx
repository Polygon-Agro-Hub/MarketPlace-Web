"use client";
import React, { useEffect, useRef, useState } from "react";

export type PhoneCode = {
    code: string;
    dialCode: string;
    name: string;
};

export const countries: PhoneCode[] = [
    { code: "LK", dialCode: "+94", name: "Sri Lanka" },
    { code: "VN", dialCode: "+84", name: "Vietnam" },
    { code: "KH", dialCode: "+855", name: "Cambodia" },
    { code: "BD", dialCode: "+880", name: "Bangladesh" },
    { code: "IN", dialCode: "+91", name: "India" },
    { code: "NL", dialCode: "+31", name: "Netherlands" },
];

export const countryOptions = countries.map((country) => ({
    value: country.dialCode,
    label: country.dialCode,
    countryName: country.name,
    countryCode: country.code,
}));

export type PhoneValidationRule = {
    lengths: number[];
    startDigits: string[]; // empty array = any starting digit is allowed
    example: string;
};

export const phoneValidationRules: Record<string, PhoneValidationRule> = {
    "+94": { lengths: [9], startDigits: ["7"], example: "712345678" }, // Sri Lanka
    "+84": { lengths: [9], startDigits: ["3", "5", "7", "8", "9"], example: "912345678" }, // Vietnam
    "+855": { lengths: [8, 9], startDigits: [], example: "12345678" }, // Cambodia
    "+880": { lengths: [10], startDigits: ["1"], example: "1712345678" }, // Bangladesh
    "+91": { lengths: [10], startDigits: ["6", "7", "8", "9"], example: "9876543210" }, // India
    "+31": { lengths: [9], startDigits: ["6"], example: "612345678" }, // Netherlands
};

export const getMaxPhoneLength = (phoneCode: string): number => {
    const rule = phoneValidationRules[phoneCode];
    return rule ? Math.max(...rule.lengths) : 9;
};


export const validatePhoneNumber = (
    phoneCode: string,
    phoneNumber: string,
): string | null => {
    const rule = phoneValidationRules[phoneCode];

    if (!phoneNumber) {
        return "Phone number is required";
    }

    if (!rule) {
        return /^\d{7,15}$/.test(phoneNumber)
            ? null
            : "Please enter a valid phone number";
    }

    if (!rule.lengths.includes(phoneNumber.length)) {
        return `Phone number must be ${rule.lengths.join(" or ")} digits (e.g. ${rule.example})`;
    }

    if (
        rule.startDigits.length > 0 &&
        !rule.startDigits.includes(phoneNumber[0])
    ) {
        return `Phone number must start with ${rule.startDigits.join(", ")} (e.g. ${rule.example})`;
    }

    return null;
};

export const validatePhoneNumberLive = (
    phoneCode: string,
    phoneNumber: string,
): string | null => {
    if (!phoneNumber) {
        return null;
    }

    const rule = phoneValidationRules[phoneCode];

    if (!rule) {
        return /^\d*$/.test(phoneNumber) ? null : "Please enter a valid phone number";
    }

    if (
        rule.startDigits.length > 0 &&
        !rule.startDigits.includes(phoneNumber[0])
    ) {
        return `Phone number must start with ${rule.startDigits.join(", ")} (e.g. ${rule.example})`;
    }

    const maxLen = Math.max(...rule.lengths);

    if (phoneNumber.length >= maxLen && !rule.lengths.includes(phoneNumber.length)) {
        return `Phone number must be ${rule.lengths.join(" or ")} digits (e.g. ${rule.example})`;
    }

    return null;
};

interface PhoneCodeDropdownProps {
    selectedValue: string;
    onSelect: (value: string) => void;
    className?: string;
    showSelectedFlag?: boolean;
    centerLabel?: boolean;
    labelClassName?: string;
    menuClassName?: string;
}

const PhoneCodeDropdown: React.FC<PhoneCodeDropdownProps> = ({
    selectedValue,
    onSelect,
    className = "",
    showSelectedFlag = true,
    centerLabel = false,
    labelClassName = "text-xs font-medium sm:text-sm",
    menuClassName = "",
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const selectedOption = countryOptions.find(
        (option) => option.value === selectedValue,
    );

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [isOpen]);

    const getFlagUrl = (countryCode: string): string => {
        return `https://flagcdn.com/24x18/${countryCode.toLowerCase()}.png`;
    };

    return (
        <div ref={dropdownRef} className="relative ">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex h-10 w-full cursor-pointer items-center justify-between rounded-md border border-[#E4E1F5] bg-white px-2 py-2 focus:border-[#FF6B35] focus:outline-none focus:ring-1 focus:ring-[#FF6B35] ${className} ${selectedValue ? "text-black" : "text-gray-500"}`}
            >
                <div className={`flex min-w-0 flex-1 items-center gap-2 ${centerLabel ? "justify-center" : ""}`}>
                    {selectedOption && showSelectedFlag && (
                        <img
                            src={getFlagUrl(selectedOption.countryCode)}
                            alt={selectedOption.countryName}
                            className="h-[18px] w-[24px] flex-shrink-0 rounded-sm object-cover"
                        />
                    )}
                    <span className={`mr-1 whitespace-nowrap ${labelClassName}`}>
                        {selectedOption ? selectedOption.label : "Code"}
                    </span>
                </div>
                <svg
                    className={`h-4 w-4 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                    />
                </svg>
            </button>

            {isOpen && (
                <div className={`absolute left-0 top-full z-50 mt-1 max-h-60 w-auto overflow-y-auto rounded-md border border-[#E4E1F5] bg-white shadow-lg ${menuClassName}`}>
                    {countryOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                                onSelect(option.value);
                                setIsOpen(false);
                            }}
                            className={`w-full cursor-pointer text-left px-3 py-3 hover:bg-gray-100 flex items-center gap-2 transition-colors ${selectedValue === option.value
                                ? "bg-[#FFF3EB] text-[#E85D24] border-l-4 border-[#FF6B35]"
                                : "text-gray-900"
                                }`}
                        >
                            <span className="whitespace-nowrap text-sm font-medium flex flex-row items-center gap-2">
                                <img
                                    src={getFlagUrl(option.countryCode)}
                                    alt={option.countryName}
                                    className="h-[18px] w-[24px] flex-shrink-0 rounded-sm object-cover"
                                    loading="lazy"
                                />   {option.label}
                            </span>
                        </button>
                    ))}
                </div>
            )}

        </div>
    );
};

export default PhoneCodeDropdown;
