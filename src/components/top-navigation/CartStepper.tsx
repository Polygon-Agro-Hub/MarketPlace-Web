// components/cart-stepper/CartStepper.tsx
import React from "react";
import { ShoppingBag, Clock, CreditCard } from "lucide-react";

const STEPS = [
  { label: "1. Your Cart", Icon: ShoppingBag },
  { label: "2. Checkout", Icon: Clock },
  { label: "3. Payment & Bill", Icon: CreditCard },
];

const CartStepper: React.FC<{ activeStep?: number }> = ({ activeStep = 1 }) => (
  <div className="w-full border-b border-[#EEEEF2] pb-5 mb-6 mt-10">
    <div className="mx-auto flex max-w-3xl items-start px-2">
      {STEPS.map(({ label, Icon }, i) => {
        const active = i + 1 <= activeStep;
        return (
          <React.Fragment key={label}>
            <div className="flex w-24 shrink-0 flex-col items-center gap-2 sm:w-32">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border ${
                  active
                    ? "border-[#FF6338] bg-[#FF6338] text-white ring-2 ring-[#FFF1ED]"
                    : "border-[#DADCE3] bg-white text-[#8A91A0]"
                }`}
              >
                <Icon size={16} className="sm:h-[18px] sm:w-[18px]" />
              </div>
              <span
                className={`text-center text-[12px] font-medium sm:text-[13px] ${
                  active ? "text-[#1B1D21]" : "text-[#8A91A0]"
                }`}
              >
                {label}
              </span>
            </div>

            {i < STEPS.length - 1 && (
              <div
                className={`mt-5 h-0.5 flex-1 ${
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
