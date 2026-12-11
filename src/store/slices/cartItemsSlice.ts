import { createSlice, PayloadAction, createSelector } from '@reduxjs/toolkit';

interface CartItem {
  id: number;
  cartItemId: number;
  name: string;
  unit: 'kg' | 'g';
  quantity: number;
  discount: number;
  price: number;
  normalPrice: number;
  discountedPrice: number | null;
  startValue: number;
  changeby: number;
  image: string;
  varietyNameEnglish: string;
  category: string;
  createdAt: string;
  maxQuantity?: number;
  isEnable?: number;
}

interface PackageItem {
  name: string;
  quantity: number;
  hasSpecialBadge: boolean;
}

export interface SeasonalNotice {
  title: string;
  message: string;
  date: string;
}

export interface CartPackage {
  id: number;
  packageId?: number;
  cartItemId: number;
  packageName: string;
  totalItems: number;
  price: number;
  quantity: number;
  image: string;
  description: string;
  items: PackageItem[];
  status?: string;
  isValid?: number;
  packageType?: "One Time" | "Recurring";
  endDate?: string;
  seasonalNotice?: SeasonalNotice | null;
}

interface AdditionalItems {
  id: number;
  packageName: string;
  Items: CartItem[];
}

interface CartSummary {
  totalPackages: number;
  totalProducts: number;
  packageTotal: number;
  productTotal: number;
  couponDiscount: number;
  savedAmount?: number;
  grandTotal?: number;
  totalDiscount?: number;
  finalTotal?: number;
  totalItems?: number;
}

interface Cart {
  cartId: number;
  userId: number;
  buyerType: string;
  isCoupon: number;
  couponValue: string;
  createdAt: string;
}

interface CartItemsState {
  cartId: number;
  cart: Cart | null;
  packages: CartPackage[];
  additionalItems: AdditionalItems[];
  summary: CartSummary | null;
  calculatedSummary: {
    grandTotal: number;
    totalDiscount: number;
    finalTotal: number;
    totalItems: number;
  } | null;
}

interface RootState {
  cartItems: CartItemsState;
}

const initialState: CartItemsState = {
  cartId: 0,
  cart: null,
  packages: [],
  additionalItems: [],
  summary: null,
  calculatedSummary: null,
};

// Helper function to calculate price based on unit and quantity
const calculatePrice = (basePrice: number, unit: 'kg' | 'g', quantity: number): number => {
  const quantityInKg = unit === 'g' ? quantity / 1000 : quantity;
  return parseFloat((basePrice * quantityInKg).toFixed(3));
};

// Helper function to calculate discount based on unit and quantity with 3 decimal precision
const calculateDiscount = (baseDiscount: number, unit: 'kg' | 'g', quantity: number): number => {
  const quantityInKg = unit === 'g' ? quantity / 1000 : quantity;
  return parseFloat((baseDiscount * quantityInKg).toFixed(3));
};

const calculateSummary = (
  packages: CartPackage[],
  additionalItems: AdditionalItems[],
  couponDiscount: number = 0
) => {
  const validPackages = packages.filter((pkg) => pkg.status !== "Disabled");

  const packageTotal = parseFloat(
    validPackages
      .reduce((sum, pkg) => sum + pkg.price * pkg.quantity, 0)
      .toFixed(3)
  );

  let productTotal = 0;
  let productDiscount = 0;
  let totalProducts = 0;

  additionalItems.forEach((group) => {
    group.Items.filter((item) => item.isEnable !== 0).forEach((item) => {
      const itemPrice = calculatePrice(item.normalPrice, item.unit, item.quantity);
      const itemDiscount = calculateDiscount(item.discount, item.unit, item.quantity);

      productTotal += itemPrice;
      productDiscount += itemDiscount;
      totalProducts += 1;
    });
  });

  productTotal = parseFloat(productTotal.toFixed(3));
  productDiscount = parseFloat(productDiscount.toFixed(3));

  const grandTotal = parseFloat((packageTotal + productTotal).toFixed(3));
  const totalDiscount = parseFloat((productDiscount + couponDiscount).toFixed(3));
  const finalTotal = parseFloat((grandTotal - totalDiscount).toFixed(3));

  const totalPackageItems = validPackages.reduce((sum, pkg) => sum + pkg.quantity, 0);
  const totalItems = totalPackageItems + totalProducts;

  return {
    packageTotal,
    productTotal,
    grandTotal,
    totalDiscount,
    finalTotal,
    totalItems,
    couponDiscount,
    totalPackages: validPackages.length,
    totalProducts,
  };
};

