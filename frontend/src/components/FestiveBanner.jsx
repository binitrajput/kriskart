import { Lottie } from "lottie-react";

/**
 * Responsive festive banner combining both uploaded Lottie animations:
 * - Left: /assets/christmas-tree.json
 * - Center: Festive gold headline
 * - Right: /assets/santa-sleigh.json
 */
export default function FestiveBanner() {
  return (
    <div className="fb-stage fb-combo" aria-label="It's almost Christmas banner">
      <div className="fb-star fb-s1" aria-hidden="true" />
      <div className="fb-star fb-s2" aria-hidden="true" />
      <div className="fb-star fb-s3" aria-hidden="true" />
      <div className="fb-star fb-s4" aria-hidden="true" />
      <div className="fb-star fb-s5" aria-hidden="true" />
      <div className="fb-star fb-s6" aria-hidden="true" />

      <div className="fb-combo-side fb-combo-left" aria-hidden="true">
        <Lottie
          src="/assets/christmas-tree.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-combo-center">
        <div className="fb-title-sub">IT&apos;S ALMOST</div>
        <div className="fb-title-main">CHRISTMAS</div>
      </div>

      <div className="fb-combo-side fb-combo-right" aria-hidden="true">
        <Lottie
          src="/assets/santa-sleigh.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-fairy-border" aria-hidden="true" />
    </div>
  );
}
