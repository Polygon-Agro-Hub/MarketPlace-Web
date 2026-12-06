"use client";
import React, { useState, useRef, FormEvent } from "react";
import { Eye, EyeOff, Loader2, IdCard, BookOpen, Upload, Trash2, FileText, Image as ImageIcon, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import {
    sendOTPInSignup,
    signup,
    verifyUserDetails,
    DeletedAccountInfo,
} from "@/services/auth-service";
import RestoreAccountPopup from "@/components/registration-components/Restoreaccountpopup";
import { useRouter } from "next/navigation";
import SuccessPopup from "@/components/toast-messages/success-message";
import ErrorPopup from "@/components/toast-messages/error-message";
import OTPComponent from "@/components/otp-registration/OTPComponent";
import Image from "next/image";
import LoginImg from "../../../public/newbg.png";
import glogo from "../../../public/glogo.png";
import { CityResult } from "@/services/auth-service";
import PhoneCodeDropdown, {
    validatePhoneNumber,
    validatePhoneNumberLive,
    getMaxPhoneLength,
} from "@/components/registration-components/PhoneCodeDropdown";

type FormErrors = {
    title?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    nicNumber?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    agreeToTerms?: string;
    general?: string;
    companyName?: string;
    companyPhoneNumber?: string;
    brFile?: string;
};

const BR_ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const BR_MAX_SIZE = 5 * 1024 * 1024;

type PhoneCode = {
    code: string;
    dialCode: string;
    name: string;
};

interface CustomDropdownProps {
    options: { value: string; label: string; flag?: string }[];
    selectedValue: string;
    onSelect: (value: string) => void;
    placeholder: string;
    className?: string;
}

interface SignupFormProps {
    selectedCity?: CityResult;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({
    options,
    selectedValue,
    onSelect,
    placeholder,
    className = "",
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectedOption = options.find(
        (option) => option.value === selectedValue,
    );

    return (
        <div className="relative">
            {/* Display Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`h-10 w-full border rounded-md px-4 py-2 focus:outline-none focus:ring-1 cursor-pointer border-gray-300 focus:ring-purple-500 focus:border-purple-500 ${className} ${selectedValue ? "text-black" : "text-gray-500"} flex items-center justify-between bg-white`}
            >
                <div className="flex items-center gap-2 flex-1">
                    {selectedOption?.flag && (
                        <img
                            src={selectedOption.flag}
                            alt=""
                            className="w-7 h-6 object-cover flex-shrink-0"
                        />
                    )}
                    <span className="font-medium text-m mr-1">
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                </div>
                <svg
                    className={`w-4 h-4 transition-transform flex-shrink-0 ${isOpen ? "rotate-180" : ""}`}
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

            {/* Dropdown Options */}
            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                    {options.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                                onSelect(option.value);
                                setIsOpen(false);
                            }}
                            className={`w-full text-left px-3 py-3 hover:bg-gray-100 flex items-center gap-2 transition-colors ${selectedValue === option.value
                                ? "bg-purple-50 text-purple-700 border-l-4 border-purple-700"
                                : "text-gray-900"
                                }`}
                        >
                            {option.flag && (
                                <img
                                    src={option.flag}
                                    alt=""
                                    className="w-5 h-4 object-cover flex-shrink-0"
                                />
                            )}
                            <span className="truncate font-medium text-m">
                                {option.label}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {/* Click outside to close */}
            {isOpen && (
                <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            )}
        </div>
    );
};

export default function SignupForm({ selectedCity }: SignupFormProps) {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isHome, setIsHome] = useState(true);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [success, setSuccess] = useState<string | null>(null);
    const [isPasswordValid, setIsPasswordValid] = useState<boolean>(false);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [showErrorPopup, setShowErrorPopup] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [showOTPVerification, setShowOTPVerification] = useState(false);
    const [otpReferenceId, setOtpReferenceId] = useState("");
    const [fullPhoneNumber, setFullPhoneNumber] = useState("");
    const [currentReferenceId, setCurrentReferenceId] = useState("");
    const [linkedAccount, setLinkedAccount] = useState<DeletedAccountInfo | null>(null);
    const [showRestorePopup, setShowRestorePopup] = useState(false);
    const [restoreConfirmed, setRestoreConfirmed] = useState(false);

    const getInitialFormData = () => ({
        title: "",
        firstName: "",
        lastName: "",
        phoneCode: "+94",
        phoneNumber: "",
        docType: "NIC" as "NIC" | "PASS",
        nicNumber: "",
        email: "",
        password: "",
        confirmPassword: "",
        agreeToTerms: false,
        agreeToMarketing: false,
        companyName: "",
        companyPhoneCode: "+94",
        companyPhoneNumber: "",
        city: selectedCity?.city || "",
        cityId: selectedCity?.id || null,
    });

    const [formData, setFormData] = useState(getInitialFormData);
    const [brFile, setBrFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const brInputRef = useRef<HTMLInputElement>(null);

    const checkPhoneLive = (
        fieldName: "phoneNumber" | "companyPhoneNumber",
        phoneCode: string,
        phoneNumber: string,
    ) => {
        if (!phoneNumber) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[fieldName];
                return newErrors;
            });
            return;
        }

        const error = validatePhoneNumberLive(phoneCode, phoneNumber); // <-- changed

        setErrors((prev) => {
            const newErrors = { ...prev };
            if (error) {
                newErrors[fieldName] = error;
            } else {
                delete newErrors[fieldName];
            }
            return newErrors;
        });
    };

    const checkNicLive = (nic: string) => {
        // While typing we can't know if the user is building toward
        // 9-digits+V or 12-digits, so just clear any stale error.
        if (!nic) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.nicNumber;
                return newErrors;
            });
            return;
        }

        setErrors((prev) => {
            const newErrors = { ...prev };
            delete newErrors.nicNumber;
            return newErrors;
        });
    };

    const handleDocTypeChange = (type: "NIC" | "PASS") => {
        if (type === formData.docType) return;
        setFormData((prev) => ({ ...prev, docType: type, nicNumber: "" }));
        setErrors((prev) => {
            const next = { ...prev };
            delete next.nicNumber;
            return next;
        });
        setLinkedAccount(null);
        setRestoreConfirmed(false);
    };

    const handleBrSelect = (file?: File | null) => {
        if (!file) return;

        if (!BR_ALLOWED_TYPES.includes(file.type)) {
            setErrors((prev) => ({ ...prev, brFile: "Only JPG, PNG or PDF files are allowed" }));
            return;
        }
        if (file.size > BR_MAX_SIZE) {
            setErrors((prev) => ({ ...prev, brFile: "File size must be 5MB or less" }));
            return;
        }

        setBrFile(file);
        setErrors((prev) => {
            const next = { ...prev };
            delete next.brFile;
            return next;
        });
    };

    const handleBrRemove = () => {
        setBrFile(null);
        if (brInputRef.current) brInputRef.current.value = "";
    };

    const handleBrPreview = () => {
        if (!brFile) return;
        window.open(URL.createObjectURL(brFile), "_blank");
    };

    const formatFileSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

    const checkNicOnBlur = (nic: string) => {
        if (!nic) return;

        const isPassport = formData.docType === "PASS";
        const isValid = isPassport
            ? /^[A-Z0-9]{6,12}$/.test(nic)
            : /^(\d{9}V|\d{12})$/.test(nic);

        setErrors((prev) => {
            const newErrors = { ...prev };
            if (!isValid) {
                newErrors.nicNumber = isPassport
                    ? "Enter a valid Passport ID (6-12 letters/numbers)"
                    : nic.includes("V")
                        ? "NIC must be 9 digits followed by V"
                        : "NIC must be exactly 12 digits";
            } else {
                delete newErrors.nicNumber;
            }
            return newErrors;
        });
    };

    const checkEmailLive = (email: string) => {
        if (!email) {
            return;
        }

        const trimmedEmail = email.trim();
        let errorMessage = "";

        // Check for specific invalid patterns with descriptive messages
        if (trimmedEmail.includes('..')) {
            errorMessage = "Email cannot contain consecutive dots (..)";
        } else if (trimmedEmail.startsWith('.')) {
            errorMessage = "Email cannot start with a dot (.)";
        } else if (trimmedEmail.includes('.@')) {
            errorMessage = "Email cannot have a dot (.) immediately before @";
        } else if (trimmedEmail.includes('@.')) {
            errorMessage = "Email cannot have a dot (.) immediately after @";
        } else if (trimmedEmail.endsWith('.')) {
            errorMessage = "Email cannot end with a dot (.)";
        } else if (/[!#$%^&*()+=\[\]{};':"\\|,<>\/?]/.test(trimmedEmail.split('@')[0])) {
            errorMessage = "Email contains invalid special characters";
        } else if (!trimmedEmail.includes('@')) {
            errorMessage = "Email must contain @ symbol";
        } else if (trimmedEmail.split('@').length > 2) {
            errorMessage = "Email can only contain one @ symbol";
        } else if (!trimmedEmail.includes('.', trimmedEmail.indexOf('@'))) {
            errorMessage = "Email domain must contain a dot (.)";
        } else {
            const emailRegex = /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@[a-zA-Z0-9]+([.-][a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(trimmedEmail)) {
                errorMessage = "Please enter a valid email (e.g., example@domain.com)";
            }
        }

        if (errorMessage) {
            setErrors((prev) => ({
                ...prev,
                email: errorMessage
            }));
        } else {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.email;
                return newErrors;
            });
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
        const { name, value, type } = e.target;
        const checked =
            type === "checkbox" ? (e.target as HTMLInputElement).checked : undefined;

        let processedValue = value;

        if (type !== "checkbox" && value.startsWith(" ")) {
            return;
        }

        if (name === "firstName" || name === "lastName") {
            const letterOnlyValue = value.replace(/[^A-Za-z\s]/g, "");
            processedValue = letterOnlyValue
                .split(" ")
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(" ");
        }

        if (name === "nicNumber") {
            if (formData.docType === "PASS") {
                processedValue = value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 12);
            } else {
                const raw = value.toUpperCase().replace(/[^0-9V]/g, "");
                const hasV = raw.includes("V");
                let digits = raw.replace(/V/g, "");

                if (hasV) {
                    digits = digits.slice(0, 9);
                    processedValue = digits + "V";
                } else {
                    digits = digits.slice(0, 12);
                    processedValue = digits;
                }
            }
            if (linkedAccount) {
                setLinkedAccount(null);
                setRestoreConfirmed(false);
            }
        }


        if (name === "companyName") {
            if (value.startsWith(" ")) {
                return;
            }
            processedValue = value;
        }

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : processedValue,
        }));

        // Generic "clear stale error for this field" block runs first now
        if (errors[name as keyof FormErrors]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[name as keyof FormErrors];
                return newErrors;
            });
        }

        // ✅ Live checks now run AFTER the generic clear, so they can't be wiped
        if (name === "password") {
            checkPasswordLive(processedValue);
        }

        if (name === "email") {
            checkEmailLive(processedValue);
        }

        if (name === "nicNumber") {
            checkNicLive(processedValue);
        }

        if (name === "phoneNumber") {
            checkPhoneLive("phoneNumber", formData.phoneCode, processedValue);
        }

        if (name === "companyPhoneNumber") {
            checkPhoneLive("companyPhoneNumber", formData.companyPhoneCode, processedValue);
        }
    };

    const checkPasswordLive = (password: string) => {
        const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{6,}$/;
        setIsPasswordValid(passwordRegex.test(password));
    };


    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        if (!formData.title) newErrors.title = "Title is required";

        if (!formData.firstName) {
            newErrors.firstName = "First name is required";
        } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(formData.firstName.trim())) {
            newErrors.firstName = "First name can only contain letters and spaces";
        } else if (formData.firstName !== formData.firstName.trim()) {
            newErrors.firstName = "First name cannot begin or end with a space";
        }

        if (!formData.lastName) {
            newErrors.lastName = "Last name is required";
        } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(formData.lastName.trim())) {
            newErrors.lastName = "Last name can only contain letters and spaces";
        } else if (formData.lastName !== formData.lastName.trim()) {
            newErrors.lastName = "Last name cannot begin or end with a space";
        }

        const phoneError = validatePhoneNumber(formData.phoneCode, formData.phoneNumber);
        if (phoneError) {
            newErrors.phoneNumber = phoneError;
        }
        if (!formData.nicNumber) {
            newErrors.nicNumber =
                formData.docType === "PASS" ? "Passport ID is required" : "NIC number is required";
        } else if (formData.docType === "PASS") {
            if (!/^[A-Z0-9]{6,12}$/.test(formData.nicNumber)) {
                newErrors.nicNumber = "Enter a valid Passport ID (6-12 letters/numbers)";
            }
        } else if (!/^(\d{9}V|\d{12})$/.test(formData.nicNumber)) {
            newErrors.nicNumber = "Enter a valid NIC (9 digits + V, or 12 digits)";
        }

        if (!formData.email) {
            newErrors.email = "Email is required";
        } else {
            const email = formData.email.trim();
            let emailError = "";

            // Check for specific invalid patterns with descriptive messages
            if (email.includes('..')) {
                emailError = "Email cannot contain consecutive dots (..)";
            } else if (email.startsWith('.')) {
                emailError = "Email cannot start with a dot (.)";
            } else if (email.includes('.@')) {
                emailError = "Email cannot have a dot (.) immediately before @";
            } else if (email.includes('@.')) {
                emailError = "Email cannot have a dot (.) immediately after @";
            } else if (email.endsWith('.')) {
                emailError = "Email cannot end with a dot (.)";
            } else if (/[!#$%^&*()+=\[\]{};':"\\|,<>\/?]/.test(email.split('@')[0])) {
                emailError = "Email contains invalid special characters";
            } else if (!email.includes('@')) {
                emailError = "Email must contain @ symbol";
            } else if (email.split('@').length > 2) {
                emailError = "Email can only contain one @ symbol";
            } else if (!email.includes('.', email.indexOf('@'))) {
                emailError = "Email domain must contain a dot (.)";
            } else {
                const emailRegex = /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@[a-zA-Z0-9]+([.-][a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
                if (!emailRegex.test(email)) {
                    emailError = "Please enter a valid email (e.g., example@domain.com)";
                }
            }

            if (emailError) {
                newErrors.email = emailError;
            }
        }

        if (!formData.password) {
            newErrors.password = "Password is required";
        } else if (formData.password.length < 6) {
            newErrors.password = "Password must be at least 6 characters";
        } else if (!/(?=.*[A-Z])/.test(formData.password)) {
            newErrors.password =
                "Password must contain at least one uppercase letter";
        } else if (!/(?=.*[0-9])/.test(formData.password)) {
            newErrors.password = "Password must contain at least one number";
        } else if (!/(?=.*[!@#$%^&*])/.test(formData.password)) {
            newErrors.password =
                "Password must contain at least one special character";
        }

        if (!formData.confirmPassword) {
            newErrors.confirmPassword = "Please confirm your password";
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = "Passwords do not match";
        }

        if (!isHome) {
            if (!formData.companyName) {
                newErrors.companyName = "Company name is required";
            }

            const companyPhoneError = validatePhoneNumber(
                formData.companyPhoneCode,
                formData.companyPhoneNumber,
            );
            if (companyPhoneError) {
                newErrors.companyPhoneNumber = companyPhoneError;
            }
            if (!brFile) {
                newErrors.brFile = "Business registration document is required";
            }
        }

        if (!formData.agreeToTerms)
            newErrors.agreeToTerms = "You must accept the terms and conditions";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const sendOtpAndContinue = async () => {
        const res = await sendOTPInSignup(
            formData.phoneNumber,
            formData.phoneCode,
            { email: formData.email },
        );
        setSuccess(
            formData.phoneCode !== "+94"
                ? `Verification code has been sent to ${formData.email}`
                : `OTP code has been sent to ${formData.phoneCode}${formData.phoneNumber}`,
        );
        setShowSuccessPopup(true);

        if (res && res.referenceId) {
            setOtpReferenceId(res.referenceId);
            setFullPhoneNumber(`${formData.phoneCode}${formData.phoneNumber}`);
            setShowOTPVerification(true);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setErrors({});
        setSuccess(null);

        if (!validateForm()) return;

        setLoading(true);

        try {
            const verifyRes = await verifyUserDetails(
                formData.email,
                formData.phoneNumber,
                formData.phoneCode,
                formData.nicNumber,
                formData.docType,
            );

            if (verifyRes.deletedAccount) {
                setLinkedAccount(verifyRes.deletedAccount);
                if (!restoreConfirmed) {
                    // Stop here and ask the user what to do
                    setShowRestorePopup(true);
                    return; // `finally` resets loading
                }
            } else {
                setLinkedAccount(null);
                setRestoreConfirmed(false);
            }

            await sendOtpAndContinue();
        } catch (err: any) {
            setErrorMessage(
                err.message || "Failed to process request. Please try again.",
            );
            setShowErrorPopup(true);
        } finally {
            setLoading(false);
        }
    };

    const handleContinueWithAccount = async () => {
        setShowRestorePopup(false);
        setRestoreConfirmed(true);
        setLoading(true);
        try {
            await sendOtpAndContinue();
        } catch (err: any) {
            setErrorMessage(
                err.message || "Failed to process request. Please try again.",
            );
            setShowErrorPopup(true);
        } finally {
            setLoading(false);
        }
    };

    const handleGoBackAndEditNic = () => {
        setShowRestorePopup(false);
        setLinkedAccount(null);
        setRestoreConfirmed(false);
        setFormData((prev) => ({ ...prev, nicNumber: "" }));
        setErrors((prev) => {
            const next = { ...prev };
            delete next.nicNumber;
            return next;
        });
        setSuccess(null);
    };

    const completeSignup = async (skipSuccessPopup: boolean = false) => {
        setLoading(true);
        try {
            const response = await signup({
                ...formData,
                companyName: isHome ? "" : formData.companyName,
                companyPhoneCode: isHome ? "" : formData.companyPhoneCode,
                companyPhoneNumber: isHome ? "" : formData.companyPhoneNumber,
                buyerType: isHome ? "Retail" : "Wholesale",
                restoreAccount: restoreConfirmed && !!linkedAccount,
                brFile: isHome ? null : brFile,
            });
            if (skipSuccessPopup) {
                router.push("/signin");
            } else {
                setShowSuccessPopup(true);
                setTimeout(() => {
                    router.push("/signin");
                }, 2000);
            }
        } catch (err: any) {
            const errorMessage =
                err.message || "Registration failed. Please try again.";
            setErrorMessage(errorMessage);
            setShowErrorPopup(true);
        } finally {
            setLoading(false);
        }
    };

    const handleOTPVerificationSuccess = async () => {
        setLoading(true);

        try {
            await signup({
                ...formData,
                companyName: isHome ? "" : formData.companyName,
                companyPhoneCode: isHome ? "" : formData.companyPhoneCode,
                companyPhoneNumber: isHome ? "" : formData.companyPhoneNumber,
                buyerType: isHome ? "Retail" : "Wholesale",
                restoreAccount: restoreConfirmed && !!linkedAccount,
                brFile: isHome ? null : brFile,
            });
            setLoading(false);
        } catch (err: any) {
            setLoading(false);
            setShowOTPVerification(false);
            const errorMessage =
                err.message || "Registration failed. Please try again.";
            setErrorMessage(errorMessage);
            setShowErrorPopup(true);
            throw err;
        }
    };

    const handleOTPVerificationFailure = () => {
        setShowOTPVerification(false);
        setErrorMessage("OTP verification failed. Please try again.");
        setShowErrorPopup(true);
    };

    const handleOTPExpired = () => {
        setCurrentReferenceId(""); // Clear the reference ID
    };

    const handleOTPResend = (newReferenceId: string) => {
        setOtpReferenceId(newReferenceId);
    };

    const getInputClass = (fieldName: keyof FormErrors) => {
        return errors[fieldName]
            ? "border-red-500 focus:ring-red-500 focus:border-red-500"
            : "border-gray-300 focus:ring-purple-500 focus:border-purple-500";
    };

    if (showOTPVerification) {
        return (
            <OTPComponent
                phoneNumber={fullPhoneNumber}
                phoneCode={formData.phoneCode}
                email={formData.email}
                referenceId={otpReferenceId}
                mode={formData.phoneCode !== '+94' ? 'email' : 'phone'}
                contactValue={formData.phoneCode !== '+94' ? formData.email : fullPhoneNumber}
                initialTimer={formData.phoneCode !== '+94' ? 240 : 60}
                onVerificationSuccess={handleOTPVerificationSuccess}
                onVerificationFailure={handleOTPVerificationFailure}
                onResendOTP={handleOTPResend}
                onOTPExpired={handleOTPExpired}
            />
        );
    }

    return (
        <div className="flex min-h-screen w-full items-start justify-center overflow-y-auto lg:items-center lg:bg-gray-100 lg:px-2 lg:py-10">
            <div className="flex w-full lg:max-w-7xl">
                <div className="flex min-w-full mx-auto shadow-lg rounded-lg bg-white overflow-auto">
                    <SuccessPopup
                        isVisible={showSuccessPopup}
                        onClose={() => setShowSuccessPopup(false)}
                        title={
                            success
                                ? "OTP Sent Successfully"
                                : "Your account created successfully!"
                        }
                        description={success as any}
                    />

                    <ErrorPopup
                        isVisible={showErrorPopup}
                        onClose={() => setShowErrorPopup(false)}
                        title="Error!"
                        description={errorMessage}
                    />
                    <RestoreAccountPopup
                        isOpen={showRestorePopup && !!linkedAccount}
                        nicNumber={formData.nicNumber}
                        pastOrders={linkedAccount?.pastOrders ?? 0}
                        memberSince={linkedAccount?.memberSince ?? null}
                        deletedOn={linkedAccount?.deletedOn ?? null}
                        onContinue={handleContinueWithAccount}
                        onGoBack={handleGoBackAndEditNic}
                        onClose={() => setShowRestorePopup(false)}
                    />

                    {/* Left side - Form */}
                    <div className="w-full px-4 pb-6 pt-5 sm:px-8 sm:py-8 lg:w-1/2 lg:px-6 lg:py-6 xl:p-8">
                        <div className="mb-3 flex justify-center sm:mb-4">
                            <Image
                                src={glogo}
                                alt="MyFarm Logo"
                                width={150}
                                height={60}
                                className="h-auto w-[120px] object-contain sm:w-[140px] lg:w-[130px] xl:w-[150px]"
                                priority
                            />
                        </div>
                        <h2 className="mb-4 text-center text-lg font-bold text-[#001535] sm:mb-5 sm:text-xl md:text-left lg:mb-4 xl:mb-6">
                            Create Your Account
                        </h2>

                        {errors.general && (
                            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                                {errors.general}
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                                {success}
                            </div>
                        )}

                        {/* Account Type Selection */}
                        <div className="mb-5 flex justify-center space-x-2 sm:mb-6 sm:space-x-3 xl:mb-8">
                            <label className="flex w-1/2 cursor-pointer flex-nowrap items-center justify-center rounded-md border bg-white px-2 py-1.5 font-medium text-[#3F3F3F] hover:text-[#3E206D] sm:px-3 sm:py-2 xl:px-4">
                                <input
                                    type="radio"
                                    name="buyerType"
                                    checked={isHome}
                                    onChange={() => setIsHome(true)}
                                    className="mr-2 h-4 w-4 accent-[#3E206D]"
                                />
                                <span className="whitespace-nowrap text-[11px] sm:text-xs xl:text-base">
                                    I'm Buying for Home
                                </span>
                            </label>

                            <label className="flex w-1/2 cursor-pointer flex-nowrap items-center justify-center rounded-md border bg-white px-2 py-1.5 font-medium text-[#3F3F3F] hover:text-[#3E206D] sm:px-3 sm:py-2 xl:px-4">
                                <input
                                    type="radio"
                                    name="buyerType"
                                    checked={!isHome}
                                    onChange={() => setIsHome(false)}
                                    className="mr-2 h-4 w-4 accent-[#3E206D]"
                                />
                                <span className="whitespace-nowrap text-[11px] sm:text-xs xl:text-base">
                                    I'm Buying for Business
                                </span>
                            </label>
                        </div>

                        <div className="mb-3 flex items-center sm:mb-4">
                            <div className="mr-4 whitespace-nowrap text-sm text-[#3E206D] md:text-xs xl:text-base">
                                Personal Details
                            </div>
                            <div className="flex-grow border-t border-[#E2E2E2]"></div>
                        </div>

                        <div className="px-1 sm:px-2 md:px-0 md:pt-0">
                            <form onSubmit={handleSubmit} className="space-y-3 xl:space-y-4">
                                <div className="flex flex-col md:flex-row md:space-x-4 space-y-2 md:space-y-0">
                                    <div className="flex flex-row w-full md:w-1/2 space-x-2">
                                        <div className="w-20 md:w-42">
                                            <CustomDropdown
                                                options={[
                                                    { value: "Rev", label: "Rev." },
                                                    { value: "Mr", label: "Mr." },
                                                    { value: "Mrs", label: "Mrs." },
                                                    { value: "Ms", label: "Ms." },
                                                ]}
                                                selectedValue={formData.title}
                                                onSelect={(value) =>
                                                    handleChange({
                                                        target: { name: "title", value },
                                                    } as React.ChangeEvent<HTMLSelectElement>)
                                                }
                                                placeholder="Title"
                                                className="cursor-pointer"
                                            />
                                            {errors.title && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {errors.title}
                                                </p>
                                            )}
                                        </div>

                                        <div className="w-3/4 md:w-7/9">
                                            <input
                                                type="text"
                                                name="firstName"
                                                value={formData.firstName}
                                                onChange={handleChange}
                                                onKeyPress={(e) => {
                                                    // Block numbers and special characters while typing
                                                    if (
                                                        !/[A-Za-z\s]/.test(e.key) &&
                                                        e.key !== "Backspace"
                                                    ) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                onPaste={(e) => {
                                                    // Allow paste but filter out invalid characters
                                                    e.preventDefault();
                                                    const pastedText = e.clipboardData.getData("text");
                                                    const filteredText = pastedText
                                                        .replace(/[^A-Za-z\s]/g, "")
                                                        .split(" ")
                                                        .map(
                                                            (word) =>
                                                                word.charAt(0).toUpperCase() +
                                                                word.slice(1).toLowerCase(),
                                                        )
                                                        .join(" ");

                                                    handleChange({
                                                        target: { name: "firstName", value: filteredText },
                                                    } as React.ChangeEvent<HTMLInputElement>);
                                                }}
                                                placeholder="First Name"
                                                className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                    "firstName",
                                                )}`}
                                            />
                                            {errors.firstName && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {errors.firstName}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="w-full md:w-1/2">
                                        <input
                                            type="text"
                                            name="lastName"
                                            value={formData.lastName}
                                            onChange={handleChange}
                                            onKeyPress={(e) => {
                                                // Block numbers and special characters while typing
                                                if (
                                                    !/[A-Za-z\s]/.test(e.key) &&
                                                    e.key !== "Backspace"
                                                ) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            onPaste={(e) => {
                                                // Allow paste but filter out invalid characters
                                                e.preventDefault();
                                                const pastedText = e.clipboardData.getData("text");
                                                const filteredText = pastedText
                                                    .replace(/[^A-Za-z\s]/g, "")
                                                    .split(" ")
                                                    .map(
                                                        (word) =>
                                                            word.charAt(0).toUpperCase() +
                                                            word.slice(1).toLowerCase(),
                                                    )
                                                    .join(" ");

                                                handleChange({
                                                    target: { name: "lastName", value: filteredText },
                                                } as React.ChangeEvent<HTMLInputElement>);
                                            }}
                                            placeholder="Last Name"
                                            className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                "lastName",
                                            )}`}
                                        />
                                        {errors.lastName && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {errors.lastName}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Phone row */}
                                <div className="flex flex-row w-full space-x-3">
                                   <div className="w-32 flex-shrink-0">
                                        <PhoneCodeDropdown
                                            selectedValue={formData.phoneCode}
                                            onSelect={(value) => {
                                                handleChange({
                                                    target: { name: "phoneCode", value },
                                                } as React.ChangeEvent<HTMLSelectElement>);
                                                checkPhoneLive("phoneNumber", value, formData.phoneNumber);
                                            }}
                                            className="cursor-pointer"
                                        />
                                    </div>

                                    <div className="flex-1">
                                        <input
                                            type="text"
                                            name="phoneNumber"
                                            value={formData.phoneNumber}
                                            onChange={handleChange}
                                            onKeyPress={(e) => {
                                                if (!/[\d]/.test(e.key) && e.key !== "Backspace") {
                                                    e.preventDefault();
                                                }
                                            }}
                                            onPaste={(e) => {
                                                e.preventDefault();
                                                const pastedText = e.clipboardData.getData("text");
                                                const filteredText = pastedText.replace(/[^\d]/g, "");
                                                handleChange({
                                                    target: { name: "phoneNumber", value: filteredText },
                                                } as React.ChangeEvent<HTMLInputElement>);
                                            }}
                                            placeholder="Phone number"
                                            className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass("phoneNumber")}`}
                                            maxLength={getMaxPhoneLength(formData.phoneCode)}
                                        />
                                        {errors.phoneNumber && (
                                            <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
                                        )}
                                    </div>
                                </div>

                                {/* NIC / Passport card (its own full-width block) */}
                                <div className="w-full rounded-xl border border-gray-300 p-3 xl:p-4">
                                    <div className="flex bg-gray-100 rounded-lg p-1 mb-3">
                                        <button
                                            type="button"
                                            onClick={() => handleDocTypeChange("NIC")}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-2 rounded-md text-xs xl:text-sm font-medium whitespace-nowrap transition-colors ${formData.docType === "NIC" ? "bg-[#3E206D] text-white" : "text-gray-600"
                                                }`}
                                        >
                                            <IdCard className="w-4 h-4 flex-shrink-0" />
                                            National ID (NIC)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDocTypeChange("PASS")}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-2 rounded-md text-xs xl:text-sm font-medium whitespace-nowrap transition-colors ${formData.docType === "PASS" ? "bg-[#3E206D] text-white" : "text-gray-600"
                                                }`}
                                        >
                                            <BookOpen className="w-4 h-4 flex-shrink-0" />
                                            Passport ID
                                        </button>
                                    </div>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            name="nicNumber"
                                            value={formData.nicNumber}
                                            onChange={handleChange}
                                            onBlur={(e) => checkNicOnBlur(e.target.value)}
                                            placeholder={
                                                formData.docType === "PASS"
                                                    ? "Passport ID"
                                                    : "National Identity Card (NIC) Number"
                                            }
                                            className={`h-10 w-full border rounded-md px-3 py-2 text-sm md:text-base placeholder:text-xs sm:placeholder:text-sm md:placeholder:text-base truncate focus:outline-none focus:ring-1 ${linkedAccount && restoreConfirmed ? "pr-20" : "pr-3"
                                                } ${linkedAccount && restoreConfirmed
                                                    ? "bg-purple-100 border-[#3E206D]"
                                                    : getInputClass("nicNumber")
                                                }`}
                                        />
                                        {linkedAccount && restoreConfirmed && (
                                            <span className="absolute right-3 top-1/2 -translate-y-1/2 bg-black text-white text-xs rounded-full px-2 py-0.5">
                                                Linked
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-2 text-xs text-gray-500">
                                        {formData.docType === "PASS" ? "e.g. N1234567" : "Format: 199012345678 or 901234567V"}
                                    </p>
                                    {errors.nicNumber && (
                                        <p className="mt-1 text-sm text-red-600">{errors.nicNumber}</p>
                                    )}
                                </div>

                                {formData.phoneCode !== "+94" && (
                                    <div className="flex items-center gap-2 bg-[#FEF6ED] border border-[#FFDCB5] rounded-lg px-3 py-2.5">
                                        <div className="w-4 h-4 rounded-full bg-[#EC6821] flex items-center justify-center flex-shrink-0">
                                            <span className="text-white text-[10px] font-bold leading-none">i</span>
                                        </div>
                                        <p className="text-sm text-[#EC6821] leading-snug">
                                            Delivery is limited to Sri Lankan addresses. Overseas customers may place orders for recipients in Sri Lanka.
                                        </p>
                                    </div>
                                )}

                                <div className="w-full">
                                    <input
                                        type="text"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        onKeyPress={(e) => {
                                            if (e.key === " " && formData.email.length === 0) {
                                                e.preventDefault();
                                            }
                                        }}
                                        placeholder="Email"
                                        className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass("email")}`}
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                                    )}
                                </div>


                                <div className="flex flex-col md:flex-row md:space-x-3 space-y-4 md:space-y-0">
                                    <div className="w-full md:w-1/2 relative">
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                value={formData.password}
                                                onChange={handleChange}
                                                placeholder="Password"
                                                className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                    "password",
                                                )}`}
                                            />
                                            <button
                                                type="button"
                                                className="absolute top-1/2 right-3 transform -translate-y-1/2 cursor-pointer"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? (
                                                    <EyeOff size={20} className="text-[#3E206D]" />
                                                ) : (
                                                    <Eye size={20} className="text-[#3E206D]" />
                                                )}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>

                                    <div className="w-full md:w-1/2 relative">
                                        <div className="relative">
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                name="confirmPassword"
                                                value={formData.confirmPassword}
                                                onChange={handleChange}
                                                onPaste={(e) => {
                                                    e.preventDefault();
                                                    return false;
                                                }}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    return false;
                                                }}
                                                onDragOver={(e) => {
                                                    e.preventDefault();
                                                    return false;
                                                }}
                                                placeholder="Confirm Password"
                                                className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                    "confirmPassword",
                                                )}`}
                                            />
                                            <button
                                                type="button"
                                                className="absolute top-1/2 right-3 transform -translate-y-1/2 cursor-pointer"
                                                onClick={() =>
                                                    setShowConfirmPassword(!showConfirmPassword)
                                                }
                                            >
                                                {showConfirmPassword ? (
                                                    <EyeOff size={20} className="text-[#3E206D]" />
                                                ) : (
                                                    <Eye size={20} className="text-[#3E206D]" />
                                                )}
                                            </button>
                                        </div>
                                        {errors.confirmPassword && (
                                            <p className="mt-1 text-sm text-red-600">
                                                {errors.confirmPassword}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {!isPasswordValid && formData.password && (
                                    <div className="text-xs text-gray-600 pl-1 flex flex-row gap-2 md:flex-row items-start md:items-center">
                                        <div className="flex-shrink-0 h-5 w-5 rounded-full bg-gray-500 flex items-center justify-center mb-2 md:mb-0 md:mr-1">
                                            <span className="text-xs text-[#ffffff] font-semibold">
                                                i
                                            </span>
                                        </div>
                                        <div className="text-[#3E206D] text-xs md:text-sm">
                                            Your password must contain a minimum of 6 characters with
                                            1 Uppercase, Numbers & Special Characters.
                                        </div>
                                    </div>
                                )}

                                {!isHome && (
                                    <div className="mt-6 xl:mt-8">
                                        <div className="mb-3 flex items-center xl:mb-4">
                                            <div className="text-[#3E206D] mr-4 whitespace-nowrap">
                                                Company Details
                                            </div>
                                            <div className="flex-grow border-t border-[#E2E2E2]"></div>
                                        </div>

                                        <div className="space-y-3 xl:space-y-4">
                                            <div className="flex flex-col md:flex-row md:space-x-3 space-y-4 md:space-y-0">
                                                <div className="w-full md:w-1/2">
                                                    <input
                                                        type="text"
                                                        name="companyName"
                                                        value={formData.companyName}
                                                        onChange={handleChange}
                                                        onKeyPress={(e) => {
                                                            // Block leading space
                                                            if (
                                                                e.key === " " &&
                                                                formData.companyName.length === 0
                                                            ) {
                                                                e.preventDefault();
                                                            }
                                                        }}
                                                        placeholder="Company Name"
                                                        className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                            "companyName",
                                                        )}`}
                                                    />
                                                    {errors.companyName && (
                                                        <p className="mt-1 text-sm text-red-600">
                                                            {errors.companyName}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex flex-row w-full md:w-1/2 space-x-3">
                                                    <div className="w-42 md:w-26">
                                                        <PhoneCodeDropdown
                                                            selectedValue={formData.companyPhoneCode}
                                                            onSelect={(value) => {
                                                                handleChange({
                                                                    target: { name: "companyPhoneCode", value },
                                                                } as React.ChangeEvent<HTMLSelectElement>);
                                                                checkPhoneLive("companyPhoneNumber", value, formData.companyPhoneNumber);
                                                            }}
                                                            className="cursor-pointer"
                                                        />
                                                    </div>

                                                    <div className="w-3/4 md:w-7/9">
                                                        <input
                                                            type="text"
                                                            name="companyPhoneNumber"
                                                            value={formData.companyPhoneNumber}
                                                            onChange={handleChange}
                                                            onKeyPress={(e) => {
                                                                // Allow only digits
                                                                if (
                                                                    !/[\d]/.test(e.key) &&
                                                                    e.key !== "Backspace"
                                                                ) {
                                                                    e.preventDefault();
                                                                }
                                                            }}
                                                            onPaste={(e) => {
                                                                // Allow paste but filter out non-digits
                                                                e.preventDefault();
                                                                const pastedText =
                                                                    e.clipboardData.getData("text");
                                                                const filteredText = pastedText.replace(
                                                                    /[^\d]/g,
                                                                    "",
                                                                );

                                                                handleChange({
                                                                    target: {
                                                                        name: "companyPhoneNumber",
                                                                        value: filteredText,
                                                                    },
                                                                } as React.ChangeEvent<HTMLInputElement>);
                                                            }}
                                                            placeholder="Company number"
                                                            className={`h-10 w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-1 ${getInputClass(
                                                                "companyPhoneNumber",
                                                            )}`}
                                                            maxLength={getMaxPhoneLength(formData.companyPhoneCode)}
                                                        />
                                                        {errors.companyPhoneNumber && (
                                                            <p className="mt-1 text-sm text-red-600">
                                                                {errors.companyPhoneNumber}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                            </div>
                                            <div className="mt-4 border border-gray-200 bg-gray-50 rounded-xl p-3">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <span className="text-xs font-semibold text-gray-700 uppercase">
                                                        Business Registration (BR)
                                                    </span>
                                                    <span className="text-[10px] border border-purple-300 text-purple-700 bg-white rounded px-1.5 py-0.5">
                                                        Business Only
                                                    </span>
                                                </div>

                                                <input
                                                    ref={brInputRef}
                                                    type="file"
                                                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                                                    className="hidden"
                                                    onChange={(e) => handleBrSelect(e.target.files?.[0])}
                                                />

                                                {!brFile ? (
                                                    <div
                                                        onClick={() => brInputRef.current?.click()}
                                                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                                        onDragLeave={() => setIsDragging(false)}
                                                        onDrop={(e) => {
                                                            e.preventDefault();
                                                            setIsDragging(false);
                                                            handleBrSelect(e.dataTransfer.files?.[0]);
                                                        }}
                                                        className={`flex flex-col items-center justify-center gap-1 border-2 border-dashed rounded-lg py-4 xl:py-6 cursor-pointer bg-white transition-colors ${isDragging ? "border-[#3E206D] bg-purple-50" : "border-gray-300"
                                                            }`}
                                                    >
                                                        <Upload className="w-5 h-5 text-gray-700" />
                                                        <span className="text-sm font-medium text-[#3E206D] underline">
                                                            Click to browse or drag and drop
                                                        </span>
                                                        <span className="text-xs text-gray-400">
                                                            Supported formats: JPG, PNG, or PDF (Max 5MB)
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-3 border border-green-300 bg-white rounded-lg p-3">
                                                        <div className="w-10 h-10 rounded-md bg-red-50 flex items-center justify-center flex-shrink-0">
                                                            {brFile.type === "application/pdf" ? (
                                                                <FileText className="w-5 h-5 text-red-500" />
                                                            ) : (
                                                                <ImageIcon className="w-5 h-5 text-red-500" />
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span className="text-sm font-medium truncate max-w-[180px]">{brFile.name}</span>
                                                                <span className="flex items-center gap-1 text-[11px] text-green-700 bg-green-50 border border-green-200 rounded px-1.5 py-0.5">
                                                                    <CheckCircle2 className="w-3 h-3" /> Uploaded
                                                                </span>
                                                            </div>
                                                            <span className="text-xs text-gray-400">{formatFileSize(brFile.size)}</span>
                                                        </div>
                                                        <button type="button" onClick={handleBrPreview} className="p-1 text-gray-700 hover:text-[#3E206D] cursor-pointer">
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button type="button" onClick={handleBrRemove} className="p-1 text-red-500 hover:text-red-700 cursor-pointer">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                )}

                                                {errors.brFile && <p className="mt-2 text-sm text-red-600">{errors.brFile}</p>}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="mt-6 mb-3 flex flex-col xl:mt-8 xl:mb-4">
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            id="terms"
                                            name="agreeToTerms"
                                            checked={formData.agreeToTerms}
                                            onChange={handleChange}
                                            className={`h-5 w-5 accent-[#0E9F7E] cursor-pointer rounded ${errors.agreeToTerms ? "outline outline-1 outline-red-500" : ""
                                                }`}
                                        />
                                        <label
                                            htmlFor="terms"
                                            className="ml-3 block text-xs text-[#6B7280] tracking-wide sm:text-sm"
                                        >
                                            I agree to the{" "}
                                            <Link
                                                href="/terms-conditions"
                                                className="text-black underline underline-offset-4 decoration-1 font-medium"
                                            >
                                                Terms &amp; Conditions
                                            </Link>
                                            {"  "}&amp;{" "}
                                            <Link
                                                href="/privacy-policy"
                                                className="text-black underline underline-offset-4 decoration-1 font-medium"
                                            >
                                                Privacy Policy
                                            </Link>
                                        </label>
                                    </div>
                                    {errors.agreeToTerms && (
                                        <p className="mt-1 text-sm text-red-600 ml-8">
                                            {errors.agreeToTerms}
                                        </p>
                                    )}
                                </div>

                                {/* <div className="flex items-center mb-8 md:mb-8">
                                    <input
                                        type="checkbox"
                                        id="marketing"
                                        name="agreeToMarketing"
                                        checked={formData.agreeToMarketing}
                                        onChange={handleChange}
                                        className="h-4 w-4 accent-[#318831] cursor-pointer text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                                    />
                                    <label
                                        htmlFor="marketing"
                                        className="ml-2 block text-md text-[#777A7D]"
                                    >
                                        I would prefer receiving promotion E-mails
                                    </label>
                                </div> */}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="mx-auto flex w-3/5 cursor-pointer items-center justify-center rounded-md bg-[#3E206D] py-2 text-sm text-[#FFFFFF] transition duration-200 hover:bg-purple-800 disabled:opacity-50 sm:text-base xl:text-lg"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 size={20} className="mr-2 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        "Register"
                                    )}
                                </button>

                                <p className="mt-3 mb-3 text-center text-sm text-[#6B6B6B] sm:mt-4 md:mt-2 md:text-xs md:mb-0 xl:text-sm">
                                    Already have an account?{" "}
                                    <a
                                        href="../signin"
                                        className="text-[#094EE8] hover:underline"
                                    >
                                        Login here
                                    </a>
                                </p>
                            </form>
                        </div>
                    </div>

                    <div className="hidden lg:block lg:w-1/2 bg-purple-900 relative overflow-hidden">
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Image
                                src={LoginImg}
                                alt="MyFarm Registration"
                                fill
                                className="object-cover object-top"
                                priority
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
