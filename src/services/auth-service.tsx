import axios from "@/lib/axios";

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  userData: any;
  token?: string;
  firstName?: string;
  user?: any;
  message?: string;
  cart: any;
  tokenExpiration: any;
}

interface SignupPayload {
  title?: string;
  firstName: string;
  lastName: string;
  phoneCode: string;
  phoneNumber: string;
  nicNumber: string;
  email: string;
  password: string;
  confirmPassword: string;
  buyerType: "Retail" | "Wholesale";
  agreeToTerms: boolean;
  agreeToMarketing: boolean;
  companyName?: string;
  companyPhoneCode?: string;
  companyPhoneNumber?: string;
  city?: string;
  cityId?: number | null;
  restoreAccount?: boolean;
  docType: "NIC" | "PASS";
  brFile?: File | null;
}

interface SignupResponse {
  userData?: any;
  token?: string;
  user?: any;
  message?: string;
}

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
}

interface ApiComplaint {
  complainId: number;
  complaiCategoryId: number;
  categoryName: string;
  createdAt: string | number | Date;
  status: string;
  complain: string;
  images: string[];
  reply?: string;
  replyDate?: string | null;
  customerName?: string;
  replyTime?: string | null;
}

interface Profile {
  companyName: string;
  buyerType?: string;
  title: string;
  firstName: string;
  lastName: string;
  email: string;

  phoneCode: string;
  phoneNumber: string;
  phoneCode2: string;
  phoneNumber2: string;
  image?: string;
  profileImageURL?: string;
}

interface Profile {
  companyName: string;
  buyerType?: string;
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCode: string;
  phoneNumber: string;
  phoneCode2: string;
  phoneNumber2: string;
  companyPhoneCode: string;
  companyPhone: string;
  image?: string;
  profileImageURL?: string;
}

interface Profile {
  companyName: string;
  buyerType?: string;
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCode: string;
  phoneNumber: string;
  phoneCode2: string;
  phoneNumber2: string;
  companyPhoneCode: string;
  companyPhone: string;
  image?: string;
  profileImageURL?: string;
  nic?: string;          // add
  docType?: string;      // add
  isAvalabaleChange?: boolean;
}

interface ApiProfile {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCode: string;
  phoneNumber: string;
  phoneCode2: string;
  phoneNumber2: string;
  companyPhoneCode: string;
  companyPhone: string;
  image?: string;
  profileImageURL?: string;
  companyName?: string;
  buyerType?: string | "";
  nic?: string | null;
  docType?: "NIC" | "PASS" | string | null;
  isAvalabaleChange: boolean;
}


export interface CityOption {
  id: number;
  city: string;
  district?: string;
  province?: string;
  isAvailable: boolean;
}

export interface BillingAddress {
  id?: number;
  saveAs?: string;
  houseNo?: string;
  buildingNo?: string;
  buildingName?: string;
  unitNo?: string;
  floorNo?: string | null;
  streetName?: string;
  city?: string;
  title?: string;
  firstName?: string;
  lastName?: string;
  phoneCode?: string;
  phoneNumber?: string;
  phoneCode2?: string;
  phoneNumber2?: string;
  geoLatitude?: number;
  geoLongitude?: number;
}

export interface BillingDetails {
  id?: number;
  billingName: string | undefined;
  billingTitle: string;
  title: string;
  firstName: string;
  lastName: string;
  phoneCode: string;
  phoneNumber: string;
  buildingType: string;
  address: BillingAddress;
  phoneCode2?: string | null;
  phoneNumber2?: string | null;
  geoLatitude?: number;
  geoLongitude?: number;
}

export interface AddressDetail {
  id?: number;
  saveAs?: string;
  houseNo?: string;
  buildingNo?: string;
  buildingName?: string;
  unitNo?: string;
  floorNo?: string | number | null;
  streetName?: string;
  city?: string;
}

export interface UserAddressEntry {
  id: number;
  buildingType: string; // "House" | "Apartment"
  billingTitle: string;
  billingName: string;
  phoneCode: string;
  phoneNumber: string;
  phoneCode2?: string | null;
  phoneNumber2?: string | null;
  geoLatitude?: number;
  geoLongitude?: number;
  address: AddressDetail;
}

export interface BillingUserData {
  id: number;
  title?: string;
  firstName?: string;
  lastName?: string;
  addresses: UserAddressEntry[];
  isDelivered?: boolean;
  nearesCity?: string;
}

interface FetchComplaintsPayload {
  userId: number;
  token: string;
}

interface FetchProfilePayload {
  token: string;
}

