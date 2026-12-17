"use client";

import { FileUp, LibraryBig, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterChips, FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { ResourceCard } from "@/components/console/resource-card";
import { ResourcePreview } from "@/components/console/resource-preview";
import { ResourceStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/client";
import {
  useDeleteResource,
  useResources,
  useSubmitResource,
} from "@/lib/query/resources";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "pending", label: "In review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
];

export function TutorResourcesView({
  initialSearch = "",
  initialStatus = "",
}: {
  initialSearch?: string;
  initialStatus?: string;
}) {
  const [status, setStatus] = React.useState(initialStatus || "all");
  const [search, setSearch] = React.useState(initialSearch);
  const [page, setPage] = React.useState(1);

  const resources = useResources({
    mine: true,
    status: status === "all" ? undefined : status,
    search,
    page,
    page_size: 9,
    ordering: "-created_at",
  });
  const submit = useSubmitResource();
  const remove = useDeleteResource();

  const rows = resources.data?.results ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Tutor"
        title="My resources"
        description="Drafts stay private; published resources are visible to students."
        actions={
          <Button asChild>
            <Link href="/tutor/resources/new">
              <FileUp className="size-4" aria-hidden />
              Upload resource
            </Link>
          </Button>
        }
      />

      <FilterBar>
        <FilterChips
          label="Filter by status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <FilterSearch
          id="my-resource-search"
          placeholder="Title or topic"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="sm:ml-auto"
        />
      </FilterBar>

      {resources.isPending ? <LoadingBlock rows={4} label="Loading your resources" /> : null}

      {resources.isError ? (
        <ErrorBlock
          message="Your resources could not be loaded."
          onRetry={() => resources.refetch()}
        />
      ) : null}

      {!resources.isPending && !resources.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={LibraryBig}
          title="No resources yet"
          description="Upload notes, past papers or a recorded lesson to get started."
          action={
            <Button asChild>
              <Link href="/tutor/resources/new">
                <FileUp className="size-4" aria-hidden />
                Upload your first resource
              </Link>
            </Button>
          }
        />
      ) : null}

      {rows.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((resource) => (
            <li key={resource.id}>
              <ResourceCard
                resource={resource}
                footer={<ResourceStatusBadge status={resource.status} />}
                actions={
                  <>
                    <ResourcePreview
                      resourceId={resource.id}
                      trigger={
                        <Button variant="outline" size="sm">
                          Preview
                        </Button>
                      }
                    />
                    {resource.status === "draft" || resource.status === "rejected" ? (
                      <Button
                        size="sm"
                        disabled={submit.isPending}
                        onClick={() =>
                          submit.mutate(resource.id, {
                            onSuccess: () => toast.success("Submitted for review."),
                            onError: (error) =>
                              toast.error(
                                describeError(error, "The resource could not be submitted."),
                              ),
                          })
                        }
                      >
                        <Send className="size-4" aria-hidden />
                        Submit
                      </Button>
                    ) : null}
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/tutor/resources/${resource.id}`}>Manage</Link>
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${resource.title}`}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      }
                      title={`Delete “${resource.title}”?`}
                      description="The resource and its files are removed from the catalogue. This cannot be undone."
                      confirmLabel="Delete resource"
                      destructive
                      pending={remove.isPending}
                      onConfirm={() =>
                        remove.mutate(resource.id, {
                          onSuccess: () => toast.success("Resource removed."),
                          onError: (error) =>
                            toast.error(
                              describeError(error, "The resource could not be removed."),
                            ),
                        })
                      }
                    />
                  </>
                }
              />
            </li>
          ))}
        </ul>
      ) : null}

      {resources.data ? (
        <PaginationControls
          page={resources.data.page}
          numPages={resources.data.num_pages}
          count={resources.data.count}
          disabled={resources.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}

