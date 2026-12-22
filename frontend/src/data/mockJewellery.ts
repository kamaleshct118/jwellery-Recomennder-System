import jewel1 from "@/assets/jewel-1.jpg";
import jewel2 from "@/assets/jewel-2.jpg";
import jewel3 from "@/assets/jewel-3.jpg";
import jewel4 from "@/assets/jewel-4.jpg";
import jewel5 from "@/assets/jewel-5.jpg";
import jewel6 from "@/assets/jewel-6.jpg";
import jewel7 from "@/assets/jewel-7.jpg";
import jewel8 from "@/assets/jewel-8.jpg";

export interface JewelleryItem {
  id: string;
  name: string;
  category: string;
  price: string;
  image: string;
  description: string;
  material: string;
  gemstone?: string;
  confidence?: number;
  score_label?: string;
  raw_score?: number;
  metal?: string;
  stone?: string;
  occasion?: string;
  metadata?: Record<string, any>;
}

export const jewelleryItems: JewelleryItem[] = [
  {
    id: "1",
    name: "Celestial Solitaire Ring",
    category: "Rings",
    price: "$12,800",
    image: jewel1,
    description: "A breathtaking solitaire diamond set in 18K gold with an intricate marquise band design.",
    material: "18K Yellow Gold",
    gemstone: "Diamond — 2.5ct",
  },
  {
    id: "2",
    name: "Lumière Pearl Necklace",
    category: "Necklaces",
    price: "$8,400",
    image: jewel2,
    description: "South Sea pearl strand with gold accents, embodying timeless grace.",
    material: "South Sea Pearls",
  },
  {
    id: "3",
    name: "Verdure Emerald Bracelet",
    category: "Bracelets",
    price: "$24,500",
    image: jewel3,
    description: "Colombian emeralds set in a continuous gold bracelet with exceptional clarity.",
    material: "18K Gold",
    gemstone: "Emerald — 18ct total",
  },
  {
    id: "4",
    name: "Rosalind Ruby Earrings",
    category: "Earrings",
    price: "$15,200",
    image: jewel4,
    description: "Pear-shaped Burmese rubies framed by diamonds in rose gold.",
    material: "Rose Gold",
    gemstone: "Ruby — 4.2ct",
  },
  {
    id: "5",
    name: "Midnight Sapphire Pendant",
    category: "Pendants",
    price: "$19,700",
    image: jewel5,
    description: "A royal sapphire pendant surrounded by brilliant-cut diamonds on a gold chain.",
    material: "18K Gold",
    gemstone: "Sapphire — 6ct",
  },
  {
    id: "6",
    name: "Imperial Diamond Tiara",
    category: "Tiaras",
    price: "$185,000",
    image: jewel6,
    description: "A museum-worthy tiara with marquise and brilliant-cut diamonds in rose gold.",
    material: "Rose Gold & Platinum",
    gemstone: "Diamond — 42ct total",
  },
  {
    id: "7",
    name: "Aurélie Chain Pendant",
    category: "Pendants",
    price: "$6,900",
    image: jewel7,
    description: "A delicate star-cut diamond pendant on a hand-woven gold rope chain.",
    material: "22K Gold",
    gemstone: "Diamond — 1.2ct",
  },
  {
    id: "8",
    name: "Maison Chronograph",
    category: "Watches",
    price: "$34,500",
    image: jewel8,
    description: "Diamond-bezel chronograph with sapphire crystal and Swiss movement.",
    material: "Platinum & Rose Gold",
    gemstone: "Diamond bezel",
  },
];
