"""Hardcoded winter-themed product catalog for KrisKart.

24 products across 12 categories, priced Rs 249 to Rs 2,499 so bundles
exist for every budget from Rs 500 to Rs 10,000.
"""

CATEGORIES = [
    "winter-jacket",
    "thermals",
    "gloves-cap",
    "speaker",
    "earbuds",
    "cricket-gear",
    "books",
    "spiritual",
    "kitchen",
    "desk",
    "skincare",
    "snacks",
]

# Maps common need words (lowercase) to a catalog category.
NEED_TO_CATEGORY = {
    "winter jacket": "winter-jacket",
    "jacket": "winter-jacket",
    "coat": "winter-jacket",
    "hoodie": "winter-jacket",
    "puffer": "winter-jacket",
    "thermal": "thermals",
    "thermals": "thermals",
    "sweater": "thermals",
    "fleece": "thermals",
    "gloves": "gloves-cap",
    "cap": "gloves-cap",
    "beanie": "gloves-cap",
    "scarf": "gloves-cap",
    "muffler": "gloves-cap",
    "speaker": "speaker",
    "bluetooth speaker": "speaker",
    "earbuds": "earbuds",
    "earphones": "earbuds",
    "headphones": "earbuds",
    "bat": "cricket-gear",
    "cricket": "cricket-gear",
    "cricket bat": "cricket-gear",
    "cricket gear": "cricket-gear",
    "book": "books",
    "books": "books",
    "novel": "books",
    "diary": "books",
    "journal": "books",
    "notebook": "books",
    "candle": "spiritual",
    "candles": "spiritual",
    "diya": "spiritual",
    "incense": "spiritual",
    "spiritual": "spiritual",
    "tulsi": "spiritual",
    "mala": "spiritual",
    "beads": "spiritual",
    "bead bag": "spiritual",
    "japa": "spiritual",
    "gomukhi": "spiritual",
    "tilak": "spiritual",
    "bhagavad gita": "books",
    "gita": "books",
    "mug": "kitchen",
    "cup": "kitchen",
    "bottle": "kitchen",
    "flask": "kitchen",
    "thermos": "kitchen",
    "kitchen": "kitchen",
    "desk": "desk",
    "lamp": "desk",
    "organizer": "desk",
    "planner": "desk",
    "skincare": "skincare",
    "cream": "skincare",
    "moisturizer": "skincare",
    "lip balm": "skincare",
    "snacks": "snacks",
    "chocolate": "snacks",
    "coffee": "snacks",
    "tea": "snacks",
    "cookies": "snacks",
}

