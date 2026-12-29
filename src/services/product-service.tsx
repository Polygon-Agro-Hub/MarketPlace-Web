import axios from "@/lib/axios";

export const getAllProduct = async (search?: string): Promise<any> => {
  try {
    const params: { search?: string } = {};
    if (search && search.trim()) {
      params.search = search.trim();
    }

    const response = await axios.get("/product/all-product", {
      params,
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(response.data?.message || "Failed to fetch products");
    }
  } catch (error: any) {
    console.error("Service: Error in getAllProduct:", error);

    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed to fetch products with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while fetching products",
      );
    }
  }
};

export const getPackageDetails = async (packageId: number): Promise<any> => {
  try {
    const response = await axios.get(`/product/package-details/${packageId}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch package details",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(error.message || "An error occurred");
    }
  }
};

export const packageAddToCart = async (
  formData: number,
  token: string | null,
): Promise<any> => {
  try {
    const response = await axios.post(
      `/product/package-add-to-cart`,
      { id: formData },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to add package to cart",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(error.message || "An error occurred");
    }
  }
};

export const getProductsByCategory = async (
  category: string,
  search?: string,
  token?: string,
): Promise<any> => {
  try {
    const params: { category: string; search?: string } = { category };
    if (search && search.trim()) {
      params.search = search.trim();
    }

    const response = await axios.get("/product/by-category", {
      params,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch category products",
      );
    }
  } catch (error: any) {
    console.error("Service: Error in getProductsByCategory:", error);

    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed to fetch category products with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message || "An error occurred while fetching category products",
      );
    }
  }
};

export const getCategoryCounts = async (): Promise<any> => {
  try {
    const response = await axios.get("/product/get-item-count", {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch category counts",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching category counts",
      );
    }
  }
};

export const productAddToCart = async (
  productData: ProductCartData,
  token: string | null,
): Promise<any> => {
  if (!token) {
    throw new Error("Authentication required");
  }

  try {
    const response = await axios.post(
      `/product/product-add-to-cart`,
      productData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    }
    throw new Error(response.data?.message || "Failed to add product to cart");
  } catch (error: any) {
    if (error.response) {
      if (
        error.response.status === 200 &&
        error.response.data.status === false
      ) {
        throw new Error("Product already in cart");
      }
      if (error.response.status === 401) {
        throw new Error("Please login to add items to cart");
      }
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        "Failed to add product to cart",
      );
    } else if (error.request) {
      throw new Error("No response from server. Please try again.");
    } else {
      throw new Error(error.message || "Failed to add product to cart");
    }
  }
};

// export const checkProductInCart = async (productId: number, token: string) => {
//   try {
//     const response = await axios.post(
//       "/product/check-product",
//       { mpItemId: productId },
//       {
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: `Bearer ${token}`,
//         },
//       },
//     );

//     return response.data;
//   } catch (error) {
//     console.error("Error checking product in cart:", error);
//     throw error;
//   }
// };

export const getRetaildBanners = async (): Promise<any> => {
  try {
    const response = await axios.get("/product/slides", {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch category counts",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching category counts",
      );
    }
  }
};

interface Package {
  product(product: any): unknown;
  id: number;
  displayName: string;
  image: string;
  subTotal: number;
}

interface Product {
  id: number;
  displayName: string;
  normalPrice: number;
  discountedPrice: number;
  discount: number;
  promo: boolean;
  unitType: string;
  startValue: number;
  changeby: number;
  displayType: string;
  tags: string;
  varietyNameEnglish: string;
  varietyNameSinhala: string;
  varietyNameTamil: string;
  image: string;
  cropNameEnglish: string;
  cropNameSinhala: string;
  cropNameTamil: string;
  category: string;
}

interface ProductResponse {
  status: boolean;
  message: string;
  products: Product[];
}

export interface ProductCartData {
  mpItemId: number;
  quantityType: "kg" | "g";
  quantity: number;
}

export const getProductsByCategoryWholesale = async (
  category: string,
  search?: string,
  token?: string,
): Promise<any> => {
  try {
    const params: { category: string; search?: string } = { category };
    if (search && search.trim()) {
      params.search = search.trim();
    }

    const response = await axios.get("/product/wholesale", {
      params,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message ||
        "Failed to fetch wholesale products by category",
      );
    }
  } catch (error: any) {
    console.error("Service: Error in getProductsByCategoryWholesale:", error);

    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed to fetch wholesale products with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error(
        "No response received from server. Please check your network connection.",
      );
    } else {
      throw new Error(
        error.message ||
        "An error occurred while fetching wholesale products by category",
      );
    }
  }
};

export const getCategoryCountsWholesale = async (): Promise<any> => {
  try {
    const response = await axios.get("/product/get-item-count/wholesale", {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch category counts",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching category counts",
      );
    }
  }
};

export const getMarketplaceSuggestions = async (
  token: string,
  category?: string,
): Promise<any> => {
  try {
    const response = await axios.get("/product/marketplace/suggestions", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      params: category && category !== "All Produce" ? { category } : undefined,
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch marketplace suggestions",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message ||
        "An error occurred while fetching marketplace suggestions",
      );
    }
  }
};

export interface ExcludeItemsResponse {
  status: boolean;
  message: string;
  result?: any;
  error?: string;
}

export async function excludeItems(
  items: string[],
  authToken: string,
): Promise<ExcludeItemsResponse> {
  try {
    const response = await axios.post(
      "/product/marketplace/exclude-items",
      { items },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(response.data?.message || "Failed to exclude items");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while excluding items",
      );
    }
  }
}
export interface Item {
  displayName: string;
  image: string;
}

export async function getExcludedItems(
  authToken: string,
): Promise<{ status: boolean; items: Item[]; message?: string }> {
  try {
    const response = await axios.get("/product/marketplace/excluded-items", {
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch excluded items",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching excluded items",
      );
    }
  }
}

export async function deleteExcludedItems(items: string[], authToken: string) {
  try {
    const response = await axios.post(
      "/product/marketplace/delete-excluded",
      { items },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to delete excluded items",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while deleting excluded items",
      );
    }
  }
}

export const updateUserStatus = async (token: string) => {
  try {
    const response = await axios.post(
      "/product/update-user-status",
      {}, // POST body is empty
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error: any) {
    if (error.response) {
      console.error(
        `Update user status failed: ${error.response.status} ${error.response.statusText}`,
      );
      console.error("Response body:", error.response.data);
      return {
        status: false,
        message:
          error.response.data?.message ||
          error.response.data?.error ||
          `Failed with status ${error.response.status}`,
      };
    } else if (error.request) {
      return { status: false, message: "No response received from server" };
    } else {
      return { status: false, message: error.message || "An error occurred" };
    }
  }
};

export const getMarketplaceSuggestionsProfile = async (
  token: string,
  params?: { category?: string; search?: string },
): Promise<any> => {
  try {
    const response = await axios.get(
      "/product/marketplace/suggestionsprofile",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        params,
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch marketplace suggestions",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message ||
        "An error occurred while fetching marketplace suggestions",
      );
    }
  }
};

export const searchProductsAndPackages = async (
  searchTerm: string,
  token: string,
): Promise<any> => {
  try {
    const response = await axios.get(
      `/product/search?search=${encodeURIComponent(searchTerm)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to search products and packages",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message ||
        "An error occurred while searching products and packages",
      );
    }
  }
};

