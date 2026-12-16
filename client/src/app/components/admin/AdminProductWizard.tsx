import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Check, Save, Loader2, ImagePlus,
  Trash2, Star, X, AlertCircle, Package, Image as ImageIcon,
  Layers, DollarSign, ShieldCheck, Plus, ArrowLeft,
} from "lucide-react";
import { Input } from "../ui/input";
import { Separator } from "../ui/separator";
import { Textarea } from "../ui/textarea";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { toast } from "sonner";
import { adminProducts, adminPricing } from "../../../lib/adminApi";
import { imageUrl } from "../../../lib/api";

/* ═══════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════ */

type ProductDetail = {
  id: string; name: string; sku: string; description: string | null;
  base_price: number; carat: number | null; carat_range_min: number | null;
  carat_range_max: number | null; metal_type: string | null; metal_weight: number | null;
  diamond_type: string | null; diamond_shape: string | null; diamond_color: string | null;
  diamond_clarity: string | null; diamond_certification: string | null;
  setting_type: string | null; hallmark: string | null; width_mm: number | null;
  height_mm: number | null; gold_purity_options: string | null; finish_options: string | null;
  availability: "in-stock" | "made-to-order" | "out-of-stock"; lead_time_days: number | null;
  min_order_qty: number | null; max_order_qty: number | null; is_new: boolean;
  is_active: boolean; occasion_tags: string | null; price_modifiers: string | null;
  category_id: string | null; category: string | null;
  images: ProductImage[]; collections: { id: string; name: string }[];
  [key: string]: any;
};

type ProductImage = { id: string; url: string; is_primary: boolean; sort_order: number; media_type?: string };
const isVideoFile = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u || "");
type Category    = { id: string; name: string };
type Collection  = { id: string; name: string };
type FieldErrors = Record<string, string>;

type DiamondRow = {
  diamond_type: string; diamond_shape: string; diamond_size: string;
  diamond_color: string; diamond_clarity: string; diamond_certification: string;
  carat: string; diamond_pcs: string;
};
const EMPTY_DIAMOND: DiamondRow = {
  diamond_type: "", diamond_shape: "", diamond_size: "",
  diamond_color: "", diamond_clarity: "", diamond_certification: "",
  carat: "", diamond_pcs: "",
};

type StoneRow = {
  stone_name: string; stone_quality: string; carat: string; pcs: string;
};
const EMPTY_STONE: StoneRow = { stone_name: "", stone_quality: "", carat: "", pcs: "" };

type FormData = {
  name: string; sku: string; mfg_code: string; description: string; category_id: string;
  type_category: string; sub_category: string;
  collection_ids: string[]; occasion_tags: string;
  metal_type: string; gold_colour: string; metal_weight: string;
  gross_weight: string; net_weight: string;
  color_stone_carat: string; color_stone_pcs: string;
  diamonds: DiamondRow[];
  stones: StoneRow[];
  finish_options: string; diamond_type: string; diamond_shape: string;
  diamond_color: string; diamond_clarity: string; diamond_certification: string;
  setting_type: string; hallmark: string; width_mm: string; height_mm: string;
  gold_purity_options: string; carat: string; carat_range_min: string;
  carat_range_max: string; carat_options: number[];
  base_price: string; price_modifiers: string;
  availability: string; lead_time_days: string; min_order_qty: string; max_order_qty: string;
  is_new: boolean; is_active: boolean;
};

/* ═══════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════ */

const STEPS = [
  { id: 1, key: "basic",   label: "Basic Info",     desc: "Name, SKU & category",   icon: Package,     color: "var(--sf-teal)",   glow: "#30b8bf" },
  { id: 2, key: "media",   label: "Images",          desc: "Product photos",          icon: ImageIcon,   color: "#3b82f6",          glow: "#3b82f6" },
  { id: 3, key: "specs",   label: "Specifications",  desc: "Gold, diamond & stones", icon: Layers,      color: "#a855f7",          glow: "#a855f7" },
  { id: 4, key: "pricing", label: "Pricing",         desc: "Price & modifiers",       icon: DollarSign,  color: "#22c55e",          glow: "#22c55e" },
  { id: 5, key: "status",  label: "Availability",    desc: "Stock & visibility",      icon: ShieldCheck, color: "#f59e0b",          glow: "#f59e0b" },
] as const;

const AVAILABILITY_OPTIONS = [
  { value: "in-stock",      label: "In Stock"      },
  { value: "made-to-order", label: "Made to Order" },
  { value: "out-of-stock",  label: "Out of Stock"  },
] as const;

const GOLD_TYPES         = ["14KT", "18KT", "22KT"];
const GOLD_COLOURS       = ["YELLOW", "ROSE", "WHITE", "YELLOW WHITE", "ROSE WHITE", "THREE TONE"];
const DIAMOND_SHAPES     = ["Round", "Princess", "Pear", "Baguette", "Marquise", "Oval", "Emerald", "Cushion", "Radiant"];
const DIAMOND_SHADES     = ["EF", "FG", "GH", "HI", "IJ"];
const DIAMOND_QUALITIES  = ["VVS", "VVS-VS", "VS", "VS-SI", "SI"];
const CS_CARAT_OPTIONS   = ["0.10", "0.25", "0.50", "0.75", "1.00", "1.50", "2.00", "2.50", "3.00", "4.00", "5.00"];
const COLOR_STONE_NAMES  = ["Precious Stones", "Semi Precious Stones", "Synthetic Stones", "Pearl", "Beads", "Kundan"];
const COLOR_STONE_QUALITY_MAP: Record<string, string[]> = {
  "Precious Stones":      ["EMERALD", "Ruby", "BLUE SAPPHIRE", "YELLOW SAPPHIRE", "NAVRATNA"],
  "Semi Precious Stones": ["BLUE COLOUR STONE", "GREEN COLOUR STONE", "RED COLOUR STONE"],
  "Synthetic Stones":     ["CORAL", "BLUE COLOUR STONE", "GREEN COLOUR STONE", "RED COLOUR STONE"],
  "Pearl":                ["FRESH WATER PEARLS", "PEARL"],
  "Beads":                ["Beads"],
  "Kundan":               ["Kundan Billor"],
};
const TYPE_CATEGORY_OPTIONS = ["DIAMOND", "GOLD", "POLKI", "KUNDAN", "LAB GROWN"];
const MAX_IMAGES = 10;

const EMPTY: FormData = {
  name: "", sku: "", mfg_code: "", description: "", category_id: "",
  type_category: "", sub_category: "", collection_ids: [],
  occasion_tags: "", metal_type: "", gold_colour: "", metal_weight: "",
  gross_weight: "", net_weight: "", color_stone_carat: "", color_stone_pcs: "",
  diamonds: [],
  stones: [],
  finish_options: "", diamond_type: "", diamond_shape: "", diamond_color: "",
  diamond_clarity: "", diamond_certification: "", setting_type: "", hallmark: "",
  width_mm: "", height_mm: "", gold_purity_options: "",
  carat: "", carat_range_min: "", carat_range_max: "", carat_options: [],
  base_price: "", price_modifiers: "", availability: "in-stock",
  lead_time_days: "", min_order_qty: "", max_order_qty: "",
  is_new: false, is_active: true,
};

/* ═══════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════ */

