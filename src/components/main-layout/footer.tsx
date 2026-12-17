import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Linkedin from "../../../public/icons/linkedin-Footer.png";
import Facebook from "../../../public/icons/Facebook-Footer.png";
import Instagram from "../../../public/icons/Instagram-Footer.png";
import Mail from "../../../public/icons/Mail-Footer.png";
import polygonLogo from "../../../public/images/POLYGON LOGO26.png";
import polygonHoldingsLogo from "../../../public/images/POLYGON HOLDINGSLOGO 26.png";
import playStoreQr from "../../../public/images/PolygonPlayStoreQR.png";
import Link from "next/link";
import { useAuth } from "@/components/hooks/useAuth";
import MainLoginComponent from "@/components/main-login-component/MainLoginComponent";

export default function Footer() {
  const [isMobile, setIsMobile] = useState(false);
  const { isAuthenticated } = useAuth();

  // ─── Footer-owned login modal (Header untouched) ───
  const [isMainLoginOpen, setIsMainLoginOpen] = useState(false);
  const [mainLoginDefaultTab, setMainLoginDefaultTab] = useState<
    "login" | "signup"
  >("login");

  const openMainLogin = (tab: "login" | "signup") => {
    setMainLoginDefaultTab(tab);
    setIsMainLoginOpen(true);
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Prevent body scroll while modal is open (same behavior as Header)
  useEffect(() => {
    if (isMainLoginOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMainLoginOpen]);

  return (
    <footer className="bg-[#191D28] text-white">
      {isMobile ? (
        <MobileFooter
          showAccountSection={isAuthenticated}
          onSignIn={() => openMainLogin("login")}
          onCreateAccount={() => openMainLogin("signup")}
        />
      ) : (
        <DesktopFooter
          showAccountSection={isAuthenticated}
          onSignIn={() => openMainLogin("login")}
          onCreateAccount={() => openMainLogin("signup")}
        />
      )}

      {/* Footer-owned login modal instance */}
      <MainLoginComponent
        isOpen={isMainLoginOpen}
        onClose={() => setIsMainLoginOpen(false)}
        defaultTab={mainLoginDefaultTab}
      />
    </footer>
  );
}


/* ─────────────────────────────── Desktop ─────────────────────────────── */

function DesktopFooter({
  showAccountSection,
  onSignIn,
  onCreateAccount,
}: {
  showAccountSection: boolean;
  onSignIn: () => void;
  onCreateAccount: () => void;
}) {
  const router = useRouter();

  return (
    <div className="mx-auto">
      <div className="flex justify-between items-start px-12 pt-6 pb-6">
        {/* Left: logo, contact, socials */}
        <div>
          <div className="inline-flex items-center rounded bg-white p-2">
            <Image
              src={polygonLogo}
              alt="Polygon Logo"
              width={140}
              height={56}
              className="h-14 w-auto object-contain"
              priority
            />
          </div>

          <div className="mt-6 space-y-2 text-sm text-[#DBDBDB]">
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-[#DBDBDB]"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                  clipRule="evenodd"
                />
              </svg>
              <p>Registered Office : No. 46/42, Nawam Mawatha, Colombo 02.</p>
            </div>
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-[#DBDBDB]"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
              <a href="tel:+94712795795" className="underline hover:text-white">
                +94 71 2 795 795
              </a>
            </div>
          </div>

          <div className="mt-10 flex items-center gap-5">
            <a
              href="https://lk.linkedin.com/company/polygon-holdings"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-75"
            >
              <Image
                src={Linkedin}
                alt="LinkedIn"
                className="w-auto h-4 object-contain"
              />
            </a>
            <a
              href="https://www.facebook.com/share/1Nak9WPAJ9/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-75"
            >
              <Image
                src={Facebook}
                alt="Facebook"
                className="w-auto h-4 object-contain"
              />
            </a>
            <a
              href="https://www.instagram.com/polygon.lk?gwpx=MXZqY3VjNnFzeG94Nw=="
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-75"
            >
              <Image
                src={Instagram}
                alt="Instagram"
                className="w-auto h-4 object-contain"
              />
            </a>
            <a href="mailto:info@polygon.lk" className="hover:opacity-75">
              <Image
                src={Mail}
                alt="Email"
                className="w-auto h-4 object-contain"
              />
            </a>
          </div>
        </div>

        {/* Middle: Quick Links (+ My Accounts when authenticated) */}
        <div className="flex gap-16">
          {!showAccountSection && (
            <div>
              <h3 className="text-base text-white font-semibold mb-2">
                Quick Links
              </h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-[#A9AFBA] hover:text-blue-300"
                  >
                    Sign In
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onCreateAccount}
                    className="text-[#A9AFBA] hover:text-blue-300"
                  >
                    Create Account
                  </button>
                </li>
              </ul>
            </div>
          )}

          {showAccountSection && (
            <div>
              <h3 className="text-base text-white font-semibold mb-2">
                Quick Links
              </h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <Link
                    href="/account"
                    className="text-[#A9AFBA] hover:text-blue-300"
                  >
                    My Account
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cart"
                    className="text-[#A9AFBA] hover:text-blue-300"
                  >
                    My Cart
                  </Link>
                </li>
                <li>
                  <Link
                    href="/history/order"
                    className="text-[#A9AFBA] hover:text-blue-300"
                  >
                    My Order History
                  </Link>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Right: holdings logo + app QR card */}
        <div className="flex flex-col items-end">
          <Image
            src={polygonHoldingsLogo}
            alt="Polygon Holdings"
            width={140}
            height={56}
            className="h-14 w-[140px] rounded bg-white object-contain p-2"
          />
          <a
            href="https://www.polygonholdings.lk"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 text-[10px] text-[#54c9f1] underline"
          >
            Visit corporate website ↗
          </a>
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#374052] bg-[#202633] p-2.5">
            <div className="flex h-[100px] w-[100px] shrink-0 items-center justify-center overflow-hidden rounded bg-white">
              <Image
                src={playStoreQr}
                alt="Polygon mobile app QR code"
                width={100}
                height={100}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-white">
                Polygon Mobile App
              </p>
              <p className="mt-1 text-[10px] text-[#c4c8d0]">
                Scan QR to install on
              </p>
              <a
                href="https://play.google.com/store"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-[#54c9f1]"
              >
                Google Play Store ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-[#232732] py-4 px-8 flex justify-between items-center">
        <p className="text-xs text-[#DBDBDB]">
          © All rights reserved by Polygon Holdings
        </p>
        <div className="flex space-x-6">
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

/* ─────────────────────────────── Mobile ─────────────────────────────── */

function MobileFooter({
  showAccountSection,
  onSignIn,
  onCreateAccount,
}: {
  showAccountSection: boolean;
  onSignIn: () => void;
  onCreateAccount: () => void;
}) {
  const router = useRouter();

  return (
    <div className="mx-auto px-6 pt-8 pb-6">
      {/* Logo — centered on white card */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex items-center justify-center rounded bg-white p-3">
          <Image
            src={polygonLogo}
            alt="Polygon Logo"
            width={150}
            height={60}
            className="h-[60px] w-auto object-contain"
            priority
          />
        </div>
      </div>

      {/* Address + phone */}
      <div className="space-y-3 mb-6">
        <div className="flex items-start gap-2 text-[#A9AFBA]">
          <svg
            className="w-5 h-5 mt-0.5 shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-sm">
            Registered Office : No. 46/42, Nawam Mawatha, Colombo 02.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[#A9AFBA]">
          <svg
            className="w-5 h-5 shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
          </svg>
          <a href="tel:+94712795795" className="text-sm underline">
            +94 71 2 795 795
          </a>
        </div>
      </div>

      {/* Social icons — centered */}
      <div className="flex justify-center items-center gap-6 mb-8">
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

      {/* Divider */}
      <div className="border-t border-[#2C3140] mb-5" />

      {/* Quick Links — centered */}
      {!showAccountSection && (
        <div className="text-center">
          <h3 className="text-base font-semibold text-white mb-4">
            Quick Links
          </h3>
          <ul className="space-y-4">
            <li>
              <button
                type="button"
                onClick={onSignIn}
                className="text-base text-[#A9AFBA] hover:text-blue-300"
              >
                Sign In
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onCreateAccount}
                className="text-base text-[#A9AFBA] hover:text-blue-300"
              >
                Create Account
              </button>
            </li>
          </ul>
        </div>
      )}

      {/* My Accounts — only when authenticated */}
      {showAccountSection && (
        <div className="text-center mt-8">
          <h3 className="text-base font-semibold text-white mb-4">
            Quick Links
          </h3>
          <ul className="space-y-4">
            <li>
              <Link
                href="/account"
                className="text-base text-[#A9AFBA] hover:text-blue-300"
              >
                My Account
              </Link>
            </li>
            <li>
              <Link
                href="/cart"
                className="text-base text-[#A9AFBA] hover:text-blue-300"
              >
                My Cart
              </Link>
            </li>
            <li>
              <Link
                href="/history/order"
                className="text-base text-[#A9AFBA] hover:text-blue-300"
              >
                My Order History
              </Link>
            </li>
          </ul>
        </div>
      )}

      {/* Holdings logo + corporate link */}
      <div className="flex flex-col items-center mt-10">
        <Image
          src={polygonHoldingsLogo}
          alt="Polygon Holdings"
          width={230}
          height={85}
          className="h-[85px] w-[230px] rounded bg-white object-contain p-3"
        />
        <a
          href="https://polygon.lk"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 text-sm text-[#54c9f1] underline"
        >
          Visit corporate website ↗
        </a>
      </div>

      {/* App QR card */}
      <div className="mt-6 flex items-center gap-5 rounded-xl border border-[#374052] bg-[#202633] p-4">
        <div className="flex h-[105px] w-[105px] shrink-0 items-center justify-center overflow-hidden rounded bg-white p-1">
          <Image
            src={playStoreQr}
            alt="Polygon mobile app QR code"
            width={105}
            height={105}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="leading-snug">
          <p className="text-base font-semibold text-white">
            Polygon Mobile App
          </p>
          <p className="mt-1 text-sm text-[#A9AFBA]">Scan QR to install on</p>
          <a
            href="https://play.google.com/store/apps/details?id=com.polygonagro.Polygon&pcampaignid=web_share"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[#54c9f1]"
          >
            Google Play Store ↗
          </a>
        </div>
      </div>

      {/* Bottom: copyright + legal links, centered */}
      <div className="mt-6 text-center">
        <p className="text-sm text-[#A9AFBA]">
          © All rights reserved by Polygon Holdings
        </p>
        <div className="mt-3 flex justify-center gap-6">
          <Link
            href="/terms-conditions"
            className="text-sm text-[#A9AFBA] hover:text-white underline"
          >
            Terms & Conditions
          </Link>
          <Link
            href="/privacy-policy"
            className="text-sm text-[#A9AFBA] hover:text-white underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}