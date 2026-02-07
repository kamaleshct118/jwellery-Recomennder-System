import { JewelleryItem } from "@/data/mockJewellery";

const API_BASE_URL = "http://localhost:8000";

interface SearchResponse {
    text: string;
    items: JewelleryItem[];
    intent_info?: any;
}

export const searchJewellery = async (query: string, image?: File | null): Promise<SearchResponse> => {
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
            }),
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        const data = await response.json();

        // Transform items to match frontend structure and fix image paths
        const items = data.items.map((item: any) => ({
            ...item,
            // Fix paths: replace backslashes and ensure it points to the static mount
            // data.id is like "tanishq-jewellery-dataset\\Jewellery_Data\\..."
            // we want "http://localhost:8000/images/Jewellery_Data/..."
            image: `${API_BASE_URL}/images/${item.id.replace(/\\/g, "/").replace("tanishq-jewellery-dataset/", "")}`,
        }));

        return {
            text: data.text,
            items,
            intent_info: data.intent_info
        };
    } catch (error) {
        console.error("Search failed:", error);
        // Fallback? Or rethrow?
        // Let's rethrow so the UI can show an error or fallback to mock if really needed (but user asked for real backend)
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

        const items = data.items.map((item: any) => ({
            ...item,
            image: `${API_BASE_URL}/images/${item.id.replace(/\\/g, "/").replace("tanishq-jewellery-dataset/", "")}`,
        }));

        return {
            text: data.text,
            items,
            intent_info: data.intent_info
        };
    } catch (error) {
        console.error("Fetch collection failed:", error);
        throw error;
    }
};
