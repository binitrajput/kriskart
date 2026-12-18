/**
 * Maps product categories to studio product images in /public/products/.
 */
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

export function getProductImage(category) {
  return CATEGORY_IMAGE[category] || "/products/snacks.jpg";
}
