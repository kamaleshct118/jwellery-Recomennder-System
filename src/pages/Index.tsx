import { useState, useCallback, useRef } from "react";
import Navbar from "@/components/Navbar";
import HeroSearch from "@/components/HeroSearch";
import JewelleryMarquee from "@/components/JewelleryMarquee";
import ResultsGallery from "@/components/ResultsGallery";
import ProductModal from "@/components/ProductModal";
import { jewelleryItems, JewelleryItem } from "@/data/mockJewellery";

const Index = () => {
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<JewelleryItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<JewelleryItem | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleSearch = useCallback((query: string, _image?: File | null) => {
    setIsSearching(true);
    setHasSearched(true);
    // Scroll to results
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
    // Simulate API call
    setTimeout(() => {
      const filtered = query.trim()
        ? jewelleryItems.filter(
            (item) =>
              item.name.toLowerCase().includes(query.toLowerCase()) ||
              item.category.toLowerCase().includes(query.toLowerCase()) ||
              item.material.toLowerCase().includes(query.toLowerCase()) ||
              (item.gemstone?.toLowerCase().includes(query.toLowerCase()) ?? false)
          )
        : jewelleryItems;
      setResults(filtered.length > 0 ? filtered : jewelleryItems);
      setIsSearching(false);
    }, 1800);
  }, []);

  const handleViewSimilar = useCallback((item: JewelleryItem) => {
    setSelectedItem(null);
    handleSearch(item.category);
  }, [handleSearch]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSearch onSearch={handleSearch} isSearching={isSearching} />
      <JewelleryMarquee />
      <div ref={resultsRef}>
        <ResultsGallery
          results={results}
          isSearching={isSearching}
          hasSearched={hasSearched}
          onItemClick={setSelectedItem}
        />
      </div>
      <ProductModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onViewSimilar={handleViewSimilar}
      />

      {/* Footer */}
      <footer className="border-t border-border/30 py-12 px-6 text-center">
        <p className="font-display text-xl text-ivory mb-2">Aurum</p>
        <p className="text-xs text-muted-foreground font-body">
          Multimodal Jewellery Search — Powered by AI
        </p>
      </footer>
    </div>
  );
};

export default Index;