export interface PreferredItem {
  displayName: string;
  image: string;
}

export interface AllItemWithStatus {
  displayName: string;
  image: string;
  isIncluded: boolean;
  isExcluded: boolean;
}

export async function getIncludedItems(
  authToken: string,
): Promise<{ status: boolean; items: PreferredItem[]; message?: string }> {
  try {
    const response = await axios.get("/product/marketplace/include-items", {
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
    });
    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to fetch included items",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching included items",
      );
    }
  }
}

export async function addIncludedItems(
  items: string[],
  authToken: string,
): Promise<{ status: boolean; message?: string }> {
  try {
    const response = await axios.post(
      "/product/marketplace/add-include-items",
      { items },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      },
    );
    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(response.data?.message || "Failed to add included items");
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while adding included items",
      );
    }
  }
}

export async function deleteIncludedItems(
  items: string[],
  authToken: string,
): Promise<{ status: boolean; message?: string }> {
  try {
    const response = await axios.post(
      "/product/marketplace/delete-included",
      { items },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      },
    );
    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error(
        response.data?.message || "Failed to delete included items",
      );
    }
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while deleting included items",
      );
    }
  }
}


export interface CheckoutOneTimePackage {
  packageId: number;
  packageName: string;
  quantity: number;
  endDate: string;          // "YYYY-MM-DD"
  lastDeliveryDate: string; // "YYYY-MM-DD" (endDate - gapDays)
}

