import { JewelleryItem } from "@/data/mockJewellery";

const API_BASE_URL = "http://localhost:8000";

interface SearchResponse {
    text: string;
    items: JewelleryItem[];
    intent_info?: any;
}

export const searchJewellery = async (query: string, image?: File | null, limit: number = 10, category: string = "All"): Promise<SearchResponse> => {
    try {
        let imageData: string | null = null;

        if (image) {
            // Convert file to base64
            imageData = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(image);
                reader.onload = () => resolve(reader.result as string);
                reader.onerror = (error) => reject(error);
            });
        }

        const response = await fetch(`${API_BASE_URL}/api/search`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                query,
                image_data: imageData,
                limit, // Send limit to backend
                category, // Send category filter
            }),
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        const data = await response.json();

        // Transform items to match frontend structure safely
        const rawItems = Array.isArray(data?.items) ? data.items : [];
        const items = rawItems.map((item: any) => {
            const relativeImagePath = (item.id || "").replace(/\\/g, "/").replace(/^.*tanishq-jewellery-dataset\//, "");
            return {
                ...item,
                image: relativeImagePath ? `${API_BASE_URL}/images/${relativeImagePath}` : "/placeholder.svg",
            };
        });

        return {
            text: data?.text || "Here are recommendations based on your preferences.",
            items,
            intent_info: data?.intent_info
        };
    } catch (error) {
        console.error("Search failed:", error);
        throw error;
    }
};

export const getCollection = async (): Promise<SearchResponse> => {
    try {
        const response = await fetch(`${API_BASE_URL}/api/collection`);

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        const data = await response.json();

        const rawItems = Array.isArray(data?.items) ? data.items : [];
        const items = rawItems.map((item: any) => {
            const relativeImagePath = (item.id || "").replace(/\\/g, "/").replace(/^.*tanishq-jewellery-dataset\//, "");
            return {
                ...item,
                image: relativeImagePath ? `${API_BASE_URL}/images/${relativeImagePath}` : "/placeholder.svg",
            };
        });

        return {
            text: data?.text || "Collection catalog",
            items,
            intent_info: data?.intent_info
        };
    } catch (error) {
        console.error("Fetch collection failed:", error);
        throw error;
    }
};
