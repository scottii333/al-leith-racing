"use client";

import { useEffect, useRef, useState } from "react";

type Grecaptcha = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      theme: "light" | "dark";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => number;
  reset: (id?: number) => void;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
    onRecaptchaReady?: () => void;
  }
}

const SCRIPT_ID = "google-recaptcha";
// Google draws the box at a fixed 304 × 78px.
const BOX_WIDTH = 304;
const BOX_HEIGHT = 78;

/**
 * Google's "I'm not a robot" box for the Contact form. Google's script loads
 * only when this box appears (the Contact page), never on other pages. Changing
 * `resetKey` clears the tick, which is needed after every send because a tick
 * works once. On screens too narrow for Google's fixed-width box (320px
 * phones) it is shrunk to fit, so the page never scrolls sideways.
 */
export function RecaptchaCheckbox({
  siteKey,
  locale,
  resetKey,
  onToken,
}: {
  siteKey: string;
  locale: string;
  resetKey: number;
  onToken: (token: string | null) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const widget = useRef<number | null>(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    const draw = () => {
      if (!box.current || !window.grecaptcha || widget.current !== null) return;
      widget.current = window.grecaptcha.render(box.current, {
        sitekey: siteKey,
        theme: document.documentElement.classList.contains("dark")
          ? "dark"
          : "light",
        callback: (token) => onTokenRef.current(token),
        "expired-callback": () => onTokenRef.current(null),
        "error-callback": () => onTokenRef.current(null),
      });
    };

    if (window.grecaptcha?.render) {
      draw();
      return;
    }
    window.onRecaptchaReady = draw;
    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = `https://www.google.com/recaptcha/api.js?onload=onRecaptchaReady&render=explicit&hl=${locale}`;
      script.async = true;
      document.head.appendChild(script);
    }
  }, [siteKey, locale]);

  useEffect(() => {
    if (resetKey > 0 && widget.current !== null) {
      window.grecaptcha?.reset(widget.current);
    }
  }, [resetKey]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / BOX_WIDTH));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The box sits out of the layout flow, so its fixed width can never widen
  // the form; the frame takes the shrunk height instead.
  return (
    <div
      ref={frame}
      className="relative w-full"
      style={{ height: Math.ceil(BOX_HEIGHT * scale) }}
    >
      <div
        ref={box}
        className="absolute start-0 top-0 ltr:origin-top-left rtl:origin-top-right"
        style={{ width: BOX_WIDTH, transform: `scale(${scale})` }}
      />
    </div>
  );
}
