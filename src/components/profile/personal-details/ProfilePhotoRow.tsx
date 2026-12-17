'use client';

import React from 'react';
import { FiCamera } from 'react-icons/fi';
import { primaryBtn } from './shared';

interface ProfilePhotoRowProps {
  previewURL: string | null;
  initials: string;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpload: () => void;
  uploadDisabled: boolean;
  /** Another section has unsaved changes, so the photo can't be changed now. */
  locked?: boolean;
}

const INPUT_ID = 'profile-photo-input';

/** The avatar's camera icon picks a photo; "Upload Photo" saves the picked one. */
const ProfilePhotoRow = ({ previewURL, initials, onFileChange, onUpload, uploadDisabled, locked = false }: ProfilePhotoRowProps) => (
  <div className="flex items-center gap-3 sm:gap-4 mt-5 pb-5 border-b border-[#E4E1F5]">
    <div className="relative w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] shrink-0">
      {previewURL ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewURL} alt="Profile" className="w-full h-full object-cover rounded-full" />
      ) : (
        <div className="w-full h-full rounded-full bg-[#FF6232] text-white flex items-center justify-center text-[14px] font-medium">
          {initials || 'U'}
        </div>
      )}
      <label
        htmlFor={INPUT_ID}
        title="Upload new picture"
        className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#111827] border-2 border-white text-white flex items-center justify-center transition ${
          locked ? 'pointer-events-none opacity-50' : 'cursor-pointer hover:bg-[#374151]'
        }`}
      >
        <FiCamera className="text-[11px]" />
      </label>
    </div>

    <div className="flex flex-col flex-1 min-w-0">
      <span className="font-medium text-[14px] md:text-[18px] text-[#111827]">Profile Photo</span>
      <span className="text-[12px] md:text-[14px] text-[#4B5563]">JPG, JPEG or PNG, max 15MB</span>
    </div>

    <button
      type="button"
      onClick={onUpload}
      disabled={uploadDisabled}
      className={`shrink-0 ${primaryBtn(uploadDisabled)}`}
    >
      Upload Photo
    </button>

    <input
      id={INPUT_ID}
      type="file"
      accept=".png,.jpg,.jpeg"
      onChange={onFileChange}
      disabled={locked}
      className="hidden"
    />
  </div>
);

export default ProfilePhotoRow;
