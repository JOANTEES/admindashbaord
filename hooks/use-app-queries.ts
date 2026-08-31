"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchBookingsList,
  fetchBrandsList,
  fetchCategoriesFlat,
  fetchCategoriesTree,
  fetchDeliveryZonesList,
  fetchOrdersList,
  fetchPaymentsList,
  fetchPickupLocationsList,
  fetchProductDetail,
  fetchProductsList,
  fetchUsersList,
  fetchAppSettings,
  queryKeys,
} from "@/lib/queries";

const keepPrevious = <T,>(previous: T | undefined) => previous;

export function useProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.list(),
    queryFn: fetchProductsList,
    staleTime: 60_000,
    placeholderData: keepPrevious,
  });
}

export function useProductQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => fetchProductDetail(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    placeholderData: keepPrevious,
  });
}

export function useBrandsQuery() {
  return useQuery({
    queryKey: queryKeys.brands.list(),
    queryFn: fetchBrandsList,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function useCategoriesTreeQuery() {
  return useQuery({
    queryKey: queryKeys.categories.tree(),
    queryFn: fetchCategoriesTree,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function useCategoriesFlatQuery() {
  return useQuery({
    queryKey: queryKeys.categories.flat(),
    queryFn: fetchCategoriesFlat,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function useBookingsQuery() {
  return useQuery({
    queryKey: queryKeys.bookings.list(),
    queryFn: fetchBookingsList,
    staleTime: 30_000,
    placeholderData: keepPrevious,
  });
}

export function useOrdersQuery() {
  return useQuery({
    queryKey: queryKeys.orders.list(),
    queryFn: fetchOrdersList,
    staleTime: 20_000,
    placeholderData: keepPrevious,
  });
}

export function useUsersQuery() {
  return useQuery({
    queryKey: queryKeys.users.list(),
    queryFn: fetchUsersList,
    staleTime: 45_000,
    placeholderData: keepPrevious,
  });
}

export function usePaymentsQuery() {
  return useQuery({
    queryKey: queryKeys.payments.list(),
    queryFn: fetchPaymentsList,
    staleTime: 30_000,
    placeholderData: keepPrevious,
  });
}

export function useDeliveryZonesQuery() {
  return useQuery({
    queryKey: queryKeys.deliveryZones.list(),
    queryFn: fetchDeliveryZonesList,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function usePickupLocationsQuery() {
  return useQuery({
    queryKey: queryKeys.pickupLocations.list(),
    queryFn: fetchPickupLocationsList,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function useAppSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.settings.app(),
    queryFn: fetchAppSettings,
    staleTime: 120_000,
    placeholderData: keepPrevious,
  });
}

export function useInvalidateQueries() {
  const queryClient = useQueryClient();
  return {
    products: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
    brands: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all }),
    categories: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
    bookings: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all }),
    orders: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
    users: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
    payments: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.payments.all }),
    deliveryZones: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.deliveryZones.all,
      }),
    pickupLocations: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.pickupLocations.all,
      }),
    settings: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.all }),
  };
}
