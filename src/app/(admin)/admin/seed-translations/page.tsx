"use client";

import { seedTranslations } from "@/actions/translations";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export default function SeedTranslationsPage() {
  const [loading, setLoading] = useState(false);

  const handleSeed = async () => {
    setLoading(true);
    try {
      const result = await seedTranslations();
      if (result.success) {
        toast.success("Translations seeded successfully!");
      } else {
        toast.error(result.error || "Failed to seed translations");
      }
    } catch (error) {
      toast.error("An error occurred during seeding");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-md mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Seed Translations</h1>
      <p className="text-muted-foreground">
        Click the button below to populate the <code>Traduction</code> table with initial navigation labels.
      </p>
      <Button onClick={handleSeed} disabled={loading} className="w-full">
        {loading ? "Seeding..." : "Seed Translations"}
      </Button>
    </div>
  );
}
