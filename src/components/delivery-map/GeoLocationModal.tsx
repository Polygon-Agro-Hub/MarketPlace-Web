import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, AlertCircle, LocateFixed, Crosshair, ArrowRight } from 'lucide-react';

// Orange drop-off pin used for the selected location
const DROP_PIN_ICON = L.divIcon({
    className: '',
    html: '<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,0.25))"><path d="M17 0C7.6 0 0 7.4 0 16.6 0 29 17 44 17 44s17-15 17-27.4C34 7.4 26.4 0 17 0z" fill="#FF6232"/><circle cx="17" cy="16.5" r="7" fill="#fff"/></svg>',
    iconSize: [34, 44],
    iconAnchor: [17, 44],
    popupAnchor: [0, -40],
});

const formatCoord = (value: number, pos: string, neg: string) =>
    `${Math.abs(value).toFixed(4)}° ${value >= 0 ? pos : neg}`;

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Hoisted so the default value keeps the same reference between renders
const DEFAULT_CENTER: [number, number] = [6.9271, 79.8612];

interface GeoLocationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLocationSelect: (lat: number, lng: number) => void;
    initialCenter?: [number, number];
    savedLocation?: [number, number] | null;
    mode?: 'attach' | 'reattach';
    viewOnly?: boolean;
}

