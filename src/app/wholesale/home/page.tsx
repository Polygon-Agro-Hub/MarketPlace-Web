"use client";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import {
  setSearchTerm,
  setPackageResults,
  resetAndSearch,
  clearSearch,
} from "@/store/slices/searchSlice";
import { useEffect, useState, Suspense } from "react";
import CategoryFilter from "@/components/type-filters/CategoryFilterWholesale";
import { getAllProduct } from "@/services/product-service";
import TopBanner from "@/components/home/TopBanner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import AdditionalInformation from "@/components/home/AdditionalInformation";

interface Package {
  id: number;
  displayName: string;
  image: string;
  subTotal: number;
}

// Separate component to handle search params
function SearchParamsHandler({
  onSearchFromUrl,
}: {
  onSearchFromUrl: (search: string | null) => void;
}) {
  const searchParams = useSearchParams();

  useEffect(() => {
    const searchFromUrl = searchParams.get("search");
    onSearchFromUrl(searchFromUrl);
  }, [searchParams, onSearchFromUrl]);

  return null;
}

// Loading component for Suspense fallback
function SearchParamsLoader() {
  return <div></div>; // Empty div since we don't need visible loading for search params
}

function WholesaleHomeContent() {
  // Redux state
  const dispatch = useDispatch();
  const searchTerm = useSelector((state: RootState) => state.search.searchTerm);
  const isSearchActive = useSelector((state: RootState) => state.search.isSearchActive);
  const user = useSelector((state: RootState) => state.auth.user) || null;
  const cart = useSelector((state: RootState) => state.checkout) || null;
  const cartState = useSelector((state: RootState) => state.cart);
  const cartItemsState = useSelector((state: RootState) => state.cartItems);
  const authState = useSelector((state: RootState) => state.auth);
  const hasPackageResults = useSelector(
    (state: RootState) => state.search.hasPackageResults,
  );
  const hasCategoryResults = useSelector(
    (state: RootState) => state.search.hasCategoryResults,
  );

  // Local state
  const [data, setData] = useState<{ message: string } | null>(null);
  const [productData, setProductData] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("fruits");
  const [localSearchInput, setLocalSearchInput] = useState("");

  const router = useRouter();

  // Initialize mobile input with Redux search term
  useEffect(() => {
    setLocalSearchInput(searchTerm);
  }, [searchTerm]);

  const checkBuyerTypeAndRedirect = () => {
    if (user && user.buyerType) {
      if (user.buyerType === "Retail") {
        router.push("/");
        return;
      } else if (user.buyerType === "Wholesale") {
        router.push("/wholesale/home");
        return;
      }
    }
  };

  useEffect(() => {
    checkBuyerTypeAndRedirect();
  }, [user, router]);

  // Handle search from URL parameters
  const handleSearchFromUrl = (searchFromUrl: string | null) => {
    if (searchFromUrl && searchFromUrl.trim()) {
      // Only update Redux state if it's different and execute search immediately
      if (searchFromUrl.trim() !== searchTerm) {
        dispatch(resetAndSearch(searchFromUrl.trim()));
      }

      // Always execute search with URL parameter to ensure it's not undefined
      fetchAllPackages(searchFromUrl.trim());

      // Clean URL after search is processed
      setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete("search");
        window.history.replaceState({}, "", url.pathname);
      }, 500);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchAllPackages();
  }, []);

  // Fetch products when search term changes (not from URL)
  useEffect(() => {
    if (searchTerm && searchTerm.trim()) {
      // Handle regular search term changes with debouncing
      const timeoutId = setTimeout(() => {
        fetchAllPackages(searchTerm.trim());
      }, 300);

      return () => clearTimeout(timeoutId);
    } else if (searchTerm === "" || !searchTerm) {
      // Handle empty search - fetch all products
      fetchAllPackages(); // This will call API with undefined, which should get all products
    }
  }, [searchTerm]);

  // Mobile search handlers
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearchInput(e.target.value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSearch = localSearchInput.trim();
    dispatch(setSearchTerm(trimmedSearch));
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearchSubmit(e as any);
    }
  };

  // Reset search function
  const handleResetSearch = () => {
    setLocalSearchInput("");
    dispatch(clearSearch());
  };

  // Fetch packages function - you might want to create a wholesale-specific version
  async function fetchAllPackages(search?: string) {
    try {
      setLoading(true);
      // IMPORTANT: Handle undefined/empty search properly
      const searchParam = search && search.trim() ? search.trim() : undefined;
      const response = (await getAllProduct(searchParam)) as any;

      if (response && response.product) {
        setProductData(response.product);
        // Update package results state
        dispatch(setPackageResults(response.product.length > 0));
        setError(null);
      } else {
        setProductData([]);
        setError("No products found");
        // Update package results state for no products
        dispatch(setPackageResults(false));
      }
    } catch (error) {
      console.error("Error fetching wholesale packages:", error);
      setError("Failed to fetch packages");
      setProductData([]);
      // Update package results state for error
      dispatch(setPackageResults(false));
    } finally {
      setLoading(false);
    }
  }

  const NoSearchResults = () => {
    return (
      <div className="flex w-full justify-center px-4 pb-8 pt-8 sm:px-6 lg:px-8">
        <div className="flex w-full max-w-md flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1EC]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5B35] text-base font-bold leading-none text-white">
              ?
            </span>
          </div>
          <h3 className="mb-2 text-lg font-semibold text-[#161C26]">
            No Results found
          </h3>
          <p className="mb-4 text-sm leading-5 text-[#475469]">
            {`Sorry, we couldn't find any products matching "${searchTerm}"`}
          </p>
          <button
            onClick={handleResetSearch}
            className="cursor-pointer rounded-full bg-[#FF5B35] px-8 py-2.5 text-sm font-semibold leading-5 text-white transition-colors hover:bg-[#F4512C]"
          >
            Clear Search
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <Suspense fallback={<SearchParamsLoader />}>
        <SearchParamsHandler onSearchFromUrl={handleSearchFromUrl} />
      </Suspense>

      <main className="flex min-h-screen flex-col overflow-x-clip">
        {/* Top banner - hide when search is active */}
        {!isSearchActive && (
          <div className="w-full md:mb-8">
            <TopBanner />
          </div>
        )}

        {/* Mobile search bar */}
        <div className="hidden">
          <div className="flex-1 max-w-xl mx-auto mt-6">
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search wholesale products..."
                  value={localSearchInput}
                  onChange={handleSearchChange}
                  onKeyPress={handleSearchKeyPress}
                  className="italic w-full py-2 px-4 rounded-[10px] text-[#3E206D] focus:outline-none bg-[#EFE4FF]"
                />
                {isSearchActive && searchTerm ? (
                  <button
                    type="button"
                    onClick={handleResetSearch}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#3E206D] transition-colors"
                  >
                    <X size={16} color="#3E206D" className="cursor-pointer" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#3E206D]"
                  >
                    <FontAwesomeIcon
                      icon={faMagnifyingGlass}
                      color="#3E206D"
                      className="cursor-pointer"
                    />
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Search indicator on mobile */}
        {isSearchActive && (
          <div className="w-full px-4 md:hidden mt-2">
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Searching wholesale for: "{searchTerm}"
              </p>
            </div>
          </div>
        )}

        {/* Conditional rendering based on search results */}
        {isSearchActive && !hasPackageResults && !hasCategoryResults ? (
          // Show no results animation when both have no data
          <NoSearchResults />
         ) : (
          <>
            {/* Category filter section - show only if has results or not searching */}
            {(!isSearchActive || hasCategoryResults) && (
              <div className="w-full px-4 sm:px-6 lg:px-8">
                <CategoryFilter />
              </div>
            )}
          </>
        )}

        {!isSearchActive && <AdditionalInformation />}
      </main>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <WholesaleHomeContent />
    </Suspense>
  );
}
