import type { QueryClient } from "@tanstack/react-query";
import { apiClient, Brand, Category, Product, ProductsResponse } from "@/lib/api";
import {
  dashboardKeys,
  fetchAdmins,
  fetchDashboardStats,
} from "@/lib/dashboard-queries";
import { fetchAdminReviews, reviewKeys } from "@/lib/review-queries";

export function assertOk<T>(
  response: { data: T; error?: string },
  fallback = "Request failed"
): T {
  if (response.error) {
    throw new Error(response.error);
  }
  return response.data;
}

export const queryKeys = {
  dashboard: dashboardKeys,
  reviews: reviewKeys,
  products: {
    all: ["products"] as const,
    list: () => [...queryKeys.products.all, "list"] as const,
    detail: (id: string) => [...queryKeys.products.all, "detail", id] as const,
  },
  brands: {
    all: ["brands"] as const,
    list: () => [...queryKeys.brands.all, "list"] as const,
  },
  categories: {
    all: ["categories"] as const,
    tree: () => [...queryKeys.categories.all, "tree"] as const,
    flat: () => [...queryKeys.categories.all, "flat"] as const,
  },
  bookings: {
    all: ["bookings"] as const,
    list: () => [...queryKeys.bookings.all, "list"] as const,
  },
  orders: {
    all: ["orders"] as const,
    list: () => [...queryKeys.orders.all, "list"] as const,
    detail: (id: string) => [...queryKeys.orders.all, "detail", id] as const,
  },
  users: {
    all: ["users"] as const,
    list: () => [...queryKeys.users.all, "list"] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: () => [...queryKeys.payments.all, "list"] as const,
  },
  deliveryZones: {
    all: ["delivery-zones"] as const,
    list: () => [...queryKeys.deliveryZones.all, "list"] as const,
  },
  pickupLocations: {
    all: ["pickup-locations"] as const,
    list: () => [...queryKeys.pickupLocations.all, "list"] as const,
  },
  settings: {
    all: ["settings"] as const,
    app: () => [...queryKeys.settings.all, "app"] as const,
  },
} as const;

export type ProductsListData = {
  products: Product[];
  inventorySummary: ProductsResponse["inventorySummary"] | null;
};

export async function fetchProductDetail(id: string): Promise<Product> {
  const data = assertOk(await apiClient.getProductById(id)) as {
    product?: Product;
  };
  if (data.product) return data.product;
  return data as unknown as Product;
}

export async function fetchProductsList(): Promise<ProductsListData> {
  const data = assertOk(await apiClient.getProducts()) as ProductsResponse & {
    products?: Product[];
  };

  if (Array.isArray(data)) {
    return { products: data as unknown as Product[], inventorySummary: null };
  }

  return {
    products: data.products ?? [],
    inventorySummary: data.inventorySummary ?? null,
  };
}

export async function fetchBrandsList(): Promise<Brand[]> {
  const data = assertOk(await apiClient.getBrands()) as {
    brands?: Brand[];
  };
  if (Array.isArray(data)) return data as unknown as Brand[];
  return data.brands ?? [];
}

export async function fetchCategoriesTree(): Promise<Category[]> {
  const data = assertOk(await apiClient.getCategories()) as {
    categories?: Category[];
  };
  if (Array.isArray(data)) return data as unknown as Category[];
  return data.categories ?? [];
}

export async function fetchCategoriesFlat(): Promise<Category[]> {
  const data = assertOk(await apiClient.getCategoriesFlat()) as {
    categories?: Category[];
  };
  if (Array.isArray(data)) return data as unknown as Category[];
  return data.categories ?? [];
}

export async function fetchBookingsList() {
  const data = assertOk(await apiClient.getBookings()) as {
    bookings?: unknown[];
  };
  return data.bookings ?? (Array.isArray(data) ? data : []);
}

export async function fetchOrdersList() {
  const response = await apiClient.getOrders({ page: 1, limit: 50 });
  const data = assertOk(response) as { orders?: Record<string, unknown>[] };
  return data.orders ?? [];
}

export async function fetchUsersList() {
  const data = assertOk(await apiClient.getUsers()) as {
    users?: unknown[];
  };
  return data.users ?? (Array.isArray(data) ? data : []);
}

export async function fetchPaymentsList() {
  const data = assertOk(await apiClient.getPayments()) as {
    payments?: unknown[];
  };
  return data.payments ?? (Array.isArray(data) ? data : []);
}

export async function fetchDeliveryZonesList() {
  const data = assertOk(await apiClient.getDeliveryZones()) as {
    deliveryZones?: unknown[];
    zones?: unknown[];
  };
  return data.deliveryZones ?? data.zones ?? (Array.isArray(data) ? data : []);
}

