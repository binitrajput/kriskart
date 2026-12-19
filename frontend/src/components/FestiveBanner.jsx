import { useEffect, useState } from "react";
import { Lottie } from "lottie-react";

/**
 * Responsive Lottie festive banner.
 * Drop any Lottie JSON file at: frontend/public/assets/santa-banner.json
 */
export default function FestiveBanner() {
  const [animationData, setAnimationData] = useState(null);

  useEffect(() => {
    fetch("/assets/santa-banner.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && json.v) setAnimationData(json);
      })
      .catch(() => {});
  }, []);

  if (animationData) {
    return (
      <div className="fb-stage fb-lottie-wrap" aria-label="Festive Christmas banner">
        <Lottie
          animationData={animationData}
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
        <div className="fb-fairy-border" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="fb-stage" aria-label="It's almost Christmas banner">
      <div className="fb-title-layer" style={{ animation: "none", opacity: 1 }}>
        <div className="fb-title-sub">IT&apos;S ALMOST</div>
        <div className="fb-title-main">CHRISTMAS</div>
      </div>
      <div className="fb-fairy-border" aria-hidden="true" />
    </div>
  );
}
