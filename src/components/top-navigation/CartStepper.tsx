// components/cart-stepper/CartStepper.tsx
import React from "react";
import { ShoppingBag, Clock, CreditCard } from "lucide-react";

const STEPS = [
  { label: "1. Your Cart", Icon: ShoppingBag },
  { label: "2. Checkout", Icon: Clock },
  { label: "3. Payment & Bill", Icon: CreditCard },
];

const CartStepper: React.FC<{ activeStep?: number }> = ({ activeStep = 1 }) => (
  <div className="mb-4 mt-24 w-full border-b border-[#EEEEF2] pb-4 sm:mb-6 sm:mt-10 sm:pb-5">
    <div className="mx-auto flex max-w-3xl items-start px-1 sm:px-2">
      {STEPS.map(({ label, Icon }, i) => {
        const active = i + 1 <= activeStep;
        return (
          <React.Fragment key={label}>
            <div className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 sm:w-32 sm:gap-2">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full border sm:h-10 sm:w-10 ${
                  active
                    ? "border-[#FF6338] bg-[#FF6338] text-white"
                    : "border-[#DADCE3] bg-white text-[#8A91A0]"
                }`}
              >
                <Icon size={16} className="sm:h-[18px] sm:w-[18px]" />
              </div>
              <span
                className={`text-center text-[11px] font-medium leading-tight sm:text-[13px] ${
                  active ? "text-[#1B1D21]" : "text-[#8A91A0]"
                }`}
              >
                {label}
              </span>
            </div>

            {i < STEPS.length - 1 && (
              <div
                className={`mt-[18px] h-0.5 flex-1 sm:mt-5 ${
                  i < activeStep ? "bg-[#FF6338]" : "bg-[#E3E5EA]"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  </div>
);

export default CartStepper;