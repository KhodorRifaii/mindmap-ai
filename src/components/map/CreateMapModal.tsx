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
  open: boolean;
  onClose: () => void;
  onCreate: (data: FormValues) => Promise<KnowledgeMap>;
}

const border = "rgba(139,92,246,0.18)";
const fieldStyle: React.CSSProperties = {
  width: "100%", borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)",
  padding: ".55rem .75rem", fontSize: ".85rem", color: "#f0ebff", outline: "none",
};
const focus = {
  onFocus: (e: React.FocusEvent<any>) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; },
  onBlur:  (e: React.FocusEvent<any>) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; },
};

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
      <div className="absolute inset-0" style={{ background: "rgba(5,4,16,.6)", backdropFilter: "blur(6px)" }} onClick={onClose} />
      <div className="relative rounded-2xl w-full max-w-md mx-4 p-6 space-y-5"
        style={{ background: "rgba(10,5,24,0.95)", border: `1px solid ${border}`, boxShadow: "0 30px 60px -20px rgba(124,58,237,.4)" }}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold" style={{ color: "#f0ebff" }}>Create a new map</h2>
          <button onClick={onClose} className="rounded-md p-1 transition-colors" style={{ color: "rgba(196,181,253,.6)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "rgba(196,181,253,.55)" }}>Title</label>
            <input type="text" placeholder="e.g. Immune System — Biology 101" style={fieldStyle} {...focus} {...register("title")} />
            {errors.title && <p className="text-xs" style={{ color: "#f87171" }}>{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: "rgba(196,181,253,.55)" }}>
              Description <span style={{ color: "rgba(196,181,253,.35)", fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea rows={3} placeholder="What is this map about?" style={{ ...fieldStyle, resize: "none" }} {...focus} {...register("description")} />
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input type="checkbox" {...register("isPublic")} />
            <span className="text-sm" style={{ color: "rgba(196,181,253,.7)" }}>Make this map public</span>
          </label>

          {error && <p className="text-xs rounded-md px-3 py-2" style={{ color: "#f87171", background: "rgba(248,113,113,.1)" }}>{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm transition-colors"
              style={{ color: "rgba(196,181,253,.6)", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
              style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: isSubmitting ? .5 : 1 }}>
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create map
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}