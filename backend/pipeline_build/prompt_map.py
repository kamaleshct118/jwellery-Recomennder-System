"""
Canonical multi-prompt ensemble templates for offline zero-shot jewellery tagging.

Each label maps to multiple complementary product/studio descriptions whose
L2-normalized embeddings are averaged into one prototype vector (prompt ensembling).
Note: For jewellery_type, the dataset folder name is used as ground truth when present.
"""

from typing import Dict, List

PROMPT_ENSEMBLE_MAP: Dict[str, Dict[str, List[str]]] = {
    "jewellery_type": {
        "ring": [
            "a studio product photo of a jewellery ring",
            "a close-up photo of a finger ring with fine metalwork",
            "a luxury ring worn on a hand",
            "a gold or diamond band ring on a clean background",
        ],
        "necklace": [
            "a studio product photo of a necklace chain",
            "a close-up photo of a gold necklace laid flat",
            "a luxury necklace worn around the neck",
            "an ornate Indian necklace on a clean background",
        ],
        "earring": [
            "a studio product photo of a pair of earrings",
            "a close-up photo of dangling drop earrings",
            "a pair of stud earrings on a clean background",
        ],
        "bracelet": [
            "a studio product photo of a wrist bracelet",
            "a close-up photo of a gold chain bracelet",
            "a luxury wristband bracelet on a clean background",
        ],
        "pendant": [
            "a studio product photo of a pendant charm",
            "a close-up photo of a pendant hanging from a delicate chain",
            "a luxury locket pendant on a clean background",
        ],
        "bangle": [
            "a studio product photo of traditional bangles",
            "a close-up photo of round gold kangan bangles",
            "a pair of ornate wrist bangles on a clean background",
        ],
        "choker": [
            "a studio product photo of a short choker necklace",
            "a close-up photo of a collar-length choker worn high on the neck",
            "a tight-fitting ornate choker necklace",
        ],
        "mangalsutra": [
            "a studio product photo of an Indian mangalsutra necklace",
            "a necklace with black beads and a gold pendant",
            "a traditional bridal mangalsutra chain",
        ],
        "anklet": [
            "a studio product photo of an anklet or payal",
            "a delicate ankle chain jewellery piece",
        ],
        "brooch": [
            "a studio product photo of a decorative brooch pin",
            "an ornamental metal pin attached to fabric",
        ],
        "cufflinks": [
            "a studio product photo of luxury metal cufflinks",
            "a pair of dress shirt cufflinks on a clean background",
        ],
    },
    "metal_finish": {
        "yellow_gold": [
            "warm bright yellow gold jewellery",
            "polished 22k yellow gold metal finish",
            "shiny golden yellow metal surface",
            "classic yellow gold ornament on a studio background",
        ],
        "rose_gold": [
            "soft pink rose gold jewellery",
            "warm coppery blush rose gold metal finish",
            "pinkish metallic rose gold surface",
            "modern rose gold ornament on a studio background",
        ],
        "white_gold": [
            "bright silvery white gold jewellery",
            "polished rhodium-plated white gold metal finish",
            "cool mirror-like white gold band",
            "modern white gold ornament on a studio background",
        ],
        "platinum": [
            "dense cool-grey pure platinum jewellery",
            "satin or polished platinum metal finish",
            "sleek silver-grey platinum band",
            "luxury platinum ornament on a studio background",
        ],
        "two_tone": [
            "dual tone yellow and white gold combined jewellery",
            "two-tone mixed metal gold and silver design",
            "bi-color gold and rose gold jewellery",
            "contrasting dual-finish metallic ornament",
        ],
        "antique_finish": [
            "dark oxidized antique vintage gold jewellery",
            "matte heirloom temple gold finish",
            "aged rustic bronze-gold heritage metalwork",
            "traditional antique matte gold ornament",
        ],
        "silver": [
            "bright sterling silver jewellery",
            "cool matte or polished silver metal finish",
            "classic white-grey silver ornament",
        ],
    },
    "stone_presence": {
        "diamond": [
            "jewellery studded with clear sparkling white diamonds",
            "brilliant-cut colorless diamond stones set in metal",
            "shimmering pave or solitaire diamond setting",
            "fine diamond-encrusted luxury jewellery",
        ],
        "ruby": [
            "jewellery set with deep red ruby gemstones",
            "vibrant crimson red stone accents on metal",
            "ruby-studded luxury ornament",
        ],
        "emerald": [
            "jewellery set with vivid green emerald gemstones",
            "rich green stone accents in fine jewellery",
            "emerald-studded luxury ornament",
        ],
        "sapphire": [
            "jewellery set with royal blue sapphire gemstones",
            "deep blue stone accents in fine jewellery",
            "sapphire-studded luxury ornament",
        ],
        "pearl": [
            "jewellery adorned with round lustrous white pearls",
            "natural pearl drops or beaded pearl setting",
            "classic pearl-accented fine jewellery",
        ],
        "gemstone": [
            "jewellery crafted with multi-colored semi-precious gemstones",
            "colorful mixed gemstone beads or cabochon stones",
            "vibrant multicolor stone-studded ornament",
        ],
        "plain_metal": [
            "solid smooth bare gold metal without any stones",
            "all-metal sculpted jewellery with zero gemstones",
            "clean plain polished metal surface with no diamonds",
            "unstones pure metallic finish jewellery",
        ],
    },
    "design_motif": {
        "floral": [
            "jewellery featuring flower petals and leaf floral patterns",
            "botanical vine and blossom motif metalwork",
            "delicate carved flower-shaped jewellery design",
            "nature-inspired floral ornament",
        ],
        "geometric": [
            "modern clean geometric shapes and crisp straight lines",
            "angular hexagon, square, circle, or triangle motif",
            "structured symmetrical geometric jewellery design",
            "contemporary architectural line metalwork",
        ],
        "traditional": [
            "intricate ornate traditional Indian heritage jewellery",
            "detailed filigree, temple carving, or royal craftsmanship",
            "heavy classic ethnic cultural ornament design",
            "elaborate handcrafted heirloom motif",
        ],
        "minimalist": [
            "thin subtle minimalist simple contemporary jewellery",
            "sleek understated lightweight everyday silhouette",
            "clean bare modern minimalist band or chain",
            "delicate dainty refined design",
        ],
        "abstract": [
            "abstract modern artistic freeform jewellery design",
            "fluid sculptural asymmetrical wave motif",
            "creative contemporary statement art piece",
        ],
        "peacock": [
            "Indian peacock bird feather motif jewellery",
            "ornate sculpted peacock design with curved plume details",
            "traditional mayur peacock heritage ornament",
        ],
        "heart": [
            "heart-shaped romantic motif jewellery design",
            "delicate curved heart silhouette ornament",
            "love heart charm or center stone shape",
        ],
    },
    "occasion": {
        "bridal": [
            "heavy grand wedding bridal jewellery set",
            "elaborate opulent marriage ceremony statement piece",
            "luxurious multi-layered bridal trousseau jewellery",
            "showstopping grand wedding necklace or ring",
        ],
        "festive": [
            "glamorous festive celebration party jewellery",
            "sparkling cocktail evening wear statement piece",
            "ornate celebratory Diwali or festival ornament",
            "dressed-up shiny occasion wear jewellery",
        ],
        "daily_wear": [
            "simple casual lightweight daily wear jewellery",
            "comfortable dainty everyday essential piece",
            "low-profile durable routine wear ornament",
            "easy subtle everyday gold or diamond piece",
        ],
        "office": [
            "professional subtle sleek office wear jewellery",
            "refined understated business attire ornament",
            "polished neat workwear minimal piece",
            "elegant conservative corporate jewellery",
        ],
    },
}

# Backward-compatible flat map (first canonical prompt per label)
CLIP_PROMPT_MAP: Dict[str, Dict[str, str]] = {
    category: {label: prompts[0] for label, prompts in label_map.items()}
    for category, label_map in PROMPT_ENSEMBLE_MAP.items()
}
