import { JewelleryItem } from "@/data/mockJewellery";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

export interface SearchFilters {
  category?: string;
  metal?: string;
  stone?: string;
  occasion?: string;
  limit?: number;
}

export interface SearchResponse {
  text: string;
  items: JewelleryItem[];
  intent_info?: Record<string, any>;
  applied_filters?: Record<string, string>;
  total_candidates?: number;
}

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FiltersResponse {
  categories: FilterOption[];
  metals: FilterOption[];
  stones: FilterOption[];
  occasions: FilterOption[];
  total_items: number;
}

export interface HealthResponse {
  status: string;
  ready: boolean;
  encoder_ready: boolean;
  index_ready: boolean;
  gemini_ready: boolean;
  total_items: number;
}

const toOptions = (values: string[]): FilterOption[] =>
  values.map((v) => ({ value: v, label: formatCategoryLabel(v) }));

export const FALLBACK_FILTERS: FiltersResponse = {
  categories: toOptions(["All", "necklace", "ring"]),
  metals: toOptions(["All", "Gold", "Rose Gold", "White Gold", "Silver", "Platinum"]),
  stones: toOptions(["All", "Diamond", "Emerald", "Ruby", "Sapphire", "Pearl", "Kundan"]),
  occasions: toOptions(["All", "Bridal", "Wedding", "Festive", "Party", "Daily", "Office"]),
  total_items: 0,
};

export class ApiError extends Error {
  status: number;
  userMessage: string;
  isTimeout: boolean;
  isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      userMessage?: string;
      isTimeout?: boolean;
      isNetworkError?: boolean;
    } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.isTimeout = options.isTimeout ?? false;
    this.isNetworkError = options.isNetworkError ?? false;
    this.userMessage =
      options.userMessage ??
      "Unable to reach the Aurum search service. Please try again.";
  }
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    return "Please upload a JPEG, PNG, or WebP image file.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`;
  }
  return null;
}

export function normalizeImageUrl(item: Partial<JewelleryItem> & Record<string, any>): string {
  const rawImage = typeof item.image === "string" ? item.image.trim() : "";
  if (rawImage.startsWith("http://") || rawImage.startsWith("https://")) {
    return rawImage;
  }
  if (rawImage.startsWith("/images/")) {
    return `${API_BASE_URL}${rawImage}`;
  }
  if (rawImage.startsWith("images/")) {
    return `${API_BASE_URL}/${rawImage}`;
  }

  const rawId = typeof item.id === "string" ? item.id : "";
  const cleaned = rawId
    .replace(/\\/g, "/")
    .replace(/^.*tanishq-jewellery-dataset\//i, "")
    .replace(/^\/+/, "");

  if (cleaned && cleaned !== "placeholder.svg") {
    return `${API_BASE_URL}/images/${cleaned}`;
  }
  return rawImage || "/placeholder.svg";
}

export function getMatchBadgeLabel(item: JewelleryItem): string | null {
  if (item.score_label && item.score_label.trim()) {
    return item.score_label.trim();
  }
  const score =
    typeof item.raw_score === "number"
      ? item.raw_score
      : typeof item.confidence === "number"
        ? item.confidence
        : null;

  if (score === null || score <= 0) return null;

  // Honest qualitative bands (works for both cosine-scale ~0.15-0.40 and normalized 0-1)
  if (score >= 0.72) return "Top Match";
  if (score >= 0.50) return "Strong Match";
  if (score >= 0.28) return "Good Match";
  if (score >= 0.16) return "Similar Style";
  return "Related";
}

export function formatCategoryLabel(value: string): string {
  if (!value || value === "All") return "All";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function normalizeItems(rawItems: any): JewelleryItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item: any) => ({
    id: String(item.id ?? item.image ?? Math.random().toString(36).slice(2)),
    name: item.name || "Untitled Piece",
    category: item.category || "Jewellery",
    price: item.price || "Price on request",
    image: normalizeImageUrl(item),
    description: item.description || "Fine jewellery piece from the Aurum catalog.",
    material: item.material || item.metal || "Fine Metal",
    gemstone: item.gemstone || item.stone || undefined,
    confidence: typeof item.confidence === "number" ? item.confidence : undefined,
    score_label: typeof item.score_label === "string" ? item.score_label : undefined,
    raw_score: typeof item.raw_score === "number" ? item.raw_score : undefined,
    metal: typeof item.metal === "string" ? item.metal : undefined,
    stone: typeof item.stone === "string" ? item.stone : undefined,
    occasion: typeof item.occasion === "string" ? item.occasion : undefined,
    metadata: item.metadata && typeof item.metadata === "object" ? item.metadata : undefined,
  }));
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new ApiError(`Request timed out after ${timeoutMs}ms`, {
        isTimeout: true,
        userMessage:
          "The search service took too long to respond. Please try again in a moment.",
      });
    }
    throw new ApiError(err?.message || "Network error", {
      isNetworkError: true,
      userMessage: `Cannot connect to the Aurum backend at ${API_BASE_URL}. Please ensure the API server is running.`,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let detail = response.statusText || "Request failed";
  try {
    const body = await response.json();
    if (body?.detail) {
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } else if (body?.message) {
      detail = body.message;
    }
  } catch {
    // Keep statusText
  }

  let userMessage = detail;
  if (response.status === 413) {
    userMessage = "The uploaded image exceeds the server size limit (5 MB).";
  } else if (response.status === 415 || response.status === 400) {
    userMessage = detail || "Invalid search request. Please check your input and try again.";
  } else if (response.status === 503) {
    userMessage = "The search engine is still warming up. Please retry in a few seconds.";
  } else if (response.status >= 500) {
    userMessage = "The server encountered an unexpected error. Please try again.";
  }

  return new ApiError(detail, { status: response.status, userMessage });
}

function cleanFilterValue(value?: string): string | undefined {
  if (!value || value === "All" || !value.trim()) return undefined;
  return value.trim();
}

export const searchJewellery = async (
  query: string,
  image?: File | null,
  filters: SearchFilters = {}
): Promise<SearchResponse> => {
  const limit = filters.limit ?? 10;
  const category = cleanFilterValue(filters.category) ?? "All";
  const metal = cleanFilterValue(filters.metal);
  const stone = cleanFilterValue(filters.stone);
  const occasion = cleanFilterValue(filters.occasion);

  let response: Response;

  if (image) {
    const validationErr = validateImageFile(image);
    if (validationErr) {
      throw new ApiError(validationErr, { status: 400, userMessage: validationErr });
    }

    const formData = new FormData();
    formData.append("query", query || "");
    formData.append("file", image);
    formData.append("limit", String(limit));
    formData.append("category", category);
    if (metal) formData.append("metal", metal);
    if (stone) formData.append("stone", stone);
    if (occasion) formData.append("occasion", occasion);

    response = await fetchWithTimeout(
      `${API_BASE_URL}/api/search/upload`,
      {
        method: "POST",
        body: formData,
      },
      30000
    );
  } else {
    response = await fetchWithTimeout(
      `${API_BASE_URL}/api/search`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: query || "",
          image_data: null,
          limit,
          category,
          metal: metal ?? "All",
          stone: stone ?? "All",
          occasion: occasion ?? "All",
        }),
      },
      25000
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return {
    text: data?.text || "Here are curated recommendations based on your preferences.",
    items: normalizeItems(data?.items),
    intent_info: data?.intent_info,
    applied_filters: data?.applied_filters,
    total_candidates:
      typeof data?.total_candidates === "number" ? data.total_candidates : undefined,
  };
};

