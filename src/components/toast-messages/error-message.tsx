import React, { useState, useEffect } from 'react';

type ErrorPopupProps = {
    isVisible: boolean;
    onClose?: () => void;
    title?: string;
    description?: string;
    duration?: number;
};

const ErrorPopup = ({
    isVisible,
    onClose,
    title = "Oops!",
    description = "Incorrect password, Please try again!",
    duration = 3000
}: ErrorPopupProps) => {
    const [show, setShow] = useState(false);
    const [animate, setAnimate] = useState(false);

    useEffect(() => {
        if (isVisible) {
            setShow(true);
            // Trigger animation after component mounts
            setTimeout(() => setAnimate(true), 50);

            // Auto close after duration
            if (duration > 0) {
                setTimeout(() => {
                    handleClose();
                }, duration);
            }
        }
    }, [isVisible, duration]);

    const handleClose = () => {
        setAnimate(false);
        setTimeout(() => {
            setShow(false);
            onClose?.();
        }, 300);
    };

    if (!show) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4">
            <style>{`
                @keyframes error-popup-shake {
                    0%, 100% { transform: translateX(0) rotate(0deg); }
                    15%, 45%, 75% { transform: translateX(-7px) rotate(-1deg); }
                    30%, 60%, 90% { transform: translateX(7px) rotate(1deg); }
                }
            `}</style>

            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black transition-opacity duration-300 ${animate ? 'opacity-40' : 'opacity-0'
                    }`}
                onClick={handleClose}
            />

            {/* Popup Container */}
            <div
                className={`relative w-full max-w-[440px] rounded-[28px] bg-white px-8 pb-9 pt-7 text-center shadow-2xl transform transition-all duration-500 ease-out ${animate
                    ? 'scale-100 opacity-100 translate-y-0'
                    : 'scale-75 opacity-0 translate-y-8'
                    }`}
                style={animate ? {
                    animation: 'error-popup-shake 0.65s ease-in-out 0.55s 1',
                    transformOrigin: 'center'
                } : undefined}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close"
                    className={`absolute cursor-pointer right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#596579] text-white transition-all duration-200 hover:bg-[#46536a] ${
                        animate ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <path
                            d="M18 6L6 18M6 6L18 18"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </button>

                <h2
                    className={`text-xl font-bold text-black transition-all duration-500 ease-out ${
                        animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                    style={{ transitionDelay: '0.15s' }}
                >
                    {title}
                </h2>

                {/* Error Icon */}
                <div className="mt-6 flex justify-center">
                    <div
                        className={`relative flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#fff3eb] transition-all duration-700 ease-out ${
                            animate ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
                        }`}
                    >
                        <div className="absolute inset-[6px] rounded-full bg-[#ffe1cf]" />
                        <div className="relative flex h-[62px] w-[62px] items-center justify-center rounded-full bg-[#ff8c35]">
                            <span className="mb-1 text-[48px] font-bold leading-none text-white">
                                !
                            </span>
                        </div>
                    </div>
                </div>

                {description && (
                    <p
                        className={`mx-auto mt-6 max-w-[280px] text-lg leading-snug text-[#53627a] transition-all duration-500 ease-out ${
                            animate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                        }`}
                        style={{ transitionDelay: '0.4s' }}
                    >
                        {description}
                    </p>
                )}
            </div>
        </div>
    );
};

export default ErrorPopup;