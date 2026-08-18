"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [
    { href: "#home", label: "Home" },
    { href: "https://g.page/r/Cfpgv4dLn3_pECE/review", label: "Review Us", external: true },
    { href: "#contact", label: "Contact Us" },
  ];

  const OWNLY_LINK = "https://ownly.food/app/brand/BR440672";
  const WHATSAPP_PARTY_LINK = "https://wa.me/919426444772?text=Hi%20Authentic%20Parathas%2C%20I%20would%20like%20to%20inquire%20about%20a%20party%20order.";
  const MAPS_DIRECT_LINK = "https://maps.app.goo.gl/KN4N3TgaFeeiBmLn8?g_st=aw";

  return (
    <div className="landing-page" id="home">
      {/* ========== NAVBAR ========== */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200/80 text-gray-900 shadow-sm">
        <nav className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo / Brand Name */}
          <Link href="/" className="flex items-center gap-3 group">
            <img
              src="/landing-page-images/authentic_parathas_logo.jpeg"
              alt="Authentic Parathas Logo"
              className="h-10 w-10 rounded-full object-cover border border-orange-300 group-hover:scale-105 transition-transform"
            />
            <span className="font-serif text-lg font-bold text-gray-900 tracking-wide">
              Authentic <span className="text-[var(--color-primary)]">Parathas</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? "_blank" : "_self"}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="text-sm font-medium text-gray-700 hover:text-[var(--color-primary)] transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[var(--color-primary)] after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
              >
                {link.label} {link.external ? "↗" : ""}
              </a>
            ))}
          </div>

          {/* Header Action Button */}
          <div className="hidden sm:flex items-center gap-3">
            <a
              href={OWNLY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-600 to-amber-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all active:scale-95"
            >
              Order Now 🍽️
            </a>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-gray-700 hover:text-[var(--color-primary)] focus:outline-none"
            aria-label="Toggle menu"
          >
            <span className="text-2xl">{mobileMenuOpen ? "✕" : "☰"}</span>
          </button>
        </nav>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-lg border-b border-gray-200 px-4 py-4 space-y-3 shadow-lg">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? "_blank" : "_self"}
                rel={link.external ? "noopener noreferrer" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className="block text-base font-medium text-gray-800 hover:text-[var(--color-primary)] py-1"
              >
                {link.label} {link.external ? "↗" : ""}
              </a>
            ))}
            <div className="pt-2 border-t border-gray-100">
              <a
                href={OWNLY_LINK}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-2.5 rounded-lg bg-[var(--color-primary)] text-white text-sm font-bold shadow-md"
              >
                Order Now 🍽️
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ========== HERO SECTION ========== */}
      <section className="hero-section">
        {/* Background Image */}
        <div className="hero-bg">
          <img
            src="/landing-page-images/hero section background image.png"
            alt="Authentic Parathas Catering background"
          />
          <div className="hero-overlay" />
        </div>

        {/* Hero Content */}
        <div className={`hero-content ${mounted ? "hero-animate" : ""}`}>
          {/* Logo */}
          <div className={`hero-logo-wrapper ${mounted ? "logo-animate" : ""}`}>
            <img
              src="/landing-page-images/authentic_parathas_logo.jpeg"
              alt="Authentic Parathas Logo"
              className="hero-logo"
            />
          </div>

          {/* Heading */}
          <h1 className={`hero-heading ${mounted ? "heading-animate" : ""}`}>
            Fresh Homemade
            <br />
            <span className="hero-heading-accent">North-Indian Vegetarian</span>
            <br />
            Catering
          </h1>

          {/* Description */}
          <p className={`hero-description ${mounted ? "desc-animate" : ""}`}>
            Authentic homemade vegetarian catering for your special events and everyday cravings.
            Made fresh with love, using traditional recipes with the authentic taste of mom&apos;s home-made food.
          </p>

          {/* USP Badges */}
          <div className={`hero-badges ${mounted ? "badges-animate" : ""}`}>
            {[
              { icon: "🌿", label: "100%", sublabel: "Vegetarian" },
              { icon: "❤️", label: "Homemade", sublabel: "with Love" },
              { icon: "🎉", label: "Party Orders", sublabel: "Welcome" },
              { icon: "📍", label: "Bangalore", sublabel: "Based" },
            ].map((badge) => (
              <div key={badge.label} className="hero-badge">
                <span className="badge-icon">{badge.icon}</span>
                <div className="badge-text">
                  <span className="badge-label">{badge.label}</span>
                  <span className="badge-sublabel">{badge.sublabel}</span>
                </div>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className={`hero-cta flex flex-wrap justify-center gap-4 ${mounted ? "cta-animate" : ""}`}>
            <a
              href={OWNLY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="cta-button"
            >
              <span>🍽️</span>
              <span>Order Now on Ownly</span>
              <span className="cta-arrow">→</span>
            </a>
            <a
              href={WHATSAPP_PARTY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm shadow-lg flex items-center gap-2 transition-transform active:scale-95"
            >
              <span>💬</span>
              <span>Inquire for Party Orders</span>
            </a>
          </div>
        </div>
      </section>

      {/* ========== PARTY ORDERS & CATERING BANNER ========== */}
      <section className="py-12 bg-gradient-to-r from-orange-900 to-amber-900 text-white px-4">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <span className="inline-block px-3 py-1 bg-amber-500/20 text-amber-300 rounded-full text-xs font-semibold uppercase tracking-wider mb-2 border border-amber-500/30">
              Special Catering
            </span>
            <h2 className="text-2xl md:text-3xl font-serif font-bold text-white mb-1">
              Hosting a Party or Event? 🎉
            </h2>
            <p className="text-sm text-gray-200 max-w-xl">
              We take custom party orders for gatherings, family functions, and corporate events! Message us directly on WhatsApp to plan your menu.
            </p>
          </div>
          <a
            href={WHATSAPP_PARTY_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 px-6 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold text-sm shadow-xl transition-all hover:scale-105"
          >
            Message Us for Party Orders →
          </a>
        </div>
      </section>

      {/* ========== CONNECT WITH US (SOCIALS) ========== */}
      <section className="socials-section">
        <div className="socials-container">
          <div className="section-header">
            <span className="section-tag">Connect With Us</span>
            <h2 className="section-title">
              Find Us <span className="title-accent">Everywhere</span>
            </h2>
            <p className="section-subtitle">
              Follow us on social media, join our WhatsApp community, or leave us a review!
            </p>
          </div>

          {/* Social Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* WhatsApp */}
            <a
              href="https://chat.whatsapp.com/Gl7532EJ3LJ57ruTFWcDqw"
              target="_blank"
              rel="noopener noreferrer"
              className="social-card social-whatsapp"
            >
              <div className="social-icon-wrapper">
                <img
                  src="/landing-page-images/whatsapp_logo.webp"
                  alt="WhatsApp Group"
                  className="social-icon"
                />
              </div>
              <h3 className="social-name">WhatsApp</h3>
              <p className="social-desc">
                Join our group for daily menu updates & community offers
              </p>
              <span className="social-link-text">Join Group →</span>
            </a>

            {/* Instagram */}
            <a
              href="https://www.instagram.com/authenticparathas"
              target="_blank"
              rel="noopener noreferrer"
              className="social-card social-instagram"
            >
              <div className="social-icon-wrapper">
                <img
                  src="/landing-page-images/instagram_logo.webp"
                  alt="Instagram Profile"
                  className="social-icon"
                />
              </div>
              <h3 className="social-name">Instagram</h3>
              <p className="social-desc">
                Follow us for mouthwatering food photos & behind the scenes
              </p>
              <span className="social-link-text">Follow Us →</span>
            </a>

            {/* Ownly */}
            <a
              href={OWNLY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="social-card social-ownly"
            >
              <div className="social-icon-wrapper">
                <img
                  src="/landing-page-images/ownly logo.jpg"
                  alt="Ownly Food Delivery"
                  className="social-icon"
                />
              </div>
              <h3 className="social-name">Ownly</h3>
              <p className="social-desc">
                Order directly through our food delivery partner
              </p>
              <span className="social-link-text">Order on Ownly →</span>
            </a>

            {/* Google Reviews */}
            <a
              href="https://g.page/r/Cfpgv4dLn3_pECE/review"
              target="_blank"
              rel="noopener noreferrer"
              className="social-card hover:border-amber-500"
            >
              <div className="social-icon-wrapper flex items-center justify-center bg-amber-50 text-2xl">
                ⭐
              </div>
              <h3 className="social-name">Review Us</h3>
              <p className="social-desc">
                Loved our food? Share your experience with us on Google!
              </p>
              <span className="social-link-text text-amber-600">Leave a Review →</span>
            </a>
          </div>
        </div>
      </section>

      {/* ========== GOOGLE REVIEWS SHOWCASE SECTION ========== */}
      <GoogleReviewsSection />

      {/* ========== CONTACT + MAP SECTION ========== */}

      <section className="contact-section" id="contact">
        <div className="contact-container">
          <div className="contact-grid">
            {/* Contact Info */}
            <div className="contact-info">
              <h2 className="contact-title">Visit Us & Order</h2>
              <div className="contact-details">
                <div className="contact-item">
                  <span className="contact-icon">📍</span>
                  <div>
                    <p className="contact-label">Address</p>
                    <p className="contact-value">
                      Authentic Parathas, 4th B Main Road, Janatha Colony,
                      <br />
                      Chikkabellandur, Bangalore, Karnataka
                    </p>
                    <a
                      href={MAPS_DIRECT_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] mt-1 hover:underline"
                    >
                      <span>Open in Google Maps</span>
                      <span>↗</span>
                    </a>
                  </div>
                </div>
                <div className="contact-item">
                  <span className="contact-icon">📞</span>
                  <div>
                    <p className="contact-label">Phone Enquiries</p>
                    <p className="contact-value">
                      <a href="tel:+917016889884">+91 70168 89884</a>
                      <br />
                      <a href="tel:+919426444772">+91 94264 44772</a>
                      <br />
                      <a href="tel:+919913545455">+91 99135 45455</a>
                    </p>
                  </div>
                </div>
                <div className="contact-item">
                  <span className="contact-icon">🎉</span>
                  <div>
                    <p className="contact-label">Party Orders WhatsApp</p>
                    <p className="contact-value">
                      <a
                        href={WHATSAPP_PARTY_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-600 font-semibold hover:underline"
                      >
                        Message +91 94264 44772 on WhatsApp
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Maps Embed Pinpoint */}
            <div className="contact-map flex flex-col">
              <iframe
                src="https://maps.google.com/maps?q=Authentic%20Parathas%2C%204th%20B%20Main%20Road%2C%20Janatha%20Colony%2C%20Chikkabellandur%2C%20Bangalore%2C%20Karnataka&t=&z=16&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, borderRadius: "1rem 1rem 0 0", minHeight: "280px", flexGrow: 1 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Authentic Parathas Location"
              />
              <a
                href={MAPS_DIRECT_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gray-900 text-white hover:bg-black text-center py-2.5 px-4 text-xs font-bold transition-colors flex items-center justify-center gap-2"
              >
                <span>📍 View Pinpoint Location in Google Maps</span>
                <span>↗</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div className="footer-brand">
            <img
              src="/landing-page-images/authentic_parathas_logo.jpeg"
              alt="Authentic Parathas"
              className="footer-logo"
            />
            <span className="footer-name">Authentic Parathas</span>
          </div>
          <p className="footer-tagline">
            Fresh Homemade Indian Vegetarian Catering, Made with ❤️
          </p>
          <div className="footer-phones">
            <a href="tel:+917016889884">📞 +91 70168 89884</a>
            <span className="footer-divider">|</span>
            <a href="tel:+919426444772">📞 +91 94264 44772</a>
            <span className="footer-divider">|</span>
            <a href="tel:+919913545455">📞 +91 99135 45455</a>
          </div>
          <p className="footer-copy">
            © {new Date().getFullYear()} Authentic Parathas. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
