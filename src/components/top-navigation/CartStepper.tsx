// components/cart-stepper/CartStepper.tsx
import React from "react";
import { ShoppingBag, Clock, CreditCard } from "lucide-react";

const STEPS = [
  { label: "1. Your Cart", Icon: ShoppingBag },
  { label: "2. Checkout", Icon: Clock },
  { label: "3. Payment & Bill", Icon: CreditCard },
];

const CartStepper: React.FC<{
  activeStep?: number;
  className?: string;
  /** Optional label overrides, one per step (e.g. "1. Your Package") */
  labels?: string[];
}> = ({ activeStep = 1, className = "", labels }) => {
  const steps = STEPS.map((step, i) => ({ ...step, label: labels?.[i] ?? step.label }));
  const completedPercentage =
    ((Math.min(Math.max(activeStep, 1), STEPS.length) - 1) /
      (STEPS.length - 1)) *
    100;

  return (
    <div
      className={`mb-4 mt-2 w-full border-b border-[#EEEEF2] pb-4 sm:mb-6 sm:mt-3 sm:pb-5 ${className}`}
    >
      <div className="relative mx-auto flex w-full max-w-6xl justify-between px-2 sm:px-10">
        <div
          aria-hidden="true"
          className="absolute left-14 right-14 top-5 h-0.5 bg-[#E3E5EA] sm:left-[104px] sm:right-[104px] sm:top-6"
        />
        <div
          aria-hidden="true"
          className="absolute left-14 right-14 top-5 h-0.5 sm:left-[104px] sm:right-[104px] sm:top-6"
          style={{
            backgroundImage: `linear-gradient(to right, #FF6338 ${completedPercentage}%, transparent ${completedPercentage}%)`,
          }}
        />
        {steps.map(({ label, Icon }, i) => {
          const active = i + 1 <= activeStep;
          return (
            <div
              key={label}
              className="relative z-10 flex w-24 flex-col items-center gap-2 sm:w-32 sm:gap-3"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 sm:h-12 sm:w-12 ${
                  active
                    ? "border-[#FF6338] bg-[#FF6338] text-white ring-2 ring-[#FFF1ED]"
                    : "border-[#DADCE3] bg-white text-[#8A91A0]"
                }`}
              >
                <Icon size={16} className="sm:h-[18px] sm:w-[18px]" />
              </div>
              <span
                className={`text-center text-[11px] font-semibold leading-tight sm:text-sm ${
                  active ? "text-[#1B1D21]" : "text-[#8A91A0]"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CartStepper;