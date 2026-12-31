"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Star, ThumbsDown, ThumbsUp, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, ApiError } from "@/lib/client-api";
import type { Page, Review, ReviewEligibility, ReviewStats } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function reviewDateLabel(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return "";
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : "";
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="pdp-stars" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} fill={i < Math.round(value) ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

export function ProductReviews({
  productId,
  productName,
  initial,
  stats,
}: {
  productId: string;
  productName: string;
  initial: Page<Review> | null;
  stats: ReviewStats | null;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const [sort, setSort] = useState("recent");
  const [rating, setRating] = useState(0);
  const [verified, setVerified] = useState(false);
  const [withPhotos, setWithPhotos] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeRating, setComposeRating] = useState(0);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [voteId, setVoteId] = useState("");
  const filtersAreDefault = sort === "recent" && !rating && !verified && !withPhotos;
  const query = useInfiniteQuery({
    queryKey: ["reviews", productId, sort, rating, verified, withPhotos],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam), limit: "5", sort });
      if (rating) params.set("rating", String(rating));
      if (verified) params.set("verifiedOnly", "true");
      if (withPhotos) params.set("withPhotos", "true");
      return apiRequest<Page<Review>>(`reviews/product/${productId}?${params}`);
    },
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
    initialData: filtersAreDefault && initial ? { pages: [initial], pageParams: [1] } : undefined,
    retry: 1,
  });
  const reviews = query.data?.pages.flatMap((page) => page.items) || [];
  const total = query.data?.pages[0]?.meta.total ?? initial?.meta.total ?? stats?.totalReviews ?? 0;
  const average = stats?.averageRating ?? 0;
  const breakdown = [
    { star: 5, count: stats?.fiveStars || 0 },
    { star: 4, count: stats?.fourStars || 0 },
    { star: 3, count: stats?.threeStars || 0 },
    { star: 2, count: stats?.twoStars || 0 },
    { star: 1, count: stats?.oneStar || 0 },
  ];
  const create = useMutation({
    mutationFn: async () => {
      const imageKeys: string[] = [];
      for (const file of photos) {
        const signed = await apiRequest<{ uploadUrl: string; key: string; maxBytes: number }>(
          "uploads/reviews/sign",
          { method: "POST", body: JSON.stringify({ contentType: file.type }) },
        );
        if (file.size > signed.maxBytes) throw new Error("A photo is too large to upload.");
        const upload = await fetch(signed.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!upload.ok) throw new Error("A photo could not be uploaded. Please try again.");
        imageKeys.push(signed.key);
      }
      return apiRequest<Review>("reviews", {
        method: "POST",
        body: JSON.stringify({
          productId,
          rating: composeRating,
          comment: comment.trim(),
          imageKeys,
        }),
      });
    },
    onSuccess: (review) => {
      setComposeOpen(false);
      setComment("");
      setPhotos([]);
      setPhotoError("");
      setComposeRating(0);
      setFeedback(
        review.status === "published"
          ? "Thank you. Your review is now live."
          : "Thank you. Your review was sent for approval.",
      );
      client.invalidateQueries({ queryKey: ["reviews", productId] });
      if (review.status === "published") router.refresh();
    },
  });
  async function openCompose() {
    setFeedback("");
    try {
      const eligibility = await apiRequest<ReviewEligibility>(
        `reviews/product/${productId}/eligibility`,
      );
      if (eligibility.canReview) setComposeOpen(true);
      else if (eligibility.reason === "unauthenticated") setFeedback("Sign in to write a review.");
      else if (eligibility.reason === "awaiting-moderation")
        setFeedback("Your review is waiting for approval.");
      else setFeedback("You have already reviewed this product.");
    } catch {
      setFeedback("Reviews are unavailable right now. Please try again.");
    }
  }
  async function vote(reviewId: string, direction: "like" | "dislike") {
    setVoteId(reviewId);
    setFeedback("");
    try {
      await apiRequest<Review>(`reviews/${reviewId}/${direction}`, { method: "POST" });
      await client.invalidateQueries({ queryKey: ["reviews", productId] });
    } catch (error) {
      setFeedback(
        error instanceof ApiError && error.status === 401
          ? "Sign in to vote on reviews."
          : "Your vote could not be saved. Please try again.",
      );
    } finally {
      setVoteId("");
    }
  }
  return (
    <section id="reviews" className="pdp-reviews" aria-labelledby="pdp-reviews-heading">
      <div className="pdp-review-heading">
        <div>
          <span className="eyebrow">THE BEAUTY COMMUNITY</span>
          <h2 id="pdp-reviews-heading">
            Reviews for this item <span>{stats?.totalReviews ?? 0}</span>
          </h2>
        </div>
        <button type="button" className="button button-outline" onClick={openCompose}>
          Write a review
        </button>
      </div>
      {feedback && (
        <p role="status" className="pdp-review-feedback">
          {feedback}{" "}
          {feedback.startsWith("Sign in") && <Link href="/account?tab=sign-in">Sign in</Link>}
        </p>
      )}
      {(stats?.totalReviews || 0) > 0 ? (
        <>
          <div className="pdp-rating-summary">
            <div className="pdp-rating-overall">
              <strong>{average.toFixed(1)}</strong>
              <div>
                <Stars value={average} />
                <span>
                  Based on {stats?.totalReviews} {stats?.totalReviews === 1 ? "review" : "reviews"}
                </span>
              </div>
            </div>
            <div className="pdp-rating-bars">
              {breakdown.map(({ star, count }) => (
                <button
                  key={star}
                  type="button"
                  className={rating === star ? "selected" : ""}
                  onClick={() => setRating(rating === star ? 0 : star)}
                  aria-pressed={rating === star}
                >
                  <span>
                    {star} <Star size={12} fill="currentColor" />
                  </span>
                  <span className="pdp-rating-track">
                    <span
                      style={{
                        width: `${stats?.totalReviews ? (count / stats.totalReviews) * 100 : 0}%`,
                      }}
                    />
                  </span>
                  <small>{count}</small>
                </button>
              ))}
            </div>
            <div className="pdp-rating-highlights">
              <span>
                <strong>{stats?.verifiedCount}</strong> verified buyers
              </span>
              <span>
                <strong>{stats?.withPhotos}</strong> with photos
              </span>
              <span>
                <strong>{stats?.recommendPercent}%</strong> rated 4★ or higher
              </span>
            </div>
          </div>
          <div className="pdp-review-controls">
            <div className="pdp-review-filter-buttons">
              <button
                type="button"
                className={!verified && !withPhotos && !rating ? "selected" : ""}
                onClick={() => {
                  setVerified(false);
                  setWithPhotos(false);
                  setRating(0);
                }}
              >
                All reviews
              </button>
              {(stats?.verifiedCount || 0) > 0 && (
                <button
                  type="button"
                  className={verified ? "selected" : ""}
                  onClick={() => setVerified(!verified)}
                >
                  Verified buyers
                </button>
              )}
              {(stats?.withPhotos || 0) > 0 && (
                <button
                  type="button"
                  className={withPhotos ? "selected" : ""}
                  onClick={() => setWithPhotos(!withPhotos)}
                >
                  With photos
                </button>
              )}
              {rating > 0 && (
                <button type="button" className="selected" onClick={() => setRating(0)}>
                  {rating} star <X size={13} />
                </button>
              )}
            </div>
            <div className="inline-flex items-center gap-2 text-sm text-emmac-muted">
              <span>Sort</span>
              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger aria-label="Sort reviews" className="min-h-9 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Most recent</SelectItem>
                  <SelectItem value="helpful">Most helpful</SelectItem>
                  <SelectItem value="rating_high">Highest rated</SelectItem>
                  <SelectItem value="rating_low">Lowest rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {query.isPending ? (
            <p className="pdp-review-loading">Loading reviews…</p>
          ) : query.isError ? (
            <p className="pdp-review-loading">Reviews are unavailable right now.</p>
          ) : reviews.length ? (
            <div className="pdp-review-list">
              {reviews.map((review) => (
                <article key={review.id} className="pdp-review-item">
                  <div className="pdp-review-item-top">
                    <div>
                      <Stars value={review.rating} size={14} />
                      {review.verifiedPurchase && (
                        <span className="pdp-verified">
                          <Check size={13} /> Verified buyer
                        </span>
                      )}
                    </div>
                    <time dateTime={review.createdAt}>{reviewDateLabel(review.createdAt)}</time>
                  </div>
                  <p>{review.comment}</p>
                  {review.images?.length > 0 && (
                    <div className="pdp-review-photos">
                      {review.images.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer">
                          <Image
                            src={url}
                            alt={`Photo from ${review.user.name}'s review`}
                            fill
                            unoptimized
                            sizes="80px"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                  <div className="pdp-review-author">
                    <strong>{review.user.name}</strong>
                    <div>
                      <button
                        type="button"
                        onClick={() => vote(review.id, "like")}
                        disabled={voteId === review.id}
                        aria-pressed={review.userHasLiked}
                      >
                        <ThumbsUp size={14} /> Helpful {review.likeCount > 0 && review.likeCount}
                      </button>
                      <button
                        type="button"
                        onClick={() => vote(review.id, "dislike")}
                        disabled={voteId === review.id}
                        aria-label="Not helpful"
                        aria-pressed={review.userHasDisliked}
                      >
                        <ThumbsDown size={14} /> {review.dislikeCount > 0 && review.dislikeCount}
                      </button>
                    </div>
                  </div>
                  {review.replies?.map((reply) => (
                    <div key={reply.id} className="pdp-review-reply">
                      <strong>{reply.userType === "seller" ? "Emmac" : reply.user.name}</strong>
                      <p>{reply.comment}</p>
                    </div>
                  ))}
                </article>
              ))}
            </div>
          ) : (
            <div className="pdp-review-empty">
              No reviews match these filters. Try another rating or remove a filter.
            </div>
          )}
          {query.hasNextPage && (
            <button
              type="button"
              className="button button-outline pdp-review-more"
              disabled={query.isFetchingNextPage}
              onClick={() => query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? "Loading…" : `See more reviews (${total})`}
            </button>
          )}
        </>
      ) : (
        <div className="pdp-review-empty">
          <strong>No reviews yet</strong>
          <p>Be the first to tell other shoppers how {productName} worked for you.</p>
        </div>
      )}
      {composeOpen && (
        <div
          className="pdp-review-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setComposeOpen(false);
          }}
        >
          <div
            className="pdp-review-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdp-review-modal-title"
          >
            <div className="pdp-review-modal-heading">
              <h2 id="pdp-review-modal-title">Review {productName}</h2>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                aria-label="Close review form"
              >
                <X size={20} />
              </button>
            </div>
            <p>How did this item work for you?</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (composeRating && comment.trim().length >= 10) create.mutate();
              }}
            >
              <div className="pdp-compose-stars" role="group" aria-label="Choose a rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setComposeRating(value)}
                    aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                    aria-pressed={composeRating === value}
                  >
                    <Star size={30} fill={value <= composeRating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
              <label htmlFor="pdp-review-comment">Your review</label>
              <textarea
                id="pdp-review-comment"
                minLength={10}
                maxLength={2000}
                required
                rows={5}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="What did you like? How did you use it?"
              />
              <label htmlFor="pdp-review-photos">Add photos (optional, up to 4)</label>
              <input
                id="pdp-review-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => {
                  const chosen = Array.from(event.target.files || []);
                  const next = chosen.filter(
                    (file) =>
                      ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
                      file.size <= 5 * 1024 * 1024,
                  );
                  if (next.length !== chosen.length)
                    setPhotoError("Use JPG, PNG or WebP photos under 5 MB.");
                  else if (photos.length + next.length > 4)
                    setPhotoError("You can add up to four photos.");
                  else setPhotoError("");
                  setPhotos((current) => [...current, ...next].slice(0, 4));
                  event.target.value = "";
                }}
              />
              {photoError && (
                <p role="alert" className="form-error">
                  {photoError}
                </p>
              )}
              {photos.length > 0 && (
                <div className="pdp-compose-photos">
                  {photos.map((file, index) => (
                    <span key={`${file.name}-${index}`}>
                      {file.name}
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() =>
                          setPhotos((current) => current.filter((_, i) => i !== index))
                        }
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <small>
                JPG, PNG or WebP, up to 5 MB each. Reviews without a verified purchase are approved
                before they appear.
              </small>
              {create.isError && (
                <p role="alert" className="form-error">
                  {create.error.message}
                </p>
              )}
              <button
                type="submit"
                className="button button-dark"
                disabled={!composeRating || comment.trim().length < 10 || create.isPending}
              >
                {create.isPending ? "Sending…" : "Submit review"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
