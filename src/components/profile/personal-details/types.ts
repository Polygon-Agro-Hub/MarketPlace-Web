import React from 'react';
import { UseFormRegister, FieldErrors, UseFormSetValue, UseFormTrigger } from 'react-hook-form';
import type { FormData } from '../PersonalDetailsForm';

export interface PersonalDetailsViewProps {
  register: UseFormRegister<FormData>;
  errors: FieldErrors<FormData>;
  setValue: UseFormSetValue<FormData>;
  trigger: UseFormTrigger<FormData>;

  titleValue: string;
  countryCodeValue: string;
  titleOptions: { value: string; label: string }[];
  previewURL: string | null;
  initials: string;
  nic: string;
  nearestCity?: string | null;
  isLoading: boolean;
  saveDisabled: boolean;
  undoDisabled: boolean;
  passwordSaveDisabled: boolean;
  uploadDisabled: boolean;

  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handlePhotoUpload: () => void;
  handleCityChange: (city: string) => void;
  handleSaveClick: (e: React.MouseEvent) => void;
  handlePasswordSaveClick: (e: React.MouseEvent) => void;
  handleCancel: () => void;
  handleNameInput: (value: string) => string;
  handlePhoneInput: (value: string, phoneCode: string) => string;
  handleEmailInput: (value: string) => string;
  handlePasswordInput: (value: string) => string;
  handleNicInput: (value: string) => string;
  docType: string;

  showCurrentPassword: boolean;
  setShowCurrentPassword: (v: boolean) => void;
  showNewPassword: boolean;
  setShowNewPassword: (v: boolean) => void;
  showConfirmPassword: boolean;
  setShowConfirmPassword: (v: boolean) => void;
  isAvalabaleChange: boolean;

  /** Only one of the three groups (photo / details / password) can be edited at a time. */
  lockPhoto: boolean;
  lockDetails: boolean;
  lockPassword: boolean;
}
