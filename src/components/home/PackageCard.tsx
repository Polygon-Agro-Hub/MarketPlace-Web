import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import type { PackageType } from '@/components/package-subscription-components/subscriptionPlans';

interface PackageProps {
  packageItem: {
    id: number;
    displayName: string;
    description: string;
    image: string;
    subTotal: number | string;
    packageType?: PackageType;
  };
  isAddedToCart?: boolean;
  /** Opens the package popup (ViewPackagePopup) */
  onPackageClick: (packageId: number) => void;
  onShowLoginPopup: () => void;
}

/**
 * Shows text centered on a single line.
 * If the text is wider than its container (i.e. it would wrap to 2 lines),
 * it scrolls slowly as a marquee so the user can read the full name.
 */
const MarqueeText: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const check = () => {
      if (!containerRef.current || !measureRef.current) return;
      setIsOverflowing(measureRef.current.offsetWidth > containerRef.current.clientWidth + 1);
    };

    check();

    const observer = new ResizeObserver(check);
    if (containerRef.current) observer.observe(containerRef.current);
    if (measureRef.current) observer.observe(measureRef.current);

    return () => observer.disconnect();
  }, [text]);

  // Slower for longer names (minimum 8s per loop)
  const duration = Math.max(8, text.length * 0.25);

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden whitespace-nowrap ${className}`}
      title={text}
    >
      {/* Hidden element used only to measure the real single-line text width */}
      <span
        ref={measureRef}
        aria-hidden="true"
        className="invisible absolute left-0 top-0 inline-block whitespace-nowrap pointer-events-none"
      >
        {text}
      </span>

      {isOverflowing ? (
        <div
          className="pkg-marquee-track"
          style={{ animationDuration: `${duration}s` }}
        >
          <span className="pr-8">{text}</span>
          <span className="pr-8" aria-hidden="true">{text}</span>
        </div>
      ) : (
        <span className="block text-left">{text}</span>
      )}

      <style>{`
        @keyframes pkg-marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        .pkg-marquee-track {
          display: inline-flex;
          width: max-content;
          animation-name: pkg-marquee;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .pkg-marquee-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .pkg-marquee-track { animation: none; }
        }
      `}</style>
    </div>
  );
};

const PackageCard: React.FC<PackageProps> = ({
  packageItem,
  isAddedToCart = false,
  onPackageClick,
  onShowLoginPopup
}) => {
  const token = useSelector((state: RootState) => state.auth.token) as string | null;
  // FIX: typed as object | null, not string | null — avoids silent truthy/falsy bugs
  const user = useSelector((state: RootState) => state.auth.user) as object | null;

  // Only one-time packages lock once they are in the cart. A recurring package
  // can still be subscribed to even when its Trial Pack is already in the cart.
  const isLocked = isAddedToCart && packageItem.packageType !== 'Recurring';

  // "+" button: guests get the login popup; logged-in users get the package popup
  // (add to cart / choose a subscription plan now happens inside ViewPackagePopup).
  const handlePackageActionClick = () => {
    if (!token || !user) {
      onShowLoginPopup();
      return;
    }

    onPackageClick(packageItem.id);
  };

  const formatPrice = (price: number | string): string => {
    const fixedPrice = Number(price).toFixed(2);
    const [integerPart, decimalPart] = fixedPrice.split('.');
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decimalPart === '00'
      ? formattedInteger
      : `${formattedInteger}.${decimalPart}`;
  };

  return (
    <div className="w-full h-full">
        <div
          className="flex h-[400px] w-[320px] min-h-0 flex-col overflow-hidden rounded-2xl border border-[#dedeea] bg-white shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#d2d2e2] hover:shadow-[0_16px_32px_-14px_rgba(23,29,39,0.3)] cursor-pointer min-[641px]:h-full min-[641px]:w-full min-[641px]:min-h-[350px]"
          onClick={() => onPackageClick(packageItem.id)}
        >
          <div className="h-[170px] w-[320px] shrink-0 overflow-hidden min-[641px]:aspect-[16/9] min-[641px]:h-auto min-[641px]:w-full">
            <Image
              src={packageItem.image}
              alt={packageItem.displayName}
              width={400}
              height={250}
              className="w-full h-full object-contain bg-white transition-transform duration-500 ease-out hover:scale-105"
              style={{ objectPosition: 'center' }}
            />
          </div>

          <div className="flex flex-1 flex-col px-5 pb-5 pt-5 sm:px-5 sm:pb-4 sm:pt-4">
            <MarqueeText
              text={packageItem.displayName}
              className="mb-2 text-left text-lg font-bold leading-tight text-[#171d27] sm:text-lg"
            />
            <p
              className="mb-3 line-clamp-1 min-h-[1.55em] text-sm leading-[1.55] text-[#46536a] sm:line-clamp-2 sm:min-h-[2.8em] sm:text-sm"
              title={packageItem.description}
            >
              {packageItem.description}
            </p>
            <div className="mt-auto">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-base font-bold text-[#171d27] sm:text-base">
                  Rs. {formatPrice(packageItem.subTotal)}
                  <span className="ml-1 text-sm font-normal text-[#46536a]">/ basket</span>
                </p>
                <button
                  type="button"
                  className="shrink-0 cursor-pointer text-xs font-medium text-[#ff5635] underline sm:text-xs sm:no-underline sm:hover:underline"
                  onClick={(event) => {
                    event.stopPropagation();
                    onPackageClick(packageItem.id);
                  }}
                >
                  What&apos;s inside?
                </button>
              </div>
              <button
                type="button"
                disabled={isLocked}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors sm:text-sm ${
                  isLocked
                    ? "cursor-default bg-[#FFEAE4] text-[#FF6338]"
                    : "cursor-pointer bg-[#171d27] text-white hover:bg-[#303946]"
                }`}
                onClick={(event) => {
                  event.stopPropagation();
                  handlePackageActionClick();
                }}
              >
                {isLocked ? (
                  <>
                    Added to the Cart
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  `Add ${packageItem.displayName} +`
                )}
              </button>
            </div>
          </div>
        </div>
    </div>
  );
};

export default PackageCard;