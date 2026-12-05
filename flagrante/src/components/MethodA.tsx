"use client";

import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "./toast";
import { brl, totalStock } from "@/lib/format";
import { CheckIcon, CopyIcon, BoltIcon, LinkIcon, KeyIcon } from "./icons";

function CopyRow({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const { push } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    push(`${label} copiado para a área de transferência`);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
        {icon}
        {label}
      </p>
      <div className="flex items-stretch overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900">
        <code className="min-w-0 flex-1 truncate px-3 py-2.5 font-mono text-xs text-[#D7FF3E]">
          {value}
        </code>
        <button
          onClick={copy}
          className={`flex shrink-0 items-center gap-1.5 px-3 text-xs font-bold transition-colors ${
            copied ? "bg-emerald-500 text-black" : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
          }`}
        >
          {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export function MethodA() {
  const { state, dispatch } = useStore();
  const { products, credentials } = state;
  const { push } = useToast();

  const webhookUrl = `https://api.flagrante.app/webhook/estoque/${credentials.webhookId}`;

  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [size, setSize] = useState("");
  const [movement, setMovement] = useState<"entrada" | "venda">("entrada");
  const [qty, setQty] = useState(1);

  const product = products.find((p) => p.id === productId) ?? products[0];
  const sizes = product ? Object.entries(product.stock) : [];
  const effectiveSize = size && sizes.some(([s]) => s === size) ? size : (sizes[0]?.[0] ?? "");
  const currentQty = product?.stock[effectiveSize] ?? 0;

  const delta = movement === "entrada" ? qty : -qty;
  const after = Math.max(0, currentQty + delta);

  const payload = useMemo(
    () =>
      JSON.stringify(
        {
          evento: movement === "entrada" ? "entrada_estoque" : "venda_balcon",
          loja: "flagrante-garavelo",
          sku: product?.sku ?? "",
          produto: product?.name ?? "",
          tamanho: effectiveSize,
          quantidade: qty,
          estoque_apos: after,
        },
        null,
        2,
      ),
    [movement, product, effectiveSize, qty, after],
  );

  const curl = `curl -X POST ${webhookUrl} \\\n  -H "Authorization: Bearer ${credentials.token}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"evento":"venda_balcon","sku":"${product?.sku ?? "SKU"}","tamanho":"${effectiveSize}","quantidade":1}'`;

  const simulate = () => {
    if (!product || !effectiveSize) return;
    const evento = movement === "entrada" ? "Entrada de estoque" : "Venda no balcão";
    dispatch({
      type: "STOCK_ADJUST",
      productId: product.id,
      size: effectiveSize,
      delta,
      origin: "API",
      detail: `Webhook simulado — ${evento.toLowerCase()}: ${qty}x ${product.sku} tamanho ${effectiveSize}`,
    });
    push(
      `Evento aplicado ao vivo: ${evento} ${qty}x ${product.name} (${effectiveSize}) — vitrine atualizada na hora`,
    );
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5">
      <header className="mb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7FF3E] text-base font-black text-black">
            A
          </span>
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">
              Conexão Direta via API / Webhook (Tempo Real)
            </h3>
            <p className="text-xs text-zinc-400">
              Para Bling, Tiny, Linx, HiPER, Eccosys e qualquer ERP/PDV com webhook ou API aberta.
            </p>
          </div>
        </div>
      </header>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["Bling", "Tiny", "Linx", "HiPER", "Eccosys", "PDVs com webhook", "ERPs abertos"].map((s) => (
          <span key={s} className="rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-zinc-300">
            {s}
          </span>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CopyRow label="URL do Webhook" value={webhookUrl} icon={<LinkIcon className="h-3.5 w-3.5 text-[#D7FF3E]" />} />
        <CopyRow label="Token de API" value={credentials.token} icon={<KeyIcon className="h-3.5 w-3.5 text-[#D7FF3E]" />} />
      </div>

      <div className="mt-3">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          Exemplo para colar na configuração do seu sistema
        </p>
        <pre className="overflow-x-auto rounded-xl border border-zinc-700 bg-black p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
{curl}
        </pre>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
        Em produção, a URL definitiva aponta para o backend da plataforma. Para esta demonstração ao vivo,
        use o simulador abaixo: ele dispara o mesmo evento que o seu sistema enviaria e a vitrine reage na hora.
      </p>

      {/* Simulador */}
      <div className="mt-4 rounded-xl border border-[#D7FF3E]/30 bg-[#D7FF3E]/[0.04] p-3 sm:p-4">
        <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#D7FF3E]">
          <BoltIcon className="h-4 w-4" />
          Simular Evento do Sistema (Entrada / Venda no Balcão)
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-zinc-400">Produto</span>
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setSize("");
              }}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-zinc-400">
              Tamanho (estoque atual: {currentQty} un.)
            </span>
            <select
              value={effectiveSize}
              onChange={(e) => setSize(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
            >
              {sizes.map(([s, q]) => (
                <option key={s} value={s}>
                  {s} — {q} em estoque
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1 block text-[11px] font-bold text-zinc-400">Movimento</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-700 bg-zinc-900 p-1">
              <button
                onClick={() => setMovement("entrada")}
                className={`rounded-md px-2 py-1.5 text-xs font-bold transition-colors ${
                  movement === "entrada" ? "bg-emerald-500 text-black" : "text-zinc-400 hover:text-white"
                }`}
              >
                + Entrada
              </button>
              <button
                onClick={() => setMovement("venda")}
                className={`rounded-md px-2 py-1.5 text-xs font-bold transition-colors ${
                  movement === "venda" ? "bg-red-500 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                − Venda no Balcão
              </button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-zinc-400">Quantidade</span>
            <input
              type="number"
              min={1}
              max={50}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-[#D7FF3E]"
            />
          </label>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            onClick={simulate}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#D7FF3E] px-5 py-2.5 text-sm font-extrabold text-black transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <BoltIcon className="h-4 w-4" />
            Simular Evento ao Vivo
          </button>
          <p className="text-xs text-zinc-400">
            Estoque do tamanho <b className="text-white">{effectiveSize}</b>: {currentQty} →{" "}
            <b className={after > 0 ? "text-emerald-400" : "text-red-400"}>{after} un.</b>
            {after === 0 && " (sai da vitrine ou vira Esgotado)"}
            {after > 0 && after <= 2 && " (vira Últimas peças)"}
          </p>
        </div>

        <div className="mt-3 rounded-lg border border-zinc-700/60 bg-black p-3">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            POST {webhookUrl} • Authorization: Bearer {credentials.token}
          </p>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
            {payload}
          </pre>
        </div>
      </div>
    </section>
  );
}
