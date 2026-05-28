"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Database, Download, Trash2, RotateCcw, Plus, Upload, HardDrive, AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Backup {
  filename: string;
  size: number;
  createdAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const DatabaseBackup = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [confirmRestore, setConfirmRestore] = useState<Backup | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Backup | null>(null);
  const [uploadDialog, setUploadDialog] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // ── Queries ────────────────────────────────────────────────────────────────

  const { data: backups, isLoading } = useQuery<Backup[]>({
    queryKey: ["db-backups"],
    queryFn: () => apiFetch<Backup[]>("/api/admin/database/backups"),
  });

  // ── Mutations ──────────────────────────────────────────────────────────────

  const createBackup = useMutation({
    mutationFn: () => apiFetch<Backup>("/api/admin/database/backups", { method: "POST" }),
    onSuccess: (backup) => {
      queryClient.invalidateQueries({ queryKey: ["db-backups"] });
      toast.success(`Backup created: ${backup.filename}`);
    },
    onError: (e: Error) => toast.error(`Backup failed: ${e.message}`),
  });

  const deleteBackup = useMutation({
    mutationFn: (filename: string) =>
      apiFetch(`/api/admin/database/backups/${encodeURIComponent(filename)}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["db-backups"] });
      toast.success("Backup deleted");
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const restoreFromBackup = useMutation({
    mutationFn: (filename: string) =>
      apiFetch("/api/admin/database/restore", { method: "POST", body: JSON.stringify({ filename }) }),
    onSuccess: () => {
      toast.success("Database restored successfully");
      setConfirmRestore(null);
    },
    onError: (e: Error) => toast.error(`Restore failed: ${e.message}`),
  });

  const restoreFromUpload = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/database/restore", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Database restored from uploaded file");
      setUploadDialog(false);
      setSelectedFile(null);
    },
    onError: (e: Error) => toast.error(`Restore failed: ${e.message}`),
  });

  // ── Download ───────────────────────────────────────────────────────────────

  const handleDownload = (filename: string) => {
    const a = document.createElement("a");
    a.href = `/api/admin/database/backups/${encodeURIComponent(filename)}`;
    a.download = filename;
    a.click();
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5 text-primary" />
                Database Backup & Restore
              </CardTitle>
              <CardDescription>
                Create SQL dumps, download or restore them, and upload external backups.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUploadDialog(true)}
              >
                <Upload className="w-4 h-4 mr-1" /> Upload & Restore
              </Button>
              <Button
                size="sm"
                onClick={() => createBackup.mutate()}
                disabled={createBackup.isPending}
              >
                {createBackup.isPending ? (
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Backing up…
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Plus className="w-4 h-4" /> Create Backup
                  </span>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !backups || backups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-3">
              <HardDrive className="w-10 h-10 opacity-30" />
              <p>No backups yet. Click "Create Backup" to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {backups.map((b) => (
                <div
                  key={b.filename}
                  className="flex items-center justify-between gap-4 p-4 rounded-lg border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Database className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-medium truncate">{b.filename}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(b.createdAt), "MMM dd, yyyy · HH:mm:ss")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="outline" className="text-xs font-mono">
                      {formatBytes(b.size)}
                    </Badge>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-blue-400 hover:text-blue-300"
                      onClick={() => handleDownload(b.filename)}
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-yellow-400 hover:text-yellow-300"
                      onClick={() => setConfirmRestore(b)}
                      title="Restore"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-400 hover:text-red-300"
                      onClick={() => setConfirmDelete(b)}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Confirm Restore Dialog ── */}
      <Dialog open={!!confirmRestore} onOpenChange={() => setConfirmRestore(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-5 h-5" /> Confirm Restore
            </DialogTitle>
            <DialogDescription>
              This will overwrite the current database with the selected backup. All data created
              after this backup was taken will be permanently lost.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 px-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 font-mono text-sm text-yellow-300">
            {confirmRestore?.filename}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRestore(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmRestore && restoreFromBackup.mutate(confirmRestore.filename)}
              disabled={restoreFromBackup.isPending}
            >
              {restoreFromBackup.isPending ? "Restoring…" : "Yes, Restore"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Confirm Delete Dialog ── */}
      <Dialog open={!!confirmDelete} onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <Trash2 className="w-5 h-5" /> Delete Backup
            </DialogTitle>
            <DialogDescription>
              This backup file will be permanently deleted and cannot be recovered.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/30 font-mono text-sm text-red-300">
            {confirmDelete?.filename}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmDelete && deleteBackup.mutate(confirmDelete.filename)}
              disabled={deleteBackup.isPending}
            >
              {deleteBackup.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Upload & Restore Dialog ── */}
      <Dialog open={uploadDialog} onOpenChange={(o) => { setUploadDialog(o); if (!o) setSelectedFile(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" /> Upload & Restore
            </DialogTitle>
            <DialogDescription>
              Upload a SQL dump file to restore the database. Current data will be overwritten.
            </DialogDescription>
          </DialogHeader>

          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {selectedFile ? (
              <div className="space-y-1">
                <Database className="w-8 h-8 mx-auto text-primary" />
                <p className="font-mono text-sm font-medium">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(selectedFile.size)}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Click to select a <span className="font-mono">.sql</span> file</p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".sql"
            className="hidden"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          />

          {selectedFile && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              All current data will be overwritten. Make sure you have a backup first.
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadDialog(false); setSelectedFile(null); }}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!selectedFile || restoreFromUpload.isPending}
              onClick={() => selectedFile && restoreFromUpload.mutate(selectedFile)}
            >
              {restoreFromUpload.isPending ? "Restoring…" : "Restore from File"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
