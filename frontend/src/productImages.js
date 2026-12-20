/**
 * Maps specific product IDs first, then categories, to studio images in /public/products/.
 */
const PRODUCT_IMAGE = {
  p21: "/products/bhagavad-gita.jpg",
  p22: "/products/tulsi-mala.jpg",
  p23: "/products/bead-bag.jpg",
  p24: "/products/tilak-set.jpg",
};

const CATEGORY_IMAGE = {
  "winter-jacket": "/products/winter-jacket.jpg",
  thermals: "/products/winter-knit.jpg",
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
