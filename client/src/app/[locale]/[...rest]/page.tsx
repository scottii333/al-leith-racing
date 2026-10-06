import { notFound } from "next/navigation";

/**
 * Any address under a language that matches no page lands here, so the
 * not-found page below is shown inside the full site layout, translated.
 */
export default function UnknownPage() {
  notFound();
}
