"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { CONTACT_EMAIL, socialLinks } from "@/app/components/layout/Footer";
import { translations, Language } from "@/app/data/translations";

interface ContactSectionProps {
  lang?: Language;
}

const ContactSection: React.FC<ContactSectionProps> = ({ lang = "en" }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website_url: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const t = translations[lang].contact;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = CONTACT_EMAIL;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (status === "error") setStatus("idle");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.subject.trim() ||
      !formData.message.trim()
    ) {
      setStatus("error");
      setErrorMessage(t.fillAllFields);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setStatus("error");
      setErrorMessage(t.invalidEmail);
      return;
    }

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          userAgent: navigator.userAgent,
        }),
      });

      if (res.ok) {
        setStatus("success");
        setFormData({
          name: "",
          email: "",
          subject: "",
          message: "",
          website_url: "",
        });
      } else {
        const data = await res.json();
        setStatus("error");
        setErrorMessage(data.error || t.sendError);
      }
    } catch {
      setStatus("error");
      setErrorMessage(t.connectionError);
    }
  };

  const inputClasses =
    "w-full px-4 py-3 rounded-xl bg-md-surface-container-lowest border border-md-outline-variant text-sm text-md-on-surface placeholder:text-md-on-surface-variant/70 focus:outline-none focus:border-md-primary focus:ring-2 focus:ring-md-primary/20 transition-colors";

  return (
    <section id="contact" className="py-10 sm:py-14 border-t border-md-outline-variant/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-md-on-surface">
            {t.sectionTitle}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-md-on-surface-variant">
            {t.sectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Contact Form Card */}
          <div className="lg:col-span-3 rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 p-5 sm:p-6">
            {status === "success" ? (
              <div className="py-10 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-md-tertiary-container text-md-on-tertiary-container mb-4">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-md-on-surface">
                  {t.successTitle}
                </h3>
                <p className="mt-1.5 text-sm text-md-on-surface-variant">
                  {t.successSubtitle}
                </p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mt-6 inline-flex items-center justify-center h-10 px-5 rounded-full bg-md-secondary-container text-md-on-secondary-container text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {t.sendNewMessage}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-base font-bold text-md-on-surface">
                  {t.formTitle}
                </h3>

                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    name="website_url"
                    value={formData.website_url}
                    onChange={handleChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-md-on-surface-variant mb-1.5"
                    >
                      {t.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className={inputClasses}
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-md-on-surface-variant mb-1.5"
                    >
                      {t.emailLabel}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={inputClasses}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium text-md-on-surface-variant mb-1.5"
                  >
                    {t.subjectLabel}
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className={inputClasses}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-md-on-surface-variant mb-1.5"
                  >
                    {t.messageLabel}
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows={4}
                    className={`${inputClasses} resize-none`}
                    required
                  />
                </div>

                {status === "error" && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-md-error-container text-md-on-error-container text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-md-primary text-md-on-primary text-sm font-medium hover:opacity-92 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  {status === "loading" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>{t.submittingButton}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{t.submitButton}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Direct Links Card */}
          <div className="lg:col-span-2 rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 p-5 sm:p-6 flex flex-col">
            <h3 className="text-base font-bold text-md-on-surface mb-3">
              {t.channelsTitle}
            </h3>

            <ul className="divide-y divide-md-outline-variant/60">
              {socialLinks.map((link) => {
                const isMailto = "isMailto" in link && link.isMailto;
                const subtitle =
                  link.id === "discord"
                    ? t.directMessage
                    : link.id === "signal"
                    ? t.encryptedMessaging
                    : link.handle;

                return (
                  <li key={link.id} className="py-3 first:pt-1 flex items-center justify-between gap-2">
                    <a
                      href={link.href}
                      target={isMailto ? undefined : "_blank"}
                      rel={isMailto ? undefined : "noopener noreferrer"}
                      className="min-w-0 flex-1 group"
                    >
                      <div className="flex items-center gap-1.5 text-sm font-medium text-md-on-surface group-hover:text-md-primary transition-colors">
                        {isMailto && <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        <span>{link.label}</span>
                        {!isMailto && (
                          <ArrowUpRight className="w-3.5 h-3.5 text-md-on-surface-variant" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-xs text-md-on-surface-variant truncate mt-0.5">
                        {subtitle}
                      </p>
                    </a>

                    {isMailto && (
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-md-outline-variant text-xs font-medium text-md-on-surface hover:bg-md-surface-container transition-colors cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-md-tertiary" aria-hidden="true" />
                            <span>{t.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.copyEmail}</span>
                          </>
                        )}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto pt-4 border-t border-md-outline-variant/60 flex items-center gap-2 text-xs text-md-on-surface-variant">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.timezoneNote}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