export const getCollection = async (
  filters: SearchFilters = {}
): Promise<SearchResponse> => {
  const params = new URLSearchParams();
  params.set("limit", String(filters.limit ?? 48));

  const category = cleanFilterValue(filters.category);
  const metal = cleanFilterValue(filters.metal);
  const stone = cleanFilterValue(filters.stone);
  const occasion = cleanFilterValue(filters.occasion);

  if (category) params.set("category", category);
  if (metal) params.set("metal", metal);
  if (stone) params.set("stone", stone);
  if (occasion) params.set("occasion", occasion);

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/collection?${params.toString()}`,
    { method: "GET" },
    15000
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return {
    text: data?.text || "Collection catalog",
    items: normalizeItems(data?.items),
    intent_info: data?.intent_info,
    applied_filters: data?.applied_filters,
    total_candidates:
      typeof data?.total_candidates === "number" ? data.total_candidates : undefined,
  };
};

export const getFilters = async (): Promise<FiltersResponse> => {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/filters`,
    { method: "GET" },
    10000
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  const ensureAll = (arr: unknown): FilterOption[] => {
    const normalized: FilterOption[] = [];
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        if (typeof entry === "string" && entry.trim()) {
          const v = entry.trim();
          normalized.push({ value: v, label: formatCategoryLabel(v) });
        } else if (
          entry &&
          typeof entry === "object" &&
          typeof (entry as any).value === "string" &&
          (entry as any).value.trim()
        ) {
          const v = (entry as any).value.trim();
          const label =
            typeof (entry as any).label === "string" && (entry as any).label.trim()
              ? (entry as any).label.trim()
              : formatCategoryLabel(v);
          const count =
            typeof (entry as any).count === "number" ? (entry as any).count : undefined;
          normalized.push({ value: v, label, count });
        }
      }
    }
    if (!normalized.some((opt) => opt.value === "All")) {
      return [{ value: "All", label: "All" }, ...normalized];
    }
    return normalized;
  };

  return {
    categories: ensureAll(data?.categories),
    metals: ensureAll(data?.metals),
    stones: ensureAll(data?.stones),
    occasions: ensureAll(data?.occasions),
    total_items: typeof data?.total_items === "number" ? data.total_items : 0,
  };
};

export const checkHealth = async (): Promise<HealthResponse> => {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/health`,
    { method: "GET" },
    6000
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return {
    status: String(data?.status ?? "unknown"),
    ready: Boolean(data?.ready),
    encoder_ready: Boolean(data?.encoder_ready),
    index_ready: Boolean(data?.index_ready),
    gemini_ready: Boolean(data?.gemini_ready),
    total_items: typeof data?.total_items === "number" ? data.total_items : 0,
  };
};
