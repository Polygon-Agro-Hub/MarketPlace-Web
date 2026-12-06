"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import SuccessPopup from "@/components/toast-messages/success-message";
import ErrorPopup from "@/components/toast-messages/error-message";
import { updatePasswordByNic } from "@/services/auth-service";

const PASSWORD_RULES_TEXT =
  "Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character.";

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

interface UpdateYouerPasswordProps {
  onBack: () => void;
}

const FEATURES = [
  { id: 1, label: "Keep delivery details handy", Icon: MapPin },
  { id: 2, label: "Find your usuals, a little faster", Icon: ShoppingBag },
  { id: 3, label: "Follow your next delivery", Icon: Truck },
];

const inputClass = `h-[48px] w-full rounded-full border border-[#DDD6FE] bg-[#FAF9FF] px-6 text-[15px] text-[#111827] outline-none transition placeholder:text-[#6B7280] focus:border-[#FF6232] focus:ring-4 focus:ring-[#FF6232]/20 md:h-[52px]`;

const labelClass = `mb-2 block text-[13px] font-semibold text-[#111827]`;

const UpdateYouerPassword: React.FC<UpdateYouerPasswordProps> = ({ onBack }) => {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPasswordError, setCurrentPasswordError] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const canSubmit =
    !!currentPassword && !!newPassword && !!confirmPassword && !submitting;

  useEffect(() => setMounted(true), []);

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setCurrentPasswordError("");
    const nicRegex = /^(\d{9}V|\d{12})$/;
    const passportRegex = /^[A-Z0-9]{1,12}$/;
    const normalizedNic = currentPassword.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!nicRegex.test(normalizedNic) && !passportRegex.test(normalizedNic)) {
      setCurrentPasswordError("Enter a valid NIC or Passport ID");
      return;
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      setError(PASSWORD_RULES_TEXT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and re-entered password do not match.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await updatePasswordByNic({
        nicNumber: normalizedNic,
        password: newPassword,
      });
      setShowSuccessPopup(true);
      setTimeout(() => router.push("/signin"), 1500);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to update password. Please try again.";
      if (message.toLowerCase().includes("not registered")) {
        setCurrentPasswordError(
          "This NIC is not registered. Please check the NIC and try again.",
        );
      }
      setErrorMessage(message);
      setShowErrorPopup(true);
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/60 md:px-6 md:py-4"
      style={{ zIndex: 2147483000 }}
      role="dialog"
      aria-modal="true"
      aria-label="Update your password"
    >
      <div className="relative flex h-full w-full flex-col overflow-y-auto bg-white md:h-auto md:min-h-[480px] md:max-h-[calc(100vh-2rem)] md:max-w-[1040px] md:flex-row md:overflow-hidden md:rounded-[28px] md:shadow-2xl">
        <SuccessPopup
          isVisible={showSuccessPopup}
          onClose={() => setShowSuccessPopup(false)}
          title="Password Updated"
          description="Your password has been changed successfully."
        />
        <ErrorPopup
          isVisible={showErrorPopup}
          onClose={() => setShowErrorPopup(false)}
          title="Error!"
          description={errorMessage}
        />

        {/* ===== Left image panel ===== */}
        <div className="relative order-2 mx-5 mb-6 mt-6 h-[360px] shrink-0 overflow-hidden rounded-[28px] md:order-1 md:m-0 md:h-auto md:w-[46%] md:rounded-none">
          <Image
            src="/images/MobileResponsiveBg.png"
            alt="Fresh vegetables in a wooden crate"
            fill
            sizes="100vw"
            className="object-cover object-center md:hidden"
          />
          <Image
            src="/images/AuthenticationBg.png"
            alt="Fresh vegetables in a wooden crate"
            fill
            sizes="480px"
            className="hidden object-cover md:block"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B0B3A] via-[#2B0B3A]/75 to-transparent to-65%" />

          <div className="absolute inset-x-0 bottom-0 flex flex-col px-6 pb-7 md:px-8 md:pb-9 lg:px-9">
            <h2 className="text-[24px] font-bold leading-[1.15] text-white md:hidden">
              A little ease.
              <br />
              Every day.
            </h2>
            <h2
              className="hidden text-[40px] font-medium leading-[1.1] text-white md:block"
              style={{
                fontFamily:
                  "'Playfair Display', Georgia, 'Times New Roman', serif",
              }}
            >
              A little ease.
              <br />
              Every day.
            </h2>

            <p className="mt-3 max-w-[340px] text-[13px] leading-relaxed text-white/80 md:mt-4 md:text-sm">
              A home for your orders, your delivery details and the next good
              meal.
            </p>

            <ul className="mt-4 flex flex-col gap-3 border-t border-white/20 pt-4 md:mt-6 md:gap-4 md:border-0 md:pt-0">
              {FEATURES.map(({ id, label, Icon }) => (
                <li
                  key={id}
                  className="flex items-center gap-3 text-[13px] text-white md:text-sm"
                >
                  <Icon
                    className="h-4 w-4 shrink-0 text-white/90"
                    strokeWidth={1.75}
                  />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ===== Right form panel ===== */}
        <div className="relative order-1 flex shrink-0 flex-col px-5 pt-5 sm:px-8 md:order-2 md:min-h-0 md:min-w-0 md:flex-1 md:shrink md:overflow-y-auto md:pb-8 md:pt-8 lg:px-10">
          {/* Top bar */}
          <div className="flex items-center justify-between pb-4">
            <button
              type="button"
              onClick={onBack}
              className={`inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#4B5563] transition hover:text-[#111827] focus:outline-none md:text-base`}
            >
              <ArrowLeft size={18} />
              Back to Log in
            </button>
            <Image
              src="/images/POLYGON LOGO26.png"
              alt="Polygon"
              width={120}
              height={53}
              priority
              className="h-[40px] w-auto md:h-[46px]"
            />
          </div>

          <div className="border-t border-[#DDD6FE]" />

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 pb-6 pt-6 md:pb-0">
            <h1
              className={`text-[30px] font-bold leading-tight tracking-tight text-[#111827] md:text-[34px]`}
            >
              Update your password
            </h1>

            <p className="mt-2 text-[14px] text-[#4B5563] md:text-base">
              Choose a strong password to protect your Polygon Account.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="current-password" className={labelClass}>
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="current-password"
                    type={showCurrentPassword ? "text" : "password"}
                    autoComplete="off"
                    value={currentPassword}
                    placeholder="Your NIC Number / Passport ID"
                    maxLength={12}
                    onChange={(e) => {
                      setCurrentPassword(
                        e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                      );
                      setCurrentPasswordError("");
                      setError(null);
                    }}
                    className={`${inputClass} pr-12 ${
                      currentPasswordError ? "border-red-500" : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowCurrentPassword((visible) => !visible)
                    }
                    className="cursor-pointer absolute right-5 top-1/2 -translate-y-1/2 text-[#4B5563]"
                    aria-label={showCurrentPassword ? "Hide ID" : "Show ID"}
                  >
                    {showCurrentPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                {currentPasswordError && (
                  <p className="mt-1 px-2 text-sm text-red-600">
                    {currentPasswordError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="new-password" className={labelClass}>
                  Enter New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    placeholder="Type Here"
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setError(null);
                    }}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((visible) => !visible)}
                    className="cursor-pointer absolute right-5 top-1/2 -translate-y-1/2 text-[#4B5563]"
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showNewPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm-password" className={labelClass}>
                  Re-enter New Password
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    placeholder="Type Here"
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError(null);
                    }}
                    onPaste={(e) => e.preventDefault()}
                    onDrop={(e) => e.preventDefault()}
                    onDragOver={(e) => e.preventDefault()}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="cursor-pointer absolute right-5 top-1/2 -translate-y-1/2 text-[#4B5563]"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Rules / error box */}
            <div
              className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 ${
                error
                  ? "border-[#DC2626]/50 bg-[#FEF2F2]"
                  : "border-[#FF6232]/50 bg-[#FFF5F2]"
              }`}
              role={error ? "alert" : undefined}
            >
              <span
                className={`mt-[7px] h-2 w-2 flex-shrink-0 rounded-full ${
                  error ? "bg-[#DC2626]" : "bg-[#FF6232]"
                }`}
              />
              <p
                className={`text-[13px] leading-relaxed ${
                  error ? "text-[#B91C1C]" : "text-[#111827]"
                }`}
              >
                {error ?? PASSWORD_RULES_TEXT}
              </p>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className={`mt-5 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6232] text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(255,98,50,0.3)] transition-all hover:bg-[#e8561f] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#94A3B8] disabled:shadow-none md:h-[56px] md:text-[17px]`}
            >
              {submitting ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  Update My Password &amp; Go to Log in
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

    </div>,
    document.body,
  );
};

export default UpdateYouerPassword;