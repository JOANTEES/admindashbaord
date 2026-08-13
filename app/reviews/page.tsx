"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/dialog";
import {
  IconStar,
  IconStarFilled,
  IconSearch,
  IconCheck,
  IconTrash,
  IconLoader,
  IconRefresh,
  IconFlag,
  IconMessage,
} from "@tabler/icons-react";
import { apiClient, Review } from "@/lib/api";
import { fetchAdminReviews, reviewKeys } from "@/lib/review-queries";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/protected-route";

type ReviewFilter = "all" | "pending" | "approved" | "flagged";

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) =>
        i < rating ? (
          <IconStarFilled key={i} className="h-4 w-4 text-yellow-500" />
        ) : (
          <IconStar key={i} className="h-4 w-4 text-muted-foreground" />
        )
      )}
      <span className="ml-1 text-sm text-muted-foreground">({rating})</span>
    </div>
  );
}

function reviewStatus(review: Review): "pending" | "approved" | "flagged" {
  if (review.is_flagged) return "flagged";
  if (review.is_approved) return "approved";
  return "pending";
}

function StatusBadge({ review }: { review: Review }) {
  const status = reviewStatus(review);
  if (status === "flagged") {
    return (
      <Badge variant="destructive" className="gap-1">
        <IconFlag className="h-3 w-3" />
        Flagged
      </Badge>
    );
  }
  if (status === "approved") {
    return (
      <Badge className="bg-green-500 gap-1">
        <IconCheck className="h-3 w-3" />
        Approved
      </Badge>
    );
  }
  return <Badge variant="secondary">Pending</Badge>;
}

