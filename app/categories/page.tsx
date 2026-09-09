"use client";

export const dynamic = "force-dynamic";

import { useState, useMemo } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { IconPlus, IconLoader } from "@tabler/icons-react";
import { apiClient, Category } from "@/lib/api";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/protected-route";
import {
  CategoryStats,
  CategorySearchFilters,
  CategoryForm,
  CategoryTree,
  CategoryGrid,
  EmptyState,
} from "@/components/categories";
import {
  useCategoriesTreeQuery,
  useCategoriesFlatQuery,
  useInvalidateQueries,
} from "@/hooks/use-app-queries";

interface CategoryFormData {
  name: string;
  description: string;
  parentId: string;
  sortOrder: number;
}

function flattenCategories(categories: Category[]): Category[] {
  const flattened: Category[] = [];

  const flatten = (cats: Category[]) => {
    cats.forEach((cat) => {
      flattened.push(cat);
      if (cat.children && cat.children.length > 0) {
        flatten(cat.children);
      }
    });
  };

  flatten(categories);
  return flattened;
}

export default function CategoriesPage() {
  const invalidate = useInvalidateQueries();
  const { data: treeCategories = [], isPending: treePending } =
    useCategoriesTreeQuery();
  const { data: flatFromApi = [], isPending: flatPending } =
    useCategoriesFlatQuery();
  const categories = useMemo(
    () =>
      treeCategories.length > 0 && treeCategories.some((c) => c.children)
        ? flattenCategories(treeCategories)
        : treeCategories,
    [treeCategories]
  );
  const flatCategories =
    flatFromApi.length > 0 ? flatFromApi : categories;
  const isLoading =
    (treePending || flatPending) && categories.length === 0;
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [viewMode, setViewMode] = useState<"tree" | "flat">("tree");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isUpdatingCategory, setIsUpdatingCategory] = useState(false);
  const [isDeletingCategory, setIsDeletingCategory] = useState<string | null>(
    null
  );

  const refreshCategories = () => void invalidate.categories();

  const handleAddCategory = async (formData: CategoryFormData) => {
    try {
      setIsAddingCategory(true);
      const response = await apiClient.createCategory({
        name: formData.name,
        description: formData.description || undefined,
        parent_id:
          formData.parentId && formData.parentId !== "none"
            ? parseInt(formData.parentId)
            : undefined,
        sort_order: formData.sortOrder,
      });

      const possibleError = (response as unknown as { error?: string }).error;
      if (possibleError) {
        let message = possibleError;
        try {
          const parsed = JSON.parse(possibleError) as { message?: string };
          if (parsed.message) message = parsed.message;
        } catch {}
        throw new Error(message);
      }

      if (response.data) {
        toast.success("Category created successfully");
        setIsAddDialogOpen(false);
        refreshCategories();
      }
    } catch (error) {
      console.error("Error creating category:", error);
      toast.error("Failed to create category");
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      setIsDeletingCategory(id);
      const resp = await apiClient.deleteCategory(id);
      const possibleError = (resp as unknown as { error?: string }).error;
      if (possibleError) {
        let message = possibleError;
        try {
          const parsed = JSON.parse(possibleError) as { message?: string };
          if (parsed.message) message = parsed.message;
        } catch {}
        throw new Error(message);
      }
      toast.success("Category deleted successfully");
      refreshCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Failed to delete category");
    } finally {
      setIsDeletingCategory(null);
    }
  };

  const openEditDialog = (category: Category) => {
    setEditingCategory(category);
    setIsEditDialogOpen(true);
  };

  const handleUpdateCategory = async (formData: CategoryFormData) => {
    if (!editingCategory) return;
    try {
      setIsUpdatingCategory(true);
      const resp = await apiClient.updateCategory(editingCategory.id, {
        name: formData.name,
        description: formData.description || undefined,
        parent_id:
          formData.parentId && formData.parentId !== "none"
            ? parseInt(formData.parentId)
            : undefined,
        sort_order: formData.sortOrder,
      });
      const possibleError = (resp as unknown as { error?: string }).error;
      if (possibleError) {
        let message = possibleError;
        try {
          const parsed = JSON.parse(possibleError) as { message?: string };
          if (parsed.message) message = parsed.message;
        } catch {}
        throw new Error(message);
      }
      toast.success("Category updated successfully");
      setIsEditDialogOpen(false);
      setEditingCategory(null);
      refreshCategories();
    } catch (error) {
      console.error("Error updating category:", error);
      toast.error("Failed to update category");
    } finally {
      setIsUpdatingCategory(false);
    }
  };

  const toggleExpanded = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const getRootCategories = useMemo(() => {
    return categories.filter(
      (cat) => !cat.parentId || cat.parentId === null || cat.parentId === ""
    );
  }, [categories]);

  const getChildCategories = (parentId: string) => {
    return categories.filter((cat) => cat.parentId === parentId);
  };

  // Filter and sort categories
  const filteredAndSortedCategories = useMemo(() => {
    const sourceCategories =
      viewMode === "tree" ? getRootCategories : flatCategories;
    return sourceCategories
      .filter((category) => {
        const matchesSearch =
          category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (category.description &&
            category.description
              .toLowerCase()
              .includes(searchTerm.toLowerCase()));
        return matchesSearch;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "name":
            return a.name.localeCompare(b.name);
          case "sortOrder":
            return a.sortOrder - b.sortOrder;
          case "createdAt":
            return (
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );
          default:
            return 0;
        }
      });
  }, [viewMode, getRootCategories, flatCategories, searchTerm, sortBy]);

  const editInitialData = useMemo(
    () =>
      editingCategory
        ? {
            name: editingCategory.name || "",
            description: editingCategory.description || "",
            parentId: editingCategory.parentId || "none",
            sortOrder: editingCategory.sortOrder || 0,
          }
        : undefined,
    [editingCategory]
  );

  if (isLoading) {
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
                        <span>Loading categories...</span>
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
                        Category Management
                      </h1>
                      <p className="text-muted-foreground">
                        Manage hierarchical product categories
                      </p>
                    </div>
                    <Button onClick={() => setIsAddDialogOpen(true)}>
                      <IconPlus className="h-4 w-4 mr-2" />
                      Add Category
                    </Button>
                  </div>

                  <CategoryStats
                    totalCategories={flatCategories.length}
                    rootCategories={getRootCategories.length}
                    filteredCategories={filteredAndSortedCategories.length}
                    activeCategories={
                      flatCategories.filter((cat) => cat.isActive).length
                    }
                  />

                  <CategorySearchFilters
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    sortBy={sortBy}
                    setSortBy={setSortBy}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                  />

                  {viewMode === "tree" ? (
                    <CategoryTree
                      categories={filteredAndSortedCategories}
                      expandedCategories={expandedCategories}
                      onToggleExpanded={toggleExpanded}
                      onEdit={openEditDialog}
                      onDelete={handleDeleteCategory}
                      isDeleting={isDeletingCategory}
                      getChildCategories={getChildCategories}
                    />
                  ) : (
                    <CategoryGrid
                      categories={filteredAndSortedCategories}
                      onEdit={openEditDialog}
                      onDelete={handleDeleteCategory}
                      isDeleting={isDeletingCategory}
                    />
                  )}

                  {filteredAndSortedCategories.length === 0 && (
                    <EmptyState
                      searchTerm={searchTerm}
                      onAddCategory={() => setIsAddDialogOpen(true)}
                    />
                  )}

                  <CategoryForm
                    isOpen={isAddDialogOpen}
                    onClose={() => setIsAddDialogOpen(false)}
                    onSubmit={handleAddCategory}
                    isLoading={isAddingCategory}
                    title="Add New Category"
                    description="Create a new category for your products."
                    submitText="Create Category"
                    flatCategories={flatCategories}
                  />

                  <CategoryForm
                    isOpen={isEditDialogOpen}
                    onClose={() => setIsEditDialogOpen(false)}
                    onSubmit={handleUpdateCategory}
                    isLoading={isUpdatingCategory}
                    title="Edit Category"
                    description="Update category information and save changes."
                    submitText="Update Category"
                    initialData={editInitialData}
                    flatCategories={flatCategories}
                    editingCategory={editingCategory}
                  />
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
