"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { HelpCard } from "./HelpCard";
import { TIP_FOTOS } from "@/lib/tips-content";
import { SkuScanEntry } from "./SkuScan";
import { PhotoPicker } from "./PhotoPicker";
import { photoModeLabel, resolvePhoto, type PhotoChoice } from "@/lib/photo";
import { categoryLabel } from "@/lib/data";
import { brl, totalStock } from "@/lib/format";
import type { CategoryId, Product } from "@/lib/types";
import { CameraIcon, CheckIcon, ImageIcon } from "./icons";

interface BankEntry {
  sku: string;
  products: Product[];
  image: string;
  name: string;
  category: CategoryId;
  pieces: number;
}

function statusOf(pieces: number): { label: string; cls: string } {
  if (pieces === 0) return { label: "Esgotado", cls: "text-red-400" };
  if (pieces <= 2) return { label: "Últimas peças", cls: "text-amber-400" };
  return { label: "Disponível", cls: "text-emerald-400" };
}

/**
 * Mini-aba "Banco de Fotos por SKU / Reconhecimento ao Bipar":
 * entrada rápida por bipe + lista de todos os SKUs com suas fotos vinculadas
 * e o botão "Trocar Foto do Modelo" (todas as peças do modelo atualizam juntas).
 */
export function PhotoBankTab() {
  const { state, dispatch } = useStore();
  const { products } = state;
  const { push } = useToast();

  const bank = useMemo<BankEntry[]>(() => {
    const map = new Map<string, BankEntry>();
    products.forEach((p) => {
      const key = p.sku.trim().toUpperCase();
      const entry = map.get(key);
      if (entry) {
        entry.products.push(p);
        entry.pieces += totalStock(p);
      } else {
        map.set(key, {
          sku: key,
          products: [p],
          image: p.image,
          name: p.name,
          category: p.category,
          pieces: totalStock(p),
        });
      }
    });
    return [...map.values()].sort((a, b) => a.sku.localeCompare(b.sku));
  }, [products]);

  const savePhoto = (entry: BankEntry, choice: PhotoChoice) => {
    const image = resolvePhoto(choice, entry.name, entry.sku, entry.category);
    dispatch({
      type: "PHOTO_SET",
      sku: entry.sku,
      image,
      detail: `Banco de Fotos: foto do modelo ${entry.sku} trocada (${photoModeLabel(choice)}) — ${entry.products.length} produto(s) e todas as peças do modelo atualizadas na vitrine e marketplaces`,
    });
    push(`Foto do modelo ${entry.sku} atualizada — todas as peças do modelo mudaram juntas na vitrine`);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <header className="mb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7FF3E] text-black">
            <CameraIcon className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
              Banco de Fotos por SKU / Reconhecimento ao Bipar
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {bank.length} SKU(s) com foto vinculada — a foto segue o modelo, não a peça.
            </p>
          </div>
        </div>
      </header>

      <HelpCard className="mb-4" {...TIP_FOTOS} />

      <SkuScanEntry className="mb-5" />

      <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D7FF3E]">
        <ImageIcon className="h-4 w-4" />
        SKUs e fotos vinculadas ({bank.length})
      </p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {bank.map((entry) => (
          <PhotoBankCard key={entry.sku} entry={entry} onSaved={(choice) => savePhoto(entry, choice)} />
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
        A foto é vinculada ao modelo (SKU), não à peça: ao trocar a foto do modelo, todas as peças e tamanhos daquele SKU
        atualizam juntos na Vitrine Online, Shopee e Shein.
      </p>
    </section>
  );
}

function PhotoBankCard({
  entry,
  onSaved,
}: {
  entry: BankEntry;
  onSaved: (choice: PhotoChoice) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState<PhotoChoice>({ mode: "reserva" });
  const status = statusOf(entry.pieces);

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        editing ? "border-[#D7FF3E]/50 bg-zinc-800/60" : "border-zinc-800 bg-zinc-900"
      }`}
    >
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={entry.image}
          alt={`Foto vinculada do modelo ${entry.sku}`}
          className="h-20 w-20 shrink-0 rounded-lg border border-zinc-700 bg-white object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-black/60 px-2 py-0.5 font-mono text-[11px] font-bold text-[#D7FF3E]">
              {entry.sku}
            </span>
            <span className={`text-[10px] font-extrabold uppercase tracking-wide ${status.cls}`}>
              {status.label}
            </span>
          </div>
          <p className="mt-1 truncate text-sm font-bold text-white" title={entry.name}>
            {entry.name}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {categoryLabel(entry.category)} • {entry.pieces} peça(s) •{" "}
            {brl(entry.products[0]?.price ?? 0)}
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {Object.entries(entry.products[0]?.stock ?? {}).map(([s, q]) => (
              <span
                key={s}
                className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300"
              >
                {s}:{q}
              </span>
            ))}
          </div>
        </div>
      </div>

      {!editing ? (
        <button
          onClick={() => {
            setChoice({ mode: "reserva" });
            setEditing(true);
          }}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D7FF3E]/50 bg-[#D7FF3E]/10 px-3 py-2 text-xs font-extrabold text-[#D7FF3E] transition-colors hover:bg-[#D7FF3E]/20"
        >
          <CameraIcon className="h-3.5 w-3.5" />
          Trocar Foto do Modelo
        </button>
      ) : (
        <div className="mt-3 rounded-lg border border-[#D7FF3E]/30 bg-black/40 p-2.5">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
            Nova foto do modelo {entry.sku}
          </p>
          <PhotoPicker
            name={entry.name}
            sku={entry.sku}
            category={entry.category}
            value={choice}
            onChange={setChoice}
          />
          <div className="mt-2.5 flex gap-2">
            <button
              onClick={() => {
                onSaved(choice);
                setEditing(false);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D7FF3E] px-3 py-2 text-xs font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <CheckIcon className="h-3.5 w-3.5" />
              Salvar Foto do Modelo
            </button>
            <button
              onClick={() => setEditing(false)}
              className="rounded-lg border border-zinc-600 px-3 py-2 text-xs font-bold text-zinc-300 transition-colors hover:text-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
