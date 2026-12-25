import Image from "next/image";
import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";
import styles from "./Footer.module.css";
import CurrentYear from "./CurrentYear";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerMain}>
        <div className={styles.footerBrand}>
          <Link href="/" aria-label="EcommExe homepage">
            <Image
              src="/images/branding/ecommexe-logo-dark.png"
              alt="EcommExe"
              width={190}
              height={48}
            />
          </Link>

          <p>
            Modern shopping. Made simple. Discover quality products
            across multiple categories, all in one place.
          </p>

          <div className={styles.footerSocials}>
            <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.4-.1-2.6-.1-2.6 0-4.4 1.6-4.4 4.5v2.1H7v3.2h2.8V21h3.7z" />
              </svg>
            </a>

            <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>

        <div className={styles.footerColumn}>
          <h3>Explore</h3>
          <Link href="/">Home</Link>
          <Link href="/products">All Products</Link>
          <Link href="/category/electronics">Electronics</Link>
          <Link href="/category/fashion">Fashion</Link>
          <Link href="/category/home-and-living">Home & Living</Link>
        </div>

        <div className={styles.footerColumn}>
          <h3>Customer Service</h3>
          <Link href="/help">Help Centre</Link>
          <Link href="/shipping">Shipping Information</Link>
          <Link href="/returns">Returns & Refunds</Link>
          <Link href="/faqs">FAQs</Link>
          <Link href="/contact">Contact Us</Link>
        </div>

        <div className={styles.footerColumn}>
          <h3>Get in Touch</h3>
          <p><Mail size={16} /><span>Email: Contact details coming soon</span></p>
          <p><Phone size={16} /><span>Phone: Contact details coming soon</span></p>
          <p><MapPin size={16} /><span>Nigeria</span></p>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <p>© <CurrentYear /> EcommExe. All rights reserved.</p>
        <div>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms & Conditions</Link>
        </div>
      </div>
    </footer>
  );
}
