"use client";

/* "Watch video" button that opens the tour's vertical film in a native dialog.
   The file is only requested once the visitor clicks. */

import { useRef, useState } from "react";
import { TOUR_VIDEOS } from "@/lib/catalogSlugs";

export default function WatchVideo({
  slug,
  name,
  label,
  closeLabel,
  className = "",
}: {
  slug: string;
  name: string;
  label: string;
  closeLabel: string;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  if (!TOUR_VIDEOS.has(slug)) return null;

  return (
    <>
      <button
        type="button"
        aria-label={`${label}: ${name}`}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full bg-white px-5 text-[13px] font-semibold text-forest shadow-[0_6px_20px_rgba(10,26,16,0.28)] transition-colors hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${className}`}
      >
        <svg width="11" height="13" viewBox="0 0 11 13" fill="currentColor" aria-hidden>
          <path d="M0 0.8v11.4a.8.8 0 0 0 1.2.7l9.4-5.7a.8.8 0 0 0 0-1.4L1.2.1A.8.8 0 0 0 0 .8Z" />
        </svg>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={name}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-[rgba(10,26,16,0.88)]"
      >
        {open && (
          <div className="flex flex-col items-end gap-3">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {closeLabel} <span aria-hidden>×</span>
            </button>
            <video
              src={`/videos/tours/${slug}.mp4`}
              controls
              autoPlay
              playsInline
              className="aspect-[9/16] h-[min(80dvh,calc(92vw*16/9))] rounded-[18px] bg-night"
            />
          </div>
        )}
      </dialog>
    </>
  );
}
