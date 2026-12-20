"use client";

// Inbox for messages sent from the website contact form (joantee.com/contact).

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  IconArchive,
  IconCheck,
  IconLoader,
  IconMail,
  IconMailOpened,
  IconRefresh,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import { toast } from "sonner";

import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { ProtectedRoute } from "@/components/protected-route";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  apiClient,
  type ContactMessage,
  type ContactMessageStatus,
} from "@/lib/api";

type Filter = ContactMessageStatus | "all";

const messageKeys = {
  all: ["contact-messages"] as const,
  list: (status: Filter, search: string) =>
    [...messageKeys.all, status, search] as const,
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "read", label: "Read" },
  { key: "replied", label: "Replied" },
  { key: "archived", label: "Archived" },
];

function StatusBadge({ status }: { status: ContactMessageStatus }) {
  if (status === "new") return <Badge>New</Badge>;
  if (status === "replied")
    return (
      <Badge variant="outline" className="gap-1">
        <IconCheck className="h-3 w-3" /> Replied
      </Badge>
    );
  if (status === "archived") return <Badge variant="secondary">Archived</Badge>;
  return <Badge variant="outline">Read</Badge>;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function MessagesPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [toDelete, setToDelete] = useState<ContactMessage | null>(null);

  // Debounce the search box so each keystroke isn't a request.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isPending, isFetching, isError, error, refetch } = useQuery({
    queryKey: messageKeys.list(filter, search),
    queryFn: async () => {
      const res = await apiClient.getContactMessages({ status: filter, search });
      if (res.error) throw new Error(res.error);
      return res.data;
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });

  const messages = data?.messages ?? [];
  const counts = data?.counts ?? { new: 0, read: 0, replied: 0, archived: 0 };
  const totalCount = counts.new + counts.read + counts.replied + counts.archived;

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: ContactMessageStatus }) => {
      const res = await apiClient.updateContactMessageStatus(id, status);
      if (res.error) throw new Error(res.error);
      return { id, status };
    },
    onSuccess: ({ id, status }) => {
      setSelected((s) => (s && s.id === id ? { ...s, status } : s));
      void queryClient.invalidateQueries({ queryKey: messageKeys.all });
    },
    onError: (err: Error) => toast.error(err.message || "Failed to update message"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiClient.deleteContactMessage(id);
      if (res.error) throw new Error(res.error);
    },
    onSuccess: () => {
      toast.success("Message deleted");
      setToDelete(null);
      setSelected(null);
      void queryClient.invalidateQueries({ queryKey: messageKeys.all });
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete message"),
  });

  const openMessage = (m: ContactMessage) => {
    setSelected(m);
    if (m.status === "new") statusMutation.mutate({ id: m.id, status: "read" });
  };

  const replyHref = (m: ContactMessage) =>
    `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(
      `Re: ${m.subject || "Your message to JoanTee"}`
    )}`;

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
                <div className="px-4 lg:px-6 space-y-6">
                  <div className="flex justify-between items-center gap-4 flex-wrap">
                    <div>
                      <h1 className="text-3xl font-bold text-foreground">Messages</h1>
                      <p className="text-muted-foreground">
                        Messages sent from the contact form on joantee.com
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                    >
                      <IconRefresh className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
                      Refresh
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {FILTERS.map(({ key, label }) => {
                      const n = key === "all" ? totalCount : counts[key];
                      return (
                        <Button
                          key={key}
                          size="sm"
                          variant={filter === key ? "default" : "outline"}
                          onClick={() => setFilter(key)}
                        >
                          {label}
                          <span className="ml-1.5 tabular-nums opacity-70">{n}</span>
                        </Button>
                      );
                    })}
                    <div className="relative ml-auto w-full sm:w-72">
                      <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Search name, email, text…"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className="pl-9"
                        aria-label="Search messages"
                      />
                    </div>
                  </div>

                  <Card>
                    <CardContent className="p-0">
                      {isPending ? (
                        <div className="flex items-center gap-2 p-6 text-muted-foreground">
                          <IconLoader className="h-4 w-4 animate-spin" /> Loading messages…
                        </div>
                      ) : isError ? (
                        <div className="flex items-center justify-between gap-4 p-6">
                          <p className="text-sm text-destructive">
                            {(error as Error)?.message || "Failed to load messages"}
                          </p>
                          <Button variant="outline" size="sm" onClick={() => void refetch()}>
                            Retry
                          </Button>
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="p-10 text-center text-muted-foreground">
                          <IconMail className="h-10 w-10 mx-auto mb-3 opacity-50" />
                          {search || filter !== "all"
                            ? "No messages match this filter."
                            : "No messages yet. Messages from the website contact form will appear here."}
                        </div>
                      ) : (
                        <ul className="divide-y">
                          {messages.map((m) => (
                            <li key={m.id}>
                              <button
                                type="button"
                                onClick={() => openMessage(m)}
                                className="w-full text-left px-4 py-3 hover:bg-muted/50 focus:bg-muted/50 focus:outline-none flex gap-3 items-start"
                              >
                                {m.status === "new" ? (
                                  <IconMail className="h-5 w-5 mt-0.5 text-primary shrink-0" aria-label="Unread" />
                                ) : (
                                  <IconMailOpened className="h-5 w-5 mt-0.5 text-muted-foreground shrink-0" aria-label="Read" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={m.status === "new" ? "font-semibold" : "font-medium"}>
                                      {m.name}
                                    </span>
                                    <span className="text-sm text-muted-foreground truncate">{m.email}</span>
                                    <StatusBadge status={m.status} />
                                  </div>
                                  <div className="text-sm truncate">
                                    {m.subject ? <span className="font-medium">{m.subject} — </span> : null}
                                    <span className="text-muted-foreground">{m.message}</span>
                                  </div>
                                </div>
                                <time className="text-xs text-muted-foreground whitespace-nowrap" dateTime={m.created_at}>
                                  {formatDate(m.created_at)}
                                </time>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>

      {/* Message detail. Text renders as plain text (React escapes it). */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.subject || "No subject"}</DialogTitle>
                <DialogDescription>
                  From {selected.name} &lt;{selected.email}&gt;
                  {selected.phone ? ` · ${selected.phone}` : ""} · {formatDate(selected.created_at)}
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap break-words text-sm">
                {selected.message}
              </div>
              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      statusMutation.mutate({
                        id: selected.id,
                        status: selected.status === "archived" ? "read" : "archived",
                      })
                    }
                  >
                    <IconArchive className="h-4 w-4 mr-1" />
                    {selected.status === "archived" ? "Unarchive" : "Archive"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setToDelete(selected)}>
                    <IconTrash className="h-4 w-4 mr-1" /> Delete
                  </Button>
                </div>
                <div className="flex gap-2">
                  {selected.status !== "replied" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => statusMutation.mutate({ id: selected.id, status: "replied" })}
                    >
                      <IconCheck className="h-4 w-4 mr-1" /> Mark replied
                    </Button>
                  )}
                  <Button size="sm" asChild>
                    <a href={replyHref(selected)}>
                      <IconMail className="h-4 w-4 mr-1" /> Reply by email
                    </a>
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this message?</DialogTitle>
            <DialogDescription>
              The message from {toDelete?.name} will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => toDelete && deleteMutation.mutate(toDelete.id)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
