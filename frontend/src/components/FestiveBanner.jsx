import { Lottie } from "lottie-react";

/**
 * Responsive festive banner:
 * - Left: Glowing full moon + Santa & reindeer Lottie
 * - Center: "IT'S ALMOST CHRISTMAS" gold headline
 * - Right: Christmas tree Lottie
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

      <div className="fb-scene-moon" aria-hidden="true" />

      <div className="fb-scene-santa-left" aria-hidden="true">
        <Lottie
          src="/assets/santa-sleigh.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-scene-title fb-scene-title-static">
        <div
          className="fb-almost-xmas-img"
          role="img"
          aria-label="It's almost Christmas"
        />
      </div>

      <div className="fb-scene-tree" aria-hidden="true">
        <Lottie
          src="/assets/christmas-tree.json"
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      <div className="fb-fairy-border" aria-hidden="true" />
    </div>
  );
}