export interface CheckoutScheduleInfo {
  hasOneTimePackages: boolean;
  isAfterCutoff: boolean;
  gapDays: number;                 // 2 or 3
  earliestDate: string;            // "YYYY-MM-DD" -> min selectable date
  latestDate: string | null;       // "YYYY-MM-DD" -> max selectable date (null = no limit)
  isSchedulable: boolean;
  limitingPackageId: number | null;
  note: string;
  rangeText: string;
  oneTimePackages: CheckoutOneTimePackage[];
  phoneCode: string;           // e.g. "+94"
  phoneNumber: string | null;
  minDeliveryDate: string;
  freeDeliveryDate: string | null;

}

export interface CheckoutScheduleInfoResponse {
  status: boolean;
  message: string;
  data: CheckoutScheduleInfo;
}

export const getCheckoutScheduleInfo = async (
  token: string | null,
): Promise<CheckoutScheduleInfoResponse> => {
  if (!token) {
    throw new Error("Authentication required");
  }

  try {
    const response = await axios.get("/product/checkout/schedule-info", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    }
    throw new Error(
      response.data?.message || "Failed to fetch checkout schedule info",
    );
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    } else {
      throw new Error(
        error.message || "An error occurred while fetching schedule info",
      );
    }
  }
};


export const sendSms = async (
  phoneCode: string,
  phoneNumber: string,
  message: string,
  source: string = "Polygon",
): Promise<boolean> => {
  try {
    const digits = (phoneNumber || "").replace(/\D/g, "");
    if (!digits || !message) return false;
    const response = await fetch("/api/shoutout/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source,
        transport: "sms",
        content: { sms: message },
        destination: `${phoneCode || "+94"}${digits}`,
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      console.error("SMS send failed:", response.status, data);
      return false;
    }
    return true;
  } catch (error) {
    console.error("SMS send error:", error);
    return false;
  }
};

export const addPackageQty = async (packageId: number, token: string, qty = 1) => {
  try {
    const res = await axios.post(
      "/product/package-add-to-cart", // your existing add-package route
      { id: packageId, qty },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return res.data;
  } catch (error: any) {
    throw new Error(error?.response?.data?.message || "Failed to update quantity");
  }
};

export const decrementPackageQty = async (packageId: number, token: string) => {
  try {
    const res = await axios.post(
      "/product/package/decrement", // the route you registered for packageDecrementFromCart
      { id: packageId },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return res.data;
  } catch (error: any) {
    throw new Error(error?.response?.data?.message || "Failed to update quantity");
  }
};

export interface CartAvailabilityResponse {
  status: boolean;
  hasUnavailableItems: boolean;
  message?: string;
  data: {
    packages: { packageId: number; name: string; status: string; isValid: number }[];
    products: { productId: number; name: string }[];
  };
}

export const validateCartItems = async (
  token: string | null,
): Promise<CartAvailabilityResponse> => {
  if (!token) throw new Error("Authentication required");

  try {
    const response = await axios.get("/product/validate-items", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      throw new Error(
        error.response.data?.message ||
        error.response.data?.error ||
        `Failed with status ${error.response.status}`,
      );
    } else if (error.request) {
      throw new Error("No response received from server");
    }
    throw new Error(error.message || "Failed to validate cart items");
  }
};