"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { KnowledgeMap } from "@/types/map";

const schema = z.object({
  title:       z.string().min(1, "Title is required").max(100),
  description: z.string().max(300).optional(),
  isPublic:    z.boolean().default(false),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open:     boolean;
  onClose:  () => void;
  onCreate: (data: FormValues) => Promise<KnowledgeMap>;
}

export default function CreateMapModal({ open, onClose, onCreate }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  if (!open) return null;

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      const map = await onCreate(values);
      reset();
      onClose();
      router.push(`/maps/${map.id}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-background rounded-xl border border-border shadow-xl w-full max-w-md mx-4 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create a new map</h2>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Title</label>
            <input
              type="text"
              placeholder="e.g. Immune System — Biology 101"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              {...register("title")}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description <span className="text-muted-foreground font-normal">(optional)</span></label>
            <textarea
              rows={3}
              placeholder="What is this map about?"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              {...register("description")}
            />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input type="checkbox" className="rounded border-input" {...register("isPublic")} />
            <span className="text-sm">Make this map public</span>
          </label>

          {error && (
            <p className="text-xs text-destructive bg-destructive/10 rounded-md px-3 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting}
              className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create map
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}