export async function fetchPickupLocationsList() {
  const data = assertOk(await apiClient.getPickupLocations()) as {
    locations?: unknown[];
    pickupLocations?: unknown[];
  };
  return (
    data.locations ??
    data.pickupLocations ??
    (Array.isArray(data) ? data : [])
  );
}

export async function fetchAppSettings() {
  return assertOk(await apiClient.getAppSettings());
}

/** Warm cache after login / on app load for the most visited routes */
export function prefetchCommonAppData(queryClient: QueryClient) {
  const prefetch = <T,>(
    queryKey: readonly unknown[],
    queryFn: () => Promise<T>,
    staleTime = 60_000
  ) =>
    queryClient.prefetchQuery({
      queryKey,
      queryFn,
      staleTime,
    });

  void prefetch(dashboardKeys.stats(), fetchDashboardStats, 60_000);
  void prefetch(dashboardKeys.admins(), fetchAdmins, 60_000);
  void prefetch(queryKeys.products.list(), fetchProductsList, 60_000);
  void prefetch(queryKeys.brands.list(), fetchBrandsList, 120_000);
  void prefetch(queryKeys.categories.flat(), fetchCategoriesFlat, 120_000);
  void prefetch(queryKeys.orders.list(), fetchOrdersList, 20_000);
}

/** Prefetch map used by sidebar hover for instant navigation */
export const routePrefetchers: Record<
  string,
  (qc: {
    prefetchQuery: (opts: {
      queryKey: readonly unknown[];
      queryFn: () => Promise<unknown>;
      staleTime?: number;
    }) => Promise<void>;
  }) => void
> = {
  "/dashboard": (qc) => {
    void qc.prefetchQuery({
      queryKey: dashboardKeys.stats(),
      queryFn: fetchDashboardStats,
      staleTime: 60_000,
    });
    void qc.prefetchQuery({
      queryKey: dashboardKeys.admins(),
      queryFn: fetchAdmins,
      staleTime: 60_000,
    });
  },
  "/clothes": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.products.list(),
      queryFn: fetchProductsList,
      staleTime: 60_000,
    });
    void qc.prefetchQuery({
      queryKey: queryKeys.brands.list(),
      queryFn: fetchBrandsList,
      staleTime: 120_000,
    });
    void qc.prefetchQuery({
      queryKey: queryKeys.categories.flat(),
      queryFn: fetchCategoriesFlat,
      staleTime: 120_000,
    });
  },
  "/sash": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.products.list(),
      queryFn: fetchProductsList,
      staleTime: 60_000,
    });
    void qc.prefetchQuery({
      queryKey: queryKeys.brands.list(),
      queryFn: fetchBrandsList,
      staleTime: 120_000,
    });
    void qc.prefetchQuery({
      queryKey: queryKeys.categories.flat(),
      queryFn: fetchCategoriesFlat,
      staleTime: 120_000,
    });
  },
  "/brands": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.brands.list(),
      queryFn: fetchBrandsList,
      staleTime: 120_000,
    });
  },
  "/categories": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.categories.tree(),
      queryFn: fetchCategoriesTree,
      staleTime: 120_000,
    });
    void qc.prefetchQuery({
      queryKey: queryKeys.categories.flat(),
      queryFn: fetchCategoriesFlat,
      staleTime: 120_000,
    });
  },
  "/bookings": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.bookings.list(),
      queryFn: fetchBookingsList,
      staleTime: 30_000,
    });
  },
  "/orders": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.orders.list(),
      queryFn: fetchOrdersList,
      staleTime: 20_000,
    });
  },
  "/customers": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.users.list(),
      queryFn: fetchUsersList,
      staleTime: 45_000,
    });
  },
  "/users": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.users.list(),
      queryFn: fetchUsersList,
      staleTime: 45_000,
    });
  },
  "/payments": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.payments.list(),
      queryFn: fetchPaymentsList,
      staleTime: 30_000,
    });
  },
  "/delivery-zones": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.deliveryZones.list(),
      queryFn: fetchDeliveryZonesList,
      staleTime: 120_000,
    });
  },
  "/pickup-locations": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.pickupLocations.list(),
      queryFn: fetchPickupLocationsList,
      staleTime: 120_000,
    });
  },
  "/reviews": (qc) => {
    void qc.prefetchQuery({
      queryKey: reviewKeys.admin(),
      queryFn: fetchAdminReviews,
      staleTime: 20_000,
    });
  },
  "/settings": (qc) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.settings.app(),
      queryFn: fetchAppSettings,
      staleTime: 120_000,
    });
  },
};
