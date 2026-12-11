'use client';

import React from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import type { PersonalDetailsViewProps } from './types';
import { cardClass, cardTitleClass, cardSubTitleClass, labelClass, fieldBase, errorClass, primaryBtn } from './shared';

const ChangePasswordCard = (p: PersonalDetailsViewProps) => {
  const { register, errors, setValue, trigger } = p;
  const inputClass = `${fieldBase} pr-11`;
  const eyeClass = 'absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-[#4B5563]';

  return (
    <div className={cardClass}>
      <h2 className={cardTitleClass}>Change Password</h2>
      <p className={cardSubTitleClass}>Ensure your account stays secure with a strong password.</p>

      {/* Locked while the photo or personal details have unsaved changes */}
      <fieldset
        disabled={p.lockPassword}
        className={`m-0 min-w-0 border-0 p-0 ${p.lockPassword ? 'pointer-events-none opacity-60' : ''}`}
      >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 lg:gap-x-5 gap-y-4 mt-5">
        {/* Current Password */}
        <div>
          <label className={labelClass}>Current Password</label>
          <div className="relative">
            <input
              type={p.showCurrentPassword ? 'text' : 'password'}
              {...register('currentPassword')}
              onChange={(e) => {
                const trimmedValue = p.handlePasswordInput(e.target.value);
                e.target.value = trimmedValue;
                setValue('currentPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              onBlur={(e) => {
                const trimmedValue = e.target.value.trim();
                setValue('currentPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              className={inputClass}
              placeholder="Type Here"
            />
            <div onClick={() => p.setShowCurrentPassword(!p.showCurrentPassword)} className={eyeClass}>
              {p.showCurrentPassword ? <FiEyeOff /> : <FiEye />}
            </div>
          </div>
          <p className={errorClass}>{errors.currentPassword?.message}</p>
        </div>

        {/* New Password */}
        <div>
          <label className={labelClass}>New Password</label>
          <div className="relative">
            <input
              type={p.showNewPassword ? 'text' : 'password'}
              {...register('newPassword')}
              onChange={(e) => {
                const trimmedValue = p.handlePasswordInput(e.target.value);
                e.target.value = trimmedValue;
                setValue('newPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              onBlur={(e) => {
                const trimmedValue = e.target.value.trim();
                setValue('newPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              className={inputClass}
              placeholder="Type Here"
            />
            <div onClick={() => p.setShowNewPassword(!p.showNewPassword)} className={eyeClass}>
              {p.showNewPassword ? <FiEyeOff /> : <FiEye />}
            </div>
          </div>
          <p className={errorClass}>{errors.newPassword?.message}</p>
        </div>

        {/* Confirm New Password */}
        <div>
          <label className={labelClass}>Confirm New Password</label>
          <div className="relative">
            <input
              onPaste={(e) => {
                e.preventDefault();
                return false;
              }}
              type={p.showConfirmPassword ? 'text' : 'password'}
              {...register('confirmPassword')}
              onChange={(e) => {
                const trimmedValue = p.handlePasswordInput(e.target.value);
                e.target.value = trimmedValue;
                setValue('confirmPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              onBlur={(e) => {
                const trimmedValue = e.target.value.trim();
                setValue('confirmPassword', trimmedValue, { shouldValidate: true });
                trigger(['currentPassword', 'newPassword', 'confirmPassword']);
              }}
              className={inputClass}
              placeholder="Type Here"
            />
            <div onClick={() => p.setShowConfirmPassword(!p.showConfirmPassword)} className={eyeClass}>
              {p.showConfirmPassword ? <FiEyeOff /> : <FiEye />}
            </div>
          </div>
          {errors.confirmPassword?.message && (
            <p className={errorClass}>{errors.confirmPassword?.message}</p>
          )}
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <button
          type="button"
          className={primaryBtn(p.passwordSaveDisabled)}
          onClick={p.handlePasswordSaveClick}
          disabled={p.passwordSaveDisabled}
        >
          Update Password
        </button>
      </div>
      </fieldset>
    </div>
  );
};

export default ChangePasswordCard;
