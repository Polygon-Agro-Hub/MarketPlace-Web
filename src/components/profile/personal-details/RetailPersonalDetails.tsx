'use client';

import React from 'react';
import { FaCircleExclamation } from 'react-icons/fa6';
import PhoneCodeDropdown, { getMaxPhoneLength } from '@/components/registration-components/PhoneCodeDropdown';
import ProfilePhotoRow from './ProfilePhotoRow';
import CityDropdown from './CityDropdown';
import type { PersonalDetailsViewProps } from './types';
import {
  cardClass, cardTitleClass, cardSubTitleClass, labelClass, fieldBase, fieldReadOnly,
  codeBoxClass, gridClass, errorClass, phoneCodeDropdownClass, primaryBtn, secondaryBtn,
  CustomDropdown,
} from './shared';

const RetailPersonalDetails = (p: PersonalDetailsViewProps) => {
  const { register, errors, setValue, trigger, isAvalabaleChange } = p;

  return (
    <div className={cardClass}>
      <h2 className={cardTitleClass}>Personal Details</h2>
      <p className={cardSubTitleClass}>Update your name, contact information, and identification.</p>

      <ProfilePhotoRow previewURL={p.previewURL} initials={p.initials} onFileChange={p.handleFileChange} onUpload={p.handlePhotoUpload} uploadDisabled={p.uploadDisabled} locked={p.lockPhoto} />

      {/* Locked while the photo or password has unsaved changes */}
      <fieldset
        disabled={p.lockDetails}
        className={`m-0 min-w-0 border-0 p-0 ${p.lockDetails ? 'pointer-events-none opacity-60' : ''}`}
      >
      <div className={gridClass}>
        {/* Title + First Name */}
        <div className="flex gap-2 sm:gap-3">
          <div className={codeBoxClass}>
            <label className={labelClass}>Title</label>
            <CustomDropdown
              register={register}
              name="title"
              value={p.titleValue}
              errors={errors}
              options={p.titleOptions}
              placeholder="Title"
              onChange={(value) => setValue('title', value, { shouldValidate: true })}
            />
          </div>
          <div className="flex-1 min-w-0">
            <label className={labelClass}>First Name</label>
            <input
              {...register('firstName')}
              onChange={(e) => {
                const formattedValue = p.handleNameInput(e.target.value);
                e.target.value = formattedValue;
                setValue('firstName', formattedValue, { shouldValidate: true });
              }}
              onBlur={(e) => {
                setValue('firstName', e.target.value.trim(), { shouldValidate: true });
              }}
              className={fieldBase}
              placeholder="Type Here"
            />
            <p className={errorClass}>{errors.firstName?.message}</p>
          </div>
        </div>

        {/* Last Name */}
        <div>
          <label className={labelClass}>Last Name</label>
          <input
            {...register('lastName')}
            onChange={(e) => {
              const formattedValue = p.handleNameInput(e.target.value);
              e.target.value = formattedValue;
              setValue('lastName', formattedValue, { shouldValidate: true });
            }}
            onBlur={(e) => {
              setValue('lastName', e.target.value.trim(), { shouldValidate: true });
            }}
            className={fieldBase}
            placeholder="Type Here"
          />
          <p className={errorClass}>{errors.lastName?.message}</p>
        </div>

        {/* Code + Mobile Number */}
        <div>
          <div className="flex gap-2 sm:gap-3">
            <div className={codeBoxClass}>
              <label className={labelClass}>Code</label>
              <PhoneCodeDropdown
                selectedValue={p.countryCodeValue}
                showSelectedFlag={false}
                className={phoneCodeDropdownClass}
                onSelect={(value) => {
                  setValue('countryCode', value, { shouldValidate: true });
                  trigger('phoneNumber');
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <label className={labelClass}>Mobile Number</label>
              <input
                {...register('phoneNumber')}
                onChange={(e) => {
                  const formattedValue = p.handlePhoneInput(e.target.value, p.countryCodeValue);
                  e.target.value = formattedValue;
                  setValue('phoneNumber', formattedValue, { shouldValidate: true });
                }}
                className={fieldBase}
                placeholder="Type Here"
                maxLength={getMaxPhoneLength(p.countryCodeValue)}
              />
            </div>
          </div>
          <p className={errorClass}>{errors.countryCode?.message || errors.phoneNumber?.message}</p>
        </div>

        {/* Email */}
        <div>
          <label className={labelClass}>Email Address</label>
          <input
            type="email"
            {...register('email')}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.code === 'Space') {
                e.preventDefault();
              }
            }}
            onChange={(e) => {
              const cleanedValue = p.handleEmailInput(e.target.value);
              e.target.value = cleanedValue;
              setValue('email', cleanedValue, { shouldValidate: true });
            }}
            onPaste={(e) => {
              e.preventDefault();
              const pastedText = e.clipboardData.getData('text');
              const cleanedText = pastedText.replace(/\s/g, '');
              const input = e.target as HTMLInputElement;
              const start = input.selectionStart || 0;
              const end = input.selectionEnd || 0;
              const currentValue = input.value;
              const newValue = currentValue.substring(0, start) + cleanedText + currentValue.substring(end);
              input.value = newValue;
              setValue('email', newValue, { shouldValidate: true });
              const newCursorPos = start + cleanedText.length;
              input.setSelectionRange(newCursorPos, newCursorPos);
            }}
            className={fieldBase}
            placeholder="Type Here"
          />
          <p className={errorClass}>{errors.email?.message}</p>
        </div>

        {/* NIC / Passport ID (editable for retail) */}
        <div>
          <label className={labelClass}>
            {String(p.docType).toUpperCase().startsWith('PASS') ? 'Passport ID' : 'NIC Number'}
          </label>
          <input
            type="text"
            {...register('nic')}
            onChange={(e) => {
              const formattedValue = p.handleNicInput(e.target.value);
              e.target.value = formattedValue;
              setValue('nic', formattedValue, { shouldValidate: true });
            }}
            className={fieldBase}
            placeholder={String(p.docType).toUpperCase().startsWith('PASS') ? 'e.g. N1234567' : 'e.g. 199012345678 or 901234567V'}
            maxLength={String(p.docType).toUpperCase().startsWith('PASS') ? undefined : 12}
          />
          <p className={errorClass}>{errors.nic?.message}</p>
        </div>

        {/* Nearest City: editable once an order has been delivered */}
        <div>
          <label className={labelClass}>Nearest City</label>
          {isAvalabaleChange ? (
            <CityDropdown value={p.nearestCity || ''} onChange={p.handleCityChange} />
          ) : (
            <>
              <input
                type="text"
                value={p.nearestCity || ''}
                readOnly
                tabIndex={-1}
                className={fieldReadOnly}
                placeholder="Not selected"
              />
              <p className="flex items-center justify-start gap-1.5 text-[11px] md:text-[12px] text-[#4B5563] mt-1.5">
                <FaCircleExclamation className="shrink-0" />
                You&apos;ll be able to change the city to another once an order is delivered.
              </p>
            </>
          )}
        </div>
      </div>

      </fieldset>

      <div className="flex justify-end gap-2 sm:gap-3 mt-6">
        <button
          type="button"
          className={secondaryBtn(p.undoDisabled)}
          onClick={p.handleCancel}
          disabled={p.undoDisabled}
        >
          Undo Changes
        </button>
        <button
          type="submit"
          className={primaryBtn(p.saveDisabled)}
          onClick={p.handleSaveClick}
          disabled={p.saveDisabled}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
};

export default RetailPersonalDetails;
