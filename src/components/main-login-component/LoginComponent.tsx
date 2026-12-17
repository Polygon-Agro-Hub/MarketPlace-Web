"use client";

import React, { useState, useEffect } from "react";
import {
  login,
  WholesaleStatus,
} from "@/services/auth-service";
import WholesalePendingPopup from "@/components/login-components/WholesalePendingPopup";
import WholesaleRejectedPopup from "@/components/login-components/WholesaleRejectedPopup";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { logout, setCredentials } from "@/store/slices/authSlice";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import SuccessPopup from "@/components/toast-messages/success-message";
import ErrorPopup from "@/components/toast-messages/error-message";
import UpdateYouerPassword from "@/components/password-update-firsttime/UpdateYouerPassword";
import PhoneCodeDropdown, {
  countryOptions,
  getMaxPhoneLength,
  validatePhoneNumber,
  validatePhoneNumberLive,
} from "@/components/registration-components/PhoneCodeDropdown";
// OLD: import { Lock, Mail } from "lucide-react";
import { ArrowRight } from "lucide-react";
// OLD (Link no longer used in new design): import Link from "next/link";
// import { Plus_Jakarta_Sans, Roboto } from "next/font/google";
// OLD (images removed): import LoginImg from "../../../public/newbg.png";
// OLD (images removed): import Image from "next/image";
// OLD (logo not used in new design): import glogo from "../../../public/glogo.png";

// const jakarta = Plus_Jakarta_Sans({
//   subsets: ["latin"],
//   weight: ["400", "500", "600", "700", "800"],
// });

// const roboto = Roboto({
//   subsets: ["latin"],
//   weight: ["400", "500", "700"],
// });

interface LoginComponentProps {
  onForgotPassword: () => void;
  onLoginSuccess: () => void;
}

