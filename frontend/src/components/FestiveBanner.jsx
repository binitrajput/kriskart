import { Lottie } from "lottie-react";

/**
 * Responsive festive banner choreography (8s seamless GPU loop):
 * 1. Curtain lifts to reveal the headline and Christmas tree on the right.
 * 2. Santa & reindeer enter large from the left and glide to the center.
 * 3. Velvet red curtain drops closed as Santa reaches the middle, then loops.
 */
export default function FestiveBanner() {
  return (
    <div className="fb-stage fb-scene" aria-label="It's almost Christmas banner">
      <div className="fb-star fb-s1" aria-hidden="true" />
      <div className="fb-star fb-s2" aria-hidden="true" />
      <div className="fb-star fb-s3" aria-hidden="true" />
      <div className="fb-star fb-s4" aria-hidden="true" />
      <div className="fb-star fb-s5" aria-hidden="true" />
      <div className="fb-star fb-s6" aria-hidden="true" />

      <div className="fb-scene-title">
        <div className="fb-title-sub">IT&apos;S ALMOST</div>
        <div className="fb-title-main">CHRISTMAS</div>
      </div>

      <div className="fb-scene-tree" aria-hidden="true">
        <Lottie
          src="/assets/christmas-tree.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-scene-santa" aria-hidden="true">
        <Lottie
          src="/assets/santa-sleigh.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-scene-curtain" aria-hidden="true">
        <div className="fb-curtain-scallops" />
      </div>

      <div className="fb-fairy-border" aria-hidden="true" />
    </div>
  );
}
