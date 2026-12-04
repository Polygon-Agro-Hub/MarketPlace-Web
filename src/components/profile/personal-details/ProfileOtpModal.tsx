'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ArrowRight, Clock, Loader2, RefreshCw, X } from 'lucide-react';
import { verifyOTP, sendOTPInSignup } from '@/services/auth-service';
import type { SendOtpExtras } from '@/components/otp-registration/OTPComponent';

interface ProfileOtpModalProps {
  phoneNumber: string;
  phoneCode: string;
  referenceId: string;
  onVerificationSuccess: () => void | Promise<void>;
  onVerificationFailure: () => void;
  onResendOTP: (newReferenceId: string) => void;
  onOTPExpired?: () => void;
  mode?: 'phone' | 'email';
  contactValue?: string;
  email?: string;
  otpValiditySeconds?: number;
  initialTimer?: number;
  successFailMessage?: string;
  sendOtpExtras?: SendOtpExtras;
}

const OTP_LENGTH = 5;

const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function ProfileOtpModal({
  phoneNumber,
  phoneCode,
  referenceId,
  onVerificationSuccess,
  onVerificationFailure,
  onResendOTP,
  onOTPExpired,
  mode = 'phone',
  contactValue,
  email,
  otpValiditySeconds,
  initialTimer,
  successFailMessage = 'Could not update your profile. Please try again.',
  sendOtpExtras,
}: ProfileOtpModalProps) {
  const isEmail = mode === 'email';
  const validitySeconds = otpValiditySeconds ?? initialTimer ?? (isEmail ? 240 : 60);

  const [mounted, setMounted] = useState(false);
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastSubmittedRef = useRef<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + validitySeconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [serverExpired, setServerExpired] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (mounted) inputsRef.current[0]?.focus();
  }, [mounted]);

  const timeLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const isOtpExpired = serverExpired || timeLeft === 0;

  const onOTPExpiredRef = useRef(onOTPExpired);
  useEffect(() => {
    onOTPExpiredRef.current = onOTPExpired;
  }, [onOTPExpired]);
  useEffect(() => {
    if (isOtpExpired) onOTPExpiredRef.current?.();
  }, [isOtpExpired]);

  const displayContact = contactValue ?? phoneNumber;
  const isOtpComplete = otp.every((digit) => digit !== '');

  const handleChange = (value: string, idx: number) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[idx] = value;
    setOtp(newOtp);
    setErrorMessage(null);
    if (value && idx < OTP_LENGTH - 1) inputsRef.current[idx + 1]?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const newOtp = [...otp];
      if (newOtp[idx] !== '') { newOtp[idx] = ''; setOtp(newOtp); return; }
      if (idx > 0) { newOtp[idx - 1] = ''; setOtp(newOtp); inputsRef.current[idx - 1]?.focus(); }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (digits.length > 0) {
      setOtp(Array(OTP_LENGTH).fill('').map((_, i) => digits[i] ?? ''));
      setErrorMessage(null);
      inputsRef.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
    }
  };

  const handleVerify = async () => {
    if (isVerifying) return;
    const code = otp.join('');
    if (code.length !== OTP_LENGTH) { setErrorMessage('Please enter all 5 digits.'); return; }
    if (isOtpExpired || !referenceId) { setServerExpired(true); return; }

    lastSubmittedRef.current = code;
    setIsVerifying(true);
    try {
      const response = await verifyOTP(code, referenceId);
      const { statusCode } = response;
      if (statusCode === '1000') {
        setIsVerified(true);
        setErrorMessage(null);
        try {
          await onVerificationSuccess();
        } catch {
          setErrorMessage(successFailMessage);
        }
      } else if (statusCode === '1001') {
        setErrorMessage('This OTP is Invalid. Please enter correct OTP.');
      } else if (statusCode === '1002' || statusCode === '1003') {
        setServerExpired(true);
      } else {
        setErrorMessage('Something went wrong. Please try again.');
      }
    } catch (error: any) {
      if (error.message?.toLowerCase().includes('expired')) setServerExpired(true);
      else setErrorMessage('Failed to verify OTP. Try again later.');
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (!isOtpComplete || isVerifying || isVerified || isOtpExpired || errorMessage) return;
    const code = otp.join('');
    if (lastSubmittedRef.current === code) return;
    handleVerify();
  }, [otp, isOtpComplete, isVerifying, isVerified, isOtpExpired]);

  useEffect(() => {
    if (!isOtpComplete) lastSubmittedRef.current = null;
  }, [isOtpComplete]);

  const handleResendOTP = async () => {
    if (isResending) return;
    setIsResending(true);
    try {
      const phone = phoneNumber.substring(phoneCode.length);
      const res = await sendOTPInSignup(phone, phoneCode, { email, ...sendOtpExtras });
      if (res.referenceId) {
        onResendOTP(res.referenceId);

        const serverSeconds = Number((res as any).expiresIn);
        const validity = Number.isFinite(serverSeconds) && serverSeconds > 0 ? serverSeconds : validitySeconds;

        const current = Date.now();
        setNow(current);
        setExpiresAt(current + validity * 1000);
        setServerExpired(false);
        setOtp(Array(OTP_LENGTH).fill(''));
        setErrorMessage(null);
        lastSubmittedRef.current = null;
        inputsRef.current[0]?.focus();
      } else {
        throw new Error(`Failed to resend ${isEmail ? 'email' : 'OTP'}`);
      }
    } catch (error: any) {
      setErrorMessage(error.message || `Failed to resend ${isEmail ? 'email' : 'OTP'}`);
    } finally {
      setIsResending(false);
    }
  };

  if (!mounted) return null;

  const verifyDisabled = isVerifying || isOtpExpired || !isOtpComplete || isVerified;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-[420px] rounded-[24px] bg-white px-5 py-6 shadow-2xl sm:px-8 sm:py-8">
        <button
          type="button"
          onClick={onVerificationFailure}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#4B5563] text-white transition hover:bg-[#374151]"
        >
          <X size={14} strokeWidth={2.5} />
        </button>

        <h2 className="pr-6 text-[18px] font-bold leading-tight text-[#111827] sm:text-[20px]">
          {isEmail ? 'Verify your Email address' : 'Verify your mobile number'}
        </h2>
        <p className="mt-2 text-[12px] text-[#4B5563] sm:text-[13px]">
          We&apos;ve sent a 5-digit verification code {isEmail ? '' : 'via SMS '}to:
        </p>
        <span className="mt-2 inline-block rounded-full bg-[#F3F4F6] px-3 py-1 text-[12px] font-semibold text-[#111827] sm:text-[13px]">
          {displayContact}
        </span>

        <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wide text-[#4B5563]">
          Enter 5-digit code
        </p>
        <div className="flex gap-2 sm:gap-3">
          {otp.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => { inputsRef.current[idx] = el; }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              value={digit}
              placeholder="-"
              disabled={isOtpExpired}
              onChange={(e) => handleChange(e.target.value, idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              onPaste={handlePaste}
              aria-label={`Digit ${idx + 1}`}
              className="h-12 min-w-0 flex-1 rounded-[10px] border-[1.5px] border-[#DDD6FE] bg-white text-center text-[18px] font-semibold text-[#111827] caret-[#FF6232] outline-none transition placeholder:text-[#111827] focus:border-[#FF6232] focus:placeholder:text-transparent disabled:cursor-not-allowed disabled:placeholder:text-[#D1D5DB] sm:h-[52px]"
            />
          ))}
        </div>

        {(isOtpExpired || errorMessage) && (
          <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#FF6232]/60 bg-[#FFF5F2] px-3.5 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 fill-[#DC2626] text-white" />
            <div className="text-[12px]">
              <p className="font-semibold text-[#B91C1C]">{isOtpExpired ? 'Code expired' : 'Verification failed'}</p>
              <p className="mt-0.5 leading-relaxed text-[#DC2626]">
                {isOtpExpired
                  ? 'Your 5-digit confirmation code has expired for security reasons. Please request a new code to continue.'
                  : errorMessage}
              </p>
            </div>
          </div>
        )}

        {isOtpExpired ? (
          <button
            type="button"
            onClick={handleResendOTP}
            disabled={isResending}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-[#FF6232] underline underline-offset-2 disabled:opacity-60 sm:text-[13px]"
          >
            {isResending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Resend Code
          </button>
        ) : (
          <div className="mt-4 flex items-center gap-1.5 text-[12px] text-[#4B5563] sm:text-[13px]">
            <Clock className="h-3.5 w-3.5" />
            <span>Resend code in</span>
            <span className="font-bold text-[#111827]">{formatTime(timeLeft)}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleVerify}
          disabled={verifyDisabled}
          className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6232] text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(255,98,50,0.3)] transition-all hover:bg-[#F0521F] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#94A3B8] disabled:shadow-none sm:h-[52px] sm:text-[15px]"
        >
          {isVerifying ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              Verify &amp; Continue
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </div>,
    document.body,
  );
}
