import type { Jersey } from "./types";

const now = new Date().toISOString();

/**
 * 8 sample jerseys so the storefront looks full on first load.
 * Includes varied stock per size (with some sizes out of stock)
 * and one retro item marked Sold Out to showcase every badge state.
 */
export const SAMPLE_JERSEYS: Jersey[] = [
  {
    id: "bj-real-madrid-2425",
    name: "Real Madrid Home 24/25",
    price: 280,
    category: "Clubs",
    description:
      "Crisp white 24/25 home kit with gold shoulder accents and breathable match-grade fabric.",
    images: ["/images/jerseys/real-madrid-home.svg"],
    stock: { S: 4, M: 8, L: 6, XL: 3, XXL: 0 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-ghana-black-stars-2425",
    name: "Ghana Black Stars Home 24/25",
    price: 250,
    category: "National Teams",
    description:
      "Official Black Stars white edition featuring iconic black star crest and Ghana flag sleeve trim.",
    images: ["/images/jerseys/ghana-black-stars.svg"],
    stock: { S: 5, M: 10, L: 9, XL: 5, XXL: 2 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-barcelona-2425",
    name: "Barcelona Home 24/25",
    price: 280,
    category: "Clubs",
    description:
      "Classic Blaugrana half-and-half home jersey with gold crest detailing and moisture-wicking mesh.",
    images: ["/images/jerseys/barcelona-home.svg"],
    stock: { S: 2, M: 6, L: 5, XL: 2, XXL: 1 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-arsenal-2425",
    name: "Arsenal Home 24/25",
    price: 275,
    category: "Clubs",
    description:
      "Bold red body with crisp white sleeves and navy side panels. Fan-favorite Accra bestseller.",
    images: ["/images/jerseys/arsenal-home.svg"],
    stock: { S: 0, M: 7, L: 8, XL: 4, XXL: 2 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-chelsea-2425",
    name: "Chelsea Home 24/25",
    price: 270,
    category: "Clubs",
    description:
      "Royal blue home shirt with subtle dynamic wave pattern and sharp white sleeve cuffs.",
    images: ["/images/jerseys/chelsea-home.svg"],
    stock: { S: 3, M: 5, L: 4, XL: 0, XXL: 1 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-france-retro-98",
    name: "France Retro 1998 Home",
    price: 320,
    category: "Retro",
    description:
      "Iconic 1998 World Cup champions collector's jersey with classic polo collar and chest stripes.",
    images: ["/images/jerseys/france-retro-98.svg"],
    stock: { S: 1, M: 3, L: 4, XL: 2, XXL: 0 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-nigeria-retro-94",
    name: "Nigeria Retro 1994 Away",
    price: 330,
    category: "Retro",
    description:
      "Legendary Super Eagles '94 geometric chevron retro shirt. Restocking soon!",
    images: ["/images/jerseys/nigeria-retro-94.svg"],
    stock: { S: 0, M: 0, L: 0, XL: 0, XXL: 0 },
    is_sold_out: true,
    created_at: now,
    updated_at: now,
  },
  {
    id: "bj-man-city-kids-2425",
    name: "Man City Kids Home 24/25",
    price: 190,
    category: "Kids",
    description:
      "Lightweight sky-blue youth kit tailored for young ballers. Soft breathable stitching.",
    images: ["/images/jerseys/man-city-kids.svg"],
    stock: { S: 6, M: 7, L: 4, XL: 0, XXL: 0 },
    is_sold_out: false,
    created_at: now,
    updated_at: now,
  },
];
