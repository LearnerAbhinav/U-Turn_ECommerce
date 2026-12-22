"use client";

import { useState } from "react";
import { MailCheck } from "lucide-react";
import { siteConfig } from "@/config/site";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail("");
  };

  return (
    <div className="rounded-3xl border border-border-soft bg-surface p-6 shadow-xs sm:p-8 lg:p-10">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-forest">
            {siteConfig.copy.newsletterEyebrow}
          </p>
          <h2 className="mt-1.5 font-heading text-2xl font-semibold text-earth sm:text-3xl">
            {siteConfig.copy.newsletterTitle}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-earth-muted">
            {siteConfig.copy.newsletterSubtitle}
          </p>
        </div>

        <div className="lg:col-span-5">
          {submitted ? (
            <div
              className="flex items-start gap-3 rounded-2xl border border-forest/20 bg-forest-soft p-4 text-sm text-forest"
              role="status"
            >
              <MailCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                Placeholder waitlist captured locally. TODO: Connect this form
                to your live newsletter service.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[46px] flex-1 rounded-xl border border-border-soft bg-cream px-4 text-sm text-earth placeholder:text-earth-muted/70 focus:border-forest focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
              >
                {siteConfig.copy.newsletterCta}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