interface UpdateProfilePayload {
  token: string;
  data: {
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneCode: string;
    phoneNumber: string;
    phoneCode2?: string;
    phoneNumber2?: string;
    companyName?: string;
    companyPhoneCode?: string;
    companyPhone?: string;
    nic?: string;
    nearesCity?: string;
  };
  profilePic: File | null;
}

interface UpdatePasswordPayload {
  token: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface FetchBillingDetailsPayload {
  token: string;
}

interface SaveBillingDetailsPayload {
  token: string;
  data: BillingDetails;
}

interface ApiResponse<T = any> {
  status: boolean;
  data: T;
  message?: string;
  isAvalabaleChange: boolean;
}

interface ComplaintPayload {
  userId: number;
  token: string;
  complaintCategoryId: number;
  complaint: string;
  images: File[];
  imagesToDelete?: number[];
  complaintId?: number;
}

interface ComplaintResponse {
  status: boolean;
  message: string;
  complaintId?: number;
}

export interface Category {
  id: number;
  categoryEnglish: string;
}

export interface CityResult {
  id: number;
  city: string;
  district: string;
  province: string;
  isAvailable: boolean;
}

export interface DeletedAccountInfo {
  pastOrders: number;
  memberSince: string | null;
  deletedOn: string | null;
}

export interface VerifyUserDetailsResponse {
  status: boolean;
  message: string;
  deletedAccount: DeletedAccountInfo | null;
}

const emailOtpReferenceIds = new Set<string>();

export const login = async (payload: LoginPayload): Promise<LoginResponse> => {
  try {
    const response = await axios.post("/auth/login", payload, {
      headers: { "Content-Type": "application/json" },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(response.data?.message || "Login failed");
    }
  } catch (error: any) {
    console.log("LOGIN ERROR:", error, error?.response?.data); // temporary debug

    if (error.response) {
      const d = error.response.data;

      if (d?.code === "WHOLESALE_PENDING" || d?.code === "WHOLESALE_REJECTED") {
        const e: any = new Error(d.message);
        e.wholesaleStatus = {
          type: d.code === "WHOLESALE_REJECTED" ? "rejected" : "pending",
          info: d.data,
        } as WholesaleStatus;
        throw e;
      }

      throw new Error(
        d?.message ||
        d?.error ||
        `Login failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(error.message || "An error occurred during login");
    }
  }
};

export const signup = async (
  payload: SignupPayload,
): Promise<SignupResponse> => {
  try {
    if (payload.password !== payload.confirmPassword) {
      throw new Error("Passwords do not match");
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{6,}$/;
    if (!passwordRegex.test(payload.password)) {
      throw new Error(
        "Password must contain at least 6 characters with 1 uppercase letter, 1 number, and 1 special character",
      );
    }

    if (!payload.agreeToTerms) {
      throw new Error("You must agree to the Terms & Conditions");
    }

    const { brFile, ...rest } = payload;
    const fd = new FormData();
    Object.entries(rest).forEach(([key, value]) => {
      if (value === null || value === undefined) return;
      fd.append(key, String(value));
    });
    if (brFile && payload.buyerType === "Wholesale") {
      fd.append("brImage", brFile);
    }

    const response = await axios.post("/auth/signup", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    });

    const resData = response.data;

    if (resData.status === true) {
      return resData;
    } else {
      throw new Error(resData.message || "Registration failed on server.");
    }
  } catch (error: any) {
    if (error.response) {
      const resData = error.response.data;
      throw new Error(
        resData?.message ||
        resData?.error ||
        `Registration failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred during registration.",
      );
    }
  }
};

export interface WholesaleStatusInfo {
  reference: string;
  reviewStatus: "To Review" | "Reject";
  submittedAt: string | null;
  reviewedAt: string | null;
  fileName: string | null;
}

export interface WholesaleStatus {
  type: "pending" | "rejected";
  info: WholesaleStatusInfo;
}

export const resubmitWholesaleBr = async (
  email: string,
  password: string,
  file: File,
): Promise<WholesaleStatusInfo> => {
  try {
    const fd = new FormData();
    fd.append("email", email);
    fd.append("password", password);
    fd.append("brImage", file);

    const response = await axios.post("/auth/resubmit-br", fd, {
      headers: { "Content-Type": undefined },
      timeout: 60000,
    });

    if (response.data?.status) return response.data.data;
    throw new Error(response.data?.message || "Failed to resubmit documents");
  } catch (error: any) {
    if (error.response) {
      throw new Error(error.response.data?.message || "Failed to resubmit documents");
    }
    throw new Error(error.message || "Failed to resubmit documents");
  }
};

export const verifyUserDetails = async (
  email: string,
  phoneNumber: string,
  phoneCode: string,
  nicNumber: string,
  docType: "NIC" | "PASS" = "NIC",
): Promise<VerifyUserDetailsResponse> => {
  try {
    const response = await axios.post(
      "/auth/verify-user-details",
      { email, phoneNumber, phoneCode, nicNumber, docType },
      { headers: { "Content-Type": "application/json" } },
    );

    const resData = response.data;

    if (resData.status === true) {
      return {
        status: true,
        message: resData.message,
        deletedAccount: resData.deletedAccount ?? null,
      };
    } else {
      throw new Error(resData.message || "User verification failed on server.");
    }
  } catch (error: any) {
    if (error.response) {
      const resData = error.response.data;
      throw new Error(
        resData?.message ||
        resData?.error ||
        `Verification failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred during verification.",
      );
    }
  }
};

export const sendResetEmail = async (
  email: string,
): Promise<{ message: string }> => {
  try {
    const response = await axios.post("/auth/forgot-password",  { email }, { timeout: 30000 });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.error ||
        error.response.data?.message ||
        `Failed to send reset email (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to send reset email");
  }
};

export const validateResetToken = async (
  token: string,
): Promise<{
  success: boolean;
  message: string;
  email?: string;
}> => {
  try {
    const response = await axios.get(`/auth/validate-reset-token/${token}`);
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Token validation failed (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to validate token");
  }
};

export const resetPassword = async (
  token: string,
  newPassword: string,
): Promise<{ success: boolean; message: string }> => {
  try {
    const response = await axios.put("/auth/reset-password", {
      token,
      newPassword,
    });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Password reset failed (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to reset password");
  }
};

type OTPServiceResponse = {
  referenceId?: string;
  error?: string;
};

async function postJson(path: string, body: unknown): Promise<any> {
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string;
    error?: string;
    referenceId?: string;
  };

  if (!response.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${response.status})`);
  }

  return data;
}

export const sendOTP = async (
  phoneNumber: string,
  countryCode: string,
  options?: {
    checkPhoneExists?: boolean;
    message?: string;
    source?: string;
  },
): Promise<OTPServiceResponse> => {
  try {
    const formattedPhone = phoneNumber.replace(/\s+/g, "");
    const fullPhoneNumber = `${countryCode}${formattedPhone}`;
    const {
      checkPhoneExists = true,
      message = `Your OTP for verification is: {{code}}`,
      source = "Polygon",
    } = options || {};

    // Step 1: Optionally check if phone number exists
    if (checkPhoneExists) {
      try {
        const checkResponse = await axios.post("/auth/check-phone", {
          phoneNumber: formattedPhone,
        });

        if (!checkResponse.data.exists) {
          return { error: "PHONE_NOT_FOUND" };
        }
      } catch (error) {
        console.error("Error checking phone:", error);
        throw new Error(
          "No account found with this number. Please check the number and try again",
        );
      }
    }

    // Step 2: Send OTP
    const apiUrl = "/api/shoutout/send";
    const body = {
      source,
      transport: "sms",
      content: {
        sms: message,
      },
      destination: fullPhoneNumber,
    };

    const response = await postJson(apiUrl, body);

    if (response.referenceId) {
      return { referenceId: response.referenceId };
    }

    throw new Error("Failed to send OTP: No reference ID received");
  } catch (error: any) {
    console.error("Error sending OTP:", error);
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Failed to send OTP (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to send OTP");
  }
};

type SendOtpOptions = {
  message?: string;
  source?: string;
  email?: string;
  isUpdate?: boolean;      // true = profile update flow, false/undefined = registration
  isEmailChange?: boolean; // true = `email` is a NEW address the OTP must go to
  // Current account values, shown as the "Existing ..." line in update emails
  existingEmail?: string;
  existingPhoneCode?: string;
  existingPhoneNumber?: string;
};

/**
 * Sends the OTP by email (backend: /auth/send-otp-email), whatever the country code.
 * Used for foreign numbers, and for email-address changes in the profile.
 */
export const sendOTPByEmail = async (
  phoneNumber: string,
  countryCode: string,
  options?: SendOtpOptions,
): Promise<OTPServiceResponse> => {
  const emailTarget = options?.email;

  if (!emailTarget) {
    console.error("❌ No email provided for email OTP");
    throw new Error(
      "Email address is required to send OTP for international numbers.",
    );
  }

  try {
    const response = await axios.post("/auth/send-otp-email", {
      email: emailTarget,
      phoneNumber: phoneNumber.replace(/\s+/g, ""),
      phoneCode: countryCode,
      isUpdate: options?.isUpdate ?? false,
      isEmailChange: options?.isEmailChange ?? false,
      existingEmail: options?.existingEmail,
      existingPhoneCode: options?.existingPhoneCode,
      existingPhoneNumber: options?.existingPhoneNumber,
    });

    const resData = response.data;

    if (resData.status && resData.referenceId) {
      emailOtpReferenceIds.add(resData.referenceId);
      return { referenceId: resData.referenceId };
    }

    throw new Error(resData.message || "Failed to send OTP email.");
  } catch (error: any) {
    console.error("❌ Email OTP error:", error);
    console.error("❌ Error response:", error.response?.data);
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Failed to send OTP email (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to send OTP email");
  }
};

export const sendOTPInSignup = async (
  phoneNumber: string,
  countryCode: string,
  options?: SendOtpOptions,
): Promise<OTPServiceResponse> => {
  // ── Foreign numbers: OTP goes to email ──────────────────────────────────
  if (countryCode !== "+94") {
    return sendOTPByEmail(phoneNumber, countryCode, options);
  }

  // ── +94 numbers: OTP goes via SMS (flags don't apply here) ──────────────
  try {
    const formattedPhone = phoneNumber.replace(/\s+/g, "");
    const fullPhoneNumber = `${countryCode}${formattedPhone}`;

    const {
      message = `Your OTP for verification is: {{code}}`,
      source = "Polygon",
    } = options || {};

    const apiUrl = "/api/shoutout/send";
    const body = {
      source,
      transport: "sms",
      content: { sms: message },
      destination: fullPhoneNumber,
    };

    const response = await postJson(apiUrl, body);

    if (response.referenceId) {
      return { referenceId: response.referenceId };
    }
    throw new Error("Failed to send OTP: No reference ID received");
  } catch (error: any) {
    console.error("❌ ShoutOut SMS error:", error);
    console.error("❌ ShoutOut error response:", error.response?.data);
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Failed to send OTP (${error.response.status})`,
      );
    }
    throw new Error(error.message || "Failed to send SMS OTP");
  }
};

export const verifyOTP = async (code: string, referenceId: string) => {

  if (emailOtpReferenceIds.has(referenceId)) {
    try {
      const response = await axios.post("/auth/verify-otp-email", {
        code,
        referenceId,
      });
      emailOtpReferenceIds.delete(referenceId);
      return response.data;
    } catch (error: any) {
      console.error("❌ Email OTP verification error:", error);
      throw error;
    }
  }

  try {
    const emailResponse = await axios.post("/auth/verify-otp-email", {
      code,
      referenceId,
    });
    if (
      emailResponse.data.statusCode === "1000" ||
      emailResponse.data.statusCode === "1002" ||
      emailResponse.data.message !== "Invalid OTP."
    ) {
      return emailResponse.data;
    }

  } catch (error) {
    console.warn("⚠️ email verify fallback failed, trying ShoutOut:", error);
  }

  try {
    const url = "/api/shoutout/verify";
    const body = { code, referenceId };


    const response = await postJson(url, body);

    return response;
  } catch (error) {
    console.error("❌ ShoutOut verify error:", error);
    throw error;
  }
};

export const checkPhoneNumber = async (
  phoneNumber: string,
): Promise<{ exists: boolean; resetKey: string }> => {
  try {
    const response = await axios.post("/auth/check-phone", { phoneNumber }, { timeout: 30000 });
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      throw new Error("It seems you do not have an account with us using this mobile number!");
    }
    throw new Error(error.response?.data?.message || error.message || "Failed to verify phone number");
  }
};

export const resetPasswordByPhone = async (resetKey: string, newPassword: string) => {
  try {
    const response = await axios.post(
      "/auth/reset-password-by-phone",
      { resetKey, newPassword },
      { timeout: 30000 },
    );
    return response.data;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to reset password",
    );
  }
};

const categoryMap: { [key: number]: string } = {
  1: "Product Issues",
  2: "Delivery Issues",
  3: "Payment Issues",
  4: "Customer Service",
};

// Function to format date to "Month Day, Year"
const formatDate = (dateInput: string | number | Date): string => {
  const date = new Date(dateInput);
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

export const fetchProfile = async (
  payload: FetchProfilePayload,
): Promise<Profile> => {
  try {
    const response = await axios.get("/auth/profile", {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${payload.token}`,
      },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData: ApiResponse<ApiProfile> = response.data;

      if (resData.status && resData.data) {
        return {
          firstName: resData.data.firstName || "",
          lastName: resData.data.lastName || "",
          email: resData.data.email || "",
          phoneCode: resData.data.phoneCode || "+94",
          phoneNumber: resData.data.phoneNumber || "",
          phoneCode2: resData.data.phoneCode2 || "+94",
          phoneNumber2: resData.data.phoneNumber2 || "",
          companyPhoneCode: resData.data.companyPhoneCode || "+94",
          companyPhone: resData.data.companyPhone || "",
          image: resData.data.image,
          profileImageURL: resData.data.profileImageURL,
          title: resData.data.title || "",
          companyName: resData.data.companyName || "",
          buyerType: resData.data.buyerType || "",
          docType: resData.data.docType || "",
          nic: resData.data.nic || "",
          isAvalabaleChange: resData.isAvalabaleChange
        };
      } else {
        throw new Error(resData.message || "Invalid response format");
      }
    } else {
      throw new Error(response.data?.message || "Failed to fetch profile");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Profile fetch failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while fetching profile",
      );
    }
  }
};

export const updateProfile = async (
  payload: UpdateProfilePayload,
): Promise<void> => {
  try {
    if (!payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const formData = new FormData();

    formData.append("title", payload.data.title);
    formData.append("firstName", payload.data.firstName);
    formData.append("lastName", payload.data.lastName);
    formData.append("email", payload.data.email);
    formData.append("phoneCode", payload.data.phoneCode);
    formData.append("phoneNumber", payload.data.phoneNumber);

    if (payload.data.phoneCode2) {
      formData.append("phoneCode2", payload.data.phoneCode2);
    }

    if (payload.data.phoneNumber2) {
      formData.append("phoneNumber2", payload.data.phoneNumber2);
    }

    if (payload.data.companyName) {
      formData.append("companyName", payload.data.companyName);
    }

    if (payload.data.companyPhoneCode) {
      formData.append("companyPhoneCode", payload.data.companyPhoneCode);
    }

    if (payload.data.companyPhone) {
      formData.append("companyPhone", payload.data.companyPhone);
    }

    if (payload.data.nic) {
      formData.append("nic", payload.data.nic);
    }

    if (payload.data.nearesCity) {
      formData.append("nearesCity", payload.data.nearesCity);
    }

    if (payload.profilePic) {
      formData.append("profilePicture", payload.profilePic);
    }

    const response = await axios.put("/auth/edit-profile", formData, {
      headers: {
        Authorization: `Bearer ${payload.token}`,
      },
    });

    if (
      response.status < 200 ||
      response.status >= 300 ||
      !response.data.status
    ) {
      throw new Error(response.data?.message || "Failed to update profile");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Profile update failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while updating profile",
      );
    }
  }
};

export const updatePassword = async (
  payload: UpdatePasswordPayload,
): Promise<{ message: string }> => {
  try {
    if (!payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.put(
      "/auth/update-password",
      {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
        confirmNewPassword: payload.confirmPassword,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${payload.token}`,
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return {
        message: response.data?.message || "Password updated successfully!",
      };
    } else {
      throw new Error(response.data?.message || "Failed to update password");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Password update failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while updating password",
      );
    }
  }
};

export const fetchBillingDetails = async (
  payload: FetchBillingDetailsPayload,
): Promise<BillingUserData | null> => {
  try {
    if (!payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.get("/auth/billing-details", {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${payload.token}`,
      },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData: ApiResponse<any> = response.data;

      if (resData.status && resData.data) {
        const apiData = resData.data;

        if (!apiData.id) return null;

        const addresses: UserAddressEntry[] = Array.isArray(apiData.addresses)
          ? apiData.addresses.map((entry: any) => ({
            id: entry.id,
            buildingType: entry.buildingType,
            billingTitle: entry.billingTitle || "",
            billingName: entry.billingName || "",
            phoneCode: entry.phoneCode || "+94",
            phoneNumber: entry.phoneNumber || "",
            phoneCode2: entry.phoneCode2 || "+94",
            phoneNumber2: entry.phoneNumber2 || "",
            geoLatitude: entry.geoLatitude
              ? Number(entry.geoLatitude)
              : undefined,
            geoLongitude: entry.geoLongitude
              ? Number(entry.geoLongitude)
              : undefined,
            address: {
              id: entry.address?.id,
              saveAs: entry.address?.saveAs || "",
              houseNo: entry.address?.houseNo || "",
              buildingNo: entry.address?.buildingNo || "",
              buildingName: entry.address?.buildingName || "",
              unitNo: entry.address?.unitNo || "",
              floorNo: entry.address?.floorNo ?? null,
              streetName: entry.address?.streetName || "",
              city: entry.address?.city || "",
            },
          }))
          : [];

        return {
          id: apiData.id,
          title: apiData.title || "",
          firstName: apiData.firstName || "",
          lastName: apiData.lastName || "",
          addresses,
          isDelivered: Boolean(apiData.isDelivered),
          nearesCity: apiData.nearesCity || "",
        };
      }

      return null;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch billing details",
      );
    }
  } catch (error: any) {
    if (error.response) {
      if (error.response.status === 404) return null;
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Billing details fetch failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while fetching billing details",
      );
    }
  }
};

export interface SaveAddressPayloadData {
  addressId?: number | null;
  billingTitle: string;
  billingName: string;
  phoneCode: string;
  phoneNumber: string;
  // In the save payload type
  phoneCode2?: string | null;
  phoneNumber2?: string | null;
  buildingType: string;
  geoLatitude?: number | null;
  geoLongitude?: number | null;
  address: AddressDetail;
}

export const saveBillingDetails = async (payload: {
  token: string;
  data: SaveAddressPayloadData;
}): Promise<{ addressId: number; buildingType: string }> => {
  try {
    if (!payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const apiPayload = {
      billingTitle: payload.data.billingTitle,
      billingName: payload.data.billingName,
      phoneCode: payload.data.phoneCode,
      phoneNumber: payload.data.phoneNumber,
      phoneCode2: payload.data.phoneCode2 || "",
      phoneNumber2: payload.data.phoneNumber2 || "",
      buildingType: payload.data.buildingType.toLowerCase(),
      geoLatitude: payload.data.geoLatitude ?? null,
      geoLongitude: payload.data.geoLongitude ?? null,
      address: {
        id: payload.data.addressId || undefined,
        saveAs: payload.data.address.saveAs || null,
        houseNo: payload.data.address.houseNo || null,
        buildingNo: payload.data.address.buildingNo || null,
        buildingName: payload.data.address.buildingName || null,
        unitNo: payload.data.address.unitNo || null,
        floorNo: payload.data.address.floorNo || null,
        streetName: payload.data.address.streetName || null,
        city: payload.data.address.city || null,
      },
    };

    const response = await axios.post("/auth/billing-details", apiPayload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${payload.token}`,
      },
    });

    if (
      response.status < 200 ||
      response.status >= 300 ||
      !response.data.status
    ) {
      throw new Error(
        response.data?.message || "Failed to save billing details",
      );
    }

    return {
      addressId: response.data.addressId,
      buildingType: response.data.buildingType,
    };
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Saving billing details failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while saving billing details",
      );
    }
  }
};