// Comma-separated multi-value field → items: "DIAMOND, GOLD" -> ["DIAMOND", "GOLD"]
function splitList(s: string): string[] {
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

function detailToForm(d: ProductDetail): FormData {
  return {
    name: d.name || "", sku: d.sku || "", mfg_code: (d as any).mfg_code || "", description: d.description || "",
    category_id: d.category_id || "",
    type_category: (d as any).type_category || "", sub_category: (d as any).sub_category || "",
    collection_ids: d.collections?.map((c) => c.id) || [],
    occasion_tags: Array.isArray(d.occasion_tags) ? d.occasion_tags.join(", ") : (d.occasion_tags || ""),
    metal_type: d.metal_type || "", gold_colour: d.gold_colour || "",
    metal_weight: d.metal_weight != null ? String(d.metal_weight) : "",
    gross_weight: (d as any).gross_weight != null ? String((d as any).gross_weight) : "",
    net_weight: (d as any).net_weight != null ? String((d as any).net_weight) : "",
    color_stone_carat: (d as any).color_stone_carat != null ? String((d as any).color_stone_carat) : "",
    color_stone_pcs: (d as any).color_stone_pcs != null ? String((d as any).color_stone_pcs) : "",
    finish_options: Array.isArray(d.finish_options) ? d.finish_options.join(", ") : (d.finish_options || ""),
    diamonds: (() => {
      const arr = Array.isArray((d as any).diamonds) ? (d as any).diamonds : [];
      if (arr.length) {
        return arr.map((r: any) => ({
          diamond_type: r.diamond_type || "", diamond_shape: r.diamond_shape || "",
          diamond_size: r.diamond_size || "",
          diamond_color: r.diamond_color || "", diamond_clarity: r.diamond_clarity || "",
          diamond_certification: r.diamond_certification || "",
          carat: r.carat != null ? String(r.carat) : "",
          diamond_pcs: r.diamond_pcs != null ? String(r.diamond_pcs) : "",
        }));
      }
      // Legacy product with single diamond fields → seed one row
      if (d.diamond_type || d.diamond_shape || d.diamond_color || d.diamond_clarity || d.diamond_certification || d.carat != null) {
        return [{
          diamond_type: d.diamond_type || "", diamond_shape: d.diamond_shape || "",
          diamond_size: (d as any).diamond_size || "",
          diamond_color: d.diamond_color || "", diamond_clarity: d.diamond_clarity || "",
          diamond_certification: d.diamond_certification || "",
          carat: d.carat != null ? String(d.carat) : "",
          diamond_pcs: (d as any).diamond_pcs != null ? String((d as any).diamond_pcs) : "",
        }];
      }
      return [];
    })(),
    stones: (() => {
      const arr = Array.isArray((d as any).stones) ? (d as any).stones : [];
      if (arr.length) {
        return arr.map((s: any) => ({
          stone_name: s.stone_name || "", stone_quality: s.quality || "",
          carat: s.carat != null ? String(s.carat) : "",
          pcs: s.pcs != null ? String(s.pcs) : "",
        }));
      }
      // Legacy product with single color-stone fields → seed one row
      const nm = (d.color_stone_name || "").split(",")[0]?.trim();
      const ql = (d.color_stone_quality || "").split(",")[0]?.trim();
      if (nm || ql) {
        return [{
          stone_name: nm || "", stone_quality: ql || "",
          carat: (d as any).color_stone_carat != null ? String((d as any).color_stone_carat) : "",
          pcs: (d as any).color_stone_pcs != null ? String((d as any).color_stone_pcs) : "",
        }];
      }
      return [];
    })(),
    diamond_type: d.diamond_type || "", diamond_shape: d.diamond_shape || "",
    diamond_color: d.diamond_color || "", diamond_clarity: d.diamond_clarity || "",
    diamond_certification: d.diamond_certification || "", setting_type: d.setting_type || "",
    hallmark: d.hallmark || "",
    width_mm: d.width_mm != null ? String(d.width_mm) : "",
    height_mm: d.height_mm != null ? String(d.height_mm) : "",
    gold_purity_options: Array.isArray(d.gold_purity_options) ? d.gold_purity_options.join(", ") : (d.gold_purity_options || ""),
    carat: d.carat != null ? String(d.carat) : "",
    carat_range_min: d.carat_range_min != null ? String(d.carat_range_min) : "",
    carat_range_max: d.carat_range_max != null ? String(d.carat_range_max) : "",
    carat_options: Array.isArray(d.carat_options) ? d.carat_options.map(Number) : [],
    base_price: d.base_price != null ? String(d.base_price) : "",
    price_modifiers: d.price_modifiers ? (typeof d.price_modifiers === "object" ? JSON.stringify(d.price_modifiers) : d.price_modifiers) : "",
    availability: d.availability || "in-stock",
    lead_time_days: d.lead_time_days != null ? String(d.lead_time_days) : "",
    min_order_qty: d.min_order_qty != null ? String(d.min_order_qty) : "",
    max_order_qty: d.max_order_qty != null ? String(d.max_order_qty) : "",
    is_new: d.is_new ?? false, is_active: d.is_active ?? true,
  };
}

function formToPayload(f: FormData) {
  return {
    name: f.name.trim(), sku: f.sku.trim(), mfg_code: f.mfg_code.trim() || null,
    description: f.description.trim() || null,
    category_id: f.category_id || null, collection_ids: f.collection_ids,
    // "" (not null) when every type is unticked, so an edit actually clears it.
    type_category: f.type_category.trim(), sub_category: f.sub_category.trim() || null,
    occasion_tags: f.occasion_tags ? f.occasion_tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    metal_type: f.metal_type || null, gold_colour: f.gold_colour || null,
    // Metal weight is no longer entered separately — it tracks Net Weight (used for pricing).
    metal_weight: f.net_weight ? parseFloat(f.net_weight) : null,
    gross_weight: f.gross_weight ? parseFloat(f.gross_weight) : null,
    net_weight: f.net_weight ? parseFloat(f.net_weight) : null,
    // color_stone_* are bridged from the first stone on the backend.
    color_stone_carat: f.stones[0]?.carat ? parseFloat(f.stones[0].carat) : null,
    color_stone_pcs: f.stones[0]?.pcs ? parseInt(f.stones[0].pcs, 10) : null,
    finish_options: f.finish_options ? f.finish_options.split(",").map((t) => t.trim()).filter(Boolean) : [],
    diamonds: f.diamonds
      .filter((d) => d.diamond_type || d.diamond_shape || d.diamond_size || d.diamond_color || d.diamond_clarity || d.diamond_certification || d.carat || d.diamond_pcs)
      .map((d) => ({
        diamond_type: d.diamond_type.trim() || null,
        diamond_shape: d.diamond_shape || null,
        diamond_size: d.diamond_size.trim() || null,
        diamond_color: d.diamond_color || null,
        diamond_clarity: d.diamond_clarity || null,
        diamond_certification: d.diamond_certification.trim() || null,
        carat: d.carat ? parseFloat(d.carat) : null,
        diamond_pcs: d.diamond_pcs ? parseInt(d.diamond_pcs, 10) : null,
      })),
    stones: f.stones
      .filter((s) => s.stone_name || s.stone_quality || s.carat || s.pcs)
      .map((s) => ({
        stone_name: s.stone_name || null,
        stone_quality: s.stone_quality || null,
        carat: s.carat ? parseFloat(s.carat) : null,
        pcs: s.pcs ? parseInt(s.pcs, 10) : null,
      })),
    diamond_type: f.diamond_type.trim() || null, diamond_shape: f.diamond_shape || null,
    diamond_color: f.diamond_color || null, diamond_clarity: f.diamond_clarity || null,
    diamond_certification: f.diamond_certification.trim() || null,
    setting_type: f.setting_type.trim() || null, hallmark: f.hallmark.trim() || null,
    width_mm: f.width_mm ? parseFloat(f.width_mm) : null,
    height_mm: f.height_mm ? parseFloat(f.height_mm) : null,
    gold_purity_options: f.gold_purity_options ? f.gold_purity_options.split(",").map((t) => t.trim()).filter(Boolean) : [],
    carat: f.carat ? parseFloat(f.carat) : null,
    carat_range_min: f.carat_range_min ? parseFloat(f.carat_range_min) : null,
    carat_range_max: f.carat_range_max ? parseFloat(f.carat_range_max) : null,
    carat_options: f.carat_options.length ? f.carat_options : null,
    // color stone name/quality come from the stones list (first row bridges on the backend).
    color_stone_name: (() => { const s = f.stones.filter((x) => x.stone_name); return s.length ? s.map((x) => x.stone_name).join(",") : null; })(),
    color_stone_quality: (() => { const s = f.stones.filter((x) => x.stone_name); return s.length ? s.map((x) => x.stone_quality).join(",") : null; })(),
    base_price: f.base_price ? parseFloat(f.base_price) : 0,
    price_modifiers: f.price_modifiers.trim() || null,
    availability: f.availability,
    lead_time_days: f.lead_time_days ? parseInt(f.lead_time_days, 10) : null,
    min_order_qty: f.min_order_qty ? parseInt(f.min_order_qty, 10) : null,
    max_order_qty: f.max_order_qty ? parseInt(f.max_order_qty, 10) : null,
    is_new: f.is_new, is_active: f.is_active,
  };
}

function validateStep(step: number, form: FormData): FieldErrors {
  const errors: FieldErrors = {};
  if (step === 1) {
    if (!form.sku.trim())   errors.sku  = "SKU is required";
  }
  return errors;
}

/* ═══════════════════════════════════════════════════════
   FIELD COMPONENTS
   ═══════════════════════════════════════════════════════ */

const iBase = {
  backgroundColor: "var(--sf-bg-surface-2)",
  borderColor:     "var(--sf-divider)",
  color:           "var(--sf-text-primary)",
} as const;

const iError = {
  backgroundColor: "var(--sf-bg-surface-2)",
  borderColor:     "#ef444466",
  color:           "var(--sf-text-primary)",
  boxShadow:       "0 0 0 3px rgba(239,68,68,0.08)",
} as const;

function Field({ label, required, hint, error, children }: {
  label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium" style={{ color: "var(--sf-text-secondary)" }}>
        {label}
        {required && <span className="ml-0.5" style={{ color: "#ef4444" }}>*</span>}
      </label>
      {children}
      <AnimatePresence>
        {error ? (
          <motion.p
            key="err"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="text-[11px] flex items-center gap-1"
            style={{ color: "#ef4444" }}
          >
            <AlertCircle className="w-3 h-3 shrink-0" /> {error}
          </motion.p>
        ) : hint ? (
          <p className="text-[11px]" style={{ color: "var(--sf-text-muted)" }}>{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FInput({ label, required, hint, error, ...p }: {
  label: string; required?: boolean; hint?: string; error?: string;
} & React.ComponentProps<typeof Input>) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <Input {...p} className={`h-9 text-sm ${p.className || ""}`}
        style={{ ...(error ? iError : iBase), ...p.style }} />
    </Field>
  );
}

function FTextarea({ label, hint, error, ...p }: {
  label: string; hint?: string; error?: string;
} & React.ComponentProps<typeof Textarea>) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Textarea {...p} className={`min-h-[80px] text-sm resize-none ${p.className || ""}`}
        style={{ ...(error ? iError : iBase), ...p.style }} />
    </Field>
  );
}

function FSelect({ label, required, placeholder, value, onValueChange, error, children }: {
  label: string; required?: boolean; placeholder: string; value: string;
  onValueChange: (v: string) => void; error?: string; children: React.ReactNode;
}) {
  return (
    <Field label={label} required={required} error={error}>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className="h-9 text-sm" style={error ? iError : iBase}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent style={{ backgroundColor: "var(--sf-bg-surface-2)", borderColor: "var(--sf-divider)" }}>
          {children}
        </SelectContent>
      </Select>
    </Field>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: "var(--sf-text-muted)" }}>
        {children}
      </span>
      <div className="flex-1 h-px" style={{ backgroundColor: "var(--sf-divider)" }} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STEP CONTENT — BASIC
   ═══════════════════════════════════════════════════════ */

function StepBasic({ form, setForm, categories, collections, errors, clearError }: {
  form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>>;
  categories: Category[]; collections: Collection[]; errors: FieldErrors;
  clearError: (key: string) => void;
}) {
  const f = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [key]: e.target.value }));
    clearError(key);
  };
  // Type Category can hold several values ("DIAMOND, GOLD"): kept as a comma
  // string in the form, edited as checkboxes. A non-standard type already on
  // the product stays listed, so saving never silently drops it.
  const hasType = (list: string[], t: string) => list.some((x) => x.toUpperCase() === t.toUpperCase());
  const selectedTypes = splitList(form.type_category);
  const typeOptions = [...TYPE_CATEGORY_OPTIONS, ...selectedTypes.filter((t) => !hasType(TYPE_CATEGORY_OPTIONS, t))];
  const toggleType = (t: string) => setForm((p) => {
    const cur = splitList(p.type_category);
    const next = hasType(cur, t) ? cur.filter((x) => x.toUpperCase() !== t.toUpperCase()) : [...cur, t];
    return { ...p, type_category: next.join(", ") };
  });
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <FInput label="Product Name" hint="Optional" placeholder="e.g. Radiant Diamond Solitaire Ring"
          value={form.name} onChange={f("name")} error={errors.name} />
        <FInput label="SKU" required placeholder="e.g. RNG-18K-001"
          value={form.sku} onChange={f("sku")} error={errors.sku} />
        <FInput label="MFG Code" placeholder="e.g. M-12345" hint="Manufacturing code"
          value={form.mfg_code} onChange={f("mfg_code")} />
      </div>
      <FTextarea label="Description" placeholder="Describe the product — material, style, occasion…"
        value={form.description} onChange={f("description")} />
      <div className="grid grid-cols-2 gap-4">
        <FSelect label="Category" required placeholder="Select category"
          value={form.category_id} onValueChange={(v) => setForm((p) => ({ ...p, category_id: v }))}>
          {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        </FSelect>
        <Field label="Type Category" hint="Tick one or more">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-h-9 px-3 py-1.5 rounded-md border"
            style={iBase}>
            {typeOptions.map((t) => (
              <label key={t} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={hasType(selectedTypes, t)} onCheckedChange={() => toggleType(t)} />
                <span className="text-xs" style={{ color: "var(--sf-text-primary)" }}>{t}</span>
              </label>
            ))}
          </div>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FInput label="Sub Category" placeholder="e.g. Solitaire, Cocktail"
          value={form.sub_category} onChange={f("sub_category")} hint="Optional" />
        <FInput label="Occasion Tags" placeholder="wedding, anniversary, gift"
          value={form.occasion_tags} onChange={f("occasion_tags")} hint="Comma-separated" />
      </div>
      {collections.length > 0 && (
        <Field label="Collections">
          <div className="grid grid-cols-3 gap-2 p-3 rounded-xl border"
            style={{ backgroundColor: "var(--sf-bg-surface-2)", borderColor: "var(--sf-divider)" }}>
            {collections.map((c) => (
              <label key={c.id} className="flex items-center gap-2 cursor-pointer py-1">
                <Checkbox
                  checked={form.collection_ids.includes(c.id)}
                  onCheckedChange={() => setForm((p) => ({
                    ...p,
                    collection_ids: p.collection_ids.includes(c.id)
                      ? p.collection_ids.filter((x) => x !== c.id)
                      : [...p.collection_ids, c.id],
                  }))}
                />
                <span className="text-xs" style={{ color: "var(--sf-text-primary)" }}>{c.name}</span>
              </label>
            ))}
          </div>
        </Field>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STEP CONTENT — MEDIA
   ═══════════════════════════════════════════════════════ */

function StepMedia({ existingImages, newPreviews, newFiles, dragOver, setDragOver, fileInputRef, handleFiles, removeNew, deleteExisting, setPrimary }: {
  existingImages: ProductImage[]; newPreviews: string[]; newFiles: File[]; dragOver: boolean;
  setDragOver: (v: boolean) => void; fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFiles: (f: FileList | File[]) => void; removeNew: (i: number) => void;
  deleteExisting: (id: string) => void; setPrimary: (id: string) => void;
}) {
  const total = existingImages.length + newPreviews.length;
  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileInputRef.current?.click()}
        className="rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all"
        style={{
          borderColor: dragOver ? "#3b82f6" : "var(--sf-divider)",
          backgroundColor: dragOver ? "rgba(59,130,246,0.06)" : "var(--sf-bg-surface-2)",
        }}
      >
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl mx-auto mb-4"
          style={{ backgroundColor: dragOver ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.05)" }}>
          <ImagePlus className="w-6 h-6" style={{ color: dragOver ? "#3b82f6" : "var(--sf-text-muted)" }} />
        </div>
        <p className="text-sm font-medium mb-1" style={{ color: "var(--sf-text-secondary)" }}>
          {dragOver ? "Drop to upload" : "Drag & drop images or video here"}
        </p>
        <p className="text-xs" style={{ color: "var(--sf-text-muted)" }}>
          or click to browse · JPG, PNG, WEBP, AVIF, video (MP4/MOV) · up to {MAX_IMAGES} files
        </p>
        {total > 0 && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
            style={{ backgroundColor: "rgba(59,130,246,0.12)", color: "#3b82f6" }}>
            {total} / {MAX_IMAGES} uploaded
          </div>
        )}
        <input ref={fileInputRef} type="file" multiple accept="image/*,image/webp,image/avif,video/mp4,video/quicktime" className="hidden"
          onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ""; }} />
      </div>

      {(existingImages.length > 0 || newPreviews.length > 0) && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
          {existingImages.map((img) => (
            <div key={img.id} className="relative group rounded-xl overflow-hidden aspect-square border-2 transition-colors"
              style={{ borderColor: img.is_primary ? "var(--sf-teal)" : "transparent", backgroundColor: "var(--sf-bg-surface-2)" }}>
              {img.media_type === "video" || isVideoFile(img.url) ? (
                <video src={imageUrl(img.url)} muted loop playsInline className="w-full h-full object-cover" />
              ) : (
                <img src={imageUrl(img.url)} alt="" className="w-full h-full object-cover" />
              )}
              {img.is_primary && (
                <div className="absolute top-1.5 left-1.5">
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold"
                    style={{ backgroundColor: "var(--sf-teal)", color: "#fff" }}>
                    <Star className="w-2.5 h-2.5" fill="currentColor" /> PRIMARY
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                {!img.is_primary && (
                  <button className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/15 hover:bg-white/25 text-white transition-colors"
                    onClick={(e) => { e.stopPropagation(); setPrimary(img.id); }}>
                    <Star className="w-3.5 h-3.5" />
                  </button>
                )}
                <button className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/15 hover:bg-red-500/60 text-white transition-colors"
                  onClick={(e) => { e.stopPropagation(); deleteExisting(img.id); }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {newPreviews.map((src, idx) => (
            <div key={idx} className="relative group rounded-xl overflow-hidden aspect-square border-2"
              style={{ borderColor: "rgba(59,130,246,0.4)", backgroundColor: "var(--sf-bg-surface-2)" }}>
              {newFiles[idx]?.type.startsWith("video/") ? (
                <video src={src} muted loop playsInline className="w-full h-full object-cover" />
              ) : (
                <img src={src} alt="" className="w-full h-full object-cover" />
              )}
              <div className="absolute top-1.5 left-1.5">
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md"
                  style={{ backgroundColor: "#3b82f6", color: "#fff" }}>NEW</span>
              </div>
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/15 hover:bg-red-500/60 text-white transition-colors"
                  onClick={() => removeNew(idx)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STEP CONTENT — SPECS
   ═══════════════════════════════════════════════════════ */

// Compact themed select for the diamond grid cells (dark dropdown, not native white).
function DiaSelect({ value, onChange, placeholder, options }: {
  value: string; onChange: (v: string) => void; placeholder: string; options: string[];
}) {
  // Match the stored value to an option case-insensitively (so "ROUND" shows as
  // "Round"); if it matches nothing (e.g. an unexpected shape), keep it as a
  // custom option so it still displays and isn't silently lost.
  const v = value || "";
  const match = options.find((o) => o.toLowerCase() === v.toLowerCase());
  const current = match || v;
  const opts = current && !options.includes(current) ? [current, ...options] : options;
  return (
    <Select value={current || "__none__"} onValueChange={(nv) => onChange(nv === "__none__" ? "" : nv)}>
      <SelectTrigger className="h-8 text-xs" style={iBase}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        <SelectItem value="__none__">—</SelectItem>
        {opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function StepSpecs({ form, setForm, pendingCarat, setPendingCarat }: {
  form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>>;
  pendingCarat: string; setPendingCarat: React.Dispatch<React.SetStateAction<string>>;
}) {
  const f = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));
  return (
    <div className="space-y-6">
      <div>
        <GroupLabel>Gold</GroupLabel>
        <div className="grid grid-cols-2 gap-4">
          <FSelect label="Gold Type" placeholder="Select gold type" value={form.metal_type}
            onValueChange={(v) => setForm((p) => ({ ...p, metal_type: v }))}>
            {GOLD_TYPES.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </FSelect>
          <FSelect label="Gold Colour" placeholder="Select colour" value={form.gold_colour}
            onValueChange={(v) => setForm((p) => ({ ...p, gold_colour: v }))}>
            {GOLD_COLOURS.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
          </FSelect>
          {/* Metal Weight removed — Net Weight (g) is used for metal pricing. */}
          <FInput label="Gross Weight (g)" type="number" placeholder="5.2" value={form.gross_weight} onChange={f("gross_weight")} />
          <FInput label="Net Weight (g)" type="number" placeholder="4.8" value={form.net_weight} onChange={f("net_weight")} hint="Used for metal pricing" />
          <FInput label="Finish Options" placeholder="Polished, Matte, Brushed" value={form.finish_options} onChange={f("finish_options")} hint="Comma-separated" />
        </div>
      </div>

      <Separator style={{ backgroundColor: "var(--sf-divider)" }} />

      <div>
        <GroupLabel>Diamond</GroupLabel>
        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--sf-divider)" }}>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--sf-divider)" }}>
                {["Type", "Shape", "Size", "Shade", "Quality", "Certification", "Carat", "Pcs"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold px-2 py-2 whitespace-nowrap" style={{ color: "var(--sf-text-muted)" }}>{h}</th>
                ))}
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {form.diamonds.length === 0 ? (
                <tr><td colSpan={9} className="px-3 py-6 text-center text-xs" style={{ color: "var(--sf-text-muted)" }}>No diamonds yet — click "Add diamond" below.</td></tr>
              ) : form.diamonds.map((d, i) => {
                const upd = (key: keyof DiamondRow, v: string) =>
                  setForm((p) => ({ ...p, diamonds: p.diamonds.map((x, j) => (j === i ? { ...x, [key]: v } : x)) }));
                return (
                  <tr key={i} style={{ borderTop: "1px solid var(--sf-divider)" }}>
                    <td className="p-1" style={{ minWidth: 120 }}>
                      <input value={d.diamond_type} onChange={(e) => upd("diamond_type", e.target.value)} placeholder="Natural"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="p-1" style={{ minWidth: 130 }}><DiaSelect value={d.diamond_shape} onChange={(v) => upd("diamond_shape", v)} placeholder="Shape" options={DIAMOND_SHAPES} /></td>
                    <td className="p-1" style={{ minWidth: 80 }}>
                      <input value={d.diamond_size} onChange={(e) => upd("diamond_size", e.target.value)} placeholder="-2"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="p-1" style={{ minWidth: 95 }}><DiaSelect value={d.diamond_color} onChange={(v) => upd("diamond_color", v)} placeholder="Shade" options={DIAMOND_SHADES} /></td>
                    <td className="p-1" style={{ minWidth: 110 }}><DiaSelect value={d.diamond_clarity} onChange={(v) => upd("diamond_clarity", v)} placeholder="Quality" options={DIAMOND_QUALITIES} /></td>
                    <td className="p-1" style={{ minWidth: 100 }}><DiaSelect value={d.diamond_certification} onChange={(v) => upd("diamond_certification", v)} placeholder="Cert" options={["GIA", "GSI", "IGI"]} /></td>
                    <td className="p-1" style={{ minWidth: 85 }}>
                      <input type="number" value={d.carat} onChange={(e) => upd("carat", e.target.value)} placeholder="1.5"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="p-1" style={{ minWidth: 70 }}>
                      <input type="number" value={d.diamond_pcs} onChange={(e) => upd("diamond_pcs", e.target.value)} placeholder="1"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="px-1 text-center">
                      <button onClick={() => setForm((p) => ({ ...p, diamonds: p.diamonds.filter((_, j) => j !== i) }))}
                        title="Delete diamond" className="w-7 h-7 rounded-lg inline-flex items-center justify-center"
                        style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer" }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button onClick={() => setForm((p) => ({ ...p, diamonds: [...p.diamonds, { ...EMPTY_DIAMOND }] }))}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg"
          style={{ color: "var(--sf-teal)", backgroundColor: "var(--sf-bg-surface-2)", border: "none", cursor: "pointer" }}>
          <Plus className="w-3.5 h-3.5" /> Add diamond
        </button>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <FInput label="Setting Type" placeholder="Prong, Bezel, Pave" value={form.setting_type} onChange={f("setting_type")} />
        </div>
      </div>

      <Separator style={{ backgroundColor: "var(--sf-divider)" }} />

      <div>
        <GroupLabel>Color Stones</GroupLabel>
        <p className="text-[11px] mb-3" style={{ color: "var(--sf-text-muted)" }}>
          Each stone has its own name, quality, carat &amp; pcs. Stone cost = rate/ct × total carat (per-carat) or rate × pcs (per-piece), summed across all stones.
        </p>
        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--sf-divider)" }}>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--sf-divider)" }}>
                {["Stone Name", "Stone Quality", "Carat", "Pcs"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold px-2 py-2 whitespace-nowrap" style={{ color: "var(--sf-text-muted)" }}>{h}</th>
                ))}
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {form.stones.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-xs" style={{ color: "var(--sf-text-muted)" }}>No stones yet — click "Add stone" below.</td></tr>
              ) : form.stones.map((s, i) => {
                const upd = (key: keyof StoneRow, v: string) =>
                  setForm((p) => ({ ...p, stones: p.stones.map((x, j) => (j === i ? { ...x, [key]: v } : x)) }));
                return (
                  <tr key={i} style={{ borderTop: "1px solid var(--sf-divider)" }}>
                    <td className="p-1" style={{ minWidth: 170 }}>
                      <DiaSelect value={s.stone_name}
                        onChange={(v) => setForm((p) => ({ ...p, stones: p.stones.map((x, j) => (j === i ? { ...x, stone_name: v, stone_quality: "" } : x)) }))}
                        placeholder="Stone" options={COLOR_STONE_NAMES} />
                    </td>
                    <td className="p-1" style={{ minWidth: 170 }}>
                      <DiaSelect value={s.stone_quality} onChange={(v) => upd("stone_quality", v)} placeholder="Quality" options={COLOR_STONE_QUALITY_MAP[s.stone_name] || []} />
                    </td>
                    <td className="p-1" style={{ minWidth: 90 }}>
                      <input type="number" value={s.carat} onChange={(e) => upd("carat", e.target.value)} placeholder="1.0"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="p-1" style={{ minWidth: 70 }}>
                      <input type="number" value={s.pcs} onChange={(e) => upd("pcs", e.target.value)} placeholder="2"
                        className="h-8 w-full px-2 text-sm rounded-md outline-none" style={iBase} />
                    </td>
                    <td className="px-1 text-center">
                      <button onClick={() => setForm((p) => ({ ...p, stones: p.stones.filter((_, j) => j !== i) }))}
                        title="Delete stone" className="w-7 h-7 rounded-lg inline-flex items-center justify-center"
                        style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer" }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button onClick={() => setForm((p) => ({ ...p, stones: [...p.stones, { ...EMPTY_STONE }] }))}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg"
          style={{ color: "var(--sf-teal)", backgroundColor: "var(--sf-bg-surface-2)", border: "none", cursor: "pointer" }}>
          <Plus className="w-3.5 h-3.5" /> Add stone
        </button>
      </div>

      <Separator style={{ backgroundColor: "var(--sf-divider)" }} />

      <div>
        <GroupLabel>Carat & Dimensions</GroupLabel>
        <div className="grid grid-cols-3 gap-4">
          <FInput label="Carat Range Min" type="number" placeholder="0.5" value={form.carat_range_min} onChange={f("carat_range_min")} />
          <FInput label="Carat Range Max" type="number" placeholder="3.0" value={form.carat_range_max} onChange={f("carat_range_max")} />
          <FInput label="Hallmark" placeholder="BIS 916" value={form.hallmark} onChange={f("hallmark")} />
          <FInput label="Width (mm)" type="number" placeholder="2.5" value={form.width_mm} onChange={f("width_mm")} />
          <FInput label="Height (mm)" type="number" placeholder="8.0" value={form.height_mm} onChange={f("height_mm")} />
        </div>
        <div className="mt-5">
          <GroupLabel>Carat Options</GroupLabel>
          {form.carat_options.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {[...form.carat_options].sort((a, b) => a - b).map((ct) => (
                <div key={ct} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                  style={{ backgroundColor: "var(--sf-bg-surface-3)", color: "var(--sf-text-primary)", border: "1px solid var(--sf-divider)" }}>
                  {ct} ct
                  <button type="button" onClick={() => setForm((p) => ({ ...p, carat_options: p.carat_options.filter(v => v !== ct) }))}>
                    <X className="h-3 w-3 opacity-70" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <div className="w-32">
              <FInput label="Add Carat" type="number" placeholder="e.g. 1.5" step="0.25"
                value={pendingCarat} onChange={(e) => setPendingCarat(e.target.value)} />
            </div>
            <button type="button"
              disabled={!pendingCarat || isNaN(parseFloat(pendingCarat)) || form.carat_options.includes(parseFloat(pendingCarat))}
              onClick={() => { const val = parseFloat(pendingCarat); if (!isNaN(val) && !form.carat_options.includes(val)) { setForm((p) => ({ ...p, carat_options: [...p.carat_options, val] })); setPendingCarat(""); } }}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg mb-0.5 transition-opacity"
              style={{ backgroundColor: "rgba(168,85,247,0.15)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.4)", cursor: "pointer", opacity: (!pendingCarat || isNaN(parseFloat(pendingCarat)) || form.carat_options.includes(parseFloat(pendingCarat))) ? 0.4 : 1 }}>
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STEP CONTENT — PRICING
   ═══════════════════════════════════════════════════════ */

function StepPricing({ form, setForm, errors, clearError, productId }: {
  form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>>; errors: FieldErrors;
  clearError: (key: string) => void; productId?: string;
}) {
  const f = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [key]: e.target.value }));
    clearError(key);
  };
  return (
    <div className="space-y-5">
      <RetailerPricePreview productId={productId} />
    </div>
  );
}

/* ── Retailer price preview (admin): pick a retailer → see their price ── */
function RetailerPricePreview({ productId }: { productId?: string }) {
  const [retailers, setRetailers] = useState<any[]>([]);
  const [rid, setRid] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productId) return;
    adminPricing.retailers().then((d: any) => setRetailers(d || [])).catch(() => {});
  }, [productId]);

  useEffect(() => {
    // Require a retailer selection before showing a price.
    if (!productId || !rid) { setResult(null); return; }
    setLoading(true);
    adminPricing.preview(productId, rid)
      .then((d: any) => setResult(d))
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  }, [productId, rid]);

  // Currency follows the previewed retailer's country (₹ India / $ US).
  const isINR = (result?.country || "India") === "India";
  const inr = (n: any) => (isINR ? "₹" : "$") + Math.round(Number(n) || 0).toLocaleString(isINR ? "en-IN" : "en-US");

  const d = result?.breakdown?.detail;
  const makingInfo = (m: any) =>
    m.mode === "percent" ? `${m.value}% of metal`
    : (m.mode === "gross" || m.mode === "net") ? `${inr(m.value)}/g × ${Number(d?.gold?.weight) || 0} g (net wt)`
    : `flat ${inr(m.value)}`;
  const diaLines: any[] = d?.diamond?.lines || [];
  const stnLines: any[] = d?.stone?.lines || [];
  // Grade/sieve can be missing (ungraded diamond) — never render "null".
  const diaGrade = (sh: any, cl: any) => (sh && cl) ? `${sh}-${cl}` : (sh || cl || "ungraded");
  // "any" = priced off the chart's blank / "Any size" sieve row.
  const diaSieve = (sv: any) => sv === "any" ? "any size · " : (sv && sv !== "~") ? `${sv} · ` : "";
  // One row per diamond / stone when there are several, else a single summary row.
  const diamondRows = !d ? [] : diaLines.length > 1
    ? diaLines.map((l, i) => ({ label: `Diamond #${i + 1}`, cost: l.cost, info: l.matched ? `${diaSieve(l.sieve)}${diaGrade(l.shade, l.clarity)} · ${inr(l.rate_per_carat)} × ${l.carat || 1}ct` : "no rate matched" }))
    : [{ label: "Diamond", cost: d.diamond.cost, info: d.diamond.matched ? `${diaGrade(d.diamond.shade, d.diamond.clarity)} · ${diaSieve(d.diamond.sieve)}${inr(d.diamond.rate_per_carat)} × ${d.diamond.carat || 1}ct` : "no rate matched" }];
  const stoneLineInfo = (l: any) => l.unit === "carat"
    ? `${l.name} · ${inr(l.rate)} × ${l.carat || 1}ct`
    : `${l.name} · ${inr(l.rate)} × ${l.pcs || 1}pcs`;
  const stoneRows = !d ? [] : stnLines.length > 1
    ? stnLines.map((l, i) => ({ label: `Stone #${i + 1}`, cost: l.cost, info: l.matched ? stoneLineInfo(l) : "no rate matched" }))
    : [{ label: "Stone", cost: d.stone.cost, info: d.stone.matched ? stoneLineInfo(d.stone) : "no stone / no rate" }];
  const lines = d ? [
    { label: "Metal", cost: d.gold.cost, info: `${d.gold.gold_type || "—"} · ${inr(d.gold.rate_per_gram)}/g × ${d.gold.weight || 0}g` },
    ...diamondRows,
    ...stoneRows,
    { label: "Making", cost: d.making.cost, info: makingInfo(d.making) },
    ...(d.duty && d.duty.percent > 0
      ? [{ label: "Duty", cost: d.duty.cost, info: `${d.duty.percent}% of ${inr(d.duty.base)} (total value)` }]
      : []),
  ] : [];
  // No retailer → price is the dynamic per-section sum (never the static base_price).
  const dynamicTotal = d ? d.gold.cost + d.diamond.cost + d.stone.cost + d.making.cost + (d.duty?.cost || 0) : 0;
  const shownPrice = rid ? result?.price : dynamicTotal;
  const shownSource = rid ? result?.source : "dynamic";

  return (
    <div className="rounded-xl p-4" style={{ backgroundColor: "var(--sf-bg-surface-2)", border: "1px solid var(--sf-divider)" }}>
      <p className="text-xs font-semibold mb-1" style={{ color: "var(--sf-teal)" }}>Retailer price preview</p>
      {!productId ? (
        <p className="text-[11px]" style={{ color: "var(--sf-text-muted)" }}>
          Save the product first to preview how each retailer's price is computed.
        </p>
      ) : (
        <>
          <p className="text-[11px] mb-3" style={{ color: "var(--sf-text-muted)" }}>
            Pick a retailer to see the price they'll be shown for this product.
          </p>
          <div className="max-w-xs mb-3">
            <FSelect
              label=""
              placeholder="Select a retailer…"
              value={rid || "__none__"}
              onValueChange={(v) => setRid(v === "__none__" ? "" : v)}
            >
              <SelectItem value="__none__">Select a retailer…</SelectItem>
              {retailers.map((r) => (
                <SelectItem key={r.id} value={r.id}>{r.name || "Unnamed retailer"}</SelectItem>
              ))}
            </FSelect>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 text-xs" style={{ color: "var(--sf-text-muted)" }}>
              <Loader2 className="w-4 h-4 animate-spin" /> Calculating…
            </div>
          ) : result ? (
            <div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-2xl font-semibold" style={{ color: "var(--sf-text-primary)" }}>{inr(shownPrice)}</span>
                <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded"
                  style={{ background: "var(--sf-bg-surface)", color: "var(--sf-text-muted)" }}>{shownSource}</span>
              </div>
              {d ? (
                <div className="rounded-lg overflow-hidden" style={{ border: "1px solid var(--sf-divider)" }}>
                  {lines.map((ln) => (
                    <div key={ln.label} className="flex items-center justify-between gap-3 px-3 py-1.5"
                      style={{ borderBottom: "1px solid var(--sf-divider)" }}>
                      <div className="min-w-0">
                        <p className="text-[11px]" style={{ color: "var(--sf-text-primary)" }}>{ln.label}</p>
                        <p className="text-[10px] truncate" style={{ color: "var(--sf-text-muted)" }}>{ln.info}</p>
                      </div>
                      <span className="text-[11px] font-medium whitespace-nowrap"
                        style={{ color: ln.cost > 0 ? "var(--sf-text-primary)" : "var(--sf-text-muted)" }}>{inr(ln.cost)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-3 py-1.5" style={{ background: "var(--sf-bg-surface)" }}>
                    <span className="text-[11px] font-semibold" style={{ color: "var(--sf-text-primary)" }}>
                      {rid ? "Retailer price" : "Dynamic total"}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: "var(--sf-teal)" }}>{inr(shownPrice)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px]" style={{ color: "var(--sf-text-muted)" }}>
                  {result.source === "override" ? "Fixed price override for this retailer." : "No breakdown available."}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[11px]" style={{ color: "var(--sf-text-muted)" }}>
              Select a retailer above to view the price.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   STEP CONTENT — STATUS
   ═══════════════════════════════════════════════════════ */

function StepStatus({ form, setForm }: { form: FormData; setForm: React.Dispatch<React.SetStateAction<FormData>> }) {
  const f = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));
  return (
    <div className="space-y-6">
      <GroupLabel>Stock Settings</GroupLabel>
      <div className="grid grid-cols-3 gap-4">
        <FSelect label="Availability" required placeholder="Select" value={form.availability}
          onValueChange={(v) => setForm((p) => ({ ...p, availability: v }))}>
          {AVAILABILITY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </FSelect>
        <FInput label="Lead Time (days)" type="number" placeholder="7" value={form.lead_time_days} onChange={f("lead_time_days")} />
        <div className="grid grid-cols-2 gap-3">
          <FInput label="Min Qty" type="number" placeholder="1" value={form.min_order_qty} onChange={f("min_order_qty")} />
          <FInput label="Max Qty" type="number" placeholder="100" value={form.max_order_qty} onChange={f("max_order_qty")} />
        </div>
      </div>

      <Separator style={{ backgroundColor: "var(--sf-divider)" }} />

      <GroupLabel>Visibility Flags</GroupLabel>
      <div className="grid grid-cols-2 gap-4">
        {[
          { key: "is_new" as const, label: "New Arrival", desc: 'Displays a "NEW" badge on the catalog card', on: "rgba(48,184,191,0.08)", border: "rgba(48,184,191,0.3)", color: "var(--sf-teal)" },
          { key: "is_active" as const, label: "Active", desc: "Visible to retailers in the product catalog", on: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.3)", color: "#22c55e" },
        ].map(({ key, label, desc, on, border, color }) => (
          <label key={key} className="flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all"
            style={{
              backgroundColor: form[key] ? on : "var(--sf-bg-surface-2)",
              borderColor: form[key] ? border : "var(--sf-divider)",
            }}>
            <Checkbox checked={form[key]} onCheckedChange={(v) => setForm((p) => ({ ...p, [key]: v === true }))} className="mt-0.5" />
            <div>
              <p className="text-sm font-medium" style={{ color: form[key] ? color : "var(--sf-text-primary)" }}>{label}</p>
              <p className="text-xs mt-0.5" style={{ color: "var(--sf-text-muted)" }}>{desc}</p>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   PAGE LOADING SKELETON
   ═══════════════════════════════════════════════════════ */

function WizardSkeleton() {
  return (
    <div className="min-h-screen animate-pulse" style={{ backgroundColor: "var(--sf-bg-base)" }}>
      <div className="h-14 border-b" style={{ backgroundColor: "var(--sf-bg-surface-1)", borderColor: "var(--sf-divider)" }} />
      <div className="h-0.5" style={{ backgroundColor: "var(--sf-divider)" }} />
      <div className="max-w-6xl mx-auto px-6 py-8 flex gap-8">
        <aside className="w-60 shrink-0 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl" style={{ backgroundColor: "var(--sf-bg-surface-1)" }} />
          ))}
        </aside>
        <div className="flex-1 space-y-4">
          <div className="h-12 w-48 rounded-xl" style={{ backgroundColor: "var(--sf-bg-surface-1)" }} />
          <div className="rounded-2xl p-6 space-y-4" style={{ backgroundColor: "var(--sf-bg-surface-1)", border: "1px solid var(--sf-divider)" }}>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-9 rounded-lg" style={{ backgroundColor: "var(--sf-bg-surface-2)" }} />
              <div className="h-9 rounded-lg" style={{ backgroundColor: "var(--sf-bg-surface-2)" }} />
            </div>
            <div className="h-20 rounded-lg" style={{ backgroundColor: "var(--sf-bg-surface-2)" }} />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-9 rounded-lg" style={{ backgroundColor: "var(--sf-bg-surface-2)" }} />
              <div className="h-9 rounded-lg" style={{ backgroundColor: "var(--sf-bg-surface-2)" }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN WIZARD
   ═══════════════════════════════════════════════════════ */

export function AdminProductWizard() {
  const { id }  = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit   = !!id;

  const stepKey = id ? `sf_wizard_step_${id}` : null;
  const [step,           setStep]           = useState<number>(() => {
    if (!stepKey) return 1;
    const saved = parseInt(localStorage.getItem(stepKey) || "", 10);
    return saved >= 1 && saved <= STEPS.length ? saved : 1;
  });
  const [direction,      setDirection]      = useState(1);   // 1=forward, -1=backward
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [fieldErrors,    setFieldErrors]    = useState<FieldErrors>({});
  const clearError = (key: string) => setFieldErrors((p) => { const n = { ...p }; delete n[key]; return n; });
  const [globalError,    setGlobalError]    = useState<string | null>(null);
  const [form,           setForm]           = useState<FormData>({ ...EMPTY });
  const [pendingCarat,   setPendingCarat]   = useState("");
  const [categories,     setCategories]     = useState<Category[]>([]);
  const [collections,    setCollections]    = useState<Collection[]>([]);
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [newFiles,       setNewFiles]       = useState<File[]>([]);
  const [newPreviews,    setNewPreviews]     = useState<string[]>([]);
  const [dragOver,       setDragOver]       = useState(false);
  const [pageLoading,    setPageLoading]    = useState(isEdit);
  const [saving,         setSaving]         = useState(false);
  const [uploading,      setUploading]      = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [cats, colls] = await Promise.all([adminProducts.categories(), adminProducts.collections()]);
        setCategories(cats || []);
        setCollections(colls || []);
      } catch { /* silent */ }
    })();
  }, []);

  // Remember the active step across reloads (per product, edit only).
  useEffect(() => { if (stepKey) localStorage.setItem(stepKey, String(step)); }, [stepKey, step]);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const d: ProductDetail = await adminProducts.detail(id!);
        setForm(detailToForm(d));
        setExistingImages(d.images || []);
        // Editing an existing product: every step is already filled, so make them
        // all reachable/clickable from the stepper.
        setCompletedSteps(new Set(STEPS.map((s) => s.id)));
      } catch (e: any) {
        setGlobalError(e.message || "Failed to load product");
      } finally {
        setPageLoading(false);
      }
    })();
  }, [id, isEdit]);

  function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (!arr.length) return;
    if (existingImages.length + newFiles.length + arr.length > MAX_IMAGES) {
      setGlobalError(`Maximum ${MAX_IMAGES} files allowed.`); return;
    }
    setNewFiles((p) => [...p, ...arr]);
    setNewPreviews((p) => [...p, ...arr.map((f) => URL.createObjectURL(f))]);
    setGlobalError(null);
  }
  function removeNew(idx: number) {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewFiles((p) => p.filter((_, i) => i !== idx));
    setNewPreviews((p) => p.filter((_, i) => i !== idx));
  }
  async function deleteExisting(imgId: string) {
    try { await adminProducts.deleteImage(imgId); setExistingImages((p) => p.filter((i) => i.id !== imgId)); }
    catch { /* silent */ }
  }
  async function setPrimary(imgId: string) {
    try { await adminProducts.setPrimaryImage(imgId); setExistingImages((p) => p.map((i) => ({ ...i, is_primary: i.id === imgId }))); }
    catch { /* silent */ }
  }

  async function goNext() {
    const errs = validateStep(step, form);
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return; }
    setFieldErrors({});
    setGlobalError(null);
    // In edit mode, persist this step's changes to the backend before advancing.
    if (isEdit) {
      const ok = await persist();
      if (!ok) return;
      toast.success("Saved");
    }
    setCompletedSteps((p) => new Set([...p, step]));
    setDirection(1);
    setStep((s) => Math.min(STEPS.length, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setFieldErrors({});
    setGlobalError(null);
    setDirection(-1);
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jumpTo(s: number) {
    if (s === step) return;
    if (isEdit || completedSteps.has(s) || s < step) {
      setFieldErrors({});
      setGlobalError(null);
      setDirection(s > step ? 1 : -1);
      setStep(s);
    }
  }

  // Persist to the backend (update or create + image upload). No navigation.
  async function persist(): Promise<boolean> {
    setSaving(true); setGlobalError(null);
    try {
      const payload = formToPayload(form);
      let pid = id;
      if (isEdit) { await adminProducts.update(id!, payload); }
      else { const c = await adminProducts.create(payload); pid = c.id || c.product?.id; }
      if (newFiles.length > 0 && pid) {
        setUploading(true);
        try { await adminProducts.uploadImages(pid, newFiles); } catch { /* silent */ } finally { setUploading(false); }
      }
      return true;
    } catch (e: any) {
      setGlobalError(e.message || "Failed to save product");
      return false;
    } finally {
      setSaving(false);
    }
  }

  // Save and finish (leave the wizard) — used by the final Create/Update button.
  async function handleSave() {
    const errs = validateStep(step, form);
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return; }
    const ok = await persist();
    if (!ok) return;
    newPreviews.forEach((u) => URL.revokeObjectURL(u));
    navigate("/admin/products");
  }

  // Save but stay in the wizard — used by the top-bar Save while editing.
  async function handleSaveStay() {
    const errs = validateStep(step, form);
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return; }
    const ok = await persist();
    if (ok) toast.success("Saved");
  }

  const isLastStep    = step === STEPS.length;
  const currentStep   = STEPS[step - 1];
  const isBusy        = saving || uploading;

  if (pageLoading) return <WizardSkeleton />;

  /* ── Direction-aware animation variants ─── */
  const slideVariants = {
    enter:   { opacity: 0, x: direction * 32 },
    center:  { opacity: 1, x: 0 },
    exit:    { opacity: 0, x: direction * -32 },
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--sf-bg-base)" }}>

      {/* ── Top bar ──────────────────────────────────── */}
      <div
        className="sticky top-0 z-20 h-14 flex items-center justify-between px-6"
        style={{ backgroundColor: "var(--sf-bg-surface-1)", borderBottom: "1px solid var(--sf-divider)" }}
      >
        <button
          onClick={() => navigate("/admin/products")}
          className="flex items-center gap-1.5 text-sm font-medium transition-colors"
          style={{ color: "var(--sf-text-muted)", background: "none", border: "none", cursor: "pointer" }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--sf-text-primary)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--sf-text-muted)")}
        >
          <ArrowLeft className="w-4 h-4" />
          Products
        </button>

        <div className="absolute left-1/2 -translate-x-1/2 text-center">
          <p className="text-sm font-semibold" style={{ color: "var(--sf-text-primary)" }}>
            {isEdit ? "Edit Product" : "New Product"}
          </p>
          <p className="text-[10px]" style={{ color: "var(--sf-text-muted)" }}>
            Step {step} of {STEPS.length} — {currentStep.label}
          </p>
        </div>

        {/* Save shortcut in top bar — on the last step (create) or any step (edit). */}
        {(isLastStep || isEdit) && (
          <button
            disabled={isBusy}
            onClick={isEdit ? handleSaveStay : handleSave}
            className="flex items-center gap-1.5 px-4 h-8 rounded-lg text-xs font-semibold transition-opacity disabled:opacity-60"
            style={{ backgroundColor: currentStep.color === "var(--sf-teal)" ? "var(--sf-teal)" : currentStep.color, color: "#fff", border: "none", cursor: isBusy ? "not-allowed" : "pointer" }}
          >
            {isBusy
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />{uploading ? "Uploading…" : "Saving…"}</>
              : <><Save className="w-3.5 h-3.5" />{isEdit ? "Update" : "Create"}</>}
          </button>
        )}
        {!isLastStep && !isEdit && <div className="w-24" />}
      </div>

      {/* ── Step progress bar ────────────────────────── */}
      <div className="h-[3px] w-full" style={{ backgroundColor: "var(--sf-divider)" }}>
        <motion.div
          className="h-full"
          style={{ background: `linear-gradient(90deg, var(--sf-teal), ${currentStep.glow})` }}
          animate={{ width: `${(step / STEPS.length) * 100}%` }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 flex gap-8">

        {/* ── Step sidebar ─────────────────────────── */}
        <aside className="w-56 shrink-0">
          <div className="sticky top-24 space-y-1">
            {STEPS.map((s) => {
              const isDone     = completedSteps.has(s.id);
              const isActive   = step === s.id;
              const isReachable = isEdit || isDone || s.id <= step;
              const Icon       = s.icon;

              return (
                <button
                  key={s.id}
                  onClick={() => jumpTo(s.id)}
                  disabled={!isReachable}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all disabled:cursor-default disabled:opacity-50"
                  style={{
                    backgroundColor: isActive ? `${s.glow}14` : "transparent",
                    border: isActive ? `1px solid ${s.glow}30` : "1px solid transparent",
                    cursor: isReachable ? "pointer" : "default",
                  }}
                  onMouseEnter={e => { if (!isActive && isReachable) (e.currentTarget as HTMLElement).style.backgroundColor = "rgba(255,255,255,0.03)"; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
                >
                  {/* Circle */}
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-all"
                    style={{
                      backgroundColor: isDone ? s.glow : isActive ? `${s.glow}22` : "var(--sf-bg-surface-2)",
                      color:           isDone ? "#fff" : isActive ? s.color : "var(--sf-text-muted)",
                      border:          isActive && !isDone ? `1.5px solid ${s.glow}` : "none",
                    }}
                  >
                    {isDone
                      ? <Check className="w-3 h-3" strokeWidth={3} />
                      : <Icon className="w-3.5 h-3.5" />}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate"
                      style={{ color: isActive ? s.color : isDone ? "var(--sf-text-secondary)" : "var(--sf-text-muted)" }}>
                      {s.label}
                    </p>
                    <p className="text-[10px] truncate mt-0.5" style={{ color: "var(--sf-text-muted)" }}>
                      {s.desc}
                    </p>
                  </div>

                  {isDone && !isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.glow }} />
                  )}
                </button>
              );
            })}

            {/* Progress card */}
            {completedSteps.size > 0 && (
              <div className="mt-3 p-3 rounded-xl" style={{ backgroundColor: "var(--sf-bg-surface-2)", border: "1px solid var(--sf-divider)" }}>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "var(--sf-text-muted)" }}>Progress</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      animate={{ width: `${(completedSteps.size / STEPS.length) * 100}%` }}
                      transition={{ duration: 0.4 }}
                      style={{ backgroundColor: "var(--sf-teal)" }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold shrink-0" style={{ color: "var(--sf-teal)" }}>
                    {completedSteps.size}/{STEPS.length}
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── Main content ─────────────────────────── */}
        <div className="flex-1 min-w-0">

          {/* Step header */}
          <div className="mb-5 flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${currentStep.glow}18` }}
            >
              <currentStep.icon className="w-5 h-5" style={{ color: currentStep.color }} />
            </div>
            <div>
              <h2 className="text-lg font-bold" style={{ fontFamily: "'General Sans', 'Inter', sans-serif", color: "var(--sf-text-primary)" }}>
                {currentStep.label}
              </h2>
              <p className="text-xs" style={{ color: "var(--sf-text-muted)" }}>{currentStep.desc}</p>
            </div>
            {/* Step accent dot */}
            <div className="ml-auto flex items-center gap-1">
              {STEPS.map((s) => (
                <div key={s.id}
                  className="rounded-full transition-all duration-300"
                  style={{
                    width:  step === s.id ? 20 : 6,
                    height: 6,
                    backgroundColor: step === s.id ? s.glow : completedSteps.has(s.id) ? `${s.glow}55` : "var(--sf-divider)",
                  }}
                />
              ))}
            </div>
          </div>

          {/* Global error */}
          <AnimatePresence>
            {globalError && (
              <motion.div
                initial={{ opacity: 0, y: -6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -6, height: 0 }}
                className="mb-4 flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm overflow-hidden"
                style={{ backgroundColor: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="flex-1">{globalError}</span>
                <button onClick={() => setGlobalError(null)} style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer" }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step card */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl p-6"
              style={{ backgroundColor: "var(--sf-bg-surface-1)", border: "1px solid var(--sf-divider)" }}
            >
              {step === 1 && (
                <StepBasic form={form} setForm={setForm} categories={categories}
                  collections={collections} errors={fieldErrors} clearError={clearError} />
              )}
              {step === 2 && (
                <StepMedia existingImages={existingImages} newPreviews={newPreviews} newFiles={newFiles}
                  dragOver={dragOver} setDragOver={setDragOver}
                  fileInputRef={fileInputRef} handleFiles={handleFiles}
                  removeNew={removeNew} deleteExisting={deleteExisting} setPrimary={setPrimary} />
              )}
              {step === 3 && (
                <StepSpecs form={form} setForm={setForm} pendingCarat={pendingCarat} setPendingCarat={setPendingCarat} />
              )}
              {step === 4 && <StepPricing form={form} setForm={setForm} errors={fieldErrors} clearError={clearError} productId={id} />}
              {step === 5 && <StepStatus form={form} setForm={setForm} />}
            </motion.div>
          </AnimatePresence>

          {/* ── Bottom nav ─────────────────────────── */}
          <div className="flex items-center justify-between mt-6 gap-3">

            {/* Back / Cancel */}
            <button
              onClick={step === 1 ? () => navigate("/admin/products") : goBack}
              className="flex items-center gap-2 px-5 h-10 rounded-xl text-sm font-medium transition-colors"
              style={{
                backgroundColor: "var(--sf-bg-surface-1)",
                border:          "1px solid var(--sf-divider)",
                color:           "var(--sf-text-secondary)",
                cursor:          "pointer",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--sf-divider)")}
            >
              <ChevronLeft className="w-4 h-4" />
              {step === 1 ? "Cancel" : "Back"}
            </button>

            {/* Next / Save */}
            <button
              disabled={isBusy}
              onClick={isLastStep ? handleSave : goNext}
              className="flex items-center gap-2 px-6 h-10 rounded-xl text-sm font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: `linear-gradient(135deg, ${currentStep.glow}, ${currentStep.glow}bb)`,
                color:  "#fff",
                border: "none",
                cursor: isBusy ? "not-allowed" : "pointer",
                boxShadow: `0 4px 20px ${currentStep.glow}40`,
              }}
              onMouseEnter={e => { if (!isBusy) (e.currentTarget as HTMLElement).style.opacity = "0.9"; }}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
            >
              {isBusy ? (
                <><Loader2 className="w-4 h-4 animate-spin" />{uploading ? "Uploading…" : "Saving…"}</>
              ) : isLastStep ? (
                <><Save className="w-4 h-4" />{isEdit ? "Update Product" : "Create Product"}</>
              ) : (
                <>Next step <ChevronRight className="w-4 h-4" /></>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Full-screen save overlay ──────────────── */}
      <AnimatePresence>
        {isBusy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4"
            style={{ backgroundColor: "rgba(8,10,13,0.75)", backdropFilter: "blur(6px)" }}
          >
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${currentStep.glow}30, ${currentStep.glow}15)`, border: `1px solid ${currentStep.glow}40` }}
            >
              <Loader2 className="w-7 h-7 animate-spin" style={{ color: currentStep.glow }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--sf-text-primary)" }}>
              {uploading ? "Uploading images…" : isEdit ? "Updating product…" : "Creating product…"}
            </p>
            <p className="text-xs" style={{ color: "var(--sf-text-muted)" }}>Please don't close this tab</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
