"use client";

import React, { useState, useEffect, useRef, MouseEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import TopNavigation from "@/components/top-navigation/CartStepper";
import Visa from "../../../public/images/Visa.png";
import MasterCard from "../../../public/images/Mastercard.png";
import unavailableWarningIcon from "../../../public/unavailable-warning.png";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store";
import {
  submitOrderToBackend,
  validateOrderData,
  OrderPayload,
  formatValidationErrors,
  validateCoupon,
  getCashPaymentLimit,
  getAvailableCoupons, AvailableCoupon
} from "@/services/cart-service";
import summary from "../../../public/summary.png";
import { updateCartInfo } from "@/store/slices/authSlice";
import { getCartInfo } from "@/services/auth-service";
import { Info, CreditCard, Check } from "lucide-react";
import creditWalletImage from "../../../public/credit-wallet.png";
import cardPaymentIcon from "../../../public/pay-now-illustration.png";
import cashPaymentIcon from "../../../public/cashicon.png";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock } from "@fortawesome/free-solid-svg-icons";
import Loader from "@/components/loader-spinner/Loader";
import { PaymentGatewayFactory } from "@/services/payment/payment.factory";
import { getCheckoutScheduleInfo } from "@/services/product-service";
import { sendSms } from "@/services/product-service";
import { buildOrderPlacedSms } from "@/utils/order-sms";
import SavedCardSelection, { PaymentChoice } from "@/components/payment/SavedCardSelection";
import { markOrderSuccess, SUCCESS_ROUTE } from "@/utils/order-success";
import Amex from "../../../public/AMEX.png";
import OrderItemsDropdown from "@/components/payment/OrderItemsDropdown";


const PAYMENT_SESSION_KEY = "paymentSessionExpiresAt";
const PAYMENT_SESSION_DURATION_MS = 5 * 60 * 1000;

let pendingSessionClear: ReturnType<typeof setTimeout> | null = null;

const formatTimer = (totalSeconds: number): string => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

// Normalises "YYYY-MM-DD" or an ISO string to a local "YYYY-MM-DD"
const toDateStr = (value?: string | null): string | null => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Wire this to your "available promos" API when ready. The chips render only when it has items.
type AvailablePromo = { code: string; label: string };
const AVAILABLE_PROMOS: AvailablePromo[] = [];

// "2026-12-07" -> "7th December 2026"
const formatLongDate = (s: string | null): string => {
  if (!s) return "";
  const [y, m, d] = s.split("-").map(Number);
  const suf =
    d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
  const month = new Date(y, m - 1, d).toLocaleDateString("en-GB", { month: "long" });
  return `${d}${suf} ${month} ${y}`;
};