export const deleteBillingAddress = async (payload: {
  token: string;
  addressId: number;
  buildingType: string;
}): Promise<void> => {
  try {
    if (!payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.delete(
      `/auth/billing-details/${payload.addressId}/${payload.buildingType.toLowerCase()}`,
      {
        headers: { Authorization: `Bearer ${payload.token}` },
      },
    );

    if (
      response.status < 200 ||
      response.status >= 300 ||
      !response.data.status
    ) {
      throw new Error(response.data?.message || "Failed to delete address");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Deleting address failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while deleting the address",
      );
    }
  }
};

export const fetchComplaints = async (
  payload: FetchComplaintsPayload,
): Promise<Complaint[]> => {
  try {
    if (!payload.userId || !payload.token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.get(
      `/auth/complaints/user/${payload.userId}`,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${payload.token}`,
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      const resData: ApiResponse<ApiComplaint[]> = response.data;

      if (resData.status && resData.data) {
        const mappedComplaints: Complaint[] = resData.data.map(
          (item: ApiComplaint) => ({
            id: String(item.complainId),
            category: item.categoryName || "Unknown Category",
            date: formatDate(item.createdAt),
            status: item.status || "null",
            description: item.complain,
            images: item.images || [],
            isNew: !item.status || item.status === "Opened",
            createdAt: new Date(item.createdAt),
            reply: item.reply || "No reply available yet.",
            replyDate: item.replyDate || null,
            replyTime: item.replyTime || null,
            customerName: item.customerName || "Unknown Customer",
          }),
        );
        return mappedComplaints;
      } else if (
        !resData.status &&
        resData.message === "No complaints found for the given user ID."
      ) {
        return [];
      } else {
        throw new Error(resData.message || "Invalid response format");
      }
    } else {
      throw new Error(response.data?.message || "Failed to fetch complaints");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Complaint fetch failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while fetching complaints",
      );
    }
  }
};

const uploadSingleImage = async (
  image: File,
  token: string,
): Promise<string> => {
  const formData = new FormData();
  formData.append("file", image);

  const response = await axios.post("/upload/image", formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data",
    },
    timeout: 60000,
  });

  if (!response.data?.url) {
    throw new Error(`Failed to upload image: ${image.name}`);
  }

  return response.data.url;
};

const rollbackImages = async (
  imageUrls: string[],
  token: string,
): Promise<void> => {
  if (!imageUrls.length) return;
  try {
    await axios.post(
      "/upload/rollback",
      { imageUrls },
      { headers: { Authorization: `Bearer ${token}` } },
    );
  } catch (err) {
    console.error("Rollback failed:", err);
  }
};

export const submitComplaint = async (
  payload: ComplaintPayload,
): Promise<ComplaintResponse> => {
  const uploadedUrls: string[] = [];

  try {
    if (!payload.userId || !payload.token) {
      throw new Error("You are not authenticated.");
    }
    if (!payload.complaintCategoryId || !payload.complaint) {
      throw new Error("Please select a category and enter a complaint.");
    }

    if (payload.images && payload.images.length > 0) {
      const urls = await Promise.all(
        payload.images.map((image) => uploadSingleImage(image, payload.token))
      );
      uploadedUrls.push(...urls);
    }

    const url = payload.complaintId
      ? `/auth/complaints/update/${payload.complaintId}`
      : `/auth/submit`;

    const response = await axios({
      method: payload.complaintId ? "PUT" : "POST",
      url,
      headers: {
        Authorization: `Bearer ${payload.token}`,
        "Content-Type": "application/json",
      },
      data: {
        complaintCategoryId: payload.complaintCategoryId,
        complaint: payload.complaint,
        imageUrls: uploadedUrls,
        imagesToDelete: payload.imagesToDelete || [],
      },
      timeout: 60000,
    });

    if (response.data?.status) {
      return response.data;
    }

    await rollbackImages(uploadedUrls, payload.token);
    throw new Error(response.data?.message || "Complaint submission failed.");
  } catch (error: any) {
    if (uploadedUrls.length > 0) {
      await rollbackImages(uploadedUrls, payload.token);
    }

    if (error.code === "ECONNABORTED") throw new Error("Request timeout.");
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        `Server error: ${error.response.status}`,
      );
    }
    throw new Error(error.message || "An error occurred.");
  }
};

export const fetchComplaintCategories = async (): Promise<Category[]> => {
  try {
    const response = await axios.get("/auth/categories", {
      headers: {
        "Content-Type": "application/json",
      },
    });
    const data = response.data;
    if (data.status && Array.isArray(data.data)) {
      return data.data.map((item: any) => ({
        id: item.id,
        categoryEnglish: item.categoryEnglish,
      }));
    }
    throw new Error("Invalid response format");
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
};


export const unsubscribeUser = async (
  token: string,
  email: string,
): Promise<any> => {
  try {
    const response = await axios.post(
      "/auth/unsubscribe",
      {
        email,
        action: "unsubscribe",
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = response.data;
    if (data.status !== undefined) {
      return data;
    }
    throw new Error("Invalid response format");
  } catch (error) {
    console.error("Unsubscribe request error:", error);
    return { status: false, message: "Network error" };
  }
};

export const getCartInfo = async (token: string | null): Promise<any> => {
  if (!token) {
    throw new Error("Authentication required");
  }
  try {
    const response = await axios.get("/auth/cart-info", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    }
    throw new Error(
      response.data?.message || "Failed to update package quantity",
    );
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        "Failed to update package quantity",
      );
    } else if (error.request) {
      throw new Error("No response from server. Please try again.");
    } else {
      throw new Error(error.message || "Failed to update package quantity");
    }
  }
};

export const getAllCities = async (): Promise<CityResult[]> => {
  try {
    const response = await axios.get("/auth/cities", {
      headers: { "Content-Type": "application/json" },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData = response.data;
      if (resData.status && Array.isArray(resData.data)) {
        return resData.data.map((city: any) => ({
          id: city.id,
          city: city.city,
          district: city.district || "",
          province: city.province || "",
          isAvailable: city.isAvailable === 1 || city.isAvailable === true,
        }));
      }
      return [];
    }

    throw new Error(response.data?.message || "Failed to fetch cities");
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Fetching cities failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(error.message || "Failed to fetch cities");
    }
  }
};

export const searchCities = async (query: string): Promise<CityResult[]> => {
  if (!query || query.trim().length === 0) return [];

  try {
    const response = await axios.get("/auth/search", {
      params: { q: query.trim() },
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData = response.data;
      if (resData.status && Array.isArray(resData.data)) {
        return resData.data.map((city: any) => ({
          id: city.id,
          city: city.city,
          district: city.district || "",
          province: city.province || "",
          isAvailable: city.isAvailable === 1 || city.isAvailable === true,
        }));
      }
      return [];
    }

    throw new Error(response.data?.message || "Failed to search cities");
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `City search failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(error.message || "Failed to search cities");
    }
  }
};

export const checkCityAvailability = async (
  cityId: number,
): Promise<CityResult | null> => {
  try {
    const response = await axios.get(`/auth/${cityId}/availability`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData = response.data;
      if (resData.status && resData.data) {
        return {
          id: resData.data.id,
          city: resData.data.city,
          district: resData.data.district || "",
          province: resData.data.province || "",
          isAvailable: resData.data.isAvailable === true,
        };
      }
      return null;
    }

    throw new Error(
      response.data?.message || "Failed to check city availability",
    );
  } catch (error: any) {
    if (error.response) {
      if (error.response.status === 404) return null;
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `City availability check failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(error.message || "Failed to check city availability");
    }
  }
};

export const fetchCities = async (token: string): Promise<CityOption[]> => {
  try {
    const response = await axios.get("/auth/get-cities", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const resData: ApiResponse<any[]> = response.data;
    if (resData.status && Array.isArray(resData.data)) {
      return resData.data.map((c: any) => ({
        id: c.id,
        city: c.city,
        district: c.district,
        province: c.province,
        isAvailable: Number(c.isAvailable) === 1,
      }));
    }
    return [];
  } catch (error) {
    console.error("fetchCities error:", error);
    return [];
  }
};

export interface UpdateCreditBalancePayload {
  id: number;
  creditBalance: number;
}

export interface UpdateCreditBalanceResult {
  userId: number;
  creditBalance: number;
  affectedRows: number;
}

export const updateCreditBalance = async (
  token: string,
  payload: UpdateCreditBalancePayload,
): Promise<UpdateCreditBalanceResult> => {
  try {
    const response = await axios.put("/auth/update-credit-balance", payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status >= 200 && response.status < 300) {
      const resData: ApiResponse<UpdateCreditBalanceResult> = response.data;

      if (resData.status && resData.data) {
        return resData.data;
      }

      throw new Error(resData.message || "Failed to update credit balance");
    }

    throw new Error(
      response.data?.message || "Failed to update credit balance",
    );
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Updating credit balance failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while updating credit balance",
      );
    }
  }
};

export interface CreditBalanceCheckout {
  checkoutUrl: string;
  reference: string;
  sessionId: string;
  amount: number;
  currency: string;
}

export const creditBalancePayment = async (
  token: string,
  amount: number,
): Promise<CreditBalanceCheckout> => {
  try {
    const response = await axios.post(
      "/user/credit-balance-payment",
      { amount },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = response.data;
    if (
      response.status >= 200 &&
      response.status < 300 &&
      data?.status &&
      data?.checkoutUrl
    ) {
      return {
        checkoutUrl: data.checkoutUrl,
        reference: data.reference,
        sessionId: data.sessionId,
        amount: Number(data.amount ?? amount),
        currency: data.currency ?? "LKR",
      };
    }

    throw new Error(data?.message || "Failed to start credit balance payment");
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Credit balance payment failed with status ${error.response.status}`,
      );
    }
    throw new Error(
      error.message || "An error occurred while processing credit balance payment",
    );
  }
};