const LoginComponent: React.FC<LoginComponentProps> = ({
  onForgotPassword,
  onLoginSuccess,
}) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phoneCode, setPhoneCode] = useState("+94");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const dispatch = useDispatch();
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [showPasswordUpdate, setShowPasswordUpdate] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [wholesaleStatus, setWholesaleStatus] =
    useState<WholesaleStatus | null>(null);
  // const [userType, setUserType] = useState("Retail");

  // Load saved credentials from localStorage on component mount
  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    const savedPassword = localStorage.getItem("rememberedPassword");
    if (savedEmail && savedPassword) {
      // Saved value is "<dialCode><number>"; split using the longest matching code
      const match = countryOptions
        .map(({ value }) => value)
        .sort((a, b) => b.length - a.length)
        .find((code) => savedEmail.startsWith(code));
      if (match) {
        setPhoneCode(match);
        setEmail(savedEmail.slice(match.length));
      } else {
        setEmail(savedEmail.replace(/\D/g, ""));
      }
      setPassword(savedPassword);
      setRememberMe(true);
    }
  }, []);

  const returnToLogin = () => {
    dispatch(logout());
    setPassword("");
    setPasswordError("");
    setShowPasswordUpdate(false);
  };

  const handlePasswordUpdated = () => {
    localStorage.removeItem("rememberedPassword");
    returnToLogin();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    let valid = true;
    let loginIdentifier = email;

    const phoneError = validatePhoneNumber(phoneCode, email.trim());
    if (phoneError) {
      setEmailError(phoneError);
      valid = false;
    } else {
      setEmailError("");
      loginIdentifier = `${phoneCode}${email.trim()}`;
    }

    if (!password.trim()) {
      setPasswordError("Password is required");
      valid = false;
    } else {
      setPasswordError("");
    }

    if (!valid) return;

    try {
      setIsLoading(true);
      const data = await login({ email: loginIdentifier, password });
      const needsDashPasswordUpdate =
        Number(data.userData?.isDashUser) === 1 &&
        Number(data.userData?.isPswUpdateed) === 0;

      // Store token and credentials.
      // Skipped while a forced password update is pending: the session is persisted,
      // so saving it here would log the user in after a browser refresh without
      // ever updating the password.
      if (data.token && !needsDashPasswordUpdate) {
        dispatch(
          setCredentials({
            token: data.token,
            user: data.userData,
            cart: data.userData.cart,
            tokenExpiration: data.tokenExpiration,
          }),
        );

        // Save credentials to localStorage if "Remember me" is checked
        if (rememberMe) {
          localStorage.setItem("rememberedEmail", `${phoneCode}${email}`);
          localStorage.setItem("rememberedPassword", password);
        } else {
          localStorage.removeItem("rememberedEmail");
          localStorage.removeItem("rememberedPassword");
        }
      }

      if (needsDashPasswordUpdate) {
        setShowPasswordUpdate(true);
      } else if (data.token) {
        setShowSuccessPopup(true);
        if (data.userData.buyerType === "Retail") {
          // For retail users, check if it's their first time
          if (data.userData.firstTimeUser === 0) {
            router.push("/exclude/exclude"); // First-time retail user goes to exclude page
          } else {
            router.push("/"); // Returning retail user goes to home
          }
        } else if (data.userData.buyerType === "Wholesale") {
          // Wholesale users always go to wholesale home (no exclude list needed)
          router.push("/wholesale/home");
        }
        // Close the login modal ourselves: pushing the current page changes nothing
        onLoginSuccess();
      } else {
        setShowSuccessPopup(true);
      }
    } catch (err: any) {
      // Wholesale account is pending approval or was rejected:
      // show the matching popup instead of the generic error popup.
      if (err.wholesaleStatus) {
        setWholesaleStatus(err.wholesaleStatus as WholesaleStatus);
        setEmailError("");
        setPasswordError("");
        return; // `finally` still runs and resets isLoading
      }

      setShowErrorPopup(true);

      const message = err.message;

      if (message === "Wrong password." || message === "Incorrect password.") {
        // Password is wrong - highlight password field
        setPasswordError("Incorrect password. Please try again!");
        setEmailError(""); // Clear email error
      } else if (
        message === "User not found." ||
        message === "User not found or invalid account type." ||
        message === "Invalid buyer type."
      ) {
        // User not found - highlight email/phone field
        setEmailError("User not found. Please check your mobile number!");
        setPasswordError(""); // Clear password error
      } else if (message === "Invalid email or phone number format.") {
        // Invalid format - highlight email/phone field
        setEmailError("Invalid mobile number format!");
        setPasswordError(""); // Clear password error
      } else if (
        message ===
        "Account found but no password is set. Please contact support to set up your password."
      ) {
        // No password set - highlight email/phone field (account issue)
        setEmailError(
          "Account found but no password is set. Please contact support!",
        );
        setPasswordError(""); // Clear password error
      } else if (
        message === "This account is not authorized for marketplace access."
      ) {
        // Not authorized - highlight email/phone field
        setEmailError("This account is not authorized for marketplace access!");
        setPasswordError(""); // Clear password error
      } else {
        setEmailError("");
        setPasswordError("");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ===========================================================================
  // OLD DESIGN (commented out) - line comments used because the old JSX
  // contains {/* */} comments, which would break a /* */ block comment.
  // ===========================================================================
  // return (
  //   <div className="flex lg:bg-gray-100 justify-center items-center w-full min-h-screen lg:py-10 lg:px-2">
  //     <div className="flex w-full lg:max-w-7xl">
  //       <div className="flex min-w-full mx-auto lg:shadow-lg rounded-lg bg-white overflow-auto lg:min-h-[800px]">
  //         <SuccessPopup
  //           isVisible={showSuccessPopup}
  //           onClose={() => setShowSuccessPopup(false)}
  //           title="Signed in!"
  //           description="Let's find something amazing today"
  //         />
  //         <ErrorPopup
  //           isVisible={showErrorPopup}
  //           onClose={() => setShowErrorPopup(false)}
  //           title="Oops!"
  //           description={
  //             passwordError
  //               ? "Incorrect password. Please try again!"
  //               : emailError
  //                 ? "Incorrect email/phone number, Please Try again"
  //                 : "User not found. Please check your credentials!"
  //           }
  //         />
  //
  //         <WholesalePendingPopup
  //           isOpen={wholesaleStatus?.type === "pending"}
  //           info={wholesaleStatus?.info ?? null}
  //           onClose={() => setWholesaleStatus(null)}
  //         />
  //
  //         <WholesaleRejectedPopup
  //           isOpen={wholesaleStatus?.type === "rejected"}
  //           info={wholesaleStatus?.info ?? null}
  //           email={email}
  //           password={password}
  //           onResubmitted={(info) => setWholesaleStatus({ type: "pending", info })}
  //           onClose={() => setWholesaleStatus(null)}
  //         />
  //
  //         {/* Left Panel (Login Form) */}
  //         <div className="w-full lg:w-1/2 px-6 pt-8 sm:px-10 sm:p-8">
  //           <div className="flex justify-center mb-4">
  //             <Image
  //               src={glogo}
  //               alt="MyFarm Logo"
  //               width={150}
  //               height={60}
  //               className="object-contain"
  //               priority
  //             />
  //           </div>
  //           <h2 className="text-xl font-bold text-center md:text-left text-[#001535] mb-6">
  //             Log in to your Account
  //           </h2>
  //           {/* Buyer Type Toggle - Updated for better mobile responsiveness */}
  //           <div className="flex mb-6 space-x-2">
  //             <button
  //               onClick={() => setUserType("Retail")}
  //               className={`flex-1 px-2 sm:px-4 py-2 border rounded-md flex items-center justify-start space-x-1 sm:space-x-2 text-xs sm:text-sm cursor-pointer ${userType === "Retail"
  //                 ? "bg-purple-100 text-purple-800 border-purple-500"
  //                 : "bg-white text-gray-800 border-gray-300"
  //                 }`}
  //             >
  //               <span
  //                 className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${userType === "Retail"
  //                   ? "border-purple-800"
  //                   : "border-gray-400"
  //                   }`}
  //               >
  //                 {userType === "Retail" && (
  //                   <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-purple-800 rounded-full" />
  //                 )}
  //               </span>
  //               <span className="text-left leading-tight">
  //                 I'm Buying for Home
  //               </span>
  //             </button>
  //
  //             <button
  //               onClick={() => setUserType("Wholesale")}
  //               className={`flex-1 px-2 sm:px-4 py-2 border rounded-md flex items-center justify-start space-x-1 sm:space-x-2 text-xs sm:text-sm cursor-pointer ${userType === "Wholesale"
  //                 ? "bg-purple-100 text-purple-800 border-purple-500"
  //                 : "bg-white text-gray-800 border-gray-300"
  //                 }`}
  //             >
  //               <span
  //                 className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${userType === "Wholesale"
  //                   ? "border-purple-800"
  //                   : "border-gray-400"
  //                   }`}
  //               >
  //                 {userType === "Wholesale" && (
  //                   <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-purple-800 rounded-full" />
  //                 )}
  //               </span>
  //               <span className="text-left leading-tight">
  //                 I'm Buying for Business
  //               </span>
  //             </button>
  //           </div>
  //
  //           {userType === "Retail" && (
  //             <div className="flex items-center mb-6">
  //               <div className="flex-grow h-px bg-gray-300" />
  //               <span className="mx-2 text-sm text-gray-400">
  //                 continue with email
  //               </span>
  //               <div className="flex-grow h-px bg-gray-300" />
  //             </div>
  //           )}
  //
  //           {/* Email Login Form */}
  //           <form onSubmit={handleLogin} className="space-y-4">
  //             <div className="relative">
  //               <input
  //                 type="text"
  //                 name="email"
  //                 placeholder="Email / Mobile Number"
  //                 className={`w-full px-10 py-2 border rounded-md text-xs sm:text-base ${emailError ? "border-red-500" : "border-gray-300"
  //                   }`}
  //                 value={email}
  //                 onChange={(e) => {
  //                   // Automatically trim leading spaces
  //                   const trimmedValue = e.target.value.replace(/^\s+/, "");
  //                   setEmail(trimmedValue);
  //                   setEmailError("");
  //                 }}
  //               />
  //               <span className="absolute left-3 top-2.5 text-gray-400">
  //                 <Mail className="w-5 h-5" />
  //               </span>
  //               {emailError && (
  //                 <p className="text-sm text-red-600 mt-1">{emailError}</p>
  //               )}
  //             </div>
  //             <div className="relative">
  //               <input
  //                 type={showPassword ? "text" : "password"}
  //                 name="password"
  //                 placeholder="Password"
  //                 className={`w-full px-10 py-2 border rounded-md text-xs sm:text-base ${passwordError ? "border-red-500" : "border-gray-300"
  //                   }`}
  //                 value={password}
  //                 onChange={(e) => {
  //                   // Automatically trim leading spaces
  //                   const trimmedValue = e.target.value.replace(/^\s+/, "");
  //                   setPassword(trimmedValue);
  //                   setPasswordError("");
  //                 }}
  //               />
  //               <span className="absolute left-3 top-2.5 text-gray-400">
  //                 <Lock className="w-5 h-5" />
  //               </span>
  //               <button
  //                 type="button"
  //                 onClick={() => setShowPassword((prev) => !prev)}
  //                 className="absolute right-3 top-2.5 text-gray-400"
  //               >
  //                 <FontAwesomeIcon
  //                   icon={showPassword ? faEyeSlash : faEye}
  //                   className="w-5 h-5 cursor-pointer"
  //                 />
  //               </button>
  //               {passwordError && (
  //                 <p className="text-sm text-red-600 mt-1">{passwordError}</p>
  //               )}
  //             </div>
  //
  //             <div className="flex items-center justify-between text-sm">
  //               <label className="flex items-center space-x-2">
  //                 <input
  //                   type="checkbox"
  //                   className="accent-[#229e11] cursor-pointer"
  //                   checked={rememberMe}
  //                   onChange={(e) => setRememberMe(e.target.checked)}
  //                 />
  //                 <span>Remember me</span>
  //               </label>
  //               <Link
  //                 href="/forget-password"
  //                 className="text-[#094EE8] hover:underline"
  //               >
  //                 Forgot Password?
  //               </Link>
  //             </div>
  //
  //             <button
  //               type="submit"
  //               className="w-full bg-[#3E206D] text-white py-2 rounded-md mt-4 cursor-pointer"
  //               disabled={isLoading}
  //             >
  //               {isLoading ? (
  //                 <span className="flex items-center justify-center">
  //                   <svg
  //                     className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
  //                     xmlns="http://www.w3.org/2000/svg"
  //                     fill="none"
  //                     viewBox="0 0 24 24"
  //                   >
  //                     <circle
  //                       className="opacity-25"
  //                       cx="12"
  //                       cy="12"
  //                       r="10"
  //                       stroke="currentColor"
  //                       strokeWidth="4"
  //                     ></circle>
  //                     <path
  //                       className="opacity-75"
  //                       fill="currentColor"
  //                       d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
  //                     ></path>
  //                   </svg>
  //                   Logging in...
  //                 </span>
  //               ) : (
  //                 "Log in"
  //               )}
  //             </button>
  //           </form>
  //
  //           <p className="mt-4 text-sm text-center">
  //             Don't have an account?{" "}
  //             <a href="../signup" className="text-[#094EE8] hover:underline">
  //               Create an account
  //             </a>
  //           </p>
  //         </div>
  //
  //         {/* Right Panel (Image) - Hidden on small screens */}
  //         <div className="hidden lg:block lg:w-1/2 bg-purple-900 relative overflow-hidden">
  //           <Image
  //             src={LoginImg}
  //             alt="MyFarm Registration"
  //             fill
  //             className="object-cover object-top"
  //             priority
  //           />
  //         </div>
  //       </div>
  //     </div>
  //   </div>
  // );

  // ===========================================================================
  // NEW DESIGN - LoginComponent (reusable) (headings + form, no images)
  // ===========================================================================
  return (
    <>
      <SuccessPopup
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Signed in!"
        description="Let's find something amazing today"
      />
      <ErrorPopup
        isVisible={showErrorPopup}
        onClose={() => setShowErrorPopup(false)}
        title="Oops!"
        description={
          passwordError
            ? "Incorrect password. Please try again!"
            : emailError
              ? "Incorrect mobile number, Please Try again"
              : "User not found. Please check your credentials!"
        }
      />

      <WholesalePendingPopup
        isOpen={wholesaleStatus?.type === "pending"}
        info={wholesaleStatus?.info ?? null}
        onClose={() => setWholesaleStatus(null)}
      />

      <WholesaleRejectedPopup
        isOpen={wholesaleStatus?.type === "rejected"}
        info={wholesaleStatus?.info ?? null}
        email={email}
        password={password}
        onResubmitted={(info) => setWholesaleStatus({ type: "pending", info })}
        onClose={() => setWholesaleStatus(null)}
      />

      {showPasswordUpdate && (
        <UpdateYouerPassword
          onBack={returnToLogin}
          onUpdated={handlePasswordUpdated}
        />
      )}

      <div className="w-full">
        <h2
          className={`text-[24px] font-[700] text-[#161C26] leading-tight`}
        >
          Good to have you here.
        </h2>
        <p
          className={`text-[13px] text-[#475469] mt-1 mb-8`}
        >
          Log in to follow your orders and make checkout easier.
        </p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-5">
        {/* Mobile / Email */}
        <div>
          <label
            className={` block text-base font-semibold text-[#0B1220] mb-2`}
          >
            Mobile Number
          </label>
          <div className="flex items-start gap-2 md:gap-3">
            <div className="w-[84px] flex-shrink-0 md:w-[100px]">
              <PhoneCodeDropdown
                selectedValue={phoneCode}
                showSelectedFlag={false}
                onSelect={(value) => {
                  setPhoneCode(value);
                  const trimmed = email.slice(0, getMaxPhoneLength(value));
                  setEmail(trimmed);
                  setEmailError(validatePhoneNumberLive(value, trimmed) ?? "");
                }}
                className="!h-12 cursor-pointer !rounded-full !border-[#E3DDF7] !bg-[#F7F5FF] !px-3 !text-[#111827] !gap-1 [&>div]:justify-center [&_span]:!mr-0 [&_span]:!text-sm"
              />
            </div>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                inputMode="numeric"
                name="email"
                placeholder="Mobile Number (e.g. 7XXXXXXXX)"
                maxLength={getMaxPhoneLength(phoneCode)}
                className={`w-full h-12 px-5 rounded-full border bg-[#F7F5FF] text-sm placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A3A] ${
                  emailError ? "border-red-500" : "border-[#E3DDF7]"
                }`}
                value={email}
                onChange={(e) => {
                  // Digits only
                  const digits = e.target.value.replace(/\D/g, "");
                  setEmail(digits);
                  setEmailError(validatePhoneNumberLive(phoneCode, digits) ?? "");
                }}
              />
              {emailError && (
                <p className="text-sm text-red-600 mt-1 px-2">{emailError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Password */}
        <div>
          <label
            className={` block text-base font-semibold text-[#0B1220] mb-2`}
          >
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Your Password"
              className={`w-full h-12 pl-5 pr-12 rounded-full border bg-[#F7F5FF] text-sm placeholder:text-gray-500 focus:outline-none focus:border-[#FF6A3A] ${
                passwordError ? "border-red-500" : "border-[#E3DDF7]"
              }`}
              value={password}
              onChange={(e) => {
                // Automatically trim leading spaces
                const trimmedValue = e.target.value.replace(/^\s+/, "");
                setPassword(trimmedValue);
                setPasswordError("");
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-[#0B1220]"
            >
              <FontAwesomeIcon
                icon={showPassword ? faEyeSlash : faEye}
                className="w-4 h-4 cursor-pointer"
              />
            </button>
          </div>
          {passwordError && (
            <p className="text-sm text-red-600 mt-1 px-2">{passwordError}</p>
          )}
        </div>

        {/* Remember me / Forgot password */}
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              className="accent-[#FF6A3A] cursor-pointer"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span className={` font-medium text-[#0B1220]`}>
              Remember me
            </span>
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            className="font-medium text-[#0B4DFF] hover:underline cursor-pointer"
          >
            Forgot password?
          </button>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className={` w-full h-12 rounded-full bg-[#FF6A3A] hover:bg-[#f45c2a] text-white text-lg font-medium flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70`}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Logging in...
            </span>
          ) : (
            <>
              Log in <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </>
  );
};

export default LoginComponent;
