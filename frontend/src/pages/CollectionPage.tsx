import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ResultsGallery from "@/components/ResultsGallery";
import { getCollection } from "@/services/api";
import { JewelleryItem, jewelleryItems } from "@/data/mockJewellery";

const CollectionPage = () => {
    const [items, setItems] = useState<JewelleryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Generate 50 items from the mock data
        const generateCollection = () => {
            const allItems: JewelleryItem[] = [];
            const mockLength = jewelleryItems.length;

            for (let i = 0; i < 50; i++) {
                const sourceItem = jewelleryItems[i % mockLength];
                allItems.push({
                    ...sourceItem,
                    id: `${sourceItem.id}-${i}`, // Ensure unique IDs
                    name: `${sourceItem.name} ${i > mockLength ? (i + 1) : ''}`.trim() // Optional: slight name variation
                });
            }

            setItems(allItems);
            setLoading(false);
        };

        generateCollection();
    }, []);

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="pt-24 px-6 max-w-7xl mx-auto pb-12">
                <h1 className="text-4xl font-display text-ivory mb-2">Our Best Collections</h1>
                <p className="text-muted-foreground mb-8">
                    Explore our complete curated selection of fine jewellery.
                </p>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold"></div>
                    </div>
                ) : (
                    <ResultsGallery
                        results={items}
                        isSearching={false}
                        hasSearched={true}
                        onItemClick={() => { }} // Simple view only for now
                        showHeader={false}
                    />
                )}
            </div>
        </div>
    );
};

export default CollectionPage;