export default function ReviewsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);

  const {
    data: reviews = [],
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: reviewKeys.admin(),
    queryFn: fetchAdminReviews,
    staleTime: 15_000,
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiClient.approveReview(id);
      if (response.error) throw new Error(response.error);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Review approved");
      void queryClient.invalidateQueries({ queryKey: reviewKeys.admin() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to approve review");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiClient.deleteReview(id);
      if (response.error) throw new Error(response.error);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Review deleted");
      setReviewToDelete(null);
      void queryClient.invalidateQueries({ queryKey: reviewKeys.admin() });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete review");
    },
  });

  const counts = useMemo(() => {
    return {
      all: reviews.length,
      pending: reviews.filter((r) => reviewStatus(r) === "pending").length,
      approved: reviews.filter((r) => reviewStatus(r) === "approved").length,
      flagged: reviews.filter((r) => reviewStatus(r) === "flagged").length,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return reviews
      .filter((review) => {
        const status = reviewStatus(review);
        if (filter !== "all" && status !== filter) return false;
        if (!term) return true;
        const name = (
          review.display_name ||
          review.guest_name ||
          ""
        ).toLowerCase();
        return (
          name.includes(term) ||
          review.review_text.toLowerCase().includes(term) ||
          (review.flag_reason || "").toLowerCase().includes(term)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [reviews, filter, searchTerm]);

  const approvingId =
    approveMutation.isPending && approveMutation.variables != null
      ? approveMutation.variables
      : null;
  const deletingId =
    deleteMutation.isPending && deleteMutation.variables != null
      ? deleteMutation.variables
      : null;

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
                  <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
                    <div>
                      <h1 className="text-3xl font-bold text-foreground">
                        Reviews
                      </h1>
                      <p className="text-muted-foreground">
                        Moderate customer reviews — approve, unflag, or delete
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isFetching && !isPending && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <IconLoader className="h-3 w-3 animate-spin" />
                          Updating...
                        </span>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                      >
                        <IconRefresh
                          className={`h-4 w-4 mr-2 ${
                            isFetching ? "animate-spin" : ""
                          }`}
                        />
                        Refresh
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {(
                      [
                        ["all", "Total", counts.all],
                        ["pending", "Pending", counts.pending],
                        ["approved", "Approved", counts.approved],
                        ["flagged", "Flagged", counts.flagged],
                      ] as const
                    ).map(([key, label, value]) => (
                      <Card
                        key={key}
                        className={`cursor-pointer transition-colors ${
                          filter === key ? "ring-2 ring-primary" : ""
                        }`}
                        onClick={() => setFilter(key)}
                      >
                        <CardContent className="pt-6 text-center">
                          <div className="text-2xl font-bold">{value}</div>
                          <div className="text-sm text-muted-foreground">
                            {label}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle>Search & Filter</CardTitle>
                      <CardDescription>
                        Find reviews by author, text, or flag reason
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                          <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            placeholder="Search reviews..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                        <Select
                          value={filter}
                          onValueChange={(v: ReviewFilter) => setFilter(v)}
                        >
                          <SelectTrigger className="w-full md:w-48">
                            <SelectValue placeholder="Filter" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All reviews</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="approved">Approved</SelectItem>
                            <SelectItem value="flagged">Flagged</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>

                  {isPending ? (
                    <Card>
                      <CardContent className="flex items-center justify-center py-16 gap-2">
                        <IconLoader className="h-6 w-6 animate-spin" />
                        <span>Loading reviews...</span>
                      </CardContent>
                    </Card>
                  ) : isError ? (
                    <Card className="border-destructive/50">
                      <CardContent className="py-8 flex items-center justify-between gap-4">
                        <p className="text-sm text-destructive">
                          {(error as Error)?.message ||
                            "Failed to load reviews"}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void refetch()}
                        >
                          Retry
                        </Button>
                      </CardContent>
                    </Card>
                  ) : filteredReviews.length === 0 ? (
                    <Card>
                      <CardContent className="text-center py-12">
                        <IconMessage className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-medium mb-2">
                          No reviews found
                        </h3>
                        <p className="text-muted-foreground">
                          {searchTerm || filter !== "all"
                            ? "Try adjusting your search or filter"
                            : "Customer reviews will appear here"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {filteredReviews.map((review) => {
                        const needsAction =
                          !review.is_approved || review.is_flagged;
                        return (
                          <Card key={review.id}>
                            <CardContent className="pt-6">
                              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                <div className="space-y-2 flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-semibold">
                                      {review.display_name ||
                                        review.guest_name ||
                                        "Anonymous"}
                                    </h3>
                                    <StatusBadge review={review} />
                                    {review.is_authenticated_user ? (
                                      <Badge variant="outline">User</Badge>
                                    ) : (
                                      <Badge variant="outline">Guest</Badge>
                                    )}
                                  </div>
                                  <StarRating rating={review.rating} />
                                  <p className="text-sm whitespace-pre-wrap break-words">
                                    {review.review_text}
                                  </p>
                                  {review.flag_reason && (
                                    <p className="text-sm text-destructive">
                                      Flag reason: {review.flag_reason}
                                    </p>
                                  )}
                                  <p className="text-xs text-muted-foreground">
                                    {new Date(
                                      review.created_at
                                    ).toLocaleString()}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {needsAction && (
                                    <Button
                                      size="sm"
                                      onClick={() =>
                                        approveMutation.mutate(review.id)
                                      }
                                      disabled={approvingId === review.id}
                                    >
                                      {approvingId === review.id ? (
                                        <IconLoader className="h-4 w-4 mr-2 animate-spin" />
                                      ) : (
                                        <IconCheck className="h-4 w-4 mr-2" />
                                      )}
                                      {review.is_flagged
                                        ? "Approve / Unflag"
                                        : "Approve"}
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-red-500 hover:text-red-700"
                                    onClick={() => setReviewToDelete(review)}
                                    disabled={deletingId === review.id}
                                  >
                                    {deletingId === review.id ? (
                                      <IconLoader className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <IconTrash className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>

      <Dialog
        open={!!reviewToDelete}
        onOpenChange={(open) => {
          if (!open) setReviewToDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete review?</DialogTitle>
            <DialogDescription>
              This permanently deletes the review from{" "}
              {reviewToDelete?.display_name ||
                reviewToDelete?.guest_name ||
                "this user"}
              . This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReviewToDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (reviewToDelete) {
                  deleteMutation.mutate(reviewToDelete.id);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <>
                  <IconLoader className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
