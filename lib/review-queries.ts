import { apiClient, Review } from "@/lib/api";

export const reviewKeys = {
  all: ["reviews"] as const,
  admin: () => [...reviewKeys.all, "admin"] as const,
};

export async function fetchAdminReviews(): Promise<Review[]> {
  const response = await apiClient.getAdminReviews();

  if (response.error) {
    throw new Error(response.error);
  }

  const data = response.data as {
    success?: boolean;
    reviews?: Review[];
    message?: string;
  };

  if (!data?.reviews) {
    if (data?.success === false) {
      throw new Error(data.message || "Failed to load reviews");
    }
    return [];
  }

  return data.reviews;
}