const cartItemsSlice = createSlice({
  name: 'cartItems',
  initialState,
  reducers: {
    setCartData: (
      state,
      action: PayloadAction<{
        cart: Cart;
        packages: CartPackage[];
        additionalItems: AdditionalItems[];
        summary: CartSummary;
      }>
    ) => {
      const { cart, packages, additionalItems, summary } = action.payload;

      state.cartId = cart.cartId;
      state.cart = cart;
      state.packages = packages;
      state.additionalItems = additionalItems;
      state.summary = summary;

      const calculated = calculateSummary(packages, additionalItems, summary.couponDiscount);
      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    updateProductQuantity: (
      state,
      action: PayloadAction<{
        productId: number;
        newQuantity: number;
      }>
    ) => {
      const { productId, newQuantity } = action.payload;

      state.additionalItems = state.additionalItems.map(group => ({
        ...group,
        Items: group.Items.map(item =>
          item.id === productId ? { ...item, quantity: newQuantity } : item
        ),
      }));

      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        state.summary?.couponDiscount || 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    updateProductUnit: (
      state,
      action: PayloadAction<{
        productId: number;
        newUnit: 'kg' | 'g';
        newQuantity: number;
      }>
    ) => {
      const { productId, newUnit, newQuantity } = action.payload;

      state.additionalItems = state.additionalItems.map(group => ({
        ...group,
        Items: group.Items.map(item =>
          item.id === productId
            ? { ...item, unit: newUnit, quantity: newQuantity }
            : item
        ),
      }));

      // Recalculate summary
      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        state.summary?.couponDiscount || 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    removeProduct: (state, action: PayloadAction<number>) => {
      const productId = action.payload;

      // Remove from additionalItems array
      state.additionalItems = state.additionalItems
        .map(group => ({
          ...group,
          Items: group.Items.filter(item => item.id !== productId),
        }))
        .filter(group => group.Items.length > 0);

      // Recalculate summary
      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        state.summary?.couponDiscount || 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    // The same package can span several cart rows, so change one row per call
    adjustPackageQuantity: (
      state,
      action: PayloadAction<{ packageKey: number; delta: 1 | -1 }>
    ) => {
      const { packageKey, delta } = action.payload;
      const rows = state.packages.filter(
        (pkg) => (pkg.packageId ?? pkg.id) === packageKey
      );
      if (rows.length === 0) return;

      const row = delta > 0 ? rows[0] : rows.find((pkg) => pkg.quantity > 1);
      if (row) {
        row.quantity += delta;
      } else if (rows.length > 1) {
        const index = state.packages.findIndex(
          (pkg) => (pkg.packageId ?? pkg.id) === packageKey
        );
        state.packages.splice(index, 1);
      } else {
        return;
      }

      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        state.summary?.couponDiscount || 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    removePackage: (state, action: PayloadAction<number>) => {
      const packageId = action.payload;

      // Remove from packages array
      state.packages = state.packages.filter(pkg => pkg.id !== packageId);

      // Recalculate summary
      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        state.summary?.couponDiscount || 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    applyCoupon: (
      state,
      action: PayloadAction<{
        couponValue: number;
        isCoupon: boolean;
      }>
    ) => {
      const { couponValue, isCoupon } = action.payload;

      if (state.summary) {
        state.summary.couponDiscount = isCoupon ? couponValue : 0;
      }

      if (state.cart) {
        state.cart.isCoupon = isCoupon ? 1 : 0;
        state.cart.couponValue = couponValue.toString();
      }

      // Recalculate summary
      const calculated = calculateSummary(
        state.packages,
        state.additionalItems,
        isCoupon ? couponValue : 0
      );

      state.calculatedSummary = {
        grandTotal: calculated.grandTotal,
        totalDiscount: calculated.totalDiscount,
        finalTotal: calculated.finalTotal,
        totalItems: calculated.totalItems,
      };
    },

    clearCart: (state) => {
      state.cartId = 0;
      state.cart = null;
      state.packages = [];
      state.additionalItems = [];
      state.summary = null;
      state.calculatedSummary = null;
    },
  },
});

export const {
  setCartData,
  updateProductQuantity,
  updateProductUnit,
  removeProduct,
  removePackage,
  adjustPackageQuantity,
  applyCoupon,
  clearCart
} = cartItemsSlice.actions;

export default cartItemsSlice.reducer;

export const selectCartSummary = (state: { cartItems: CartItemsState }) => state.cartItems.calculatedSummary;

export const selectCartForOrder = createSelector(
  [(state: RootState) => state.cartItems],
  (cartItems) => {
    if (!cartItems?.cart?.cartId) {
      return null;
    }

    const hasItems =
      (cartItems.additionalItems || []).some((g) =>
        g.Items.some((i) => i.isEnable !== 0)
      ) ||
      (cartItems.packages || []).some((p) => p.status !== "Disabled");

    if (!hasItems) {
      return null;
    }

    if (cartItems.calculatedSummary) {
      return {
        cartId: cartItems.cart.cartId,
        grandTotal: cartItems.calculatedSummary.grandTotal || 0,
        discountAmount: cartItems.calculatedSummary.totalDiscount || 0,
        totalItems: cartItems.calculatedSummary.totalItems || 0,
        finalTotal: cartItems.calculatedSummary.finalTotal || 0
      };
    }

    if (cartItems.summary) {
      return {
        cartId: cartItems.cart.cartId,
        grandTotal: cartItems.summary.grandTotal || 0,
        discountAmount: cartItems.summary.totalDiscount || 0,
        totalItems: cartItems.summary.totalItems || 0,
        finalTotal: cartItems.summary.finalTotal || cartItems.summary.grandTotal || 0
      };
    }

    return {
      cartId: cartItems.cart.cartId,
      grandTotal: 0,
      discountAmount: 0,
      totalItems: 0,
      finalTotal: 0
    };
  }
);