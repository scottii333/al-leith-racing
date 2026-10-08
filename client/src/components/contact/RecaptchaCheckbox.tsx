"use client";

import { useEffect, useRef } from "react";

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

/**
 * Google's "I'm not a robot" box for the Contact form. Google's script loads
 * only when this box appears (the Contact page), never on other pages. Changing
 * `resetKey` clears the tick, which is needed after every send because a tick
 * works once.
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
  const box = useRef<HTMLDivElement>(null);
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

  return <div ref={box} className="min-h-[78px]" />;
}
