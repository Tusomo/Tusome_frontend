"use client";

import { FileUp, X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { DROPZONE_UPLOAD_HINT, formatFileSize, uploadLimitBytes } from "@/lib/uploads";
import { cn } from "@/lib/utils";

type FileDropzoneProps = {
  files: File[];
  onFilesChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  hint?: string;
  id?: string;
};

/** Accessible drag-and-drop file picker used by the upload form. */
export function FileDropzone({
  files,
  onFilesChange,
  accept,
  multiple = true,
  disabled = false,
  label = "Drop files here or browse",
  hint = DROPZONE_UPLOAD_HINT,
  id = "resource-files",
}: FileDropzoneProps) {
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const addFiles = React.useCallback(
    (incoming: FileList | null) => {
      if (!incoming || incoming.length === 0) return;
      const rejected: string[] = [];
      const accepted = Array.from(incoming).filter((file) => {
        const limit = uploadLimitBytes(file);
        if (file.size > limit) {
          rejected.push(
            `${file.name} is ${formatFileSize(file.size)}; the limit for this type is ${formatFileSize(limit)}.`,
          );
          return false;
        }
        return true;
      });
      setError(rejected.length > 0 ? rejected.join(" ") : null);
      if (accepted.length === 0) return;
      onFilesChange(multiple ? [...files, ...accepted] : accepted.slice(0, 1));
    },
    [files, multiple, onFilesChange],
  );

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) addFiles(event.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 p-6 text-center transition-colors",
          dragging && "border-primary bg-primary/5",
          disabled && "opacity-60",
        )}
      >
        <FileUp className="size-6 text-muted-foreground" aria-hidden />
        <div className="space-y-1">
          <label
            htmlFor={id}
            className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {label}
          </label>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            addFiles(event.target.files);
            if (inputRef.current) inputRef.current.value = "";
          }}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              <span className="truncate">{file.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${file.name}`}
                onClick={() => onFilesChange(files.filter((_, i) => i !== index))}
                disabled={disabled}
              >
                <X className="size-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
