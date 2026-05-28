"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useHasRole } from "@/hooks/useAdminRoles";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit, Trash2, Loader2, Database, Search, ShieldAlert, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 20;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Code {
  id: number;
  type: string;
  arabicDescription: string;
  frenchDescription: string;
  englishDescription: string;
  category: string | null;
  parentType: string | null;
  order: number | null;
  exploitable: boolean;
}

const EMPTY_FORM = {
  type: "",
  arabicDescription: "",
  frenchDescription: "",
  englishDescription: "",
  category: "",
  parentType: "",
  order: 0,
  exploitable: true,
};

// ─── API ──────────────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  const ct = res.headers.get("Content-Type");
  if (ct?.includes("application/json")) return res.json() as Promise<T>;
  return null as T;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CodeManagement() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: isSuperAdmin } = useHasRole("SUPER_ADMIN");

  // ── Data ────────────────────────────────────────────────────────────────────

  const { data: codes = [], isLoading } = useQuery<Code[]>({
    queryKey: ["admin-codes"],
    queryFn: () => apiFetch<Code[]>("/api/codes"),
  });

  // Derived lists for selects
  const uniqueCategories = useMemo(
    () => [...new Set(codes.map((c) => c.category).filter(Boolean) as string[])].sort(),
    [codes]
  );

  const rootCodes = useMemo(
    () => codes.filter((c) => c.parentType === null),
    [codes]
  );

  // ── UI state ────────────────────────────────────────────────────────────────

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<Code | null>(null);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });

  // ── Duplicate detection ──────────────────────────────────────────────────────

  const isDuplicate = useMemo(() => {
    if (!formData.type) return false;
    return codes.some(
      (c) =>
        c.type === formData.type.trim() &&
        (c.parentType ?? "") === formData.parentType.trim() &&
        c.id !== editingCode?.id
    );
  }, [formData.type, formData.parentType, codes, editingCode]);

  // ── Filtered table rows ──────────────────────────────────────────────────────

  const filteredCodes = useMemo(() => {
    const q = search.toLowerCase();
    return codes.filter((c) => {
      const matchCat = categoryFilter === "all" || c.category === categoryFilter;
      const matchSearch =
        !q ||
        c.type.toLowerCase().includes(q) ||
        c.englishDescription.toLowerCase().includes(q) ||
        c.frenchDescription.toLowerCase().includes(q) ||
        c.arabicDescription.includes(q);
      return matchCat && matchSearch;
    });
  }, [codes, search, categoryFilter]);

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const patch = (updates: Partial<typeof EMPTY_FORM>) =>
    setFormData((p) => ({ ...p, ...updates }));

  const resetForm = () => {
    setFormData({ ...EMPTY_FORM });
    setEditingCode(null);
  };

  const openAdd = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (code: Code) => {
    setEditingCode(code);
    setFormData({
      type:               code.type,
      arabicDescription:  code.arabicDescription,
      frenchDescription:  code.frenchDescription,
      englishDescription: code.englishDescription,
      category:           code.category    ?? "",
      parentType:         code.parentType  ?? "",
      order:              code.order       ?? 0,
      exploitable:        code.exploitable,
    });
    setDialogOpen(true);
  };

  // When user picks a parentType, auto-fill category from the parent entry
  const handleParentChange = (parentType: string) => {
    const parentEntry = codes.find((c) => c.type === parentType);
    patch({
      parentType,
      category: parentEntry?.category ?? formData.category,
    });
  };

  // ── Mutations ────────────────────────────────────────────────────────────────

  const createCode = useMutation({
    mutationFn: (data: typeof EMPTY_FORM) =>
      apiFetch("/api/codes", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-codes"] });
      queryClient.invalidateQueries({ queryKey: ["codes"] }); // bust useCodeOptions cache
      toast.success(t("admin.codeCreated", "Code created"));
      setDialogOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateCode = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof EMPTY_FORM }) =>
      apiFetch(`/api/codes/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-codes"] });
      queryClient.invalidateQueries({ queryKey: ["codes"] });
      toast.success(t("admin.codeUpdated", "Code updated"));
      setDialogOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteCode = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/codes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-codes"] });
      queryClient.invalidateQueries({ queryKey: ["codes"] });
      toast.success(t("admin.codeDeleted", "Code deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSave = () => {
    if (!formData.type || !formData.arabicDescription || !formData.frenchDescription || !formData.englishDescription) {
      toast.error(t("admin.requiredFields", "Fill in all required fields"));
      return;
    }
    if (isDuplicate) {
      toast.error(t("admin.duplicateCode", "A code with this Type + Parent already exists"));
      return;
    }
    const payload = { ...formData, type: formData.type.trim() };
    editingCode
      ? updateCode.mutate({ id: editingCode.id, data: payload })
      : createCode.mutate(payload);
  };

  // ── Guards ──────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              {t("admin.manageCodes", "Manage Codes")}
            </CardTitle>
            <CardDescription>
              {t("admin.manageCodesDesc", "Manage system lookup codes and lists")}
            </CardDescription>
          </div>

          {isSuperAdmin && (
            <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setDialogOpen(open); }}>
              <DialogTrigger asChild>
                <Button onClick={openAdd}>
                  <Plus className="w-4 h-4 mr-2" />
                  {t("admin.addCode", "Add Code")}
                </Button>
              </DialogTrigger>

              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingCode ? t("admin.editCode", "Edit Code") : t("admin.addCode", "Add Code")}
                  </DialogTitle>
                  <DialogDescription>
                    {t("admin.codeFormDesc", "All fields marked * are required.")}
                  </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4 md:grid-cols-2">

                  {/* Type */}
                  <div className="space-y-2">
                    <Label>Type *</Label>
                    <Input
                      value={formData.type}
                      onChange={(e) => patch({ type: e.target.value })}
                      placeholder="e.g. workout_count"
                      className={isDuplicate ? "border-destructive" : ""}
                    />
                    {isDuplicate && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        This type + parent combination already exists
                      </p>
                    )}
                  </div>

                  {/* Parent Type */}
                  <div className="space-y-2">
                    <Label>Parent Type</Label>
                    <Select
                      value={formData.parentType || "__none__"}
                      onValueChange={(v) => handleParentChange(v === "__none__" ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="None (root entry)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None (root entry)</SelectItem>
                        {rootCodes.map((rc) => (
                          <SelectItem key={rc.type} value={rc.type}>
                            {rc.type}
                            {rc.category && (
                              <span className="text-muted-foreground ml-1 text-xs">({rc.category})</span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* English */}
                  <div className="space-y-2">
                    <Label>English *</Label>
                    <Input
                      value={formData.englishDescription}
                      onChange={(e) => patch({ englishDescription: e.target.value })}
                      placeholder="English label"
                    />
                  </div>

                  {/* French */}
                  <div className="space-y-2">
                    <Label>French *</Label>
                    <Input
                      value={formData.frenchDescription}
                      onChange={(e) => patch({ frenchDescription: e.target.value })}
                      placeholder="Libellé français"
                    />
                  </div>

                  {/* Arabic */}
                  <div className="space-y-2">
                    <Label>Arabic *</Label>
                    <Input
                      value={formData.arabicDescription}
                      onChange={(e) => patch({ arabicDescription: e.target.value })}
                      placeholder="الوصف بالعربية"
                      dir="rtl"
                    />
                  </div>

                  {/* Category */}
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select
                      value={formData.category || "__none__"}
                      onValueChange={(v) => patch({ category: v === "__none__" ? "" : v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select or leave empty" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— none —</SelectItem>
                        {uniqueCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                        {/* Allow typing a new category via a free-text fallback */}
                        {formData.category && !uniqueCategories.includes(formData.category) && (
                          <SelectItem value={formData.category}>{formData.category} (new)</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <Input
                      value={formData.category}
                      onChange={(e) => patch({ category: e.target.value })}
                      placeholder="Or type new category…"
                      className="text-xs"
                    />
                  </div>

                  {/* Order */}
                  <div className="space-y-2">
                    <Label>Order</Label>
                    <Input
                      type="number"
                      value={formData.order}
                      onChange={(e) => patch({ order: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  {/* Exploitable */}
                  <div className="flex items-center gap-3 mt-6">
                    <Switch
                      id="exploitable"
                      checked={formData.exploitable}
                      onCheckedChange={(v) => patch({ exploitable: v })}
                    />
                    <Label htmlFor="exploitable">
                      Exploitable (selectable in app)
                    </Label>
                  </div>
                </div>

                <Button
                  onClick={handleSave}
                  disabled={isDuplicate || createCode.isPending || updateCode.isPending}
                  className="w-full"
                >
                  {(createCode.isPending || updateCode.isPending) && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  {t("admin.save", "Save")}
                </Button>
              </DialogContent>
            </Dialog>
          )}

          {!isSuperAdmin && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldAlert className="w-4 h-4" />
              Read-only — Super Admin required to edit
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2 mt-4 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search type or description…"
              className="pl-8"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {uniqueCategories.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Parent</TableHead>
                <TableHead>EN</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Active</TableHead>
                {isSuperAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCodes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((code) => (
                <TableRow key={code.id}>
                  <TableCell className="font-mono text-sm font-medium">{code.type}</TableCell>
                  <TableCell>
                    {code.category && (
                      <Badge variant="secondary" className="text-xs">{code.category}</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {code.parentType || <span className="italic opacity-40">root</span>}
                  </TableCell>
                  <TableCell className="max-w-48 truncate">{code.englishDescription}</TableCell>
                  <TableCell className="text-muted-foreground">{code.order ?? "—"}</TableCell>
                  <TableCell>
                    {code.exploitable
                      ? <span className="text-green-500 text-xs font-medium">Yes</span>
                      : <span className="text-muted-foreground text-xs">No</span>}
                  </TableCell>
                  {isSuperAdmin && (
                    <TableCell className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(code)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        disabled={deleteCode.isPending}
                        onClick={() => {
                          if (confirm(t("admin.confirmDelete", "Delete this code?"))) {
                            deleteCode.mutate(code.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}

              {filteredCodes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isSuperAdmin ? 7 : 6} className="text-center text-muted-foreground py-10">
                    {t("admin.noCodes", "No codes found.")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination
            total={filteredCodes.length}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>

        <p className="text-xs text-muted-foreground mt-1">
          {filteredCodes.length} of {codes.length} entries
        </p>
      </CardContent>
    </Card>
  );
}
