"use client";

import { PenTool, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { FilterBar } from "@/components/console/filter-bar";
import { FilterSearch } from "@/components/console/filter-controls";
import { PageHeader } from "@/components/console/page-header";
import { PaginationControls } from "@/components/console/pagination-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { WhiteboardCard } from "@/components/console/whiteboard-card";
import { WhiteboardDialog } from "@/components/console/whiteboard-dialog";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/api/client";
import { useDeleteWhiteboard, useWhiteboards } from "@/lib/query/whiteboards";

/** Gallery of the caller's visual learning boards. */
export function TutorWhiteboardsView() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const whiteboards = useWhiteboards({ search, page, page_size: 9, ordering: "-updated_at" });
  const remove = useDeleteWhiteboard();

  const rows = whiteboards.data?.results ?? [];

  const openStudio = (id: string) => router.push(`/tutor/whiteboards/${id}`);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Tutor"
        title="Visual learning studio"
        description="An infinite canvas for diagrams, worked examples and annotated past papers. Every board keeps its editable scene and can be exported as PNG, SVG or JSON."
        actions={<WhiteboardDialog onCreated={(whiteboard) => openStudio(whiteboard.id)} />}
      />

      <FilterBar>
        <FilterSearch
          id="whiteboard-search"
          placeholder="Title or description"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {whiteboards.isPending ? <LoadingBlock rows={4} label="Loading your whiteboards" /> : null}

      {whiteboards.isError ? (
        <ErrorBlock
          message="Your whiteboards could not be loaded."
          onRetry={() => whiteboards.refetch()}
        />
      ) : null}

      {!whiteboards.isPending && !whiteboards.isError && rows.length === 0 ? (
        <EmptyBlock
          icon={PenTool}
          title={search ? "No whiteboards match that search" : "No whiteboards yet"}
          description={
            search
              ? "Try a different word, or clear the search to see every board."
              : "Sketch a labelled diagram, plan a lesson or work through a past paper on an endless canvas."
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              <WhiteboardDialog onCreated={(whiteboard) => openStudio(whiteboard.id)} />
            )
          }
        />
      ) : null}

      {rows.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((whiteboard) => (
            <li key={whiteboard.id}>
              <WhiteboardCard
                whiteboard={whiteboard}
                actions={
                  <>
                    <Button asChild size="sm">
                      <Link href={`/tutor/whiteboards/${whiteboard.id}`}>Open studio</Link>
                    </Button>
                    <WhiteboardDialog
                      whiteboard={whiteboard}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${whiteboard.title}`}
                        >
                          <Pencil className="size-4" aria-hidden />
                        </Button>
                      }
                    />
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${whiteboard.title}`}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      }
                      title={`Delete “${whiteboard.title}”?`}
                      description="The drawing, its saved versions and every stored image or export are removed. This cannot be undone."
                      confirmLabel="Delete whiteboard"
                      destructive
                      pending={remove.isPending}
                      onConfirm={() =>
                        remove.mutate(whiteboard.id, {
                          onSuccess: () => toast.success("Whiteboard deleted."),
                          onError: (error) =>
                            toast.error(
                              describeError(error, "The whiteboard could not be deleted."),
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

      {whiteboards.data ? (
        <PaginationControls
          page={whiteboards.data.page}
          numPages={whiteboards.data.num_pages}
          count={whiteboards.data.count}
          disabled={whiteboards.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
