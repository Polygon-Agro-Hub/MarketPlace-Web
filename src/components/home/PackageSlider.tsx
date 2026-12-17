import React, { useState, useEffect, useRef } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import {
  ChevronLeft,
  ChevronRight,
  Scale,
  SlidersHorizontal,
  Truck,
} from "lucide-react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import PackageCard from "./PackageCard";
import ViewPackagePopup from "@/components/package-subscription-components/ViewPackagePopup";
import type { PackageType } from "@/components/package-subscription-components/subscriptionPlans";
import { getPackageDetails } from "@/services/product-service";
import { getUserCart } from "@/services/cart-service";
import { useViewport } from "./hooks/useViewport";
import SuccessPopup from "../../components/toast-messages/success-message";
import ErrorPopup from "../../components/toast-messages/error-message";
import GuestLoginPopup from "@/components/toast-messages/guest-login-popup";
import Loader from "@/components/loader-spinner/Loader";

interface Package {
  id: number;
  displayName: string;
  description: string;
  image: string;
  subTotal: number | string;
  packageType?: PackageType;
}

interface packagesProps {
  productData: Package[];
}

type ArrowProps = { onClick?: React.MouseEventHandler<HTMLButtonElement> };

const NextArrow = (props: ArrowProps) => {
  const { onClick } = props;
  return (
    <button
      onClick={onClick}
      className="absolute right-[-12px] lg:right-[-24px] top-1/2 z-10 hidden -translate-y-1/2 transform rounded-full bg-gray-200 p-2 shadow-lg hover:bg-gray-100 focus:outline-none cursor-pointer sm:block lg:p-3"
      aria-label="Next"
    >
      <ChevronRight className="h-6 w-6 text-gray-500" />
    </button>
  );
};

const PrevArrow = (props: ArrowProps) => {
  const { onClick } = props;
  return (
    <button
      onClick={onClick}
      className="absolute left-[-12px] lg:left-[-24px] top-1/2 z-10 hidden -translate-y-1/2 transform rounded-full bg-gray-200 p-2 shadow-lg hover:bg-gray-100 focus:outline-none cursor-pointer sm:block lg:p-3"
      aria-label="Previous"
    >
      <ChevronLeft className="h-6 w-6 text-gray-500" />
    </button>
  );
};

