"use client";

import { useEffect, useState } from "react";
import { 
  getTraductions, 
  updateTraduction, 
  createTraduction, 
  deleteTraduction,
  seedTranslations 
} from "@/actions/translations";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Trash2, Edit, Plus, RefreshCcw } from "lucide-react";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 20;

export default function TranslationsAdminPage() {
  const [traductions, setTraductions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newItem, setNewItem] = useState({ key: "", descEng: "", descFr: "", descAr: "" });

  const fetchTraductions = async () => {
    setLoading(true);
    const data = await getTraductions();
    setTraductions(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTraductions();
  }, []);

  const handleUpdate = async () => {
    if (!editingItem) return;
    const result = await updateTraduction(editingItem.id, {
      descEng: editingItem.descEng,
      descFr: editingItem.descFr,
      descAr: editingItem.descAr,
    });
    if (result.success) {
      toast.success("Translation updated");
      setEditingItem(null);
      fetchTraductions();
    } else {
      toast.error(result.error);
    }
  };

  const handleCreate = async () => {
    const result = await createTraduction(newItem);
    if (result.success) {
      toast.success("Translation created");
      setIsAdding(false);
      setNewItem({ key: "", descEng: "", descFr: "", descAr: "" });
      fetchTraductions();
    } else {
      toast.error(result.error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this translation?")) return;
    const result = await deleteTraduction(id);
    if (result.success) {
      toast.success("Translation deleted");
      fetchTraductions();
    } else {
      toast.error(result.error);
    }
  };

  const handleSeed = async () => {
    const result = await seedTranslations();
    if (result.success) {
      toast.success("Defaults seeded");
      fetchTraductions();
    } else {
      toast.error(result.error);
    }
  };

  const filtered = traductions.filter(t => 
    t.key.toLowerCase().includes(search.toLowerCase()) ||
    (t.descEng || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-heading">Translations</h1>
          <p className="text-muted-foreground">Manage application strings across all languages.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSeed} className="gap-2">
            <RefreshCcw className="w-4 h-4" /> Seed Defaults
          </Button>
          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="w-4 h-4" /> Add Key</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Translation</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label>Key (e.g. nav.home)</label>
                  <Input value={newItem.key} onChange={e => setNewItem({...newItem, key: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label>English</label>
                  <Input value={newItem.descEng} onChange={e => setNewItem({...newItem, descEng: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label>French</label>
                  <Input value={newItem.descFr} onChange={e => setNewItem({...newItem, descFr: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label>Arabic</label>
                  <Input value={newItem.descAr} onChange={e => setNewItem({...newItem, descAr: e.target.value})} className="text-right" dir="rtl" />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreate}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-card p-4 rounded-lg border border-border">
        <Input
          placeholder="Search by key or English text..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="max-w-sm"
        />
      </div>

      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Key</TableHead>
              <TableHead>English</TableHead>
              <TableHead>French</TableHead>
              <TableHead>Arabic</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">No translations found.</TableCell></TableRow>
            ) : (
              filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs text-primary">{t.key}</TableCell>
                  <TableCell>{t.descEng}</TableCell>
                  <TableCell>{t.descFr || "-"}</TableCell>
                  <TableCell dir="rtl" className="text-right">{t.descAr || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => setEditingItem(t)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(t.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          total={filtered.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <Dialog open={!!editingItem} onOpenChange={open => !open && setEditingItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Translation: {editingItem?.key}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label>English</label>
              <Input value={editingItem?.descEng || ""} onChange={e => setEditingItem({...editingItem, descEng: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label>French</label>
              <Input value={editingItem?.descFr || ""} onChange={e => setEditingItem({...editingItem, descFr: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label>Arabic</label>
              <Input value={editingItem?.descAr || ""} onChange={e => setEditingItem({...editingItem, descAr: e.target.value})} className="text-right" dir="rtl" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleUpdate}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
