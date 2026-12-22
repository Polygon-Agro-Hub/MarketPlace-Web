import { getRetaildBanners } from "@/services/product-service";
import {
  getPendingConfirmationOrder,
  type PendingConfirmationOrder,
} from "@/services/retail-service";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { RootState } from "@/store";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Package,
  ShoppingBag,
} from "lucide-react";
import Image from "next/image";

interface Slide {
  id: number;
  imageUrl: string;
  details?: string;
  type?: string;
  indexId: number;
}

const arrowClass =
  "absolute top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-9 sm:w-9";

const formatTimeAgo = (iso: string): string => {
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";
  const s = Math.max(Math.floor(ms / 1000), 0);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const TopBanner: React.FC = () => {
  const router = useRouter();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [orderNotification, setOrderNotification] =
    useState<PendingConfirmationOrder | null>(null);
  const [showOrderPopup, setShowOrderPopup] = useState(true);

  const buyerType = useSelector(
    (state: RootState) => state.auth.user?.buyerType,
  );
  const token = useSelector((state: RootState) => state.auth.token);

  useEffect(() => {
    document.body.style.margin = "0";
    let cancelled = false;

    const loadBanners = async () => {
      try {
        setLoading(true);
        const data = await getRetaildBanners();
        if (cancelled) return;

        let formattedSlides: Slide[] = (
          Array.isArray(data?.slides) ? data.slides : []
        )
          .filter(
            (slide: any) =>
              slide &&
              typeof slide.image === "string" &&
              slide.image.trim().length > 0,
          )
          .map((slide: any) => ({
            id: slide.id,
            imageUrl: slide.image,
            details: slide.details,
            type: slide.type,
            indexId: slide.indexId,
          }));

        if (buyerType) {
          formattedSlides = formattedSlides.filter(
            (slide) => slide.type === buyerType,
          );
        }

        formattedSlides.sort((a, b) => a.indexId - b.indexId);
        setCurrentIndex(0);
        setSlides(formattedSlides);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        console.error("Error fetching banners:", err);
        setCurrentIndex(0);
        setSlides([]);
        setError("Failed to load banners");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadBanners();

    return () => {
      cancelled = true;
      document.body.style.margin = "";
    };
  }, [buyerType]);

  useEffect(() => {
    if (!token) {
      setOrderNotification(null);
      return;
    }

    let cancelled = false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    getPendingConfirmationOrder(token)
      .then((data) => {
        if (cancelled) return;
        setOrderNotification(data);
        setShowOrderPopup(true);

        if (data) {
          hideTimer = setTimeout(
            () => setOrderNotification(null),
            data.msUntilClose,
          );
        }
      })
      .catch((err) => {
        console.error("Error checking pending confirmations:", err);
        if (!cancelled) setOrderNotification(null);
      });

    return () => {
      cancelled = true;
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [token]);

  const [, setTick] = useState(0);
  useEffect(() => {
    if (!orderNotification) return;
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, [orderNotification]);

  // Restarts after every slide change, so a manual click gets the full 4s
  useEffect(() => {
    if (slides.length <= 1) return;

    const timer = setTimeout(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % slides.length);
    }, 4000);

    return () => clearTimeout(timer);
  }, [slides, currentIndex]);

  const goToSlide = (index: number) =>
    setCurrentIndex((index + slides.length) % slides.length);

  if (loading) {
    return (
      <div className="w-full aspect-[3/2] animate-pulse bg-gray-200 md:aspect-[2/1] lg:aspect-[8/3]" />
    );
  }

  if (error) {
    return <div className="py-4 text-center text-red-600">{error}</div>;
  }

  if (!slides.length) {
    return (
      <div className="py-4 text-center text-gray-500">
        {buyerType
          ? `No banners available for ${buyerType} users`
          : "No banners available"}
      </div>
    );
  }

  const currentSlide = slides[currentIndex] ?? slides[0];

  return (
    <div className=" flex w-full flex-col">
      <div className="relative w-full overflow-hidden">
        <img
          key={currentSlide.id}
          src={currentSlide.imageUrl}
          alt={currentSlide.details || "Slide image"}
          className="block h-auto w-full"
          onError={(e) => {
            console.error("Image failed to load:", currentSlide.imageUrl);
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => goToSlide(currentIndex - 1)}
              className={`${arrowClass} left-2 sm:left-4`}
            >
              <ChevronLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => goToSlide(currentIndex + 1)}
              className={`${arrowClass} right-2 sm:right-4`}
            >
              <ChevronRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </button>

            {/* Step indicator */}
            <div className="absolute bottom-1.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-3">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === currentIndex}
                  onClick={() => goToSlide(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-200 ${
                    idx === currentIndex
                      ? "w-5 bg-[#FF5635]"
                      : "w-1.5 bg-white/70 hover:bg-white"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {orderNotification && showOrderPopup && (
          <div
            className="absolute right-2 top-2 z-20 w-fit min-w-[200px] max-w-[calc(100%-1rem)]
           sm:right-6 sm:top-6 sm:w-[340px] lg:w-[400px]
           rounded-xl sm:rounded-3xl bg-[#1C2536] shadow-xl
           p-2 sm:p-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2 sm:gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FF6338] sm:mt-1.5 sm:h-3 sm:w-3" />
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white sm:text-base md:text-lg">
                    Ready To Confirm
                  </p>
                  <p className="truncate text-[9px] font-normal text-white sm:text-xs md:text-sm">
                    {`${
                      orderNotification.orderType ??
                      (orderNotification.ordType === "Subscription"
                        ? "Subscription"
                        : "One Time")
                    } Order : `}
                    <span className="font-semibold">
                      {orderNotification.sheduleDate ?? ""}
                    </span>
                  </p>
                </div>
              </div>

              <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FFF6F4] px-1.5 py-0.5 text-[8px] font-medium text-[#1C2536] sm:px-2.5 sm:py-1 sm:text-xs">
                <span className="flex h-3 w-3 items-center justify-center rounded-full bg-[#FF6338] sm:h-4 sm:w-4">
                  <Clock className="h-2 w-2 text-white sm:h-2.5 sm:w-2.5" />
                </span>
                {formatTimeAgo(orderNotification.visibleSince)}
              </span>
            </div>

            <div
              aria-hidden="true"
              className="mt-3 hidden items-center gap-3 rounded-xl bg-[#FFF6F4] px-3 py-3 sm:flex"
            >
              <Image
                src="/images/delivery_box_parcel.png"
                alt="Package"
                width={32}
                height={32}
              />

              <div className="relative flex flex-1 items-start">
                {/* connecting line */}
                <span className="absolute left-[16%] right-[16%] top-3 h-px bg-gray-500" />

                <div className="relative z-10 flex w-1/3 flex-col items-center gap-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6338]">
                    <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                  </span>
                  <span className="text-center text-[9px] leading-tight text-gray-700">
                    Ready to Confirm
                  </span>
                </div>

                <div className="relative z-10 flex w-1/3 flex-col items-center gap-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                    <Package className="h-3.5 w-3.5 text-gray-700" />
                  </span>
                  <span className="text-center text-[9px] leading-tight text-gray-700">
                    Processing
                  </span>
                </div>

                <div className="relative z-10 flex w-1/3 flex-col items-center gap-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                    <Check
                      className="h-3.5 w-3.5 text-gray-700"
                      strokeWidth={3}
                    />
                  </span>
                  <span className="text-center text-[9px] leading-tight text-gray-700">
                    Reached
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() =>
                router.push(
                  orderNotification.processOrderId
                    ? `/order-confirmation?processedOrderId=${orderNotification.processOrderId}`
                    : // Package Subscription delivery (no processorders row yet)
                      `/order-confirmation?subscriptionOrderId=${orderNotification.subscriptionOrderId}&sheduleDate=${orderNotification.sheduleDate}`,
                )
              }
              className="mt-1.5 flex w-full cursor-pointer items-center justify-between gap-2 rounded-[100px]
                         bg-gradient-to-r from-[#FF6338] to-[#FF914D] px-3 py-1.5 text-[10px] font-bold
                         text-white transition hover:brightness-110
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-white
                         sm:mt-3 sm:px-5 sm:py-3 sm:text-base md:text-lg"
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
              <span>View My Order</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopBanner;