'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import SuccessPopup from '@/components/toast-messages/success-message';
import ErrorPopup from '@/components/toast-messages/error-message';
import Loader from '@/components/loader-spinner/Loader';
import { fetchProfile, updateProfile, updatePassword, sendOTPInSignup } from '@/services/auth-service';
import type { SendOtpExtras } from '@/components/otp-registration/OTPComponent';
import RetailPersonalDetails from '@/components/profile/personal-details/RetailPersonalDetails';
import WholesalePersonalDetails from '@/components/profile/personal-details/WholesalePersonalDetails';
import ChangePasswordCard from '@/components/profile/personal-details/ChangePasswordCard';
import ProfileOtpModal from '@/components/profile/personal-details/ProfileOtpModal';
import type { PersonalDetailsViewProps } from '@/components/profile/personal-details/types';
import { updateUser } from '@/store/slices/authSlice';
import {
  validatePhoneNumber,
  getMaxPhoneLength,
} from '@/components/registration-components/PhoneCodeDropdown';

/** docType from the API: "NIC" or "PASS" */
const isPassportDoc = (docType?: string | null): boolean =>
  String(docType ?? '').toUpperCase().startsWith('PASS');

const schema = yup.object().shape({
  title: yup.string().required('Title is required'),
  firstName: yup
    .string()
    .transform((value) => value?.trim())
    .required('First Name is required'),
  lastName: yup
    .string()
    .transform((value) => value?.trim())
    .required('Last Name is required'),
  email: yup
    .string()
    .transform((value) => value?.trim())
    .test('no-spaces', 'Email cannot contain spaces', (value) => {
      if (!value) return true;
      return !value.includes(' ');
    })
    .test('no-consecutive-dots', 'Email cannot contain consecutive dots', (value) => {
      if (!value) return true;
      return !value.includes('..');
    })
    .test('no-leading-dot', 'Email cannot start with a dot', (value) => {
      if (!value) return true;
      const parts = value.split('@');
      if (parts.length === 0) return true;
      const localPart = parts[0];
      return !localPart.startsWith('.');
    })
    .test('no-trailing-dot', 'Email cannot end with a dot before @', (value) => {
      if (!value) return true;
      const parts = value.split('@');
      if (parts.length === 0) return true;
      const localPart = parts[0];
      return !localPart.endsWith('.');
    })
    .test('valid-characters', 'Email contains invalid characters', (value) => {
      if (!value) return true;
      const parts = value.split('@');
      if (parts.length === 0) return true;
      const localPart = parts[0];
      // Only allow alphanumeric, dots, hyphens, and underscores in local part
      const validPattern = /^[a-zA-Z0-9._-]+$/;
      return validPattern.test(localPart);
    })
    .email('Please enter a valid Email Address')
    .required('Email Address is required'),
  countryCode: yup.string().required('Country Code is required'),
  countryCode2: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema.required('Country Code is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  phoneNumber: yup
    .string()
    .transform((value) => value?.trim())
    .required('Phone Number is required')
    .test('valid-phone', function (value) {
      if (!value) return true; // required() already handles the empty case
      const { countryCode } = this.parent;
      const error = validatePhoneNumber(countryCode, value);
      return error ? this.createError({ message: error }) : true;
    }),
  phoneNumber2: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema
      .transform((value) => value?.trim())
      .required('Phone Number is required')
      .test('valid-phone2', function (value) {
        if (!value) return true;
        const { countryCode2 } = this.parent;
        const error = validatePhoneNumber(countryCode2, value);
        return error ? this.createError({ message: error }) : true;
      }),
    otherwise: (schema) => schema.notRequired(),
  }),
  companyName: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema
      .transform((value) => value?.trim())
      .required('Company Name is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  companyPhoneCode: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema.required('Company Phone Code is required'),
    otherwise: (schema) => schema.notRequired(),
  }),
  companyPhone: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema
      .transform((value) => value?.trim())
      .required('Company Phone Number is required')
      .test('valid-company-phone', function (value) {
        if (!value) return true;
        const { companyPhoneCode } = this.parent;
        const error = validatePhoneNumber(companyPhoneCode, value);
        return error ? this.createError({ message: error }) : true;
      }),
    otherwise: (schema) => schema.notRequired(),
  }),
  // NIC / Passport ID - editable for retail only (same rules as signup)
  nic: yup.string().when('$buyerType', {
    is: 'Wholesale',
    then: (schema) => schema.notRequired(),
    otherwise: (schema) => schema
      .transform((value) => value?.trim())
      .test('valid-nic', function (value) {
        const ctx = this.options.context;
        const isPassport = isPassportDoc(ctx?.docTypeRef?.current ?? ctx?.docType);
        if (!value) {
          return this.createError({
            message: isPassport ? 'Passport ID is required' : 'NIC Number is required',
          });
        }
        // Passport: no length validation
        if (isPassport) return true;
        return /^(\d{9}V|\d{12})$/.test(value)
          ? true
          : this.createError({ message: 'Enter a valid NIC (9 digits + V, or 12 digits)' });
      }),
  }),
  currentPassword: yup.string()
    .transform((value) => value?.trim())
    .test('check-all-password-fields', function (value) {
      const { newPassword, confirmPassword } = this.parent;
      const hasAnyPassword = value || newPassword || confirmPassword;

      if (hasAnyPassword && !value) {
        return this.createError({ message: 'Current Password is required when updating password' });
      }
      return true;
    }),
  newPassword: yup
    .string()
    .transform((value) => value?.trim())
    .test('check-all-password-fields', function (value) {
      const { currentPassword, confirmPassword } = this.parent;
      const hasAnyPassword = value || currentPassword || confirmPassword;

      if (hasAnyPassword && !value) {
        return this.createError({ message: 'New Password is required when updating password' });
      }
      return true;
    })
    .test('password-requirements', 'Password must contain a minimum of 6 characters with 1 Uppercase, Numbers & Special Characters', function (value) {
      if (!value) return true;

      const hasMinLength = value.length >= 6;
      const hasUppercase = /[A-Z]/.test(value);
      const hasNumber = /[0-9]/.test(value);
      const hasSpecialChar = /[!@#$%^&*]/.test(value);

      return hasMinLength && hasUppercase && hasNumber && hasSpecialChar;
    })
    .test('not-same-as-current', 'New password cannot be the same as your current password', function (value) {
      const { currentPassword } = this.parent;
      if (!value || !currentPassword) return true;
      return value !== currentPassword;
    }),
  confirmPassword: yup.string()
    .transform((value) => value?.trim())
    .test('check-all-password-fields', function (value) {
      const { currentPassword, newPassword } = this.parent;
      const hasAnyPassword = value || currentPassword || newPassword;

      if (hasAnyPassword && !value) {
        return this.createError({ message: 'Confirm Password is required when updating password' });
      }
      return true;
    })
    .test('passwords-match', 'Passwords must match', function (value) {
      const { newPassword } = this.parent;
      if (!value || !newPassword) return true;
      return value === newPassword;
    }),
});