interface UpdatePasswordByNicPayload {
  nicNumber: string;
  password: string;
}

export const updatePasswordByNic = async (
  payload: UpdatePasswordByNicPayload,
): Promise<{ message: string }> => {
  try {
    const response = await axios.put(
      "/auth/update-password-by-nic",
      payload,
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    if (
      response.status >= 200 &&
      response.status < 300 &&
      response.data.status
    ) {
      return {
        message: response.data?.message || "Password updated successfully!",
      };
    } else {
      throw new Error(response.data?.message || "Failed to update password");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Password update failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while updating password",
      );
    }
  }
};

export interface DeleteAccountEligibility {
  canDelete: boolean;
  hasPendingOrders: boolean;
  hasNegativeCredit: boolean;
  creditBalance: number;
}

export const fetchDeleteAccountEligibility = async (
  token: string,
): Promise<DeleteAccountEligibility> => {
  try {
    if (!token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.get("/auth/delete-account/eligibility", {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const resData: ApiResponse<DeleteAccountEligibility> = response.data;

    if (resData.status && resData.data) {
      return resData.data;
    }
    throw new Error(resData.message || "Failed to check account status");
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Eligibility check failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while checking account status",
      );
    }
  }
};

export const deleteAccount = async (
  token: string,
): Promise<{ message: string }> => {
  try {
    if (!token) {
      throw new Error("You are not authenticated. Please log in first.");
    }

    const response = await axios.delete("/auth/delete-account", {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (
      response.status >= 200 &&
      response.status < 300 &&
      response.data?.status
    ) {
      return { message: response.data.message || "Account deleted." };
    }
    throw new Error(response.data?.message || "Failed to delete account");
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Account deletion failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while deleting the account",
      );
    }
  }
};

export async function verifyResetOtp(email: string, otp: string) {
  const { data } = await axios.post(
    "/auth/verify-reset-email-otp",
    { email, otp },
    { timeout: 15000 },
  );
  return data;
}