/**
 * Maps specific product IDs first, then categories, to studio images in /public/products/.
 * 23 of 24 products have their own unique studio photograph.
 */
const PRODUCT_IMAGE = {
  p01: "/products/winter-jacket.jpg",
  p02: "/products/parka-jacket.jpg",
  p03: "/products/thermal-set.jpg",
  p04: "/products/winter-knit.jpg",
  p05: "/products/muffler-cap.jpg",
  p06: "/products/speaker.jpg",
  p07: "/products/studio-speaker.jpg",
  p08: "/products/earbuds.jpg",
  p09: "/products/cricket-gear.jpg",
  p10: "/products/cricket-gloves-ball.jpg",
  p11: "/products/books.jpg",
  p12: "/products/hardcover-diary.jpg",
  p13: "/products/soy-candle.jpg",
  p14: "/products/spiritual.jpg",
  p15: "/products/kitchen.jpg",
  p17: "/products/desk.jpg",
  p18: "/products/desk-organizer.jpg",
  p19: "/products/skincare.jpg",
  p20: "/products/snacks.jpg",
  p21: "/products/bhagavad-gita.jpg",
  p22: "/products/tulsi-mala.jpg",
  p23: "/products/bead-bag.jpg",
  p24: "/products/tilak-set.jpg",
};

const CATEGORY_IMAGE = {
  "winter-jacket": "/products/winter-jacket.jpg",
  thermals: "/products/thermal-set.jpg",
  "gloves-cap": "/products/winter-knit.jpg",
  speaker: "/products/speaker.jpg",
  earbuds: "/products/earbuds.jpg",
  "cricket-gear": "/products/cricket-gear.jpg",
  books: "/products/books.jpg",
  spiritual: "/products/spiritual.jpg",
  kitchen: "/products/kitchen.jpg",
  desk: "/products/desk.jpg",
  skincare: "/products/skincare.jpg",
  snacks: "/products/snacks.jpg",
};

export function getProductImage(category, productId) {
  if (productId && PRODUCT_IMAGE[productId]) return PRODUCT_IMAGE[productId];
  return CATEGORY_IMAGE[category] || "/products/snacks.jpg";
}
