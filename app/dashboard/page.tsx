"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  IconUsers,
  IconShoppingCart,
  IconCalendar,
  IconPackage,
  IconUserCheck,
  IconPlus,
  IconTrash,
  IconToggleRight,
  IconToggleLeft,
  IconLoader,
  IconRefresh,
} from "@tabler/icons-react";
import { apiClient } from "@/lib/api";
import {
  dashboardKeys,
  fetchDashboardStats,
  fetchAdmins,
} from "@/lib/dashboard-queries";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/protected-route";
import { EarningsKpis } from "@/components/earnings-kpis";
import { EarningsReport } from "@/components/earnings-report";
import { TopProducts } from "@/components/top-products";
import { earningsKeys } from "@/lib/earnings";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  role: "admin" as "admin" | "moderator",
  password: "",
};

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const {
    data: stats,
    isPending: statsPending,
    isFetching: statsFetching,
    isError: statsError,
  } = useQuery({
    queryKey: dashboardKeys.stats(),
    queryFn: fetchDashboardStats,
    staleTime: 45_000,
    refetchInterval: 45_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });

  const {
    data: admins = [],
    isPending: adminsPending,
    isFetching: adminsFetching,
    isError: adminsError,
  } = useQuery({
    queryKey: dashboardKeys.admins(),
    queryFn: fetchAdmins,
    staleTime: 45_000,
    refetchInterval: 45_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });

  const invalidateDashboard = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() }),
      queryClient.invalidateQueries({ queryKey: dashboardKeys.admins() }),
      queryClient.invalidateQueries({ queryKey: earningsKeys.all }),
    ]);

  const addAdminMutation = useMutation({
    mutationFn: () => apiClient.addAdmin(formData),
    onSuccess: (response) => {
      if (response.data) {
        toast.success("Admin added successfully");
        setIsAddDialogOpen(false);
        setFormData(emptyForm);
        void invalidateDashboard();
      }
    },
    onError: (error) => {
      console.error("Error adding admin:", error);
      toast.error("Failed to add admin");
    },
  });

  const deleteAdminMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteAdmin(id),
    onSuccess: (response) => {
      if (response.data) {
        toast.success("Admin deleted successfully");
        void invalidateDashboard();
      }
    },
    onError: (error) => {
      console.error("Error deleting admin:", error);
      toast.error("Failed to delete admin");
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "active" | "inactive";
    }) => {
      const newStatus = status === "active" ? "inactive" : "active";
      return apiClient.updateAdminStatus(id, newStatus).then(() => newStatus);
    },
    onSuccess: (newStatus) => {
      toast.success(`Admin status updated to ${newStatus}`);
      void invalidateDashboard();
    },
    onError: (error) => {
      console.error("Error updating admin status:", error);
      toast.error("Failed to update admin status");
    },
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "super_admin":
        return <Badge variant="destructive">Super Admin</Badge>;
      case "admin":
        return <Badge variant="default">Admin</Badge>;
      case "moderator":
        return <Badge variant="secondary">Moderator</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    return status === "active" ? (
      <Badge variant="default" className="bg-green-500">
        Active
      </Badge>
    ) : (
      <Badge variant="secondary">Inactive</Badge>
    );
  };

  const statsData = [
    {
      title: "Total Visitors",
      value: stats?.totalVisitors?.toLocaleString() || "0",
      icon: IconUsers,
      description: "Total website visitors",
    },
    {
      title: "Total Purchases",
      value: stats?.totalPurchases?.toLocaleString() || "0",
      icon: IconShoppingCart,
      description: "Total orders placed",
    },
    {
      title: "Total Users",
      value: stats?.totalUsers?.toLocaleString() || "0",
      icon: IconUserCheck,
      description: "Registered users",
    },
    {
      title: "Total Bookings",
      value: stats?.totalBookings?.toLocaleString() || "0",
      icon: IconCalendar,
      description: "Event bookings",
    },
    {
      title: "Total Products",
      value: stats?.totalClothes?.toLocaleString() || "0",
      icon: IconPackage,
      description: "Total products in inventory",
    },
    {
      title: "Active Admins",
      value: stats?.activeAdmins?.toLocaleString() || "0",
      icon: IconUsers,
      description: "Active administrators",
    },
  ];

  const isInitialLoading = statsPending && !stats;
  const isBackgroundRefreshing =
    (statsFetching || adminsFetching) && !isInitialLoading;
  const deletingAdminId =
    deleteAdminMutation.isPending && deleteAdminMutation.variables
      ? deleteAdminMutation.variables
      : null;
  const updatingStatusId =
    toggleStatusMutation.isPending && toggleStatusMutation.variables
      ? toggleStatusMutation.variables.id
      : null;

  if (isInitialLoading) {
    return (
      <ProtectedRoute>
        <SidebarProvider
          style={
            {
              "--sidebar-width": "calc(var(--spacing) * 72)",
              "--header-height": "calc(var(--spacing) * 12)",
            } as React.CSSProperties
          }
        >
          <AppSidebar variant="inset" />
          <SidebarInset>
            <SiteHeader />
            <div className="flex flex-1 flex-col">
              <div className="@container/main flex flex-1 flex-col gap-2">
                <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                  <div className="px-4 lg:px-6">
                    <div className="flex items-center justify-center h-64">
                      <div className="flex items-center gap-2">
                        <IconLoader className="h-6 w-6 animate-spin" />
                        <span>Loading dashboard...</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="px-4 lg:px-6">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h1 className="text-3xl font-bold text-foreground">
                        Dashboard
                      </h1>
                      <p className="text-muted-foreground">
                        Welcome to your admin dashboard
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isBackgroundRefreshing && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <IconLoader className="h-3 w-3 animate-spin" />
                          Updating...
                        </span>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void invalidateDashboard()}
                        disabled={isBackgroundRefreshing}
                      >
                        <IconRefresh
                          className={`h-4 w-4 mr-2 ${
                            isBackgroundRefreshing ? "animate-spin" : ""
                          }`}
                        />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  {(statsError || adminsError) && (
                    <Card className="mb-6 border-destructive/50">
                      <CardContent className="pt-6 flex items-center justify-between gap-4">
                        <p className="text-sm text-destructive">
                          Failed to load some dashboard data. Showing cached
                          values when available.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void invalidateDashboard()}
                        >
                          Retry
                        </Button>
                      </CardContent>
                    </Card>
                  )}

                  {/* Earnings KPIs (paid orders) */}
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold mb-3">Earnings</h2>
                    <EarningsKpis />
                    <div className="mt-4 grid gap-4 @5xl/main:grid-cols-[2fr_1fr]">
                      <EarningsReport />
                      <TopProducts />
                    </div>
                  </div>

                  {/* Stats Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {statsData.map((stat) => (
                      <Card key={stat.title}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">
                            {stat.title}
                          </CardTitle>
                          <stat.icon className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">{stat.value}</div>
                          <p className="text-xs text-muted-foreground">
                            {stat.description}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Admin Management Section */}
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle>Admin Management</CardTitle>
                          <CardDescription>
                            Manage your admin users and their permissions
                          </CardDescription>
                        </div>
                        <Dialog
                          open={isAddDialogOpen}
                          onOpenChange={setIsAddDialogOpen}
                        >
                          <DialogTrigger asChild>
                            <Button>
                              <IconPlus className="h-4 w-4 mr-2" />
                              Add Admin
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add New Admin</DialogTitle>
                              <DialogDescription>
                                Create a new admin account with specific
                                permissions.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="name">Full Name</Label>
                                <Input
                                  id="name"
                                  value={formData.name}
                                  onChange={(e) =>
                                    setFormData({
                                      ...formData,
                                      name: e.target.value,
                                    })
                                  }
                                  placeholder="Enter full name"
                                />
                              </div>
                              <div>
                                <Label htmlFor="email">Email</Label>
                                <Input
                                  id="email"
                                  type="email"
                                  value={formData.email}
                                  onChange={(e) =>
                                    setFormData({
                                      ...formData,
                                      email: e.target.value,
                                    })
                                  }
                                  placeholder="Enter email address"
                                />
                              </div>
                              <div>
                                <Label htmlFor="phone">Phone</Label>
                                <Input
                                  id="phone"
                                  value={formData.phone}
                                  onChange={(e) =>
                                    setFormData({
                                      ...formData,
                                      phone: e.target.value,
                                    })
                                  }
                                  placeholder="Enter phone number"
                                />
                              </div>
                              <div>
                                <Label htmlFor="role">Role</Label>
                                <Select
                                  value={formData.role}
                                  onValueChange={(
                                    value: "admin" | "moderator"
                                  ) =>
                                    setFormData({ ...formData, role: value })
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="moderator">
                                      Moderator
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="password">Password</Label>
                                <Input
                                  id="password"
                                  type="password"
                                  value={formData.password}
                                  onChange={(e) =>
                                    setFormData({
                                      ...formData,
                                      password: e.target.value,
                                    })
                                  }
                                  placeholder="Enter password"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button
                                variant="outline"
                                onClick={() => setIsAddDialogOpen(false)}
                              >
                                Cancel
                              </Button>
                              <Button
                                onClick={() => addAdminMutation.mutate()}
                                disabled={addAdminMutation.isPending}
                              >
                                {addAdminMutation.isPending ? (
                                  <>
                                    <IconLoader className="h-4 w-4 mr-2 animate-spin" />
                                    Adding...
                                  </>
                                ) : (
                                  "Add Admin"
                                )}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {adminsPending && admins.length === 0 ? (
                        <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
                          <IconLoader className="h-5 w-5 animate-spin" />
                          Loading admins...
                        </div>
                      ) : admins.length === 0 ? (
                        <div className="text-center py-8">
                          <IconUsers className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h3 className="text-lg font-medium mb-2">
                            No admins found
                          </h3>
                          <p className="text-muted-foreground mb-4">
                            Add your first admin to get started
                          </p>
                          <Button onClick={() => setIsAddDialogOpen(true)}>
                            <IconPlus className="h-4 w-4 mr-2" />
                            Add Admin
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {admins.map((admin) => (
                            <div
                              key={admin.id}
                              className="flex items-center justify-between p-4 border rounded-lg"
                            >
                              <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                                  <IconUsers className="h-5 w-5 text-primary-foreground" />
                                </div>
                                <div>
                                  <h4 className="font-medium">{admin.name}</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {admin.email}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {admin.phone}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                {getRoleBadge(admin.role)}
                                {getStatusBadge(admin.status)}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    toggleStatusMutation.mutate({
                                      id: admin.id,
                                      status: admin.status,
                                    })
                                  }
                                  disabled={updatingStatusId === admin.id}
                                >
                                  {updatingStatusId === admin.id ? (
                                    <IconLoader className="h-4 w-4 animate-spin" />
                                  ) : admin.status === "active" ? (
                                    <IconToggleRight className="h-4 w-4" />
                                  ) : (
                                    <IconToggleLeft className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    deleteAdminMutation.mutate(admin.id)
                                  }
                                  disabled={deletingAdminId === admin.id}
                                  className="text-red-500 hover:text-red-700"
                                >
                                  {deletingAdminId === admin.id ? (
                                    <IconLoader className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <IconTrash className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
