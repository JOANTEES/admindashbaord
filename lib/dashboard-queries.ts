import { apiClient, Admin, DashboardStats } from "@/lib/api";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  stats: () => [...dashboardKeys.all, "stats"] as const,
  admins: () => [...dashboardKeys.all, "admins"] as const,
};

const emptyStats: DashboardStats = {
  totalVisitors: 0,
  totalPurchases: 0,
  totalUsers: 0,
  totalBookings: 0,
  totalClothes: 0,
  activeAdmins: 0,
};

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const response = await apiClient.getDashboardStats();
  const data = response.data as { stats?: DashboardStats };

  if (data?.stats) {
    return {
      totalVisitors: data.stats.totalVisitors ?? 0,
      totalPurchases: data.stats.totalPurchases ?? 0,
      totalUsers: data.stats.totalUsers ?? 0,
      totalBookings: data.stats.totalBookings ?? 0,
      totalClothes: data.stats.totalClothes ?? 0,
      activeAdmins: data.stats.activeAdmins ?? 0,
    };
  }

  return emptyStats;
}

export async function fetchAdmins(): Promise<Admin[]> {
  const response = await apiClient.getAdmins();
  const data = response.data as {
    admins?: Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      role: string;
      status: string;
      createdAt: string;
    }>;
  };

  if (!data?.admins) return [];

  return data.admins.map((admin) => ({
    id: admin.id,
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    role: admin.role as Admin["role"],
    status: admin.status as Admin["status"],
    createdAt: admin.createdAt,
  }));
}
