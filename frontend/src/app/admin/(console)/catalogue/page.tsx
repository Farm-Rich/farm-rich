"use client";

import { useMemo, useState } from "react";
import {
  Images,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { CuratedBox, IndividualProduceItem } from "@/lib/catalogData";
import type { StockStatus } from "@/lib/validators";
import {
  formatKoboToNaira,
  formatKoboToNairaInput,
  formatNairaInput,
  parseNairaInputToKobo,
} from "@/lib/format";
import { useAdminStore } from "@/store/useAdminStore";
import { useCartStore } from "@/store/useCartStore";
import { Modal } from "@/components/ui/Modal";
import { FallbackImage } from "@/components/ui/FallbackImage";
import { ImagePickerField } from "@/components/admin/ImagePickerField";

type CatalogueTab = "BOXES" | "PRODUCE";

const DEFAULT_BOX_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85";
const DEFAULT_PRODUCE_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=85";

function formatStockLabel(status: StockStatus): string {
  if (status === "OUT_OF_STOCK") return "Out of stock";
  if (status === "LIMITED") return "Limited harvest";
  return "In stock";
}

function getAllProductImages(item: {
  imageUrl: string;
  galleryImages?: string[];
}): string[] {
  const list = [item.imageUrl, ...(item.galleryImages || [])].filter(Boolean);
  return Array.from(new Set(list));
}

export default function AdminCataloguePage() {
  const boxes = useAdminStore((s) => s.boxes);
  const produceItems = useAdminStore((s) => s.produceItems);
  const updateBox = useAdminStore((s) => s.updateBox);
  const addBox = useAdminStore((s) => s.addBox);
  const deleteBox = useAdminStore((s) => s.deleteBox);
  const updateProduceItem = useAdminStore((s) => s.updateProduceItem);
  const addProduceItem = useAdminStore((s) => s.addProduceItem);
  const deleteProduceItem = useAdminStore((s) => s.deleteProduceItem);
  const showToast = useCartStore((s) => s.showToast);

  const [tab, setTab] = useState<CatalogueTab>("BOXES");
  const [confirmDeleteBoxId, setConfirmDeleteBoxId] = useState<string | null>(
    null
  );
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(
    null
  );

  // Produce Search & Filters
  const [prodSearch, setProdSearch] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState("ALL");
  const [prodStockFilter, setProdStockFilter] = useState("ALL");

  // Curated Box Create / Edit Modal State
  const [boxModalOpen, setBoxModalOpen] = useState(false);
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
  const [boxCode, setBoxCode] = useState("");
  const [boxName, setBoxName] = useState("");
  const [boxBadge, setBoxBadge] = useState("");
  const [boxDesc, setBoxDesc] = useState("");
  const [boxWeeklyNaira, setBoxWeeklyNaira] = useState("");
  const [boxContentsText, setBoxContentsText] = useState("");
  const [boxImages, setBoxImages] = useState<string[]>([]);
  const [boxFormError, setBoxFormError] = useState<string | null>(null);

  // Individual Produce Create / Edit Modal State
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodUnit, setProdUnit] = useState("");
  const [prodCat, setProdCat] =
    useState<IndividualProduceItem["category"]>("Prep Veggies");
  const [prodNaira, setProdNaira] = useState("");
  const [prodStatus, setProdStatus] = useState<StockStatus>("IN_STOCK");
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodFormError, setProdFormError] = useState<string | null>(null);

  const filteredProduce = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return produceItems.filter((item) => {
      if (prodCatFilter !== "ALL" && item.category !== prodCatFilter) {
        return false;
      }
      if (prodStockFilter !== "ALL" && item.stockStatus !== prodStockFilter) {
        return false;
      }
      if (!q) return true;
      return `${item.name} ${item.unitLabel} ${item.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [produceItems, prodSearch, prodCatFilter, prodStockFilter]);

  function openCreateBoxModal() {
    setEditingBoxId(null);
    setBoxCode(`FM${boxes.length + 1}`);
    setBoxName("");
    setBoxBadge("");
    setBoxDesc("");
    setBoxWeeklyNaira("18,500");
    setBoxContentsText("");
    setBoxImages([]);
    setBoxFormError(null);
    setBoxModalOpen(true);
  }

  function openEditBoxModal(box: CuratedBox) {
    setEditingBoxId(box.id);
    setBoxCode(box.code);
    setBoxName(box.name);
    setBoxBadge(box.badge || "");
    setBoxDesc(box.description);
    setBoxWeeklyNaira(formatKoboToNairaInput(box.weeklyPriceKobo));
    setBoxContentsText(box.contents.join("\n"));
    setBoxImages(getAllProductImages(box));
    setBoxFormError(null);
    setBoxModalOpen(true);
  }

  function handleSaveBox(e: React.FormEvent) {
    e.preventDefault();
    if (boxCode.trim().length < 2) {
      setBoxFormError("Enter a short box code (e.g. FM5).");
      document.getElementById("box-modal-code")?.focus();
      return;
    }
    if (boxName.trim().length < 2) {
      setBoxFormError("Enter a curated box name (at least 2 characters).");
      document.getElementById("box-modal-name")?.focus();
      return;
    }
    const weeklyPriceKobo = parseNairaInputToKobo(boxWeeklyNaira);
    if (weeklyPriceKobo < 100000) {
      setBoxFormError("Enter a valid 1-week price in Naira (at least ₦1,000).");
      document.getElementById("box-modal-price")?.focus();
      return;
    }
    const contents = boxContentsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (contents.length === 0) {
      setBoxFormError("List at least one produce item inside this box.");
      document.getElementById("box-modal-contents")?.focus();
      return;
    }

    setBoxFormError(null);
    const monthlyPriceKobo = Math.round(weeklyPriceKobo * 4 * 0.92);
    const primaryImage = boxImages[0] || DEFAULT_BOX_IMAGE;
    const galleryImages = boxImages.slice(1);
    const cleanBadge = boxBadge.trim() || null;

    if (editingBoxId) {
      updateBox(editingBoxId, {
        code: boxCode.trim().toUpperCase(),
        name: boxName.trim(),
        badge: cleanBadge,
        badgeStyle: cleanBadge ? "turmeric" : null,
        description:
          boxDesc.trim() ||
          "Freshly sourced Abuja seasonal produce packed to order.",
        weeklyPriceKobo,
        monthlyPriceKobo,
        contents,
        imageUrl: primaryImage,
        galleryImages,
      });
      showToast(`Saved updates to Box ${boxCode.trim().toUpperCase()}.`);
    } else {
      addBox({
        code: boxCode.trim().toUpperCase(),
        name: boxName.trim(),
        badge: cleanBadge,
        badgeStyle: cleanBadge ? "turmeric" : null,
        description:
          boxDesc.trim() ||
          "Freshly sourced Abuja seasonal produce packed to order.",
        weeklyPriceKobo,
        monthlyPriceKobo,
        contents,
        imageUrl: primaryImage,
        galleryImages,
        fallbackImageUrl:
          "https://placehold.co/800x600/EEF4F0/123524?text=Farm+Rich+Box",
      });
      showToast(`Added Box ${boxCode.trim().toUpperCase()} to catalogue.`);
    }

    setBoxModalOpen(false);
  }

  function openCreateProdModal() {
    setEditingProdId(null);
    setProdName("");
    setProdUnit("");
    setProdCat("Prep Veggies");
    setProdNaira("");
    setProdStatus("IN_STOCK");
    setProdImages([]);
    setProdFormError(null);
    setProdModalOpen(true);
  }

  function openEditProdModal(item: IndividualProduceItem) {
    setEditingProdId(item.id);
    setProdName(item.name);
    setProdUnit(item.unitLabel);
    setProdCat(item.category);
    setProdNaira(formatKoboToNairaInput(item.priceKobo));
    setProdStatus(item.stockStatus);
    setProdImages(getAllProductImages(item));
    setProdFormError(null);
    setProdModalOpen(true);
  }

  function handleSaveProduce(e: React.FormEvent) {
    e.preventDefault();
    const priceKobo = parseNairaInputToKobo(prodNaira);
    if (prodName.trim().length < 2) {
      setProdFormError("Enter a produce name (at least 2 characters).");
      document.getElementById("prod-modal-name")?.focus();
      return;
    }
    if (prodUnit.trim().length < 2) {
      setProdFormError("Enter a unit or weight (e.g. 500g Fresh Pack).");
      document.getElementById("prod-modal-unit")?.focus();
      return;
    }
    if (priceKobo < 10000) {
      setProdFormError("Enter a valid Naira price (at least ₦100).");
      document.getElementById("prod-modal-price")?.focus();
      return;
    }

    setProdFormError(null);
    const primaryImage = prodImages[0] || DEFAULT_PRODUCE_IMAGE;
    const galleryImages = prodImages.slice(1);

    if (editingProdId) {
      updateProduceItem(editingProdId, {
        name: prodName.trim(),
        unitLabel: prodUnit.trim(),
        category: prodCat,
        priceKobo,
        stockStatus: prodStatus,
        imageUrl: primaryImage,
        galleryImages,
      });
      showToast(`Updated "${prodName.trim()}".`);
    } else {
      addProduceItem({
        name: prodName.trim(),
        unitLabel: prodUnit.trim(),
        category: prodCat,
        priceKobo,
        stockStatus: prodStatus,
        imageUrl: primaryImage,
        galleryImages,
        fallbackImageUrl:
          "https://placehold.co/600x450/EEF4F0/123524?text=Farm+Rich+Produce",
      });
      showToast(`Added "${prodName.trim()}" to catalogue.`);
    }

    setProdModalOpen(false);
  }

  return (
    <div className="space-y-6">
      {/* Price-Lock Governance Notice */}
      <div className="rounded-2xl bg-farm-mist/70 border border-farm-sage/25 px-4 py-3.5 flex items-start sm:items-center gap-3 text-xs sm:text-sm text-farm-forest">
        <ShieldCheck
          className="w-4 h-4 text-farm-emerald shrink-0 mt-0.5 sm:mt-0"
          aria-hidden="true"
        />
        <p>
          <strong>Price-Lock Protection:</strong> Updating box or produce prices
          applies only to new orders. Existing paid 4-week subscriptions keep
          their locked snapshot prices.
        </p>
      </div>

      {/* Tab & Primary Create Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white border border-farm-border">
          <button
            type="button"
            aria-pressed={tab === "BOXES"}
            onClick={() => setTab("BOXES")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === "BOXES"
                ? "bg-farm-forest text-white"
                : "text-farm-slate hover:text-farm-forest"
            }`}
          >
            Curated Boxes ({boxes.length})
          </button>
          <button
            type="button"
            aria-pressed={tab === "PRODUCE"}
            onClick={() => setTab("PRODUCE")}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              tab === "PRODUCE"
                ? "bg-farm-forest text-white"
                : "text-farm-slate hover:text-farm-forest"
            }`}
          >
            Individual Produce ({produceItems.length})
          </button>
        </div>

        {tab === "BOXES" ? (
          <button
            type="button"
            onClick={openCreateBoxModal}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add curated box</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openCreateProdModal}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add produce pack</span>
          </button>
        )}
      </div>

      {/* CURATED BOXES TAB */}
      {tab === "BOXES" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {boxes.map((box) => {
            const photoCount = getAllProductImages(box).length;
            const isConfirmingDel = confirmDeleteBoxId === box.id;
            return (
              <article
                key={box.id}
                className="rounded-2xl bg-white border border-farm-border overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Box Cover Image */}
                  <div className="relative h-44 bg-farm-mist border-b border-farm-border overflow-hidden">
                    <FallbackImage
                      src={box.imageUrl}
                      fallbackSrc={box.fallbackImageUrl}
                      alt={box.name}
                      sizes="(max-width: 768px) 100vw, 45vw"
                      className="object-cover"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-farm-forest text-white text-xs font-bold">
                        Box {box.code}
                      </span>
                      {box.badge && (
                        <span className="px-2.5 py-0.5 rounded-full bg-farm-turmeric text-farm-deep text-xs font-bold">
                          {box.badge}
                        </span>
                      )}
                    </div>
                    {photoCount > 1 && (
                      <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-farm-deep/80 text-white text-[11px] font-semibold inline-flex items-center gap-1">
                        <Images className="w-3 h-3" aria-hidden="true" />
                        <span>{photoCount} photos</span>
                      </span>
                    )}
                  </div>

                  {/* Box Details */}
                  <div className="p-5 space-y-3">
                    <h2 className="font-serif text-xl font-semibold text-farm-forest leading-snug">
                      {box.name}
                    </h2>
                    <p className="text-xs text-farm-slate leading-relaxed">
                      {box.description}
                    </p>
                    <ul className="space-y-1 text-xs text-farm-charcoal pt-2 border-t border-farm-border/70">
                      {box.contents.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Pricing + Explicit Edit / Delete Actions */}
                <div className="px-5 py-4 bg-farm-cream/55 border-t border-farm-border space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-farm-slate block">
                        1-week price
                      </span>
                      <span className="font-serif text-lg font-bold text-farm-forest tabular-nums">
                        {formatKoboToNaira(box.weeklyPriceKobo)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-farm-slate block">
                        4-week plan (8% off)
                      </span>
                      <span className="font-serif text-lg font-bold text-farm-emerald tabular-nums">
                        {formatKoboToNaira(box.monthlyPriceKobo)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-farm-border flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openEditBoxModal(box)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit box</span>
                    </button>

                    {isConfirmingDel ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteBox(box.id);
                            setConfirmDeleteBoxId(null);
                            showToast(`Removed Box ${box.code}.`);
                          }}
                          className="min-h-[40px] px-3 py-2 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBoxId(null)}
                          className="min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold text-farm-slate hover:text-farm-forest"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBoxId(box.id)}
                        className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-farm-terracotta hover:bg-farm-terracottaTint transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* INDIVIDUAL PRODUCE TAB */
        <div className="space-y-4">
          {/* Search + Category + Stock Filter Bar */}
          <div className="rounded-2xl bg-white border border-farm-border p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="relative sm:col-span-2 lg:col-span-6">
              <label htmlFor="admin-prod-search" className="sr-only">
                Search individual produce items
              </label>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-farm-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="admin-prod-search"
                type="search"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Search produce name or weight..."
                className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm text-farm-charcoal focus:border-farm-emerald"
              />
              {prodSearch.length > 0 && (
                <button
                  type="button"
                  onClick={() => setProdSearch("")}
                  aria-label="Clear produce search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-farm-slate hover:text-farm-forest"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="admin-prod-cat-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="admin-prod-cat-filter"
                value={prodCatFilter}
                onChange={(e) => setProdCatFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
              >
                <option value="ALL">All categories</option>
                <option value="Prep Veggies">Prep Veggies</option>
                <option value="Fresh Fruits">Fresh Fruits</option>
                <option value="Stew & Soup Bases">Stew &amp; Soup Bases</option>
                <option value="Nuts, Seeds & Spices">
                  Nuts, Seeds &amp; Spices
                </option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="admin-prod-stock-filter" className="sr-only">
                Filter by stock status
              </label>
              <select
                id="admin-prod-stock-filter"
                value={prodStockFilter}
                onChange={(e) => setProdStockFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-medium text-farm-forest focus:border-farm-emerald"
              >
                <option value="ALL">All stock levels</option>
                <option value="IN_STOCK">In stock</option>
                <option value="LIMITED">Limited harvest</option>
                <option value="OUT_OF_STOCK">Out of stock</option>
              </select>
            </div>
          </div>

          <section className="rounded-2xl bg-white border border-farm-border overflow-hidden">
            {filteredProduce.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-serif text-xl font-semibold text-farm-forest">
                  No matching produce items
                </p>
                <p className="text-sm text-farm-slate">
                  Clear your search or category filter to view all items.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Read-Only Rows with Explicit Edit & Quick Stock */}
                <div className="hidden md:block">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-farm-cream/75 border-b border-farm-border text-xs text-farm-slate">
                        <th className="py-3 px-5 font-semibold">Produce Item</th>
                        <th className="py-3 px-4 font-semibold">Category</th>
                        <th className="py-3 px-4 font-semibold">Unit Price</th>
                        <th className="py-3 px-4 font-semibold">Stock</th>
                        <th className="py-3 px-5 font-semibold text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-farm-border">
                      {filteredProduce.map((item) => {
                        const photoCount = getAllProductImages(item).length;
                        const isConfirmingDel = confirmDeleteProdId === item.id;
                        return (
                          <tr key={item.id} className="hover:bg-farm-cream/40">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-3">
                                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-farm-mist border border-farm-border shrink-0">
                                  <FallbackImage
                                    src={item.imageUrl}
                                    fallbackSrc={item.fallbackImageUrl}
                                    alt={item.name}
                                    sizes="48px"
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-farm-forest">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-farm-slate">
                                    {item.unitLabel}
                                    {photoCount > 1
                                      ? `, ${photoCount} photos`
                                      : ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-farm-slate">
                              {item.category}
                            </td>
                            <td className="py-3.5 px-4 font-serif text-base font-bold text-farm-forest tabular-nums whitespace-nowrap">
                              {formatKoboToNaira(item.priceKobo)}
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                aria-label={`Stock status for ${item.name}`}
                                value={item.stockStatus}
                                onChange={(e) => {
                                  const next = e.target.value as StockStatus;
                                  updateProduceItem(item.id, {
                                    stockStatus: next,
                                  });
                                  showToast(
                                    `Updated "${item.name}" to ${formatStockLabel(next)}.`
                                  );
                                }}
                                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-xs font-semibold text-farm-forest focus:border-farm-emerald"
                              >
                                <option value="IN_STOCK">In stock</option>
                                <option value="LIMITED">Limited harvest</option>
                                <option value="OUT_OF_STOCK">
                                  Out of stock
                                </option>
                              </select>
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditProdModal(item)}
                                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest transition-colors"
                                >
                                  <Pencil
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Edit</span>
                                </button>

                                {isConfirmingDel ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        deleteProduceItem(item.id);
                                        setConfirmDeleteProdId(null);
                                        showToast(`Removed "${item.name}".`);
                                      }}
                                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteProdId(null)
                                      }
                                      className="min-h-[40px] px-2 py-1.5 text-xs font-semibold text-farm-slate"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteProdId(item.id)
                                    }
                                    aria-label={`Delete ${item.name}`}
                                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-farm-terracotta hover:bg-farm-terracottaTint transition-colors"
                                  >
                                    <Trash2
                                      className="w-4 h-4"
                                      aria-hidden="true"
                                    />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Produce Cards */}
                <div className="md:hidden divide-y divide-farm-border">
                  {filteredProduce.map((item) => {
                    const isConfirmingDel = confirmDeleteProdId === item.id;
                    return (
                      <div key={item.id} className="p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-farm-mist border border-farm-border shrink-0">
                            <FallbackImage
                              src={item.imageUrl}
                              fallbackSrc={item.fallbackImageUrl}
                              alt={item.name}
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-farm-forest">
                              {item.name}
                            </p>
                            <p className="text-xs text-farm-slate">
                              {item.unitLabel} ({item.category})
                            </p>
                            <p className="font-serif text-base font-bold text-farm-forest tabular-nums mt-0.5">
                              {formatKoboToNaira(item.priceKobo)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <select
                            aria-label={`Stock status for ${item.name}`}
                            value={item.stockStatus}
                            onChange={(e) => {
                              const next = e.target.value as StockStatus;
                              updateProduceItem(item.id, { stockStatus: next });
                              showToast(
                                `Updated "${item.name}" to ${formatStockLabel(next)}.`
                              );
                            }}
                            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border text-base font-semibold text-farm-forest focus:border-farm-emerald"
                          >
                            <option value="IN_STOCK">In stock</option>
                            <option value="LIMITED">Limited</option>
                            <option value="OUT_OF_STOCK">Out of stock</option>
                          </select>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditProdModal(item)}
                              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-farm-cream border border-farm-border text-xs font-bold text-farm-forest"
                            >
                              <Pencil
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Edit</span>
                            </button>

                            {isConfirmingDel ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteProduceItem(item.id);
                                    setConfirmDeleteProdId(null);
                                    showToast(`Removed "${item.name}".`);
                                  }}
                                  className="min-h-[42px] px-3 py-1.5 rounded-xl bg-farm-terracotta text-white text-xs font-bold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProdId(null)}
                                  className="min-h-[42px] px-2 text-xs font-semibold text-farm-slate"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(item.id)}
                                aria-label={`Delete ${item.name}`}
                                className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-farm-terracotta hover:bg-farm-terracottaTint"
                              >
                                <Trash2
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Create / Edit Curated Box Modal */}
      <Modal
        isOpen={boxModalOpen}
        onClose={() => setBoxModalOpen(false)}
        eyebrow="Curated Harvest Box"
        title={editingBoxId ? "Edit Curated Box" : "Add Curated Box"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveBox} noValidate className="space-y-4">
          {boxFormError && (
            <div
              id="box-modal-err"
              role="alert"
              className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {boxFormError}
            </div>
          )}

          {/* Choose Image(s) Picker */}
          <ImagePickerField
            id="box-modal-images"
            label="Box photos (choose 1 or more)"
            images={boxImages}
            maxImages={4}
            onChange={setBoxImages}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="box-modal-code"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Box code *
              </label>
              <input
                id="box-modal-code"
                type="text"
                value={boxCode}
                aria-invalid={Boolean(boxFormError)}
                aria-describedby={boxFormError ? "box-modal-err" : undefined}
                onChange={(e) => {
                  setBoxCode(e.target.value);
                  if (boxFormError) setBoxFormError(null);
                }}
                placeholder="FM5"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-bold uppercase focus:border-farm-emerald"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="box-modal-name"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Box name *
              </label>
              <input
                id="box-modal-name"
                type="text"
                value={boxName}
                aria-invalid={Boolean(boxFormError)}
                aria-describedby={boxFormError ? "box-modal-err" : undefined}
                onChange={(e) => {
                  setBoxName(e.target.value);
                  if (boxFormError) setBoxFormError(null);
                }}
                placeholder="e.g. Weekend Family Harvest Box"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="box-modal-price"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                1-week price (NGN) *
              </label>
              <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                  ₦
                </span>
                <input
                  id="box-modal-price"
                  type="text"
                  inputMode="numeric"
                  value={boxWeeklyNaira}
                  aria-invalid={Boolean(boxFormError)}
                  aria-describedby={boxFormError ? "box-modal-err" : undefined}
                  onChange={(e) => {
                    setBoxWeeklyNaira(formatNairaInput(e.target.value));
                    if (boxFormError) setBoxFormError(null);
                  }}
                  placeholder="18,500"
                  className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm font-bold text-farm-forest tabular-nums focus:outline-none"
                />
              </div>
              {parseNairaInputToKobo(boxWeeklyNaira) > 0 && (
                <p className="text-xs text-farm-emerald mt-1">
                  4-week plan (8% off):{" "}
                  <strong>
                    {formatKoboToNaira(
                      Math.round(
                        parseNairaInputToKobo(boxWeeklyNaira) * 4 * 0.92
                      )
                    )}
                  </strong>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="box-modal-badge"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Highlight badge (optional)
              </label>
              <input
                id="box-modal-badge"
                type="text"
                value={boxBadge}
                onChange={(e) => setBoxBadge(e.target.value)}
                placeholder="e.g. Most Popular, Best Value"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="box-modal-desc"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Description
            </label>
            <textarea
              id="box-modal-desc"
              rows={2}
              value={boxDesc}
              onChange={(e) => setBoxDesc(e.target.value)}
              placeholder="Short editorial summary for Abuja shoppers..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div>
            <label
              htmlFor="box-modal-contents"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Itemized box contents (one item per line) *
            </label>
            <textarea
              id="box-modal-contents"
              rows={4}
              value={boxContentsText}
              aria-invalid={Boolean(boxFormError)}
              aria-describedby={boxFormError ? "box-modal-err" : undefined}
              onChange={(e) => {
                setBoxContentsText(e.target.value);
                if (boxFormError) setBoxFormError(null);
              }}
              placeholder={
                "Fresh Ugu (Fluted Pumpkin) 2 bunches\nFresh Tatashe & Atarodo 2kg"
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setBoxModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
            >
              {editingBoxId ? "Save box changes" : "Add curated box"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create / Edit Produce Pack Modal */}
      <Modal
        isOpen={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        eyebrow="Produce Pack"
        title={editingProdId ? "Edit Produce Pack" : "Add Produce Pack"}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveProduce} noValidate className="space-y-4">
          {prodFormError && (
            <div
              id="prod-modal-err"
              role="alert"
              className="p-3 rounded-xl bg-farm-terracottaTint border border-farm-terracotta/30 text-xs font-semibold text-farm-terracotta"
            >
              {prodFormError}
            </div>
          )}

          {/* Choose Image(s) Picker */}
          <ImagePickerField
            id="prod-modal-images"
            label="Produce photos (choose 1 or more)"
            images={prodImages}
            maxImages={4}
            onChange={setProdImages}
          />

          <div>
            <label
              htmlFor="prod-modal-name"
              className="block text-xs font-bold text-farm-forest mb-1.5"
            >
              Produce name *
            </label>
            <input
              id="prod-modal-name"
              type="text"
              value={prodName}
              aria-invalid={Boolean(prodFormError)}
              aria-describedby={prodFormError ? "prod-modal-err" : undefined}
              onChange={(e) => {
                setProdName(e.target.value);
                if (prodFormError) setProdFormError(null);
              }}
              placeholder="e.g. Washed Scent Leaf Bundle"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-modal-unit"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Unit / weight *
              </label>
              <input
                id="prod-modal-unit"
                type="text"
                value={prodUnit}
                aria-invalid={Boolean(prodFormError)}
                aria-describedby={prodFormError ? "prod-modal-err" : undefined}
                onChange={(e) => {
                  setProdUnit(e.target.value);
                  if (prodFormError) setProdFormError(null);
                }}
                placeholder="e.g. 500g Fresh Pack"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              />
            </div>

            <div>
              <label
                htmlFor="prod-modal-price"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Unit price (NGN) *
              </label>
              <div className="flex min-h-[44px] rounded-xl bg-farm-cream border border-farm-border overflow-hidden focus-within:border-farm-emerald focus-within:ring-2 focus-within:ring-farm-emerald/25">
                <span className="px-3 py-2.5 bg-farm-mist/70 border-r border-farm-border text-xs font-bold text-farm-forest flex items-center shrink-0">
                  ₦
                </span>
                <input
                  id="prod-modal-price"
                  type="text"
                  inputMode="numeric"
                  value={prodNaira}
                  aria-invalid={Boolean(prodFormError)}
                  aria-describedby={prodFormError ? "prod-modal-err" : undefined}
                  onChange={(e) => {
                    setProdNaira(formatNairaInput(e.target.value));
                    if (prodFormError) setProdFormError(null);
                  }}
                  placeholder="2,200"
                  className="w-full px-3 py-2.5 bg-transparent text-base sm:text-sm font-bold text-farm-forest tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-modal-cat"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Category
              </label>
              <select
                id="prod-modal-cat"
                value={prodCat}
                onChange={(e) =>
                  setProdCat(
                    e.target.value as IndividualProduceItem["category"]
                  )
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              >
                <option value="Prep Veggies">Prep Veggies</option>
                <option value="Fresh Fruits">Fresh Fruits</option>
                <option value="Stew & Soup Bases">Stew &amp; Soup Bases</option>
                <option value="Nuts, Seeds & Spices">
                  Nuts, Seeds &amp; Spices
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-modal-status"
                className="block text-xs font-bold text-farm-forest mb-1.5"
              >
                Stock status
              </label>
              <select
                id="prod-modal-status"
                value={prodStatus}
                onChange={(e) => setProdStatus(e.target.value as StockStatus)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm focus:border-farm-emerald"
              >
                <option value="IN_STOCK">In stock</option>
                <option value="LIMITED">Limited harvest</option>
                <option value="OUT_OF_STOCK">Out of stock</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold"
            >
              {editingProdId ? "Save changes" : "Add to catalogue"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