const GeoLocationModal: React.FC<GeoLocationModalProps> = ({
    isOpen,
    onClose,
    onLocationSelect,
    initialCenter = DEFAULT_CENTER,
    savedLocation = null,
    mode = 'attach',
    viewOnly = false
}) => {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const markerRef = useRef<L.Marker | null>(null);
    const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null);
    const [isLocating, setIsLocating] = useState(false);
    const [locationError, setLocationError] = useState<string>('');
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    // Use primitives as effect dependencies so a new array reference
    // from the parent doesn't destroy and recreate the map on every render
    const savedLat = savedLocation?.[0];
    const savedLng = savedLocation?.[1];
    const initialLat = initialCenter[0];
    const initialLng = initialCenter[1];

    useEffect(() => {
        if (!isOpen || !mapRef.current) return;

        const hasSaved = savedLat !== undefined && savedLng !== undefined;
        const center: [number, number] = hasSaved
            ? [savedLat as number, savedLng as number]
            : [initialLat, initialLng];

        const map = L.map(mapRef.current).setView(center, hasSaved ? 15 : 13);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        mapInstanceRef.current = map;

        // If there's a saved location, show it immediately
        if (hasSaved) {
            updateMarker(savedLat as number, savedLng as number, false);
        }

        // Only allow map clicks if not in viewOnly mode
        if (!viewOnly) {
            map.on('click', (e: L.LeafletMouseEvent) => {
                const { lat, lng } = e.latlng;
                updateMarker(lat, lng);
                setLocationError('');
            });
        }

        // Make sure tiles render correctly after the modal has mounted
        const resizeTimer = setTimeout(() => map.invalidateSize(), 100);

        return () => {
            clearTimeout(resizeTimer);
            map.remove();
            mapInstanceRef.current = null;
            markerRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, savedLat, savedLng, initialLat, initialLng, viewOnly]);

    // Reset transient state whenever the modal closes
    useEffect(() => {
        if (!isOpen) {
            setSelectedLocation(null);
            setLocationError('');
            setIsLocating(false);
        }
    }, [isOpen]);

    // Auto-close success modal after 5 seconds
    useEffect(() => {
        if (showSuccessModal) {
            const timer = setTimeout(() => {
                handleSuccessModalClose();
            }, 5000);

            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showSuccessModal]);

    const updateMarker = (lat: number, lng: number, showPopup: boolean = true) => {
        if (!mapInstanceRef.current) return;

        // Remove existing marker if any
        if (markerRef.current) {
            mapInstanceRef.current.removeLayer(markerRef.current);
        }

        // Add new marker
        const marker = L.marker([lat, lng], { icon: DROP_PIN_ICON })
            .addTo(mapInstanceRef.current);

        // Only show popup if not in viewOnly mode and showPopup is true
        if (!viewOnly && showPopup) {
            marker.bindPopup('Close to Reselect the location ').openPopup();
        }

        markerRef.current = marker;
        setSelectedLocation([lat, lng]);
        mapInstanceRef.current.setView([lat, lng], 15);
    };

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocationError('Geolocation is not supported by your browser. Please select your location manually on the map.');
            return;
        }

        setIsLocating(true);
        setLocationError('');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                updateMarker(lat, lng);
                setIsLocating(false);
                setLocationError('');
            },
            (error) => {
                console.error('Geolocation error:', error);
                setIsLocating(false);

                let errorMessage = '';
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Location access denied. Please enable location permissions in your browser settings and try again, or select your location manually on the map.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Location information is unavailable. Please check your device settings and try again, or select your location manually on the map.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Location request timed out. Please try again or select your location manually on the map.';
                        break;
                    default:
                        errorMessage = 'Unable to retrieve your location. Please ensure location services are enabled and try again, or select your location manually on the map.';
                }

                setLocationError(errorMessage);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    const handleConfirm = (e?: React.MouseEvent<HTMLButtonElement>) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (selectedLocation) {
            onLocationSelect(selectedLocation[0], selectedLocation[1]);
            setShowSuccessModal(true);
        }
    };

    const handleSuccessModalClose = () => {
        setShowSuccessModal(false);
        onClose();
    };

    if (!isOpen || typeof document === 'undefined') return null;

    // Rendered through a portal so no parent stacking context
    // (transform, filter, overflow, z-index) can trap it under the site header
    return createPortal(
        <>
            {/* Success Modal */}
            {showSuccessModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[110] p-4">
                    <div className="bg-white p-6 sm:p-8 rounded-2xl text-center w-full max-w-md shadow-xl mx-4">
                        {/* Success Icon with Animation */}
                        <div className="flex justify-center mb-4">
                            <div className="relative w-20 h-20 sm:w-28 sm:h-28">
                                {/* Animated Circle */}
                                <div
                                    className="absolute inset-0 rounded-full border-4 border-[#FF6232] scale-100 opacity-100 transition-all duration-700 ease-out"
                                    style={{
                                        transformOrigin: 'center',
                                        animationDelay: '0.2s'
                                    }}
                                />

                                {/* Animated Checkmark */}
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <svg
                                        className="w-10 h-10 sm:w-14 sm:h-14 text-[#FF6232]"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                    >
                                        <path
                                            className="opacity-100 transition-all duration-700 ease-out"
                                            d="M20 6L9 17L4 12"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            style={{
                                                strokeDasharray: '20',
                                                strokeDashoffset: '0',
                                                transitionDelay: '0.6s'
                                            }}
                                        />
                                    </svg>
                                </div>

                                {/* Pulse Animation */}
                                <div
                                    className="absolute inset-0 rounded-full bg-[#FF6232] scale-125 opacity-0 transition-all duration-1000"
                                    style={{
                                        animationDelay: '0.8s'
                                    }}
                                />
                            </div>
                        </div>

                        <h2 className="text-lg sm:text-xl font-bold mb-2 text-gray-900">
                            Successful!
                        </h2>
                        <p className="text-sm sm:text-base text-gray-500 mb-6">
                            Your geo location has been attached successfully.
                        </p>

                        <button
                            type="button"
                            onClick={handleSuccessModalClose}
                            className="w-full sm:w-auto px-6 py-2 bg-[#F3F4F7] rounded-full hover:bg-[#e1e2e5] transition cursor-pointer text-gray-700 font-medium text-sm sm:text-base"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Main Modal */}
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-2 sm:p-4">
                <div className="bg-white rounded-[20px] shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E4E1F5] flex-shrink-0">
                        <div className="flex items-start gap-3 min-w-0">
                            <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#FFD3C4] bg-[#FFF4F0] text-[#FF6232]">
                                <Crosshair size={18} />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-xl font-bold text-[#111827]">
                                    {viewOnly
                                        ? 'View Your Saved Location'
                                        : mode === 'reattach'
                                            ? 'Reattach Geo Location'
                                            : 'Attach Geo Location'}
                                </h2>
                                <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
                                    {viewOnly
                                        ? 'This is the drop-off coordinate saved for this address.'
                                        : mode === 'reattach'
                                            ? 'Your current location is shown. Select a new spot to replace it, or confirm to keep it.'
                                            : 'Tap or drag anywhere on the map to set your exact doorstep coordinate for delivery.'}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5A6472] text-white hover:bg-[#4B5563] transition-colors cursor-pointer"
                            aria-label="Close"
                        >
                            <X size={16} strokeWidth={2.5} />
                        </button>
                    </div>

                    {/* Content - Scrollable */}
                    <div className="overflow-y-auto flex-1">
                        {/* Location Error Alert */}
                        {locationError && (
                            <div className="m-3 sm:m-4 p-3 sm:p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-2 sm:gap-3">
                                <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                                <div className="flex-1">
                                    <p className="text-xs sm:text-sm text-amber-800">{locationError}</p>
                                    {locationError.includes('denied') && (
                                        <p className="text-xs text-amber-700 mt-2 leading-relaxed">
                                            <strong>To enable location:</strong><br />
                                            • Chrome/Edge: Click the lock icon in the address bar → Site settings → Location → Allow<br />
                                            • Firefox: Click the shield icon → Permissions → Location → Allow<br />
                                            • Safari: Go to Settings → Safari → Location → Allow
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="relative">
                            <div
                                ref={mapRef}
                                className="w-full h-[220px] sm:h-[280px] md:h-[320px]"
                            />
                            {selectedLocation && (
                                <div className="pointer-events-none absolute left-1/2 top-3 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#111827] px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-lg flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                                    Live Pin:
                                    <span className="text-[#FFB59C]">
                                        {formatCoord(selectedLocation[0], 'N', 'S')}, {formatCoord(selectedLocation[1], 'E', 'W')}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Actions - Hide when viewOnly is true */}
                    {!viewOnly && (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 bg-[#F8F7FF] px-4 sm:px-5 py-3 sm:py-4 border-t border-[#E4E1F5] flex-shrink-0">
                            <button
                                type="button"
                                onClick={handleGetCurrentLocation}
                                disabled={isLocating}
                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111827] px-5 h-[40px] text-white text-sm sm:text-base font-medium hover:bg-black transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed cursor-pointer"
                            >
                                <LocateFixed size={16} />
                                <span className="truncate">{isLocating ? 'Locating...' : 'Reset to Current Location'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleConfirm}
                                disabled={!selectedLocation}
                                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF6232] px-6 h-[40px] text-white text-sm sm:text-base font-medium shadow-[0_6px_16px_rgba(255,98,50,0.28)] hover:bg-[#F0521F] transition-colors disabled:bg-gray-300 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                            >
                                {mode === 'reattach' ? 'Update Location' : 'Confirm Location'}
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>,
        document.body
    );
};

export default GeoLocationModal;
