"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";

export function SuccessOverlay({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose?: () => void;
}) {
  useEffect(() => {
    const end = Date.now() + 1200;
    const colors = ["#6366f1", "#10b981", "#f59e0b", "#ffffff"];

    // Opening burst
    confetti({
      particleCount: 140,
      spread: 90,
      origin: { y: 0.6 },
      colors,
      scalar: 1.1,
    });

    // Side cannons for a beat
    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 60,
        origin: { x: 0 },
        colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 60,
        origin: { x: 1 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.85, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl"
      >
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-accent-500/10">
          <svg viewBox="0 0 52 52" className="h-20 w-20">
            <motion.circle
              cx="26"
              cy="26"
              r="24"
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
            <motion.path
              d="M16 27 l7 7 l14 -15"
              fill="none"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4, delay: 0.45, ease: "easeOut" }}
            />
          </svg>
        </div>
        <h2 className="font-serif text-2xl text-zinc-900">{title}</h2>
        <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
        {onClose && (
          <button onClick={onClose} className="btn-primary mt-6 w-full">
            Done
          </button>
        )}
      </motion.div>
    </motion.div>
  );
}
