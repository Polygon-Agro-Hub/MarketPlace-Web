import Image from "next/image";
import { useEffect, useState } from "react";
import Visa from "../../../public/images/Visa.png";
import MasterCard from "../../../public/images/Mastercard.png";
import Linkedin from "../../../public/icons/linkedin-Footer.png";
import Facebook from "../../../public/icons/Facebook-Footer.png";
import Instagram from "../../../public/icons/Instagram-Footer.png";
import Mail from "../../../public/icons/Mail-Footer.png";
import polygonLogo from "../../../public/images/POLYGON LOGO26.png";
import polygonHoldingsLogo from "../../../public/images/POLYGON HOLDINGSLOGO 26.png";
import playStoreQr from "../../../public/images/PolygonPlayStoreQR.png";
import Link from "next/link";
import { useAuth } from "@/components/hooks/useAuth";

export default function Footer() {
  const [isMobile, setIsMobile] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <footer className="bg-[#191D28] text-white">
      {isMobile ? (
        <MobileFooter showAccountSection={isAuthenticated} />
      ) : (
        <DesktopFooter showAccountSection={isAuthenticated} />
      )}
    </footer>
  );
}

function DesktopFooter({ showAccountSection }: { showAccountSection: boolean }) {
  return (
    <div className="mx-auto">
      <div className="flex flex-wrap justify-between items-start px-24 pt-20 pb-10">
        <div className="w-1/4">
          <div className="flex justify-left mb-4">
            <Image
              src={polygonLogo}
              alt="Polygon Logo"
              width={150}
              height={60}
              className="object-contain"
              priority
            />
          </div>
          <div className="mb-4">
            <div className="flex items-start mb-5">
              <div className="text-[#8492A3] mr-2 mt-1">
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                    clipRule="evenodd"
                  ></path>
                </svg>
              </div>
              <div>
                <p className="text-[#8492A3]">Registered Office :</p>
                <p className="text-sm text-[#8492A3]">
                  No. 46/42, Nawam Mawatha, Colombo 02.
                </p>
              </div>
            </div>
            <div className="flex items-center mb-2">
              <div className="text-[#8492A3] mr-2">
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"></path>
                </svg>
              </div>
              <p className="text-sm text-[#8492A3]">+94 71 2 795 795</p>
            </div>
          </div>
          <div className="flex space-x-4 mb-4">
            <a href="https://lk.linkedin.com/company/polygon-holdings" target="_blank" rel="noopener noreferrer" className="hover:opacity-75"><Image src={Linkedin} alt="LinkedIn" className="w-auto h-5 object-contain" /></a>
            <a href="https://www.facebook.com/share/1Nak9WPAJ9/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="hover:opacity-75"><Image src={Facebook} alt="Facebook" className="w-auto h-5 object-contain" /></a>
            <a href="https://www.instagram.com/polygon.lk?gwpx=MXZqY3VjNnFzeG94Nw==" target="_blank" rel="noopener noreferrer" className="hover:opacity-75"><Image src={Instagram} alt="Instagram" className="w-auto h-5 object-contain" /></a>
            <a href="mailto:info@polygon.lk" className="hover:opacity-75"><Image src={Mail} alt="Email" className="w-auto h-5 object-contain" /></a>
          </div>
        </div>

        <div className="w-1/4 pl-32">
          <h3 className="text-2xl text-[#FFFFFF] font-semibold mb-5">
            Quick Links
          </h3>
          <ul>
            <li className="mb-2">
              <Link href="/" className="text-[#DBDBDB] hover:text-blue-300">
                Sign In
              </Link>
            </li>
            <li className="mb-2">
              <Link href="/privacy-policy" className="text-[#DBDBDB] hover:text-blue-300">
                Create Account
              </Link>
            </li>
            <li className="mb-2">
              <Link href="/terms-conditions" className="text-[#DBDBDB] hover:text-blue-300">
                Browse Packages
              </Link>
            </li>
          </ul>
        </div>

        {showAccountSection && (
          <div className="w-1/4 pl-32">
            <h3 className="text-2xl text-[#FFFFFF] font-semibold mb-5">
              My Accounts
            </h3>
            <ul>
              <li className="mb-2">
                <Link href="/account" className="text-[#DBDBDB] hover:text-blue-300">
                  My Account
                </Link>
              </li>
              <li className="mb-2">
                <Link href="/cart" className="text-[#DBDBDB] hover:text-blue-300">
                  My Cart
                </Link>
              </li>
              <li className="mb-2">
                <Link href="/history/order" className="text-[#DBDBDB] hover:text-blue-300">
                  My Order History
                </Link>
              </li>
            </ul>
          </div>
        )}

        <div className="w-1/4 flex flex-col items-end">
          <Image src={polygonHoldingsLogo} alt="Polygon Holdings" width={108} height={42} className="h-10 w-[108px] rounded bg-white object-contain px-2" />
          <a href="https://polygon.lk" target="_blank" rel="noopener noreferrer" className="mt-1 text-[9px] text-[#62c8ee] underline">Visit corporate website ↗</a>
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#374052] bg-[#202633] p-2">
            <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded bg-white"><Image src={playStoreQr} alt="Polygon mobile app QR code" width={60} height={60} className="h-full w-full object-contain" /></div>
            <div className="leading-tight"><p className="text-xs font-semibold text-white">Polygon Mobile App</p><p className="mt-1 text-[10px] text-[#c4c8d0]">Scan QR to install on</p><a href="https://play.google.com/store" target="_blank" rel="noopener noreferrer" className="text-[10px] text-[#54c9f1]">Google Play Store ↗</a></div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#232732] mt-6 py-3 px-7 flex justify-between items-center">
        <div className="flex">
          <p className="text-sm text-[#DBDBDB]">
            © All rights reserved by Polygon Holdings (Pvt) Ltd
          </p>
          <div className="flex ml-5">
            <Image
              src={Visa}
              alt="Visa"
              className="w-auto h-6 object-cover mr-2"
            />
            <Image
              src={MasterCard}
              alt="MasterCard"
              className="w-auto h-6 object-cover"
            />
          </div>
        </div>
        <div className="flex space-x-6">
          <Link
            href="/terms-conditions"
            className="text-sm text-[#DBDBDB] hover:text-white underline"
          >
            Terms & Conditions
          </Link>
          <Link
            href="/privacy-policy"
            className="text-sm text-[#DBDBDB] hover:text-white underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}

function MobileFooter({ showAccountSection }: { showAccountSection: boolean }) {
  return (
    <div className="mx-auto px-6 pt-8 pb-4">
      {/* Logo — centered */}
      <div className="flex justify-center mb-6">
        <Image
          src={polygonLogo}
          alt="Polygon Logo"
          width={130}
          height={52}
          className="object-contain"
          priority
        />
      </div>

      {/* Address block — centered */}
      <div className="flex flex-col items-center mb-8 space-y-4">
        <div className="flex items-start w-full max-w-xs">
          <div className="text-[#8492A3] mr-2 mt-0.5 flex-shrink-0">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <p className="text-[#8492A3] text-sm">Registered Office :</p>
            <p className="text-xs text-[#8492A3]">
              No. 46/42, Nawam Mawatha, Colombo 02.
            </p>
          </div>
        </div>

        <div className="flex items-center w-full max-w-xs">
          <div className="text-[#8492A3] mr-2 flex-shrink-0">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
            </svg>
          </div>
          <p className="text-xs text-[#8492A3]">+94 71 2 795 795</p>
        </div>
      </div>

      {/* Quick links and authenticated account links */}
      <div className={`flex ${showAccountSection ? "justify-between" : ""} mb-8`}>
        <div>
          <h3 className="text-base font-semibold mb-4 text-[#FFFFFF]">
            Quick Links
          </h3>
          <ul className="space-y-3">
            <li>
              <Link
                href="/"
                className="text-sm text-[#DBDBDB] hover:text-blue-300"
              >
                Sign In
              </Link>
            </li>
            <li>
              <Link
                href="/privacy-policy"
                className="text-sm text-[#DBDBDB] hover:text-blue-300"
              >
                Create Account
              </Link>
            </li>
            <li>
              <Link
                href="/terms-conditions"
                className="text-sm text-[#DBDBDB] hover:text-blue-300"
              >
                Browse Packages
              </Link>
            </li>
          </ul>
        </div>

        {showAccountSection && (
          <div>
            <h3 className="text-base font-semibold mb-4 text-[#FFFFFF]">
              My Accounts
            </h3>
            <ul className="space-y-3">
              <li>
                <Link href="/account" className="text-sm text-[#DBDBDB] hover:text-blue-300">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-sm text-[#DBDBDB] hover:text-blue-300">
                  My Cart
                </Link>
              </li>
              <li>
                <Link href="/history/order" className="text-sm text-[#DBDBDB] hover:text-blue-300">
                  My Order History
                </Link>
              </li>
            </ul>
          </div>
        )}

      </div>

      {/* Social icons — centered */}
      <div className="flex justify-center space-x-6 mb-8">
        <a
          href="https://lk.linkedin.com/company/polygon-holdings"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-75"
        >
          <Image src={Linkedin} alt="LinkedIn" width={28} height={28} />
        </a>
        <a
          href="https://www.facebook.com/share/1Nak9WPAJ9/?mibextid=wwXIfr"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-75"
        >
          <Image src={Facebook} alt="Facebook" width={28} height={28} />
        </a>
        {/*
        <a href="#" className="hover:opacity-75">
          <Image src={Youtube} alt="Youtube" width={28} height={28} />
        </a>
        */}
        <a
          href="https://www.instagram.com/polygon.lk?gwpx=MXZqY3VjNnFzeG94Nw=="
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-75"
        >
          <Image src={Instagram} alt="Instagram" width={28} height={28} />
        </a>
        <a href="mailto:info@polygon.lk" className="hover:opacity-75">
          <Image src={Mail} alt="Mail" width={28} height={28} />
        </a>
      </div>

      {/* Bottom bar — copyright left, cards right */}
      <div className="border-t border-[#404451] pt-4 pb-2">
        <div className="flex justify-between items-center mb-3">
          <p className="text-xs text-[#DBDBDB]">
            © All rights reserved by
            <br />
            Polygon Holdings (Pvt) Ltd
          </p>
          <div className="flex items-center gap-1">
            <Image
              src={Visa}
              alt="Visa"
              width={42}
              height={26}
              className="object-contain"
            />
            <Image
              src={MasterCard}
              alt="MasterCard"
              width={42}
              height={26}
              className="object-contain"
            />
          </div>
        </div>

        <div className="flex justify-between">
          <Link
            href="/terms-conditions"
            className="text-xs text-[#DBDBDB] hover:text-white underline"
          >
            Terms & Conditions
          </Link>
          <Link
            href="/privacy-policy"
            className="text-xs text-[#DBDBDB] hover:text-white underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