export type FormData = yup.InferType<typeof schema>;

interface CancelSuccessPopupProps {
  isVisible: boolean;
  onClose: () => void;
  title: string;
  duration?: number;
}

const CancelSuccessPopup = ({ isVisible, onClose, title, duration }: CancelSuccessPopupProps) => {
  useEffect(() => {
    if (isVisible && duration) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  if (!isVisible) return null;

  return (
    <div className="fixed top-4 right-4 bg-green-500 text-white p-4 rounded-lg shadow-lg z-50">
      <p>{title}</p>
    </div>
  );
};

const PersonalDetailsForm = () => {
  const token = useSelector((state: RootState) => state.auth.token);
  const savedCity = useSelector((state: RootState) => state.auth.user?.nearesCity);
  const [pendingCity, setPendingCity] = useState<string | null>(null); // picked but not saved yet
  const nearestCity = pendingCity ?? savedCity;
  const isCityChanged = pendingCity !== null && pendingCity !== (savedCity || '');
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorPopupDuration, setErrorPopupDuration] = useState(3000);
  const [showCancelSuccessPopup, setShowCancelSuccessPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [originalData, setOriginalData] = useState<any>(null);
  const [originalProfilePic, setOriginalProfilePic] = useState<string | null>(null);
  const [buyerType, setBuyerType] = useState<string>('');
  const [nic, setNic] = useState<string>('');
  const [docType, setDocType] = useState<string>('NIC');
  const dispatch = useDispatch();
  const [countryCode, setCountryCode] = useState("+94");
  const [showOTP, setShowOTP] = useState(false);
  const [otpReferenceId, setOtpReferenceId] = useState('');
  const verifiedPhoneRef = useRef<string | null>(null); // so a failed save doesn't force a second OTP
  const [otpTarget, setOtpTarget] = useState<{
    phoneCode: string;
    phoneNumber: string;
    email: string;
    extras: SendOtpExtras;
    purpose: 'profile' | 'password';
  } | null>(null);
  const passwordOnlySchema = schema.pick(['currentPassword', 'newPassword', 'confirmPassword']);
  const isWholesale = buyerType === 'Wholesale';

  // The resolver can keep the context from an earlier render (docType is loaded async),
  // so validation reads docType through a ref that always holds the latest value.
  const docTypeRef = useRef(docType);
  docTypeRef.current = docType;

  const { register, reset, resetField, watch, setValue, getValues, trigger, formState: { errors } } = useForm<FormData>({
    resolver: yupResolver(isWholesale ? passwordOnlySchema : schema) as any,
    // yupResolver ignores schemaOptions.context (RHF's own `context` overrides it), so pass it here
    context: { buyerType, docType, docTypeRef },
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      title: '',
      countryCode: '',
      countryCode2: '',
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      phoneNumber2: '',
      companyName: '',
      companyPhoneCode: '',
      companyPhone: '',
      nic: '',
      currentPassword: undefined,
      newPassword: undefined,
      confirmPassword: undefined,
    },
  });

  const inputClass = `border border-[#CECECE] rounded-lg p-2 w-full h-[42px] text-xs sm:text-sm ${isWholesale ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
    }`;

  const titleValue = watch('title');
  const countryCodeValue = watch('countryCode');
  const countryCode2Value = watch('countryCode2');
  const companyPhoneCodeValue = watch('companyPhoneCode');
  const currentPassword = watch('currentPassword');
  const newPassword = watch('newPassword');
  const confirmPassword = watch('confirmPassword');
  const formValues = watch();
  const [isAvalabaleChange, setIsAvalabaleChange] = useState(false);

  const hasErrors = Object.keys(errors).length > 0;

  const isPasswordFieldsIncomplete = () => {
    const hasCurrentPassword = !!(currentPassword?.trim());
    const hasNewPassword = !!(newPassword?.trim());
    const hasConfirmPassword = !!(confirmPassword?.trim());

    const filledCount = [hasCurrentPassword, hasNewPassword, hasConfirmPassword].filter(Boolean).length;

    return filledCount > 0 && filledCount < 3;
  };


  useEffect(() => {
    if (!currentPassword?.trim() && !newPassword?.trim() && !confirmPassword?.trim()) {
      trigger(['currentPassword', 'newPassword', 'confirmPassword']);
    }
  }, [currentPassword, newPassword, confirmPassword, trigger]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        return;
      }

      setIsLoading(true);
      try {
        const data = await fetchProfile({ token });
        console.log('-----------------------------');
        console.log(data);
        console.log('-----------------------------');

        
        setBuyerType(data.buyerType || '');
        setNic(data.nic || '');
        setDocType(data.docType || 'NIC');
        setIsAvalabaleChange(data.isAvalabaleChange || false);

        const formData = {
          title: data.title || '',
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          countryCode: data.phoneCode || '',
          phoneNumber: data.phoneNumber || '',
          countryCode2: data.phoneCode2 || '',
          phoneNumber2: data.phoneNumber2 || '',
          companyName: data.companyName || '',
          companyPhoneCode: data.companyPhoneCode || '',
          companyPhone: data.companyPhone || '',
          nic: data.nic || '',
          currentPassword: undefined,
          newPassword: undefined,
          confirmPassword: undefined,
          isAvalabaleChange : data.isAvalabaleChange || false,
        };

        setOriginalData(formData);
        setOriginalProfilePic(data.image || data.profileImageURL || null);
        reset(formData);
        setPreviewURL(data.image || data.profileImageURL || null);
      } catch (error: any) {
        setErrorMessage(error.message || 'Failed to fetch profile');
        setShowErrorPopup(true);
        setShowSuccessPopup(false);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [token, reset]);

  const handlePasswordInput = (value: string): string => {
    return value.trimStart();
  };


  const handleNameInput = (value: string): string => {
    const cleaned = value.replace(/[^A-Za-z\s]/g, '').replace(/\s+/g, ' ').trimStart();


    if (cleaned.length > 0) {
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
    }
    return cleaned;
  };

  const handlePhoneInput = (value: string, phoneCode: string): string => {
    const cleaned = value.replace(/[^0-9]/g, '');
    const maxLen = getMaxPhoneLength(phoneCode);
    return cleaned.slice(0, maxLen);
  };

  const handleGeneralInput = (value: string): string => {

    return value.trimStart();
  };

  // NIC = 9 digits + V or 12 digits, Passport = A-Z/0-9 with no length limit
  const handleNicInput = (value: string): string => {
    if (isPassportDoc(docType)) {
      return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    }
    const raw = value.toUpperCase().replace(/[^0-9V]/g, '');
    const digits = raw.replace(/V/g, '');
    return raw.includes('V') ? digits.slice(0, 9) + 'V' : digits.slice(0, 12);
  };

  const handleEmailInput = (value: string): string => {
    // Remove ALL spaces from email (leading, trailing, and internal)
    return value.replace(/\s/g, '');
  };

  const compressImage = (file: File, maxWidth = 1024, maxHeight = 1024, quality = 0.8): Promise<File> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;

        // Scale down proportionally if larger than max dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Preserve original mime type (png stays lossless-ish, jpeg gets quality compression)
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Canvas toBlob failed'));
              return;
            }
            const compressedFile = new File([blob], file.name, {
              type: outputType,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          },
          outputType,
          quality,
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to load image for compression'));
      };

      img.src = objectUrl;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/png', 'image/jpeg'];
      const allowedExtensions = ['png', 'jpg', 'jpeg'];
      const fileExtension = file.name.split('.').pop()?.toLowerCase();

      if (!allowedTypes.includes(file.type) || !allowedExtensions.includes(fileExtension || '')) {
        setErrorMessage('Only PNG and JPEG files are allowed. JFIF and other formats are not supported.');
        setShowErrorPopup(true);
        setShowSuccessPopup(false);
        e.target.value = '';
        return;
      }

      const maxSizeInBytes = 15 * 1024 * 1024;
      if (file.size > maxSizeInBytes) {
        setErrorMessage(
          `The image you uploaded has a size of ${(file.size / (1024 * 1024)).toFixed(2)}MB, which is larger than 15MB. Please re-upload an image under the allowed criteria.`
        );
        setErrorPopupDuration(8000);
        setShowErrorPopup(true);
        setShowSuccessPopup(false);
        e.target.value = '';
        return;
      }

      try {
        // Compress before storing — keeps profile pics small without
        // making the user manually resize their photo
        const compressedFile = await compressImage(file, 1024, 1024, 0.8);
        setProfilePic(compressedFile);
        setPreviewURL(URL.createObjectURL(compressedFile));
      } catch (err) {
        console.error('Image compression failed, falling back to original file:', err);
        setProfilePic(file);
        setPreviewURL(URL.createObjectURL(file));
      }
      e.target.value = ''; // lets the same file be picked again after Undo
    }
  };

  // Saves only the photo. Details are sent as last saved, so unsaved edits stay in the form.
  const handlePhotoUpload = async () => {
    if (!profilePic || !originalData) return;
    if (!token) {
      setErrorMessage('You are not authenticated. Please login first.');
      setShowErrorPopup(true);
      return;
    }

    setIsLoading(true);
    setShowSuccessPopup(false);
    setShowErrorPopup(false);
    try {
      const { countryCode, countryCode2, ...saved } = originalData;
      await updateProfile({
        token,
        data: { ...saved, phoneCode: countryCode, phoneCode2: countryCode2 },
        profilePic,
      });

      const updatedData = await fetchProfile({ token });
      const image = updatedData.profileImageURL || updatedData.image || null;
      dispatch(updateUser({ image }));
      setOriginalProfilePic(image);
      if (image) setPreviewURL(image);
      setProfilePic(null);
      setSuccessMessage('Profile photo updated successfully!');
      setShowSuccessPopup(true);
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to upload photo.');
      setShowErrorPopup(true);
    } finally {
      setIsLoading(false);
    }
  };

  const isEmailChanged = () => {
    if (!originalData) return false;
    const current = (getValues().email || '').trim().toLowerCase();
    const original = (originalData.email || '').trim().toLowerCase();
    return current !== original;
  };

  // Foreign users verify via email, so a changed email must be verified too.
  const hasContactChanges = () => {
    if (!originalData || isWholesale) return false;
    const v = getValues();
    const phoneChanged =
      v.phoneNumber !== originalData.phoneNumber ||
      v.countryCode !== originalData.countryCode;
    const foreignEmailChanged = v.countryCode !== '+94' && isEmailChanged();

    return phoneChanged || foreignEmailChanged;
  };

  const isVerificationNeeded = () => {
    if (!hasContactChanges()) return false;
    const v = getValues();
    const key = `${v.countryCode}${v.phoneNumber}|${(v.email || '').trim().toLowerCase()}`;
    return verifiedPhoneRef.current !== key;
  };

  const sendPhoneOtp = async (purpose: 'profile' | 'password') => {
    const v = getValues();
    const phoneCode =
      purpose === 'password' ? originalData?.countryCode || '' : v.countryCode;
    const phoneNumber =
      purpose === 'password' ? originalData?.phoneNumber || '' : v.phoneNumber;
    const isForeign = phoneCode !== '+94';
    const emailChanged =
      purpose === 'profile' && isForeign && isEmailChanged();
    const emailTarget =
      purpose === 'password'
        ? originalData?.email || ''
        : emailChanged
          ? v.email
          : originalData?.email || v.email;

    const extras: SendOtpExtras = {
      isUpdate: true,
      isEmailChange: emailChanged,
      existingEmail: originalData?.email,
      existingPhoneCode: originalData?.countryCode,
      existingPhoneNumber: originalData?.phoneNumber,
    };

    setIsLoading(true);
    try {
      const res = await sendOTPInSignup(phoneNumber, phoneCode, {
        email: emailTarget,
        ...extras,
      });
      if (!res?.referenceId) throw new Error('Failed to send verification code');

      setOtpReferenceId(res.referenceId);
      setOtpTarget({
        phoneCode,
        phoneNumber,
        email: emailTarget,
        extras,
        purpose,
      });
      // No "code sent" toast here – the OTP popup itself shows where the code was sent
      setShowOTP(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send verification code');
      setShowErrorPopup(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault(); // prevents the native form submit / page reload
    if (!token) {
      setErrorMessage('You are not authenticated. Please login first.');
      setShowErrorPopup(true);
      return;
    }
    const valid = await trigger([
      'title',
      'firstName',
      'lastName',
      'email',
      'countryCode',
      'phoneNumber',
      'phoneNumber2',
      'companyName',
      'companyPhoneCode',
      'companyPhone',
      'nic',
    ]);
    if (!valid) return;

    if (isVerificationNeeded()) {
      await sendPhoneOtp('profile');
    } else {
      await handleProfileUpdate();
    }
  };

  const handlePasswordSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!token) {
      setErrorMessage('You are not authenticated. Please login first.');
      setShowErrorPopup(true);
      return;
    }

    const valid = await trigger([
      'currentPassword',
      'newPassword',
      'confirmPassword',
    ]);
    if (!valid) return;

    // No OTP for password changes; OTP is only used when the mobile number changes.
    await handlePasswordUpdate();
  };

  const handleOTPVerified = async () => {
    setShowOTP(false);

    const v = getValues();
    verifiedPhoneRef.current = `${v.countryCode}${v.phoneNumber}|${(v.email || '').trim().toLowerCase()}`;
    await handleProfileUpdate();
  };

  const handlePasswordUpdate = async () => {
    const formValues = getValues();
    if (!token) {
      setErrorMessage('You are not authenticated. Please login first.');
      setShowErrorPopup(true);
      return;
    }

    setIsLoading(true);
    try {
      await updatePassword({
        token,
        currentPassword: formValues.currentPassword || '',
        newPassword: formValues.newPassword || '',
        confirmPassword: formValues.confirmPassword || '',
      });

      setSuccessMessage('Password updated successfully!');
      setShowErrorPopup(false);
      setShowSuccessPopup(true);
      resetField('currentPassword');
      resetField('newPassword');
      resetField('confirmPassword');
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to update password.');
      setShowErrorPopup(true);
      setShowSuccessPopup(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileUpdate = async () => {
    const formValues = getValues();

    setIsLoading(true);
    if (!token) {
      setErrorMessage('You are not authenticated. Please login first.');
      setShowErrorPopup(true);
      setShowSuccessPopup(false);
      setIsLoading(false);
      return;
    }

    try {
      setShowSuccessPopup(false);
      setShowErrorPopup(false);
      setErrorMessage('');
      setSuccessMessage('');

      // Clean profile data - only send what's needed
      const profileData: any = {
        title: formValues.title,
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        email: formValues.email,
        phoneCode: formValues.countryCode,
        phoneNumber: formValues.phoneNumber,
      };

      // Retail customers can update their NIC / Passport ID
      if (buyerType !== 'Wholesale' && formValues.nic) {
        profileData.nic = formValues.nic;
      }

      // Only add wholesale fields if buyerType is Wholesale and values exist
      if (buyerType === 'Wholesale') {
        if (formValues.countryCode2) {
          profileData.phoneCode2 = formValues.countryCode2;
        }
        if (formValues.phoneNumber2) {
          profileData.phoneNumber2 = formValues.phoneNumber2;
        }
        if (formValues.companyName) {
          profileData.companyName = formValues.companyName;
        }
        // Add company phone fields
        if (formValues.companyPhoneCode) {
          profileData.companyPhoneCode = formValues.companyPhoneCode;
        }
        if (formValues.companyPhone) {
          profileData.companyPhone = formValues.companyPhone;
        }
      }

      // Sent only when changed
      if (isCityChanged) {
        profileData.nearesCity = pendingCity;
      }

      // The photo is saved separately by "Upload Photo"
      await updateProfile({
        token,
        data: profileData,
        profilePic: null,
      });

      // Fetch updated profile data
      const updatedData = await fetchProfile({ token });
      setBuyerType(updatedData.buyerType || '');
      setNic(updatedData.nic || '');

      // Update Redux state with new user data (especially the image)
      dispatch(updateUser({
        firstName: updatedData.firstName,
        lastName: updatedData.lastName,
        email: updatedData.email,
        image: updatedData.profileImageURL || updatedData.image || null,
        ...(isCityChanged && { nearesCity: pendingCity }),
      }));
      setPendingCity(null);

      const newFormData = {
        title: updatedData.title || '',
        firstName: updatedData.firstName || '',
        lastName: updatedData.lastName || '',
        email: updatedData.email || '',
        countryCode: updatedData.phoneCode || '',
        phoneNumber: updatedData.phoneNumber || '',
        countryCode2: updatedData.phoneCode2 || '',
        phoneNumber2: updatedData.phoneNumber2 || '',
        companyName: updatedData.companyName || '',
        companyPhoneCode: updatedData.companyPhoneCode || '',
        companyPhone: updatedData.companyPhone || '',
        nic: updatedData.nic || '',
        currentPassword: undefined,
        newPassword: undefined,
        confirmPassword: undefined,
      };

      reset(newFormData);
      setOriginalData(newFormData);
      setOriginalProfilePic(updatedData.profileImageURL || updatedData.image || null);

      // Keep the preview of a photo that is still waiting to be uploaded
      if (!profilePic && (updatedData.profileImageURL || updatedData.image)) {
        setPreviewURL(updatedData.profileImageURL || updatedData.image || null);
      }

      setSuccessMessage('Profile updated successfully!');
      setShowSuccessPopup(true);
      setTimeout(() => setShowSuccessPopup(false), 5000);
    } catch (error: any) {
      if (error.message === 'Email already exists') {
        setErrorMessage('This email is already in use. Please use a different email.');
      } else if (error.message === 'Phone number already exists') {
        setErrorMessage('This phone number is already in use. Please use a different phone number.');
      } else {
        setErrorMessage(error.message || 'Something went wrong');
      }
      setShowErrorPopup(true);
      setShowSuccessPopup(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsLoading(true);
    setPendingCity(null);

    if (originalData) {
      reset(originalData);
      setPreviewURL(originalProfilePic);
      setProfilePic(null);
    } else {
      reset({
        title: '',
        countryCode: '',
        countryCode2: '',
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        phoneNumber2: '',
        companyName: '',
        companyPhoneCode: '', // Add this
        companyPhone: '',     // Add this
        nic: '',
        currentPassword: undefined,
        newPassword: undefined,
        confirmPassword: undefined,
      });
      setProfilePic(null);
      setPreviewURL(null);
    }

    setTimeout(() => {
      setIsLoading(false);
      setShowCancelSuccessPopup(true);
      setTimeout(() => setShowCancelSuccessPopup(false), 3000);
    }, 500);
  };


  const titleOptions = [
    { value: 'Mr', label: 'Mr' },
    { value: 'Mrs', label: 'Mrs' },
    { value: 'Ms', label: 'Ms' },
    { value: 'Rev', label: 'Rev' },

  ];

  // ── Button enable rules ──
  // Save Changes: enabled only after a detail field is changed (the photo has its own button)
  const PROFILE_FIELDS = [
    'title', 'firstName', 'lastName', 'email', 'countryCode', 'phoneNumber',
    'countryCode2', 'phoneNumber2', 'companyName', 'companyPhoneCode', 'companyPhone', 'nic',
  ] as const;
  const isProfileChanged =
    !!originalData &&
    (isCityChanged ||
      PROFILE_FIELDS.some((k) => ((formValues as any)[k] ?? '') !== (originalData[k] ?? '')));

  // Password: enabled only when all 3 fields are filled and pass validation
  const hasPasswordErrors = !!(errors.currentPassword || errors.newPassword || errors.confirmPassword);
  const isPasswordReady =
    !!(currentPassword?.trim() && newPassword?.trim() && confirmPassword?.trim()) && !hasPasswordErrors;

  const saveDisabled = isLoading || hasErrors || isPasswordFieldsIncomplete() || !isProfileChanged;
  const undoDisabled = isLoading || (!isProfileChanged && !profilePic);
  const passwordSaveDisabled = isLoading || !isPasswordReady;
  const uploadDisabled = isLoading || !profilePic;

  // Only one group can be edited at a time: photo, details or password.
  // The others are locked until the pending change is saved or undone.
  const isPhotoDirty = !!profilePic;
  const isPasswordDirty = !!(currentPassword || newPassword || confirmPassword);
  const lockPhoto = isProfileChanged || isPasswordDirty;
  const lockDetails = isPhotoDirty || isPasswordDirty;
  const lockPassword = isPhotoDirty || isProfileChanged;

  // Props for the new Personal Details UI (src/components/profile/personal-details)
  const viewProps: PersonalDetailsViewProps = {
    register,
    errors,
    setValue,
    trigger,
    titleValue,
    countryCodeValue,
    titleOptions,
    previewURL,
    initials: `${originalData?.firstName?.charAt(0) || ''}${originalData?.lastName?.charAt(0) || ''}`.toUpperCase(),
    nic,
    nearestCity,
    isLoading,
    saveDisabled,
    undoDisabled,
    passwordSaveDisabled,
    uploadDisabled,
    handleFileChange,
    handlePhotoUpload,
    handleCityChange: setPendingCity,
    handleSaveClick,
    handlePasswordSaveClick,
    handleCancel,
    handleNameInput,
    handlePhoneInput,
    handleEmailInput,
    handlePasswordInput,
    handleNicInput,
    docType,
    showCurrentPassword,
    setShowCurrentPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    isAvalabaleChange,
    lockPhoto,
    lockDetails,
    lockPassword,
  };

  return (
    <div className="relative">
      <div className="relative z-50">
        <Loader isVisible={isLoading} />
        <SuccessPopup
          isVisible={showSuccessPopup}
          onClose={() => setShowSuccessPopup(false)}
          title="Success!"
          description={successMessage}
          duration={3000}
        />
        <ErrorPopup
          isVisible={showErrorPopup}
          onClose={() => {
            setShowErrorPopup(false);
            setErrorPopupDuration(3000);
          }}
          title="Error!"
          description={errorMessage}
          duration={errorPopupDuration}
        />
      </div>

      <form className="flex flex-col gap-5">
        {isWholesale ? (
          <WholesalePersonalDetails {...viewProps} />
        ) : (
          <RetailPersonalDetails {...viewProps} />
        )}
        <ChangePasswordCard {...viewProps} />
      </form>

      {showOTP && otpTarget && (
        <ProfileOtpModal
          phoneNumber={`${otpTarget.phoneCode}${otpTarget.phoneNumber}`}
          phoneCode={otpTarget.phoneCode}
          email={otpTarget.email}
          referenceId={otpReferenceId}
          mode={otpTarget.phoneCode !== '+94' ? 'email' : 'phone'}
          contactValue={
            otpTarget.phoneCode !== '+94'
              ? otpTarget.email
              : `${otpTarget.phoneCode} ${otpTarget.phoneNumber}`
          }
          initialTimer={otpTarget.phoneCode !== '+94' ? 240 : 60}
          successFailMessage="Could not update your profile. Please try again."
          onVerificationSuccess={handleOTPVerified}
          onVerificationFailure={() => setShowOTP(false)}
          onResendOTP={(id) => setOtpReferenceId(id)}
          onOTPExpired={() => { }}
          sendOtpExtras={otpTarget.extras}
        />
      )}
    </div>
  );
};

export default PersonalDetailsForm;