PRODUCTS = [
    {
        "id": "p01",
        "name": "Arctic Puff Winter Jacket",
        "price": 1499,
        "category": "winter-jacket",
        "tags": ["winter", "warm", "outdoor", "travel"],
        "emoji": "🧥",
    },
    {
        "id": "p02",
        "name": "Alpine Parka Heavy Jacket",
        "price": 2499,
        "category": "winter-jacket",
        "tags": ["winter", "warm", "trekking", "fashion"],
        "emoji": "🧥",
    },
    {
        "id": "p03",
        "name": "Merino Warm Thermal Set",
        "price": 699,
        "category": "thermals",
        "tags": ["winter", "warm", "cozy", "fitness"],
        "emoji": "🧶",
    },
    {
        "id": "p04",
        "name": "Woolen Beanie & Gloves Combo",
        "price": 349,
        "category": "gloves-cap",
        "tags": ["winter", "warm", "cozy", "outdoor"],
        "emoji": "🧤",
    },
    {
        "id": "p05",
        "name": "Fleece Knit Muffler & Cap",
        "price": 499,
        "category": "gloves-cap",
        "tags": ["winter", "fashion", "travel"],
        "emoji": "🧣",
    },
    {
        "id": "p06",
        "name": "Pocket Bass Bluetooth Speaker",
        "price": 999,
        "category": "speaker",
        "tags": ["music", "tech", "travel", "party"],
        "emoji": "🔊",
    },
    {
        "id": "p07",
        "name": "StudioBoom Portable Speaker",
        "price": 1899,
        "category": "speaker",
        "tags": ["music", "tech", "party", "outdoor"],
        "emoji": "📻",
    },
    {
        "id": "p08",
        "name": "AirPulse Wireless Earbuds",
        "price": 1299,
        "category": "earbuds",
        "tags": ["music", "tech", "fitness", "travel"],
        "emoji": "🎧",
    },
    {
        "id": "p09",
        "name": "Willow Strike Tennis Cricket Bat",
        "price": 799,
        "category": "cricket-gear",
        "tags": ["cricket", "sports", "outdoor", "fitness"],
        "emoji": "🏏",
    },
    {
        "id": "p10",
        "name": "Pro Kit Cricket Gloves & Ball Set",
        "price": 1599,
        "category": "cricket-gear",
        "tags": ["cricket", "sports", "fitness"],
        "emoji": "🏏",
    },
    {
        "id": "p11",
        "name": "Winter Mystery Paperback",
        "price": 349,
        "category": "books",
        "tags": ["reading", "cozy", "fiction"],
        "emoji": "📚",
    },
    {
        "id": "p12",
        "name": "Leatherette Hardcover Diary",
        "price": 449,
        "category": "books",
        "tags": ["writing", "reading", "study", "desk"],
        "emoji": "📓",
    },
    {
        "id": "p13",
        "name": "Cinnamon Pine Soy Candle",
        "price": 399,
        "category": "spiritual",
        "tags": ["cozy", "meditation", "home", "relax"],
        "emoji": "🕯️",
    },
    {
        "id": "p14",
        "name": "Brass Diya & Sandalwood Incense Box",
        "price": 599,
        "category": "spiritual",
        "tags": ["meditation", "home", "festive"],
        "emoji": "🪔",
    },
    {
        "id": "p15",
        "name": "Festive Ceramic Cocoa Mug",
        "price": 300,
        "category": "kitchen",
        "tags": ["coffee", "tea", "cozy", "home"],
        "emoji": "☕",
    },
    {
        "id": "p16",
        "name": "Insulated Steel Thermo Flask",
        "price": 749,
        "category": "kitchen",
        "tags": ["travel", "coffee", "fitness", "outdoor"],
        "emoji": "🥤",
    },
    {
        "id": "p17",
        "name": "Warm Glow Study Desk Lamp",
        "price": 649,
        "category": "desk",
        "tags": ["study", "reading", "tech", "home"],
        "emoji": "💡",
    },
    {
        "id": "p18",
        "name": "Wooden Desk Organizer Tray",
        "price": 499,
        "category": "desk",
        "tags": ["study", "writing", "home"],
        "emoji": "🗂️",
    },
    {
        "id": "p19",
        "name": "Shea Butter Winter Skincare Kit",
        "price": 449,
        "category": "skincare",
        "tags": ["winter", "selfcare", "cozy"],
        "emoji": "🧴",
    },
    {
        "id": "p20",
        "name": "Artisan Hot Chocolate & Cookie Tin",
        "price": 349,
        "category": "snacks",
        "tags": ["food", "coffee", "cozy", "festive"],
        "emoji": "🍪",
    },
    {
        "id": "p21",
        "name": "Bhagavad Gita As It Is (Hardcover Edition)",
        "price": 350,
        "category": "books",
        "tags": ["spiritual", "bhagavad gita", "reading", "meditation", "devotional"],
        "emoji": "📖",
    },
    {
        "id": "p22",
        "name": "Handcrafted Tulsi Japa Mala (108 Beads)",
        "price": 299,
        "category": "spiritual",
        "tags": ["spiritual", "tulsi", "beads", "meditation", "devotional"],
        "emoji": "📿",
    },
    {
        "id": "p23",
        "name": "Hand-Painted Cotton Gomukhi Japa Bead Bag",
        "price": 249,
        "category": "spiritual",
        "tags": ["spiritual", "bead bag", "japa", "meditation", "devotional"],
        "emoji": "👜",
    },
    {
        "id": "p24",
        "name": "Copper Tilak & Tulsi Kanthi Gift Set",
        "price": 499,
        "category": "spiritual",
        "tags": ["spiritual", "tulsi", "tilak", "meditation", "devotional", "festive"],
        "emoji": "🙏",
    },
]


def map_need_to_category(need: str) -> str | None:
    """Map a free-text need word/phrase to a catalog category, or None."""
    text = need.strip().lower()
    if not text:
        return None
    if text in CATEGORIES:
        return text
    if text in NEED_TO_CATEGORY:
        return NEED_TO_CATEGORY[text]
    # Substring fallback for phrases like "warm winter jacket" or "cricket bat".
    for keyword, category in NEED_TO_CATEGORY.items():
        if keyword in text:
            return category
    return None


def get_product(product_id: str) -> dict | None:
    """Return a product dict by id, or None if not found."""
    for product in PRODUCTS:
        if product["id"] == product_id:
            return product
    return None