const PackageSlider: React.FC<packagesProps> = ({ productData }) => {
  const { isMobile } = useViewport();
  const token = useSelector((state: RootState) => state.auth.token);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(
    null,
  );
  const [packageDetails, setPackageDetails] = useState<React.ComponentProps<typeof ViewPackagePopup>["packageDetails"]>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  // Package whose details are being fetched; the popup opens only once they are ready
  const [openingPackageId, setOpeningPackageId] = useState<number | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [addedPackageIds, setAddedPackageIds] = useState<number[]>([]);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<Slider | null>(null);
  const [showLoading, setShowLoading] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setAddedPackageIds([]);

    if (!token) {
      return () => {
        isCurrent = false;
      };
    }

    const loadAddedPackages = async () => {
      try {
        const cartData = await getUserCart(token);
        if (isCurrent) {
          setAddedPackageIds((currentIds) => [
            ...new Set([
              ...currentIds,
              ...cartData.packages.map((cartPackage) => cartPackage.id),
            ]),
          ]);
        }
      } catch (error) {
        console.error("Error loading packages already in cart:", error);
      }
    };

    void loadAddedPackages();

    return () => {
      isCurrent = false;
    };
  }, [token]);

  const handlePackageAddToCartStart = () => {
    setShowLoading(true);
  };

  const handleShowLoginPopup = () => {
    setShowLoginPopup(true);
  };

  const handlePackageAddToCartSuccess = (packageId: number, message: string) => {
    setShowLoading(false);
    setAddedPackageIds((currentIds) =>
      currentIds.includes(packageId) ? currentIds : [...currentIds, packageId],
    );
    setSuccessMessage(message);
    setShowSuccess(true);
    handleClosePopup();
  };

  const PurpleLoadingPopup = ({ isVisible }: { isVisible: boolean }) => {
    if (!isVisible) return null;

    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 flex flex-col items-center justify-center shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ff7900] mb-4"></div>
        </div>
      </div>
    );
  };

  // Show a loader, fetch everything the popup needs, then open it fully loaded
  const handlePackageClick = async (packageId: number) => {
    if (selectedPackageId === packageId || openingPackageId !== null) return;

    setOpeningPackageId(packageId);
    setIsLoadingDetails(false);
    setErrorDetails(null);

    try {
      const res = await getPackageDetails(packageId);
      setPackageDetails(res.packageItems);
      setSelectedPackageId(packageId);
    } catch (error) {
      const message = (error as Error)?.message || "Failed to load package details";
      setErrorDetails(message);
      setErrorMessage(message);
      setShowError(true);
    } finally {
      setOpeningPackageId(null);
    }
  };

  const handleClosePopup = () => {
    setSelectedPackageId(null);
    setPackageDetails(null);
    setErrorDetails(null);
  };

  const handlePackageAddToCartError = (message: string) => {
    setShowLoading(false); // NEW — make sure spinner clears on error too
    setErrorMessage(message);
    setShowError(true);
  };
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isMobile && selectedPackageId && modalRef.current) {
        const modalContent = modalRef.current.querySelector(
          "[data-package-popup]",
        );
        if (
          modalRef.current.contains(event.target as Node) &&
          (!modalContent || !modalContent.contains(event.target as Node))
        ) {
          handleClosePopup();
        }
      } else if (!isMobile && selectedPackageId && containerRef.current) {
        const popupElements = containerRef.current.querySelectorAll(
          `[data-package-popup="${selectedPackageId}"]`,
        );
        let clickedOnPopup = false;
        popupElements.forEach((element) => {
          if (element.contains(event.target as Node)) {
            clickedOnPopup = true;
          }
        });
        if (!clickedOnPopup) {
          handleClosePopup();
        }
      }
    };

    if (selectedPackageId !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [selectedPackageId, isMobile]);

  // Dynamic settings based on productData length
  const getSliderSettings = () => {
    const itemCount = productData.length;

    // Base settings - dots disabled for all screen sizes
    const baseSettings = {
      dots: false, // Disabled pagination dots
      infinite: itemCount > 3, // Only infinite if we have more than 3 items
      speed: 500,
      nextArrow: itemCount > 3 ? <NextArrow /> : <></>,
      prevArrow: itemCount > 3 ? <PrevArrow /> : <></>,
    };

    // Determine slides to show based on item count and screen size
    const slidesToShow = Math.min(3, itemCount); // Never show more slides than items
    const slidesToScroll = 1;

    return {
      ...baseSettings,
      slidesToShow,
      slidesToScroll,
      responsive: [
        {
          breakpoint: 1024,
          settings: {
            slidesToShow: Math.min(3, itemCount),
            slidesToScroll: 1,
            dots: false, // Disabled for desktop
            infinite: itemCount > 3,
            arrows: itemCount > 3,
          },
        },
        {
          breakpoint: 768,
          settings: {
            slidesToShow: Math.min(2, itemCount),
            slidesToScroll: 1,
            dots: false, // Disabled for tablet
            infinite: itemCount > 2,
            arrows: itemCount > 2,
          },
        },
        {
          breakpoint: 640,
          settings: {
            slidesToShow: 1,
            slidesToScroll: 1,
            variableWidth: true,
            dots: false,
            infinite: itemCount > 1,
            arrows: false,
          },
        },
      ],
    };
  };

  const sectionIntro = (
    <div id="everyday-bundles" className="w-full max-w-7xl scroll-mt-[var(--header-h)]">
      <div className="mb-6 grid grid-cols-1 gap-4 border-b border-[#f0f0f0] pb-5 sm:grid-cols-3 sm:gap-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e8faf3] text-[#14a878]">
            <Scale size={17} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#171d27] sm:text-base">
              A little or a little more
            </h3>
            <p className="text-xs text-[#737373]">
              Choose the weight that works for you.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:justify-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf4ff] text-[#3478f6]">
            <Truck size={17} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#171d27] sm:text-base">
              Your day, your delivery
            </h3>
            <p className="text-xs text-[#737373]">
              Choose home delivery or pickup.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:justify-end">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff7e7] text-[#e99a16]">
            <SlidersHorizontal size={17} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#171d27] sm:text-base">
              Make it your kind of basket
            </h3>
            <p className="text-xs text-[#737373]">
              Choose produce to suit your taste.
            </p>
          </div>
        </div>
      </div>
      <div className="mb-6">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff5635]">
          Less planning, more cooking.
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-[#171d27] sm:text-3xl">
          Good things come together.
        </h2>
        <p className="mt-1 text-sm text-[#46536a]">
          Start with a bundle, then add the little extras you love.
        </p>
      </div>

      <div className="relative isolate mb-6 flex min-h-[104px] flex-col justify-center gap-4 overflow-hidden rounded-[14px] bg-[#897a77] px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <svg
          aria-hidden="true"
          viewBox="0 0 480 104"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[48%] sm:block"
        >
          <polygon
            points="150,0 480,0 480,104 292,104 238,68 336,17"
            fill="white"
            fillOpacity="0.1"
          />
        </svg>
        <div className="relative z-10 min-w-0">
          <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.2em] text-white/85">
            Everyday, made easier
          </p>
          <p className="text-xl font-semibold leading-tight sm:text-2xl">
            One good basket.{" "}
            <span className="font-serif italic">Plenty of good meals.</span>
          </p>
        </div>
        <p className="relative z-10 max-w-sm text-xs leading-relaxed text-white/90 sm:w-[360px] sm:shrink-0 sm:text-[11px]">
          See what&apos;s inside each basket before adding. Pick the mix that
          suits your kitchen, your week and your appetite.
        </p>
      </div>
    </div>
  );

  const selectedPackage = productData.find(
    (packageItem) => packageItem.id === selectedPackageId,
  );
  const packageDetailsPopup = selectedPackage && (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-7 py-6 sm:px-4"
      ref={modalRef}
    >
      <div
        className={`w-full ${
          selectedPackage.packageType === "Recurring" ? "max-w-[560px]" : "max-w-[500px]"
        }`}
      >
        <ViewPackagePopup
          packageItem={selectedPackage}
          isAddedToCart={addedPackageIds.includes(selectedPackage.id)}
          packageDetails={packageDetails}
          onClose={handleClosePopup}
          onAddToCartStart={handlePackageAddToCartStart}
          onAddToCartSuccess={handlePackageAddToCartSuccess}
          onAddToCartError={handlePackageAddToCartError}
          isLoadingDetails={isLoadingDetails}
          errorDetails={errorDetails}
          onShowLoginPopup={handleShowLoginPopup}
        />
      </div>
    </div>
  );
  const guestLoginPopup = (
    <>
      <GuestLoginPopup
        isOpen={showLoginPopup}
        onClose={() => setShowLoginPopup(false)}
      />
      <Loader isVisible={openingPackageId !== null} portal />
    </>
  );

  // If we have very few items, render them without slider
  if (productData.length <= 1) {
    return (
      <div
        className="my-5 flex w-full flex-col items-center package-slider-container"
        ref={containerRef}
      >
        {sectionIntro}
        <div className="flex w-full justify-center px-4">
          {productData.map((packageItem) => (
            <div
              key={packageItem.id}
              className="mx-auto flex w-full max-w-[340px] items-center justify-center px-2 py-3 sm:px-3"
            >
              <div className="mx-auto w-full">
                <PackageCard
                  packageItem={packageItem}
                  isAddedToCart={addedPackageIds.includes(packageItem.id)}
                  onPackageClick={handlePackageClick}
                  onShowLoginPopup={handleShowLoginPopup}
                />
              </div>
            </div>
          ))}
        </div>

        {packageDetailsPopup}
        {guestLoginPopup}

        <PurpleLoadingPopup isVisible={showLoading} />
        <SuccessPopup
          isVisible={showSuccess}
          onClose={() => setShowSuccess(false)}
          title={successMessage}
          description=""
          duration={3000}
        />
        <ErrorPopup
          isVisible={showError}
          onClose={() => setShowError(false)}
          title="Error"
          description={errorMessage}
          duration={3000}
        />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center w-full my-5 package-slider-container"
      ref={containerRef}
    >
      {sectionIntro}

      <div className="relative w-full max-w-7xl">
        <div className="mb-3 flex justify-end gap-2 min-[641px]:hidden">
          <button
            type="button"
            aria-label="Previous packages"
            onClick={() => sliderRef.current?.slickPrev()}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D9DDE7] bg-white text-[#46536a] transition-colors hover:bg-[#F7F8FA]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next packages"
            onClick={() => sliderRef.current?.slickNext()}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D9DDE7] bg-white text-[#46536a] transition-colors hover:bg-[#F7F8FA]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="min-[641px]:-mx-3">
          <Slider ref={sliderRef} {...getSliderSettings()}>
            {productData.map((packageItem) => (
              <div
                key={packageItem.id}
                className="mx-auto flex w-[336px] items-center justify-center px-2 py-3 min-[641px]:w-full min-[641px]:px-3"
              >
                <div className="mx-auto w-full">
                  <PackageCard
                    packageItem={packageItem}
                    isAddedToCart={addedPackageIds.includes(packageItem.id)}
                    onPackageClick={handlePackageClick}
                    onShowLoginPopup={handleShowLoginPopup}
                  />
                </div>
              </div>
            ))}
          </Slider>
        </div>
      </div>

      {packageDetailsPopup}
      {guestLoginPopup}

      <PurpleLoadingPopup isVisible={showLoading} />

      <SuccessPopup
        isVisible={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={successMessage}
        description=""
        duration={3000}
      />

      <ErrorPopup
        isVisible={showError}
        onClose={() => setShowError(false)}
        title="Error"
        description={errorMessage}
        duration={3000}
      />
    </div>
  );
};

export default PackageSlider;
