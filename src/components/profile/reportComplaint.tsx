'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { FaCloudUploadAlt, FaTimes, FaAngleDown } from 'react-icons/fa';
import { RootState } from '@/store';
import ErrorPopup from '@/components/toast-messages/error-message';
import SuccessPopup from '@/components/toast-messages/success-message';
import Loader from '@/components/loader-spinner/Loader';
import { submitComplaint, fetchComplaintCategories, Category } from '@/services/auth-service';
import { UseFormRegister } from 'react-hook-form';

interface Complaint {
  id?: number;
  complaintCategoryId: number;
  complaint: string;
  images: { id?: number; url: string }[];
}

interface ReportComplaintFormProps {
  complaint?: Complaint;
  onClose?: () => void;
  onSuccess?: () => void; // 👈 New prop for refreshing the parent list
}

type FormData = {
  categoryId: string;
};

interface CustomDropdownProps {
  register?: UseFormRegister<FormData>;
  name: keyof FormData;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  withSearch?: boolean;
}

const CustomDropdown = ({ register, name, value, onChange, options, disabled, withSearch }: CustomDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && withSearch && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, withSearch]);

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setIsOpen(false);
    setSearchTerm('');
  };

  const filteredOptions = withSearch && searchTerm
    ? options.filter(option =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase())
    )
    : options;

  return (
    <div className="relative cursor-pointer" ref={dropdownRef}>
      {register && <input type="hidden" {...register(name)} value={value} />}

      <div
        className={`appearance-none border border-[#E2E8F0] bg-[#F8FAFC] cursor-pointer rounded-lg p-2 w-full h-[42px] text-[12px] md:text-[14px] pr-8 flex items-center justify-between text-[#334155] ${disabled ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span>
          {value && options.find((opt) => opt.value === value)?.label || 'Select Category'}
        </span>
        <FaAngleDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm pointer-events-none" />
      </div>

      {isOpen && (
        <div className="absolute z-[60] w-full bg-white border border-[#E2E8F0] rounded-lg mt-1 shadow-lg max-h-[300px] overflow-hidden">
          {withSearch && (
            <div className="sticky top-0 bg-white p-2 border-b border-[#E2E8F0]">
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                className="w-full p-2 text-[12px] md:text-[14px] border border-[#E2E8F0] rounded-md focus:outline-none focus:border-[#3E206D]"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <ul className="overflow-y-auto" style={{ maxHeight: withSearch ? '252px' : '300px' }}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <li
                  key={option.value}
                  className="p-2 text-[12px] md:text-[14px] cursor-pointer hover:bg-gray-100 text-[#334155]"
                  onClick={() => handleSelect(option.value)}
                >
                  {option.label}
                </li>
              ))
            ) : (
              <li className="p-2 text-[12px] md:text-[14px] text-gray-500 text-center">
                No results found
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

const ReportComplaintForm: React.FC<ReportComplaintFormProps> = ({ complaint, onClose, onSuccess }) => {
  const [categoryId, setCategoryId] = useState<string>('');
  const [complaintText, setComplaintText] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<{ id?: number; url: string }[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [imagesToDelete, setImagesToDelete] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  const { token, user } = useSelector((state: RootState) => state.auth);
  const userId = user?.id;

  const isFormValid = categoryId.trim() !== '' && complaintText.trim() !== '';

  const categoryOptions = categories
    .map((cat) => ({
      value: cat.id.toString(),
      label: cat.categoryEnglish,
    }))
    .sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    );

  useEffect(() => {
    const loadCategories = async () => {
      setIsLoading(true);
      try {
        const fetchedCategories = await fetchComplaintCategories();
        setCategories(fetchedCategories);
        if (fetchedCategories.length === 0) {
          setErrorMessage('Failed to load complaint categories. Please try again later.');
          setShowErrorPopup(true);
        }
      } catch (error: any) {
        setErrorMessage(error.message || 'Failed to load complaint categories.');
        setShowErrorPopup(true);
      } finally {
        setIsLoading(false);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    if (complaint && categories.length > 0) {
      const selectedCategory = categories.find((cat) => cat.id === complaint.complaintCategoryId);
      if (selectedCategory) {
        setCategoryId(selectedCategory.id.toString());
      } else {
        setCategoryId('');
        setErrorMessage('The selected complaint category is not available.');
        setShowErrorPopup(true);
      }
      setComplaintText(complaint.complaint || '');
      setExistingImages(complaint.images || []);
    }
  }, [complaint, categories]);

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const compressImage = (file: File, maxWidth = 1600, maxHeight = 1600, quality = 0.8): Promise<File> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;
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

        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Canvas toBlob failed'));
              return;
            }
            resolve(new File([blob], file.name, { type: outputType, lastModified: Date.now() }));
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const validImages: File[] = [];
      let hasInvalidType = false;
      let hasInvalidSize = false;
      let hasDuplicates = false;

      const allowedTypes = ['image/jpeg', 'image/png'];
      const allowedExtensions = ['jpg', 'jpeg', 'png'];

      filesArray.forEach((file) => {
        const fileExtension = file.name.split('.').pop()?.toLowerCase();
        const isValidType = allowedTypes.includes(file.type) && allowedExtensions.includes(fileExtension || '');
        const isValidSize = file.size <= 5 * 1024 * 1024;
        const isDuplicate = images.some((img) => img.name === file.name && img.size === file.size);

        if (isDuplicate) {
          hasDuplicates = true;
        } else if (!isValidType) {
          hasInvalidType = true;
        } else if (!isValidSize) {
          hasInvalidSize = true;
        } else {
          validImages.push(file);
        }
      });

      const totalImages = existingImages.length + images.length + validImages.length;

      if (totalImages > 6) {
        setErrorMessage('You can upload a maximum of 6 images.');
        setShowErrorPopup(true);
        e.target.value = '';
        return;
      }

      if (hasInvalidType) {
        setErrorMessage('Invalid file type. Please upload only JPEG or PNG images.');
        setShowErrorPopup(true);
      } else if (hasInvalidSize) {
        setErrorMessage('File size too large. Maximum size allowed is 5MB.');
        setShowErrorPopup(true);
      } else if (hasDuplicates) {
        setErrorMessage('You have already uploaded this image.');
        setShowErrorPopup(true);
      }

      if (validImages.length > 0) {
        const compressedImages = await Promise.all(
          validImages.map((file) =>
            compressImage(file).catch((err) => {
              console.error('Image compression failed, using original:', err);
              return file;
            }),
          ),
        );
        setImages((prev) => [...prev, ...compressedImages]);
      }

      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files) {
      const filesArray = Array.from(e.dataTransfer.files);
      const validImages: File[] = [];
      let hasInvalidFiles = false;
      let hasDuplicates = false;

      const allowedTypes = ['image/jpeg', 'image/png'];
      const allowedExtensions = ['jpg', 'jpeg', 'png'];

      filesArray.forEach((file) => {
        const fileExtension = file.name.split('.').pop()?.toLowerCase();
        const isValidType = allowedTypes.includes(file.type) && allowedExtensions.includes(fileExtension || '');
        const isValidSize = file.size <= 5 * 1024 * 1024;
        const isDuplicate = images.some((img) => img.name === file.name && img.size === file.size);

        if (isDuplicate) {
          hasDuplicates = true;
        } else if (!isValidType || !isValidSize) {
          hasInvalidFiles = true;
        } else {
          validImages.push(file);
        }
      });

      const totalImages = existingImages.length + images.length + validImages.length;

      if (totalImages > 6) {
        setErrorMessage('You can upload a maximum of 6 images.');
        setShowErrorPopup(true);
        return;
      }

      if (hasDuplicates && hasInvalidFiles) {
        setErrorMessage('You have already uploaded some of these images. Some files were also invalid (unsupported type or too large). Max size: 5MB.');
        setShowErrorPopup(true);
      } else if (hasDuplicates) {
        setErrorMessage('You have already uploaded one or more of these images.');
        setShowErrorPopup(true);
      } else if (hasInvalidFiles) {
        setErrorMessage('Some files were invalid (unsupported type or too large). Max size: 5MB.');
        setShowErrorPopup(true);
      }

      if (validImages.length > 0) {
        const compressedImages = await Promise.all(
          validImages.map((file) =>
            compressImage(file).catch((err) => {
              console.error('Image compression failed, using original:', err);
              return file;
            }),
          ),
        );
        setImages((prev) => [...prev, ...compressedImages]);
      }
    }
  };

  // Resets fields ONLY (does not close the popup)
  const clearForm = () => {
    setCategoryId('');
    setComplaintText('');
    setImages([]);
    setExistingImages([]);
    setImagesToDelete([]);
    setErrorMessage('');
    setShowErrorPopup(false);
    setShowSuccessPopup(false);
  };

  // Cancel button handler — clears fields AND closes the popup
  const handleCancel = () => {
    clearForm();
    if (onClose) onClose();
  };

  const sendForm = async () => {
    if (!isFormValid) return;

    setIsLoading(true);
    setErrorMessage('');
    setShowErrorPopup(false);
    setSuccessMessage('');
    setShowSuccessPopup(false);

    if (!userId || !token) {
      setErrorMessage('You are not authenticated. Please log in first.');
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    try {
      const payload = {
        userId,
        token,
        complaintCategoryId: parseInt(categoryId),
        complaint: complaintText,
        images,
        imagesToDelete,
        complaintId: complaint?.id,
      };

      await submitComplaint(payload);

      setSuccessMessage(
        `Complaint ${complaint?.id ? 'updated' : 'submitted'} successfully! Your feedback has been recorded. Thank you!`
      );

      window.scrollTo({ top: 0, behavior: 'smooth' });
      setShowSuccessPopup(true);

      setTimeout(() => {
        clearForm();
        setIsLoading(false);

        // 👇 Notify parent so it can refresh the backend list AND close the modal
        if (onSuccess) {
          onSuccess();
        } else if (onClose) {
          onClose();
        }
      }, 3000);
    } catch (error: any) {
      console.error('Form submission error:', error);
      setErrorMessage(error.message || 'An error occurred while processing the complaint.');
      setShowErrorPopup(true);
      setIsLoading(false);
    }
  };

  const removeImage = (index: number, isExisting: boolean, imageId?: number) => {
    if (isExisting && imageId) {
      setExistingImages((prev) => prev.filter((_, i) => i !== index));
      setImagesToDelete((prev) => [...prev, imageId]);
    } else {
      setImages((prev) => prev.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="relative w-full">
      <Loader isVisible={isLoading} />
      <ErrorPopup
        isVisible={showErrorPopup}
        onClose={() => setShowErrorPopup(false)}
        title="Error"
        description={errorMessage}
      />
      <SuccessPopup
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Success"
        description={successMessage}
        duration={3000}
      />

      {/* Header Content */}
      <div className="px-6 pt-6 pb-4">
        <h2 className="font-semibold text-lg md:text-xl text-gray-900">
          {complaint?.id ? 'Update Complaint' : 'Report a Complaint'}
        </h2>
        <div className="border-t border-[#E2E8F0] mt-3" />
      </div>

      {/* Form Body */}
      <div className="px-6 pb-24 md:pb-6">
        {/* Complaint Category Dropdown */}
        <div className="mb-5">
          <label
            htmlFor="complaint-category"
            className="block text-[13px] font-medium text-[#475569] mb-1.5"
          >
            Complaint Category
          </label>
          <div className="relative w-full">
            <CustomDropdown
              name="categoryId"
              value={categoryId}
              onChange={setCategoryId}
              options={categoryOptions}
              disabled={isLoading}
              withSearch={true}
            />
          </div>
        </div>

        {/* Complaint Textarea */}
        <div className="mb-5">
          <label
            htmlFor="complaint-text"
            className="block text-[13px] font-medium text-[#475569] mb-1.5"
          >
            Please explain the complaint
          </label>
          <textarea
            id="complaint-text"
            value={complaintText}
            onChange={(e) => {
              const value = e.target.value;
              if (value.length === 1 && value !== value.toUpperCase()) {
                setComplaintText(value.charAt(0).toUpperCase());
              } else {
                setComplaintText(value);
              }
            }}
            className={`border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg p-3 w-full h-32 text-[13px] text-[#334155] font-normal resize-none focus:ring-1 focus:ring-[#3E206D] focus:border-[#3E206D] ${
              isLoading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            placeholder="Type here.."
            disabled={isLoading}
          />
        </div>

        {/* Image Upload and Preview */}
        <div className="flex flex-col lg:flex-row gap-5 mb-6">
          <div className="flex-1">
            <label
              className={`min-h-[160px] border-2 border-dashed border-[#E2E8F0] rounded-xl flex flex-col items-center justify-center text-center transition-colors bg-white ${
                isDragging ? 'bg-blue-50 border-blue-300' : ''
              } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <FaCloudUploadAlt className="text-3xl text-[#94A3B8] mb-2" />
              <span className="text-[12px] md:text-[13px] font-medium text-[#64748B] px-4 leading-relaxed">
                Click or drag files here to upload <br /> one or more photos.
              </span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png"
                className="hidden"
                onChange={handleImageUpload}
                disabled={isLoading}
              />
            </label>
          </div>

          <div className="flex-1 min-h-[160px] border border-[#E2E8F0] rounded-xl px-3 py-3 text-center text-[12px] md:text-[13px] font-medium text-[#848D95] flex items-center justify-center bg-white">
            {images.length === 0 && existingImages.length === 0 ? (
              <span className="text-[#94A3B8] italic">
                -- No photos added to preview --
              </span>
            ) : (
              <div className="grid grid-cols-3 gap-2 w-full justify-items-center">
                {existingImages.map((img, i) => (
                  <div key={`existing-${i}`} className="relative w-16 h-16">
                    <img
                      src={img.url}
                      alt={`Existing image ${i}`}
                      className="w-full h-full object-cover rounded-md border border-gray-200"
                    />
                    <button
                      onClick={(e) => { e.preventDefault(); removeImage(i, true, img.id); }}
                      className={`absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center cursor-pointer bg-red-500 rounded-full text-white hover:bg-red-600 shadow-sm ${
                        isLoading ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                      disabled={isLoading}
                    >
                      <FaTimes className="text-[10px]" />
                    </button>
                  </div>
                ))}
                {images.map((img, i) => (
                  <div key={`new-${i}`} className="relative w-16 h-16">
                    <img
                      src={URL.createObjectURL(img)}
                      alt={img.name}
                      className="w-full h-full object-cover rounded-md border border-gray-200"
                    />
                    <button
                      onClick={(e) => { e.preventDefault(); removeImage(i, false); }}
                      className={`absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center cursor-pointer bg-red-500 rounded-full text-white hover:bg-red-600 shadow-sm ${
                        isLoading ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                      disabled={isLoading}
                    >
                      <FaTimes className="text-[10px]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Footer for Buttons */}
      <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-[#E2E8F0] rounded-b-xl flex justify-end gap-3 mt-auto">
        <button
          type="button"
          className={`px-6 py-2 text-[14px] font-medium rounded-lg text-white bg-[#64748B] hover:bg-[#475569] transition-colors ${
            isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
          }`}
          onClick={handleCancel}
          disabled={isLoading}
        >
          Cancel
        </button>

        <button
          type="submit"
          className={`px-6 py-2 text-[14px] font-medium rounded-lg transition-colors ${
            isLoading
              ? 'opacity-50 cursor-not-allowed bg-[#FF5722] text-white'
              : !isFormValid
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-[#FF5722] hover:bg-[#E64A19] text-white cursor-pointer'
          }`}
          onClick={sendForm}
          disabled={isLoading || !isFormValid}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ReportComplaintForm;