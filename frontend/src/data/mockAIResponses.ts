import { JewelleryItem, jewelleryItems } from "@/data/mockJewellery";

interface MockResponse {
  text: string;
  items: JewelleryItem[];
}

const responses: { keywords: string[]; text: string; filter: (item: JewelleryItem) => boolean }[] = [
  {
    keywords: ["ring", "rings", "solitaire", "engagement"],
    text: "Here are some exquisite ring selections from our collection. Each piece is handcrafted with the finest materials and gemstones.",
    filter: (i) => i.category === "Rings",
  },
  {
    keywords: ["necklace", "necklaces", "pendant", "pendants", "chain"],
    text: "I've curated these stunning necklaces and pendants for you. Each piece embodies timeless elegance.",
    filter: (i) => ["Necklaces", "Pendants"].includes(i.category),
  },
  {
    keywords: ["bracelet", "bracelets"],
    text: "These bracelets showcase extraordinary craftsmanship. The emerald bracelet in particular is a collector's piece.",
    filter: (i) => i.category === "Bracelets",
  },
  {
    keywords: ["earring", "earrings"],
    text: "Our earring collection features rare Burmese rubies set in rose gold — truly captivating.",
    filter: (i) => i.category === "Earrings",
  },
  {
    keywords: ["gold", "yellow gold", "rose gold"],
    text: "Gold is the hallmark of our collection. Here are pieces that celebrate the warmth and richness of this noble metal.",
    filter: (i) => i.material.toLowerCase().includes("gold"),
  },
  {
    keywords: ["diamond", "diamonds"],
    text: "Diamonds — the ultimate expression of luxury. These pieces feature exceptional stones with brilliant clarity.",
    filter: (i) => i.gemstone?.toLowerCase().includes("diamond") ?? false,
  },
  {
    keywords: ["watch", "watches", "chronograph"],
    text: "Our timepiece collection blends Swiss precision with exquisite design. Each watch is a statement of refined taste.",
    filter: (i) => i.category === "Watches",
  },
];

const defaultResponse: MockResponse = {
  text: "Here is a curated selection from our finest collection. Each piece has been chosen for its exceptional craftsmanship and timeless beauty.",
  items: jewelleryItems.slice(0, 4),
};

export function getMockAIResponse(query: string): MockResponse {
  const q = query.toLowerCase();
  for (const r of responses) {
    if (r.keywords.some((kw) => q.includes(kw))) {
      const items = jewelleryItems.filter(r.filter);
      return {
        text: r.text,
        items: items.length > 0 ? items : jewelleryItems.slice(0, 4),
      };
    }
  }
  // Shuffle and return a varied selection
  const shuffled = [...jewelleryItems].sort(() => Math.random() - 0.5);
  return { ...defaultResponse, items: shuffled.slice(0, 4) };
}
