"use client";

import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

const LABELS = ["", "Poor", "Okay", "Good", "Very good", "Excellent"];

/** Star picker + short review. Logged-in customers only. */
export function ReviewForm({ productId, productSlug }: { productId: number; productSlug: string }) {
  const { user, isLoading } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (isLoading) return <div className="h-40 animate-pulse rounded-2xl bg-cream-deep" />;

  if (!user) {
    return (
      <div className="rounded-2xl border border-border-soft bg-cream p-5 text-center">
        <p className="font-heading text-lg text-earth">Bought this? Tell others what you think.</p>
        <Link
          href={`/login?next=/product/${productSlug}%23reviews`}
          className="mt-3 inline-flex min-h-[44px] items-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream hover:bg-forest-hover"
        >
          Log in to rate
        </Link>
      </div>
    );
  }

  if (result?.ok) {
    return (
      <div className="rounded-2xl border border-forest/25 bg-forest-soft p-5 text-center text-forest" role="status">
        <p className="font-heading text-lg">{result.message}</p>
      </div>
    );
  }

  const shown = hover || rating;
  return (
    <form
      className="rounded-2xl border border-border-soft bg-cream p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) {
          setResult({ ok: false, message: "Please choose a star rating." });
          return;
        }
        setSending(true);
        setResult(null);
        try {
          const res = await fetch("/api/reviews", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId, rating, text }),
          });
          const data = (await res.json()) as { ok: boolean; message?: string };
          setResult({ ok: data.ok, message: data.message ?? (data.ok ? "Thank you!" : "Could not save your review.") });
        } catch {
          setResult({ ok: false, message: "Could not save your review. Please try again." });
        } finally {
          setSending(false);
        }
      }}
    >
      <p className="font-heading text-lg text-earth">Rate this product</p>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-1"
            >
              <Star className={`h-8 w-8 transition-colors ${n <= shown ? "fill-turmeric text-turmeric" : "text-turmeric/40"}`} />
            </button>
          ))}
        </div>
        <span className="text-sm font-semibold text-earth-muted">{LABELS[shown]}</span>
      </div>
      <label htmlFor="review-text" className="mt-3 block text-sm font-semibold text-earth">
        Your review
      </label>
      <textarea
        id="review-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={1000}
        required
        minLength={5}
        placeholder="Taste, freshness, packing... what did you like?"
        className="mt-1.5 w-full rounded-xl border border-border-soft bg-surface px-4 py-3 text-sm text-earth focus:border-forest focus:ring-4 focus:ring-forest/15 focus:outline-none"
      />
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm font-semibold text-[#a8321f]">
          {result.message}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="mt-3 inline-flex min-h-[46px] items-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover disabled:opacity-60"
      >
        {sending ? "Sending..." : "Submit review"}
      </button>
      <p className="mt-2 text-xs text-earth-muted">Reviews from verified buyers appear right away.</p>
    </form>
  );
}
