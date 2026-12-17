'use client';

import React from 'react';
import ProfilePhotoRow from './ProfilePhotoRow';
import type { PersonalDetailsViewProps } from './types';
import {
  cardClass, cardTitleClass, cardSubTitleClass, labelClass, fieldReadOnly,
  codeBoxClass, gridClass, LockedTooltip,
} from './shared';

const WholesalePersonalDetails = (p: PersonalDetailsViewProps) => {
  const { register } = p;
  const pill = `${fieldReadOnly} text-center px-2`;

  return (
    <div className={cardClass}>
      <h2 className={cardTitleClass}>Personal Details</h2>
      <p className={cardSubTitleClass}>Update your profile photo.</p>

      <ProfilePhotoRow previewURL={p.previewURL} initials={p.initials} onFileChange={p.handleFileChange} onUpload={p.handlePhotoUpload} uploadDisabled={p.uploadDisabled} locked={p.lockPhoto} />

      <div className={gridClass}>
        <LockedTooltip locked={true}>
          <div className="flex gap-2 sm:gap-3">
            <div className={codeBoxClass}>
              <label className={labelClass}>Title</label>
              <input {...register('title')} readOnly tabIndex={-1} className={pill} />
            </div>
            <div className="flex-1 min-w-0">
              <label className={labelClass}>First Name</label>
              <input {...register('firstName')} readOnly tabIndex={-1} className={fieldReadOnly} />
            </div>
          </div>
        </LockedTooltip>

        <LockedTooltip locked={true}>
          <label className={labelClass}>Last Name</label>
          <input {...register('lastName')} readOnly tabIndex={-1} className={fieldReadOnly} />
        </LockedTooltip>

        <LockedTooltip locked={true}>
          <div className="flex gap-2 sm:gap-3">
            <div className={codeBoxClass}>
              <label className={labelClass}>Code</label>
              <input {...register('countryCode')} readOnly tabIndex={-1} className={pill} />
            </div>
            <div className="flex-1 min-w-0">
              <label className={labelClass}>Mobile Number</label>
              <input {...register('phoneNumber')} readOnly tabIndex={-1} className={fieldReadOnly} />
            </div>
          </div>
        </LockedTooltip>

        <LockedTooltip locked={true}>
          <label className={labelClass}>Email Address</label>
          <input type="email" {...register('email')} readOnly tabIndex={-1} className={fieldReadOnly} />
        </LockedTooltip>

        <LockedTooltip locked={true}>
          <label className={labelClass}>Company Name</label>
          <input {...register('companyName')} readOnly tabIndex={-1} className={fieldReadOnly} />
        </LockedTooltip>

        <LockedTooltip locked={true}>
          <div className="flex gap-2 sm:gap-3">
            <div className={codeBoxClass}>
              <label className={labelClass}>Code</label>
              <input {...register('companyPhoneCode')} readOnly tabIndex={-1} className={pill} />
            </div>
            <div className="flex-1 min-w-0">
              <label className={labelClass}>Mobile Number</label>
              <input {...register('companyPhone')} readOnly tabIndex={-1} className={fieldReadOnly} />
            </div>
          </div>
        </LockedTooltip>

        <LockedTooltip locked={true} message="NIC / Passport ID cannot be edited.">
          <label className={labelClass}>
            {String(p.docType).toUpperCase().startsWith('PASS') ? 'Passport ID' : 'NIC Number'}
          </label>
          <input type="text" value={p.nic} readOnly tabIndex={-1} className={fieldReadOnly} placeholder="Not provided" />
        </LockedTooltip>

        <div>
          <label className={labelClass}>Nearest City</label>
          <input type="text" value={p.nearestCity || ''} readOnly tabIndex={-1} className={fieldReadOnly} placeholder="Not selected" />
        </div>
      </div>
    </div>
  );
};

export default WholesalePersonalDetails;