const Radio: React.FC<{ checked: boolean; disabled?: boolean }> = ({ checked, disabled }) => (
  <span
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${disabled ? "border-[#D5D8E2]" : "border-[#FF6338]"
      }`}
  >
    {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#FF6338]" />}
  </span>
);


const PromoScroller: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; scroll: number } | null>(null);
  const [thumb, setThumb] = useState({ width: 100, left: 0 });

  const updateThumb = () => {
    const el = listRef.current;
    if (!el) return;
    setThumb({
      width: (el.clientWidth / el.scrollWidth) * 100,
      left: (el.scrollLeft / el.scrollWidth) * 100,
    });
  };

  useEffect(() => {
    updateThumb();
    window.addEventListener("resize", updateThumb);
    return () => window.removeEventListener("resize", updateThumb);
  }, [children]);

  const stopDrag = () => {
    dragRef.current = null;
  };

  return (
    <div>
      <div
        ref={listRef}
        onScroll={updateThumb}
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>

      {thumb.width < 100 && (
        <div
          className="mt-1 cursor-pointer touch-none py-1"
          onPointerDown={(e) => {
            const el = listRef.current;
            if (!el) return;
            e.preventDefault();

            // clicking outside the thumb jumps to that position
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = ((e.clientX - rect.left) / rect.width) * 100;
            if (pos < thumb.left || pos > thumb.left + thumb.width) {
              el.scrollLeft = (pos / 100) * el.scrollWidth - el.clientWidth / 2;
            }

            dragRef.current = { x: e.clientX, scroll: el.scrollLeft };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const el = listRef.current;
            if (!el || !dragRef.current) return;
            const ratio = el.scrollWidth / e.currentTarget.clientWidth;
            el.scrollLeft = dragRef.current.scroll + (e.clientX - dragRef.current.x) * ratio;
          }}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
        >
          <div className="h-1.5 rounded-full bg-[#F1F2F4]">
            <div
              className="h-full rounded-full bg-[#C9CCD3] hover:bg-[#FF6338]"
              style={{ width: `${thumb.width}%`, marginLeft: `${thumb.left}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const Page: React.FC = () => {
  const router = useRouter();
  const NavArray = [
    { name: "Cart", path: "/cart", status: true },
    { name: "Checkout", path: "/checkout", status: false },
    { name: "Payment", path: "/payment", status: true },
  ];

  const cartItems = useSelector((state: RootState) => state.cartItems);
  const checkoutDetails = useSelector((state: RootState) => state.checkout);
  const token = useSelector((state: RootState) => state.auth?.token) || null;
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const authCart = useSelector((state: RootState) => state.auth.cart);

  // Local state
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("card");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [isCouponApplied, setIsCouponApplied] = useState(false);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponValidationLoading, setCouponValidationLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [deliveryCharge, setDeliveryCharge] = useState<number>(0);
  const [couponType, setCouponType] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isError, setIsError] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const isFinalizeImdt = checkoutDetails?.isFinalizeImdt === 1;
  const [showUnavailableModal, setShowUnavailableModal] = useState(false);
  const [cashPaymentLimit, setCashPaymentLimit] = useState<number>(2000); // sensible default while loading
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const orderSubmittedRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const [showCardChoice, setShowCardChoice] = useState(false);
  const [cardChoice, setCardChoice] = useState<PaymentChoice>("new");
  const [modalTitle, setModalTitle] = useState("");
  // const [saveCard, setSaveCard] = useState(false);
  const [couponPercentage, setCouponPercentage] = useState<number | null>(null);
  const [availablePromos, setAvailablePromos] = useState<AvailableCoupon[]>([]);

  useEffect(() => {
    sessionStorage.removeItem("cameFromGateway"); // a new payment attempt starts fresh
  }, []);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);


  useEffect(() => {
    if (!token) return;
    getAvailableCoupons(token, checkoutDetails.deliveryMethod || "home").then(setAvailablePromos);
  }, [token, checkoutDetails.deliveryMethod]);




  useEffect(() => {
    // Cancel a pending clear scheduled by a Strict Mode fake-unmount
    if (pendingSessionClear) {
      clearTimeout(pendingSessionClear);
      pendingSessionClear = null;
    }

    const navEntry = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const isReload = navEntry?.type === "reload";

    // Reuse the saved expiry only on a browser refresh; otherwise start fresh
    let expiresAt = isReload ? Number(sessionStorage.getItem(PAYMENT_SESSION_KEY)) : 0;
    if (!expiresAt || Number.isNaN(expiresAt)) {
      expiresAt = Date.now() + PAYMENT_SESSION_DURATION_MS;
    }
    sessionStorage.setItem(PAYMENT_SESSION_KEY, expiresAt.toString());

    const handleExpire = () => {
      sessionStorage.removeItem(PAYMENT_SESSION_KEY);
      router.replace("/cart");
    };

    const tick = () => {
      if (orderSubmittedRef.current) {
        clearInterval(interval);
        return;
      }
      const secondsLeft = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSeconds(secondsLeft);
      if (secondsLeft <= 0) {
        clearInterval(interval);
        handleExpire();
      }
    };

    const interval = setInterval(tick, 1000);
    tick();

    return () => {
      clearInterval(interval);
      // Deferred so an immediate remount (Strict Mode) can cancel it.
      // A real navigation away has no remount, so the key gets cleared.
      pendingSessionClear = setTimeout(() => {
        sessionStorage.removeItem(PAYMENT_SESSION_KEY);
        pendingSessionClear = null;
      }, 0);
    };
  }, [router]);

  useEffect(() => {
    orderSubmittedRef.current = orderSubmitted;
  }, [orderSubmitted]);


  useEffect(() => {
    if (!token) return;

    const fetchCashLimit = async () => {
      try {
        const res = await getCashPaymentLimit(token);
        if (res.status) {
          setCashPaymentLimit(res.data.cashPaymentLimit);
        }
      } catch (error) {
        console.error("Error fetching cash payment limit:", error);
        // fall back silently — cashPaymentLimit stays at default 2000
      }
    };

    fetchCashLimit();
  }, [token]);


  const getHomeUrl = () => {
    return user?.buyerType === "Wholesale" ? "/wholesale/home" : "/";
  };

  useEffect(() => {
    const savedCharge = localStorage.getItem("deliveryCharge");
    if (savedCharge) {
      setDeliveryCharge(parseFloat(savedCharge));
    }
  }, []);



  const prepareOrderPayload = (): OrderPayload => {
    const calculatedSummary = cartItems.calculatedSummary;
    const originalGrandTotal = calculatedSummary?.finalTotal || 0;
    const discountAmount = calculatedSummary?.totalDiscount || 0;

    const couponDiscountAmount = isCouponApplied ? Number(couponDiscount) || 0 : 0;
    const shouldApplyDeliveryCharge = checkoutDetails.deliveryMethod === "home";

    const isFreeDeliveryCoupon =
      isCouponApplied &&
      (couponType === "Free Delivery" || couponType === "Free Delivary");

    const effectiveDeliveryCharge = shouldApplyDeliveryCharge
      ? isFreeDeliveryCoupon
        ? 0
        : deliveryCharge
      : 0;

    const finalGrandTotal = isCouponApplied
      ? originalGrandTotal - couponDiscountAmount + effectiveDeliveryCharge
      : originalGrandTotal + effectiveDeliveryCharge;

    const creditAppliedAmount = useCredit ? Math.min(creditBalance, finalGrandTotal) : 0;
    const remainingAmount = finalGrandTotal - creditAppliedAmount;

    const effectivePaymentMethod = isFullyCoveredByCredit ? "card" : paymentMethod;

    // Credit + card, but the date isn't the earliest possible date → no gateway payment now,
    // so nothing is paid by money at order time; only the credit is paid.
    // Card selected, money still owed, but no gateway at checkout (date ≠ earliest)
    // → nothing is paid by card now.
    const isCardPaymentDeferred =
      paymentMethod === "card" &&
      remainingAmount > 0 &&
      !isEarliestDateOrder;

    const moneyPaid = isCardPaymentDeferred ? 0 : remainingAmount;

    let finalCheckoutDetails: any = {
      deliveryMethod: checkoutDetails.deliveryMethod || "home",
      title: checkoutDetails.title || "",
      fullName: checkoutDetails.fullName || "",
      phoneCode1: checkoutDetails.phoneCode1 || "+94",
      phone1: checkoutDetails.phone1 || "",
      phoneCode2: checkoutDetails.phoneCode2 || "",
      phone2: checkoutDetails.phone2 || "",
      buildingType: "",
      deliveryDate: checkoutDetails.deliveryDate || "",
      timeSlot: checkoutDetails.timeSlot || "",
      buildingNo: "",
      buildingName: "",
      flatNumber: "",
      floorNumber: "",
      houseNo: "",
      street: "",
      cityName: "",
      scheduleType: checkoutDetails.scheduleType || "One Time",
      selectedDays: checkoutDetails.selectedDays || null,
      validPeriod: checkoutDetails.validPeriod || null,
      sheduleDate: checkoutDetails.sheduleDate || null,
      centerId: null as number | null,
      couponValue: isCouponApplied ? Number(couponDiscountAmount) : 0,
      isCoupon: isCouponApplied,
      couponCode: isCouponApplied ? couponCode : "",
      couponType: isCouponApplied ? couponType : "",
      geoLatitude: checkoutDetails.geoLatitude || null,
      geoLongitude: checkoutDetails.geoLongitude || null,
      companycenterId: checkoutDetails.companycenterId || null,
      saveAs: checkoutDetails.deliveryMethod === "home" ? (checkoutDetails.saveAs || "") : "",
    };

    if (checkoutDetails.deliveryMethod === "home") {
      finalCheckoutDetails.buildingType = (checkoutDetails.buildingType || "apartment").toLowerCase();
      finalCheckoutDetails.houseNo = checkoutDetails.houseNo || "";
      finalCheckoutDetails.street = checkoutDetails.street || "";
      finalCheckoutDetails.cityName = checkoutDetails.cityName || "";
      finalCheckoutDetails.centerId = null;

      if (checkoutDetails.buildingType?.toLowerCase() === "apartment") {
        finalCheckoutDetails.buildingNo = checkoutDetails.buildingNo || "";
        finalCheckoutDetails.buildingName = checkoutDetails.buildingName || "";
        finalCheckoutDetails.flatNumber = checkoutDetails.flatNumber || "";
        finalCheckoutDetails.floorNumber = checkoutDetails.floorNumber || "";
      }
    } else if (checkoutDetails.deliveryMethod === "pickup") {
      finalCheckoutDetails.centerId = checkoutDetails.centerId || null;
    }

    return {
      cartId: cartItems.cartId || 0,
      checkoutDetails: finalCheckoutDetails,
      paymentMethod: effectivePaymentMethod,
      discountAmount: Number(discountAmount) || 0,
      grandTotal: Number(finalGrandTotal) || 0,
      orderApp: "marketplace",
      deliveryCharge: effectiveDeliveryCharge,
      isCreditApplied: useCredit,
      creditPaid: Number(creditAppliedAmount) || 0,
      moneyPaid: Number(moneyPaid) || 0,   // was Number(remainingAmount)
      isFinalizeImdt: checkoutDetails.isFinalizeImdt === 1 ? 1 : 0,
    };
  };

  const formatPrice = (price: number): string => {
    const fixedPrice = Number(price).toFixed(2);
    const [integerPart, decimalPart] = fixedPrice.split(".");
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${formattedInteger}.${decimalPart}`;
  };

  const isImmediate = isFinalizeImdt === true || String(isFinalizeImdt) === 'true';

  const cashUnavailableMessage = isImmediate
    ? "Immediate finalization requires payment by card or through your Polygon Wallet."
    : `Pay By Cash is available only for orders equal to or less than Rs. ${formatPrice(cashPaymentLimit)}`;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponCode).trim();
    if (!code) return;

    setCouponCode(code);
    setCouponValidationLoading(true);
    setCouponError("");

    try {
      if (!token) {
        throw new Error("Please log in to apply coupon");
      }

      const deliveryMethod = checkoutDetails.deliveryMethod || "home";
      const response = await validateCoupon(code, token, deliveryMethod);

      if (response.status) {
        setIsCouponApplied(true);
        const discountValue = parseFloat(response.discount.toString().replace(/,/g, "")) || 0;
        setCouponDiscount(discountValue);
        setCouponType(response.type || "");
        setCouponPercentage(response.percentage ?? null);
      } else {
        setCouponError(response.message);
        setIsCouponApplied(false);
        setCouponDiscount(0);
        setCouponType("");
        setCouponPercentage(null);
      }
    } catch (error: any) {
      console.error("Error applying coupon:", error);
      setCouponError(
        error?.response?.data?.message || error?.message || "Failed to apply coupon"
      );
      setIsCouponApplied(false);
      setCouponDiscount(0);
      setCouponType("");
      setCouponPercentage(null);
    } finally {
      setCouponValidationLoading(false);
    }
  };

  const validateCartData = (): { isValid: boolean; error?: string } => {
    if (!cartItems.cartId || cartItems.cartId === 0) {
      return { isValid: false, error: "Cart ID is missing. Please refresh and try again." };
    }

    const hasPackages = cartItems.packages && cartItems.packages.length > 0;
    const hasAdditionalItems =
      cartItems.additionalItems &&
      cartItems.additionalItems.length > 0 &&
      cartItems.additionalItems.some((group: any) => group.Items && group.Items.length > 0);

    if (!hasPackages && !hasAdditionalItems) {
      return { isValid: false, error: "No items in cart. Please add items before placing order." };
    }

    if (!cartItems.calculatedSummary) {
      return { isValid: false, error: "Cart summary is missing. Please refresh and try again." };
    }

    if (!checkoutDetails) {
      return { isValid: false, error: "Checkout details are missing. Please complete the checkout process." };
    }

    const requiredFields = ["deliveryMethod", "title", "fullName", "phone1"];
    for (const field of requiredFields) {
      if (!checkoutDetails[field as keyof typeof checkoutDetails]) {
        return { isValid: false, error: `Missing required field: ${field}` };
      }
    }

    if (checkoutDetails.deliveryMethod === "home") {
      if (checkoutDetails.buildingType?.toLowerCase() === "apartment") {
        const apartmentFields = ["buildingNo", "buildingName", "flatNumber", "floorNumber"];
        for (const field of apartmentFields) {
          if (!checkoutDetails[field as keyof typeof checkoutDetails]) {
            return { isValid: false, error: `Missing required apartment field: ${field}` };
          }
        }
      }
      const homeDeliveryFields = ["houseNo", "street", "cityName"];
      for (const field of homeDeliveryFields) {
        if (!checkoutDetails[field as keyof typeof checkoutDetails]) {
          return { isValid: false, error: `Missing required home delivery field: ${field}` };
        }
      }
    } else if (checkoutDetails.deliveryMethod === "pickup") {
      if (!checkoutDetails.centerId) {
        return { isValid: false, error: "Please select a pickup center." };
      }
    }

    return { isValid: true };
  };

  const notifyOrderPlaced = (
    result: any,
    earliestDate: string | null,
    isReviewPackage: boolean,
    smsPhone: { code: string; number: string } | null,
  ) => {
    if (!smsPhone) {
      console.warn("No account phone number available, skipping order SMS");
      return;
    }

    const firstOrderDate =
      toDateStr(result?.data?.processOrders?.[0]?.sheduleDate) ?? scheduleDateStr;

    const message = buildOrderPlacedSms({
      scheduleType: checkoutDetails.scheduleType || "One Time",
      deliveryDate: firstOrderDate,
      earliestDate,
      isReviewPackage,
      payMode: isFullyCoveredByCredit ? "credit" : paymentMethod,
      invNo: result?.invNo ?? result?.invoiceNo ?? null,
      buyerType: user?.buyerType, // from the existing top-level selector
    });

    console.log("Order placed SMS message:", message);

    if (!message) return;

    void sendSms(smsPhone.code, smsPhone.number, message);
  };

  const payWithSavedCard = async (payload: OrderPayload) => {
    if (!token) throw new Error("Authentication required. Please log in again.");
    const adapter: any = PaymentGatewayFactory.getAdapter("payments_lk");

    // Same endpoint; the flag tells the backend to charge the saved card
    const session = await adapter.initiatePayment({
      orderPayload: { ...payload, useSavedCard: true },
      token,
    });
    if (!session?.reference) throw new Error("Could not start the card payment.");

    // The webhook finalises the order; poll until it does (up to ~60s)
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const status = await adapter.checkOrderStatus(session.reference, token);

      if (status.isCompleted && status.orderId) {
        setOrderId(status.orderId);
        setOrderSubmitted(true); // stops the session timer from redirecting to /cart
        localStorage.removeItem("deliveryCharge");
        sessionStorage.removeItem(PAYMENT_SESSION_KEY);

        // Refresh the cart without making the redirect wait long
        try {
          const cartInfo = await Promise.race([
            getCartInfo(token),
            new Promise<null>((r) => setTimeout(() => r(null), 3000)),
          ]);
          if (cartInfo) dispatch(updateCartInfo(cartInfo));
        } catch (cartError) {
          console.error("Error fetching cart info:", cartError);
        }

        markOrderSuccess("payment");
        router.replace(SUCCESS_ROUTE);
        return;
      }

      const s = String(status.sessionStatus || "").toUpperCase();
      if (s === "FAILED" || s === "EXPIRED") {
        const err: any = new Error(
          "Your bank declined the saved card payment. Please pay with another card."
        );
        err.code = "CARD_DECLINED";
        throw err;
      }
      if (s === "NEEDS_REVIEW") {
        throw new Error("Payment received but the order needs review. Please contact support.");
      }
    }

    throw new Error(
      "Payment is taking longer than expected. Please check your orders before trying again."
    );
  };

  const handleSubmitOrder = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      if (!token) {
        throw new Error("Authentication required. Please log in again.");
      }

      const cartValidation = validateCartData();
      if (!cartValidation.isValid) {
        throw new Error(cartValidation.error);
      }

      const payload = prepareOrderPayload();
      const validation = validateOrderData(payload);
      if (!validation.isValid) {
        console.error("Validation errors:", validation.errors);
        setModalTitle("");
        setModalMessage(formatValidationErrors(validation.errors));
        setIsError(true);
        setIsModalOpen(true);
        return;
      }

      if (shouldUseGateway) {
        // First click: show the saved card / another card choice
        if (!showCardChoice) {
          setShowCardChoice(true);
          return;
        }

        // Saved card: charge it (payWithSavedCard redirects to the success page)
        if (cardChoice === "saved") {
          await payWithSavedCard(payload);
          return;
        }

        // Another card: hosted checkout
        const adapter = PaymentGatewayFactory.getAdapter("payments_lk");
        const session = await adapter.initiatePayment({
          orderPayload: payload,
          token,
        });

        if (session?.checkoutUrl) {
          window.location.replace(session.checkoutUrl);
          return;
        }
        throw new Error("Could not obtain checkout URL from payment gateway.");
      }

      // Cash, 100% credit, or pay-later: place the order directly.
      // Read SMS inputs BEFORE placing the order (the cart is cleared afterwards)
      const hasPackages = (cartItems.packages?.length ?? 0) > 0;
      const isReviewPackage = hasPackages && !isFinalizeImdt;

      let earliestDate: string | null = null;
      let smsPhone: { code: string; number: string } | null = null;
      try {
        const info = await getCheckoutScheduleInfo(token);
        earliestDate = info?.data?.earliestDate ?? null;
        if (info?.data?.phoneNumber) {
          smsPhone = {
            code: info.data.phoneCode || "+94",
            number: info.data.phoneNumber,
          };
        }
      } catch (e) {
        console.error("Could not read schedule info for SMS:", e);
      }

      const result = await submitOrderToBackend(payload, token);

      if (!result.status || !result.processOrderId) {
        throw new Error("Invalid response from server");
      }

      setOrderSubmitted(true); // stops the session timer
      localStorage.removeItem("deliveryCharge");
      sessionStorage.removeItem(PAYMENT_SESSION_KEY);

      notifyOrderPlaced(result, earliestDate, isReviewPackage, smsPhone);

      // Refresh the cart without delaying the redirect too long
      try {
        const cartInfo = await Promise.race([
          getCartInfo(token),
          new Promise<null>((r) => setTimeout(() => r(null), 3000)),
        ]);
        if (cartInfo) dispatch(updateCartInfo(cartInfo));
      } catch (cartError) {
        console.error("Error fetching cart info:", cartError);
      }

      markOrderSuccess("order");
      router.replace(SUCCESS_ROUTE);
    } catch (error: any) {
      console.error("Error submitting order:", error);
      setAwaitingPayment(false);

      if (error.code === "ITEMS_UNAVAILABLE") {
        setShowUnavailableModal(true);
        return;
      }

      // Saved card can't be used: switch to "Pay with Another Card"
      if (
        ["NO_SAVED_CARD", "CARD_EXPIRED", "CARD_NOT_USABLE", "CARD_DECLINED"].includes(error.code)
      ) {
        setCardChoice("new");
      }

      const rawMsg: string = error.message || "Order submission failed. Please try again.";
      const cleanMsg = rawMsg.replace(/^Order submission failed:\s*/i, "");

      const isCouponError =
        String(error.code || "").toUpperCase().includes("COUPON") ||
        /coupon/i.test(cleanMsg);

      if (isCouponError) {
        setModalTitle("Coupon Unavailable");
        setModalMessage(cleanMsg);
        setIsCouponApplied(false);
        setCouponDiscount(0);
        setCouponType("");
        setCouponCode("");
      } else {
        setModalTitle("");
        setModalMessage(rawMsg);
      }

      setIsError(true);
      setIsModalOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelAutoRedirect = () => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  };

  const handleModalClose = () => {
    cancelAutoRedirect();
    setIsModalOpen(false);
    if (!isError) {
      router.push(getHomeUrl());
    }
  };

  const handleViewInvoice = () => {
    cancelAutoRedirect();
    setIsModalOpen(false);
    if (orderId) {
      router.push(`/history/invoice/?orderId=${orderId}`);
    } else {
      setIsError(true);
      setModalMessage("Order ID not available. Please try again.");
      setIsModalOpen(true);
    }
  };

  const getDisplayValues = () => {
    const calculatedSummary = cartItems.calculatedSummary;
    const originalGrandTotal = calculatedSummary?.finalTotal || 0;
    const shouldShowDeliveryCharge = checkoutDetails.deliveryMethod === "home";
    const shouldApplyDeliveryCharge = checkoutDetails.deliveryMethod === "home";

    const isFreeDeliveryCoupon =
      isCouponApplied &&
      (couponType === "Free Delivery" || couponType === "Free Delivary");

    const effectiveDeliveryCharge = shouldApplyDeliveryCharge
      ? isFreeDeliveryCoupon
        ? 0
        : deliveryCharge
      : 0;
    const couponDiscountAmount = isCouponApplied ? Number(couponDiscount) || 0 : 0;
    const finalGrandTotal = isCouponApplied
      ? originalGrandTotal - couponDiscountAmount + effectiveDeliveryCharge
      : originalGrandTotal + effectiveDeliveryCharge;

    return {
      totalItems: calculatedSummary?.totalItems || 0,
      totalPrice: calculatedSummary?.grandTotal || 0,
      discountAmount: calculatedSummary?.totalDiscount || 0,
      originalGrandTotal: originalGrandTotal,
      couponDiscount: couponDiscountAmount,
      grandTotal: finalGrandTotal,
      deliveryCharges: effectiveDeliveryCharge,
      isFreeDelivery: isFreeDeliveryCoupon && shouldShowDeliveryCharge,
      showDeliveryCharges: shouldShowDeliveryCharge,
    };
  };

  const displayValues = getDisplayValues();

  const creditBalance = Number(authCart?.creditBalance) || 0;

  // Toggle state for "Use My Polygon Wallet"
  const [useCredit, setUseCredit] = useState(false);

  // Wallet can only be used when it covers the whole total
  const isCreditInsufficient =
    Math.round(creditBalance * 100) < Math.round(displayValues.grandTotal * 100);

  const creditApplied = useCredit ? Math.min(creditBalance, displayValues.grandTotal) : 0;
  const remainingAfterCredit = displayValues.grandTotal - creditApplied;
  const isFullyCoveredByCredit = useCredit && remainingAfterCredit === 0;
  const isRecurringSchedule = (checkoutDetails.scheduleType || "One Time") !== "One Time";
  const scheduleDateStr = toDateStr(
    isRecurringSchedule
      ? checkoutDetails.sheduleDate
      : checkoutDetails.deliveryDate || checkoutDetails.sheduleDate
  );
  const earliestPossibleDateStr = toDateStr(checkoutDetails.earliestPossibleDate);

  // Gateway only when the order is scheduled for the earliest possible date
  const isEarliestDateOrder =
    !!scheduleDateStr && !!earliestPossibleDateStr && scheduleDateStr === earliestPossibleDateStr;
  const shouldUseGateway = !isFullyCoveredByCredit && paymentMethod === "card" && isEarliestDateOrder;
  const isCashDisabled = cashPaymentLimit <= 0;
  const showCashOption = !isCashDisabled && displayValues.grandTotal <= cashPaymentLimit && !isFinalizeImdt;
  const isCashExpanded = paymentMethod === "cash" && showCashOption;

  useEffect(() => {
    if (isCreditInsufficient && useCredit) {
      setUseCredit(false);
    }
  }, [isCreditInsufficient, useCredit]);

  useEffect(() => {
    if (!shouldUseGateway) setShowCardChoice(false);
  }, [shouldUseGateway]);

  useEffect(() => {
    if (!showCashOption && paymentMethod === "cash") {
      setPaymentMethod("card");
    }
  }, [showCashOption]);

  useEffect(() => {
    dispatch(
      updateCartInfo({
        price: parseFloat(displayValues.grandTotal.toFixed(2)),
        count: authCart.count,
      })
    );
  }, [displayValues.grandTotal, isCouponApplied, couponDiscount, deliveryCharge]);

  const canConfirmOrder = (): boolean => {
    if (isSubmitting || orderSubmitted) return false;
    if (isFullyCoveredByCredit) return true; // credit alone covers everything
    if (paymentMethod === "card") return true; // Hosted gateway checkout on Payments.lk
    return paymentMethod === "cash" && showCashOption;
  };

  const pkgTotal = (cartItems.packages || [])
    .filter((p: any) => p.status !== "Disabled")
    .reduce((sum: number, p: any) => sum + p.price * p.quantity, 0);
  const alaCarteGross = Math.max((displayValues.totalPrice || 0) - pkgTotal, 0);
  const alaCarteNet = alaCarteGross - displayValues.discountAmount;

  const couponSub = displayValues.isFreeDelivery
    ? "Free Delivery"
    : couponPercentage != null
      ? `${couponPercentage}% OFF (- Rs. ${formatPrice(displayValues.couponDiscount)})`
      : `Rs. ${formatPrice(displayValues.couponDiscount)} OFF`;

  const hasActivePackages = (cartItems.packages || []).some(
    (p: any) => p.status !== "Disabled",
  );
  const confirmationLeadDays = hasActivePackages ? 3 : 2;

  const noteContent: React.ReactNode = isFullyCoveredByCredit ? null : paymentMethod === "cash" && showCashOption ? (
    <>Please complete your payment, once you have received your order.</>
  ) : shouldUseGateway ? (
    <>
      Please complete your payment today for your order scheduled for{" "}
      <strong>{formatLongDate(scheduleDateStr)}</strong>.
    </>
  ) : (
    <>
      Order confirmation will be sent {confirmationLeadDays} days before the order
      scheduled date. Please pay upon receiving confirmation.
    </>
  );

  const optionCls = (selected: boolean) =>
    selected
      ? "border-[#FF6338] bg-[#FFF9F6] ring-1 ring-[#FF6338]"
      : "border-[#C9CFE0] bg-white hover:bg-[#FAFAFE]";


  return (
    <div className="bg-white">
      <Loader isVisible={isSubmitting} />

      {/* Modal - same as original */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-2xl text-center w-[90%] max-w-md shadow-xl">
            {isError ? (
              <div className="flex justify-center mb-4">
                <div className="relative w-28 h-28">
                  <div className="absolute inset-0 rounded-full bg-red-500 transition-all duration-700 ease-out scale-100 opacity-100" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-16 h-16 text-white" viewBox="0 0 24 24" fill="none">
                      <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-center mb-4">
                <div className="relative w-28 h-28">
                  <div className="absolute inset-0 rounded-full border-4 border-[#FF6338] scale-100 opacity-100 transition-all duration-700 ease-out" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-14 h-14 text-[#FF6338]" viewBox="0 0 24 24" fill="none">
                      <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            <h2 className="text-xl font-bold mb-2 text-gray-900">
              {isError ? (modalTitle || "Error") : "Thank you for ordering!"}
            </h2>
            <p className="text-gray-500 mb-6">{modalMessage}</p>
            {isError ? (
              <button onClick={handleModalClose} className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition cursor-pointer text-gray-700 font-medium">
                Close
              </button>
            ) : (
              <div className="flex gap-3 justify-center">
                <button onClick={handleModalClose} className="px-6 py-2 bg-gray-200 rounded-full hover:bg-gray-300 transition cursor-pointer text-gray-700 font-medium">
                  Go Back
                </button>
                <button
                  onClick={handleViewInvoice}
                  disabled={!orderId}
                  className={`px-6 py-2 rounded-full transition cursor-pointer font-medium ${!orderId ? "bg-gray-400 text-gray-600 cursor-not-allowed" : "bg-[#FF6338] text-white hover:bg-[#e5532b]"
                    }`}
                >
                  View Invoice
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showUnavailableModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-2xl text-center w-[90%] max-w-md shadow-xl">
            <div className="flex justify-center mb-4">
              <Image
                src={unavailableWarningIcon}
                alt="Warning"
                width={64}
                height={64}
                className="object-contain"
              />
            </div>
            <h2 className="text-xl font-bold mb-2 text-gray-900">
              Some Items No Longer Available!
            </h2>
            <p className="text-gray-500 mb-6">
              Sorry, a package / a product in your cart is no longer available to order. Please go to your cart and update it before continuing.
            </p>
            <button
              onClick={() => {
                setShowUnavailableModal(false);
                router.push("/cart");
              }}
              className="w-full px-6 py-3 bg-[#3E206D] text-white rounded-xl font-semibold hover:bg-[#2f1854] transition cursor-pointer"
            >
              Go Back to Cart
            </button>
          </div>
        </div>
      )}

      <div className="px-3 py-3 sm:px-4 sm:py-5 md:px-8 lg:px-12">
        <TopNavigation activeStep={3} />

        <div className="mt-6 flex flex-col items-start gap-6 lg:flex-row">
          {/* ═════════ LEFT ═════════ */}
          <div className="w-full lg:w-2/3">
            {remainingSeconds !== null && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6338] bg-white px-4 py-1.5 text-[12px] font-medium text-[#FF6338]">
                <span
                  className={`h-1.5 w-1.5 rounded-full bg-[#FF6338] ${remainingSeconds <= 60 ? "animate-pulse" : ""}`}
                />
                Session expires in: <span className="font-bold">{formatTimer(remainingSeconds)}</span>
              </div>
            )}

            {noteContent && (
              <div className="mt-4 rounded-xl bg-[#FBFDE8] px-4 py-3 text-[13px] text-[#1B1D21]">
                <span className="font-semibold">Note :</span> {noteContent}
              </div>
            )}

            <div className="mt-4">
              {showCardChoice && shouldUseGateway ? (
                <SavedCardSelection token={token} value={cardChoice} onChange={setCardChoice} />
              ) : (
                <div className="rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6 md:p-8">
                  <h1 className="mb-5 text-[17px] font-semibold text-[#1B1D21]">Select Payment Method</h1>

                  {creditBalance > 0 && (
                    <div className={isFullyCoveredByCredit ? "" : "mb-5"}>
                      <div className={`flex items-center gap-3 ${isCreditInsufficient ? "opacity-50" : ""}`}>
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${isCreditInsufficient ? "bg-[#9CA3AF]" : "bg-[#1B1D21]"
                            }`}
                        >
                          <CreditCard size={18} />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-[15px] font-semibold text-[#1B1D21]">Polygon Wallet</p>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={useCredit}
                              aria-disabled={isCreditInsufficient}
                              disabled={isCreditInsufficient}
                              onClick={() => setUseCredit((prev) => !prev)}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${isCreditInsufficient ? "cursor-not-allowed" : "cursor-pointer"
                                } ${useCredit ? "bg-[#FF6338]" : "bg-[#D5D8E2]"}`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${useCredit ? "translate-x-[18px]" : "translate-x-0.5"
                                  }`}
                              />
                            </button>
                          </div>
                          <p className="text-[12px] text-[#6B7280]">
                            Available balance:{" "}
                            <span className="font-semibold text-[#1B1D21]">Rs. {formatPrice(creditBalance)}</span>
                          </p>
                        </div>
                      </div>

                      {isCreditInsufficient && (
                        <p className="mt-2 flex items-start gap-1.5 text-[12px] font-medium text-red-500">
                          <Info size={14} className="mt-0.5 shrink-0" />
                          <span>
                            You only have <strong>Rs. {formatPrice(creditBalance)}</strong>. Please recharge your
                            polygon wallet to pay using polygon wallet.
                          </span>
                        </p>
                      )}

                      {useCredit && !isCreditInsufficient && (
                        <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#BDEFDC] bg-[#E4FBF3] p-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#12A77F] text-white">
                            <Check size={15} />
                          </span>
                          <div>
                            <p className="text-[14px] font-semibold text-[#1B1D21]">
                              Rs. {formatPrice(creditApplied)} applied from your Polygon Wallet.
                            </p>
                            <p className="text-[12px] text-[#4B5F57]">No additional payment is required.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Methods ── */}
                  {!isFullyCoveredByCredit && (
                    <>
                      {/* Card */}
                      <div
                        onClick={() => setPaymentMethod("card")}
                        className={`flex cursor-pointer flex-col gap-3 rounded-xl border px-5 py-4 transition sm:flex-row sm:items-center sm:justify-between ${optionCls(
                          paymentMethod === "card",
                        )}`}
                      >
                        <div className="flex items-center gap-4">
                          <Radio checked={paymentMethod === "card"} />
                          <div>
                            <span className="text-[15px] font-medium text-[#1B1D21]">Credit / Debit Card</span>
                            <p className="mt-0.5 text-[12px] text-[#6B7280]">
                              Pay securely via IPG Gateway with Visa, Mastercard, or Amex
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-start gap-2 sm:items-end">
                          <p className="text-[12px] font-semibold text-[#1B1D21]">
                            Remaining to Pay :{" "}
                            <span className="text-[#FF6338]">Rs. {formatPrice(remainingAfterCredit)}</span>
                          </p>
                          <div className="flex items-center gap-3">
                            <svg width="52" height="18" viewBox="0 0 60 20" aria-label="Visa">
                              <text
                                x="0"
                                y="17"
                                fontFamily="Arial, Helvetica, sans-serif"
                                fontSize="22"
                                fontWeight="900"
                                fontStyle="italic"
                                fill="#1434CB"
                                letterSpacing="-1"
                              >
                                VISA
                              </text>
                            </svg>
                            <svg width="34" height="22" viewBox="0 0 40 26" aria-label="Mastercard">
                              <circle cx="13" cy="13" r="12" fill="#EB001B" />
                              <circle cx="27" cy="13" r="12" fill="#F79E1B" />
                            </svg>
                            <Image
                              src={Amex}
                              alt="American Express"
                              width={24}
                              height={24}
                              className="rounded-[3px] object-contain"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Cash */}
                      <div className="mt-4">
                        {isCashDisabled && !isImmediate ? (
                          <div className="flex items-center gap-3 rounded-xl bg-[#F7F6FD] px-4 py-3 text-[12.5px] text-[#4B5160]">
                            <Info size={15} className="shrink-0 text-[#3B6FE0]" />
                            <span>Cash on delivery payment is not available right now. Please use Online Payment.</span>
                          </div>
                        ) : (
                          <>
                            <div
                              onClick={() => showCashOption && setPaymentMethod("cash")}

                              className={`flex items-center justify-between gap-3 rounded-xl border px-5 py-4 transition ${showCashOption
                                ? `cursor-pointer ${optionCls(paymentMethod === "cash")}`
                                : "cursor-not-allowed border-[#E6E3F5] bg-[#FAFAFC]"
                                }`}
                            >
                              <div className="flex items-center gap-4">
                                <Radio checked={paymentMethod === "cash" && showCashOption} disabled={!showCashOption} />
                                <span
                                  className={`text-[15px] font-medium ${showCashOption ? "text-[#1B1D21]" : "text-[#B1B5C4]"}`}
                                >
                                  Pay by Cash
                                </span>
                                {!showCashOption && (
                                  <span className="rounded-full border border-[#F5B5B5] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-red-500">
                                    Not Available
                                  </span>
                                )}
                              </div>
                              {showCashOption && (
                                <p className="text-right text-[12px] font-semibold text-[#1B1D21]">
                                  Remaining to Pay :{" "}
                                  <span className="text-[#FF6338]">Rs. {formatPrice(remainingAfterCredit)}</span>
                                </p>
                              )}
                            </div>

                            {isCashExpanded && (
                              <div className="mt-3 flex gap-3 rounded-xl bg-[#F7F6FD] p-4 text-[12.5px] leading-relaxed text-[#4B5160]">
                                <Info size={15} className="mt-0.5 shrink-0 text-[#3B6FE0]" />
                                <div className="space-y-2">
                                  <p>You can pay in cash upon doorstep delivery or at our centre when collecting your parcel.</p>
                                  <p>
                                    Before agreeing to receive the parcel, check if your delivery status has been updated to
                                    “Out of Delivery” or “Ready to Pickup”.
                                  </p>
                                  <p>Before receiving, confirm that the airway bill shows that the parcel from Polygon Holdings.</p>
                                  <p>
                                    Before you make the payment to the courier, confirm your order number, sender information
                                    and order number on the parcel.
                                  </p>
                                </div>
                              </div>
                            )}

                            {!showCashOption && (
                              <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#F7F6FD] px-4 py-3 text-[12.5px] text-[#4B5160]">
                                <Info size={15} className="shrink-0 text-[#3B6FE0]" />
                                <span>{cashUnavailableMessage}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>


          {/* ═════════ RIGHT : ORDER SUMMARY ═════════ */}
          <aside className="w-full lg:sticky lg:top-6 lg:w-1/3">
            <div className="rounded-2xl border border-[#E9E7F3] bg-white p-4 shadow-[0_8px_30px_rgba(30,20,70,0.06)] md:p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-[#1B1D21]">Order Summary</h2>
                <span className="rounded-full bg-[#F4F2FA] px-3 py-1 text-[12px] font-semibold text-[#4B5160]">
                  {String(displayValues.totalItems).padStart(2, "0")} {displayValues.totalItems === 1 ? "Item" : "Items"}
                </span>
              </div>
              <OrderItemsDropdown
                packages={cartItems.packages}
                additionalItems={cartItems.additionalItems}
                totalItems={displayValues.totalItems}
              />

              {/* Promo / voucher */}
              <div className="mb-4">
                <h3 className="mb-3 text-[13px] font-semibold text-[#1B1D21]">Promo Coupon or Voucher</h3>

                {isCouponApplied ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#BDEFDC] bg-[#E4FBF3] px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#12A77F] text-white">
                        <Check size={13} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-[#1B1D21]">
                          {couponCode.trim().toUpperCase()}
                        </p>
                        <p className="text-[11px] text-[#12806A]">{couponSub}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCouponApplied(false);
                        setCouponDiscount(0);
                        setCouponType("");
                        setCouponPercentage(null);
                        setCouponCode("");
                        setCouponError("");
                      }}
                      className="cursor-pointer text-[12px] text-[#1B1D21] underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type Promo or Voucher Code"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        if (couponError) setCouponError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !isCouponApplied && !couponValidationLoading) {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      disabled={couponValidationLoading}
                      className={`h-11 min-w-0 flex-1 rounded-full border bg-[#F7F6FD] px-5 text-[13px] text-[#1B1D21] placeholder:text-[#9A9DB5] focus:outline-none focus:ring-2 focus:ring-[#FF6338]/20 ${couponError ? "border-red-400" : "border-[#E6E3F5]"
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      disabled={!couponCode.trim() || couponValidationLoading}
                      className={`h-11 rounded-full px-5 text-[13px] font-semibold transition ${couponCode.trim() && !couponValidationLoading
                        ? "cursor-pointer bg-[#FF6338] text-white hover:bg-[#EB5530]"
                        : "cursor-not-allowed border border-[#E6E3F5] bg-white text-[#1B1D21]"
                        }`}
                    >
                      {couponValidationLoading ? "Verifying..." : "Apply"}
                    </button>
                  </div>
                )}

                {couponError && <p className="mt-2 text-[12px] text-red-600">{couponError}</p>}

                {availablePromos.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1B1D21]">Available Promos</span>
                      <span className="text-[#6B7280]">Select one promo per order</span>
                    </div>
                    <PromoScroller>
                      {availablePromos.map((p) => {
                        const applied = isCouponApplied && couponCode.trim().toUpperCase() === p.code.toUpperCase();
                        return (
                          <button
                            key={p.code}
                            type="button"
                            disabled={isCouponApplied || couponValidationLoading}
                            onClick={() => handleApplyCoupon(p.code)}
                            className={`flex min-w-[150px] items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left ${applied
                              ? "border-[#BDEFDC] bg-[#E4FBF3]"
                              : isCouponApplied
                                ? "border-[#E6E3F5] bg-white opacity-60"
                                : "cursor-pointer border-[#E6E3F5] bg-white hover:border-[#CFCBEA]"
                              }`}
                          >
                            <span>
                              <span className="block text-[11px] font-bold text-[#1B1D21]">{p.code}</span>
                              <span className="block text-[10px] text-[#6B7280]">{p.label}</span>
                            </span>
                            <span
                              className={`shrink-0 self-start rounded-full px-2 py-0.5 text-[10px] font-semibold ${applied ? "bg-[#BDEFDC] text-[#12806A]" : "bg-[#FFF1EC] text-[#FF6338]"
                                }`}
                            >
                              {applied ? "✓ Applied" : "+ Apply"}
                            </span>
                          </button>
                        );
                      })}
                    </PromoScroller>
                  </div>
                )}
              </div>

              {/* Breakdown */}
              <div className="space-y-2.5 border-t border-[#EEEEF2] pt-4 text-[12px]">
                {alaCarteGross > 0 && (
                  <>
                    <div className="flex justify-between gap-3 text-[#6B7280]">
                      <span>À la Carte Products (Without Discount)</span>
                      <span className="whitespace-nowrap">Rs. {formatPrice(alaCarteGross)}</span>
                    </div>
                    {displayValues.discountAmount > 0 && (
                      <div className="flex justify-between gap-3 font-semibold text-[#12806A]">
                        <span className="flex items-center gap-1">
                          À la Carte Discount <Check size={12} className="rounded-full border border-[#12806A] p-px" />
                        </span>
                        <span className="whitespace-nowrap">- Rs. {formatPrice(displayValues.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[13px] font-medium text-[#1B1D21]">
                      <span>For À la Carte Products</span>
                      <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(alaCarteNet)}</span>
                    </div>
                  </>
                )}

                {pkgTotal > 0 && (
                  <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[13px] font-medium text-[#1B1D21]">
                    <span>For Packages</span>
                    <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(pkgTotal)}</span>
                  </div>
                )}

                {isCouponApplied && displayValues.couponDiscount > 0 && (
                  <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[13px] font-medium text-[#12806A]">
                    <span>Coupon Discount</span>
                    <span className="whitespace-nowrap font-semibold">- Rs. {formatPrice(displayValues.couponDiscount)}</span>
                  </div>
                )}

                {displayValues.showDeliveryCharges && (
                  <div className="flex items-start justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[13px] font-medium text-[#1B1D21]">
                    <div>
                      <span>Delivery Fee</span>
                      {displayValues.isFreeDelivery && (
                        <p className="text-[11px] font-semibold text-[#12806A]">Free Delivery Coupon Applied!</p>
                      )}
                    </div>
                    {displayValues.isFreeDelivery ? (
                      <span className="whitespace-nowrap font-semibold text-[#12806A] line-through">
                        Rs. {formatPrice(deliveryCharge)}
                      </span>
                    ) : (
                      <span className="whitespace-nowrap font-semibold">
                        Rs. {formatPrice(displayValues.deliveryCharges)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Remaining */}
              <div className="mt-5 flex items-end justify-between border-t border-[#EEEEF2] pt-4">
                <p className="text-[14px] font-semibold text-[#1B1D21]">Remaining to Pay</p>
                <p className="text-[22px] font-bold leading-none text-[#1B1D21] md:text-[26px]">
                  Rs. {formatPrice(remainingAfterCredit)}
                </p>
              </div>

              {/* Button */}
              <button
                onClick={handleSubmitOrder}
                disabled={!canConfirmOrder()}
                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition ${canConfirmOrder()
                  ? "cursor-pointer bg-[#FF6338] text-white shadow-[0_10px_24px_rgba(255,99,56,0.35)] hover:bg-[#EB5530]"
                  : "cursor-not-allowed bg-[#EBEEF2] text-[#B1BAC3]"
                  }`}
              >
                {isSubmitting ? (
                  <>
                    <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    {paymentMethod === "card" && !isFullyCoveredByCredit
                      ? "Redirecting to Payment Gateway..."
                      : "Processing Order..."}
                  </>
                ) : orderSubmitted ? (
                  "Order Submitted"
                ) : paymentMethod === "card" && !isFullyCoveredByCredit && showCardChoice ? (
                  "Pay Now"
                ) : (
                  <>
                    Place My Order <span aria-hidden>→</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Page;
