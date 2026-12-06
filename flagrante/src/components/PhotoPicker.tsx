"use client";

import React, { useRef } from "react";
import { fileToSquareDataUrl, type PhotoChoice } from "@/lib/photo";
import { categoryDefaultImage, reserveImage } from "@/lib/data";
import type { CategoryId } from "@/lib/types";
import { useToast } from "./toast";
import { CameraIcon, CheckIcon, UploadIcon } from "./icons";

interface PhotoPickerProps {
  name: string;
  sku: string;
  category: CategoryId;
  value: PhotoChoice;
  onChange: (choice: PhotoChoice) => void;
}

/**
 * Escolha de foto para SKU novo ou troca de foto do modelo:
 * imagem reserva com iniciais, foto padrão da categoria ou upload do lojista.
 * Garante que nenhum SKU fique sem imagem (não trava a publicação).
 */
export function PhotoPicker({ name, sku, category, value, onChange }: PhotoPickerProps) {
  const { push } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    try {
      const dataUrl = await fileToSquareDataUrl(file);
      onChange({ mode: "upload", dataUrl });
    } catch {
      push("Não foi possível usar essa imagem. Envie um JPG ou PNG.", "error");
    }
  };

  const reservePreview = reserveImage(name || sku, sku);
  const categoryPreview = categoryDefaultImage(category);

  const rowCls = (selected: boolean) =>
    `flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
      selected
        ? "border-[#D7FF3E]/60 bg-[#D7FF3E]/[0.07]"
        : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"
    }`;

  return (
    <div className="space-y-1.5">
      <button type="button" onClick={() => onChange({ mode: "reserva" })} className={rowCls(value.mode === "reserva")}>
        <RadioDot selected={value.mode === "reserva"} />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-white">Imagem reserva com iniciais</span>
          <span className="block text-[10px] leading-snug text-zinc-500">
            Gerada na hora com as iniciais do modelo — não trava a publicação.
          </span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={reservePreview} alt="Prévia da imagem reserva" className="h-11 w-11 shrink-0 rounded-md border border-zinc-700 bg-white object-cover" />
      </button>

      <button type="button" onClick={() => onChange({ mode: "categoria" })} className={rowCls(value.mode === "categoria")}>
        <RadioDot selected={value.mode === "categoria"} />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold text-white">Foto padrão da categoria</span>
          <span className="block text-[10px] leading-snug text-zinc-500">
            Ilustração pronta da categoria escolhida, enquanto a foto oficial não sai.
          </span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={categoryPreview} alt="Prévia da foto padrão da categoria" className="h-11 w-11 shrink-0 rounded-md border border-zinc-700 bg-white object-cover" />
      </button>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={rowCls(value.mode === "upload")}
      >
        <RadioDot selected={value.mode === "upload"} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-xs font-bold text-white">
            Enviar foto do modelo
            <UploadIcon className="h-3 w-3 text-[#D7FF3E]" />
          </span>
          <span className="block text-[10px] leading-snug text-zinc-500">
            Foto oficial do SKU (JPG/PNG) — vira a foto de todas as peças do modelo.
          </span>
        </span>
        {value.mode === "upload" && value.dataUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={value.dataUrl} alt="Foto enviada" className="h-11 w-11 shrink-0 rounded-md border border-[#D7FF3E]/60 object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-dashed border-zinc-600 text-zinc-500">
            <CameraIcon className="h-4 w-4" />
          </span>
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = "";
        }}
      />

      {value.mode === "upload" && value.dataUrl && (
        <p className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
          <CheckIcon className="h-3 w-3" />
          Foto carregada e pronta para vincular ao SKU {sku}.
        </p>
      )}
    </div>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
        selected ? "border-[#D7FF3E] bg-[#D7FF3E]" : "border-zinc-500"
      }`}
      aria-hidden
    >
      {selected && <CheckIcon className="h-2.5 w-2.5 text-black" />}
    </span>
  );
}
