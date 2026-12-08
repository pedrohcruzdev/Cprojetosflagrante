"use client";

import React, { useEffect, useRef, useState } from "react";
import { ScanBarcodeIcon, CameraIcon, AlertIcon } from "./icons";

/** Nota curta de confirmação (lida) e dupla grave (erro) via Web Audio — sem assets */
export function playScanBeep(ok: boolean) {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const beep = (freq: number, start: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.02);
    };
    if (ok) {
      beep(1180, 0, 0.09);
      beep(1560, 0.1, 0.12);
    } else {
      beep(220, 0, 0.14);
      beep(180, 0.16, 0.18);
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 600);
  } catch {
    // áudio indisponível: segue só com o feedback visual
  }
}

/**
 * Leitor de etiqueta por câmera (código de barras + QR Code) usando @zxing/browser,
 * carregado sob demanda (dynamic import) para não pesar o bundle inicial.
 * Pede permissão de câmera, prioriza a câmera traseira (facingMode: environment)
 * e encerra o stream ao ler um código ou fechar o modal.
 */
export function BarcodeScannerModal({
  open,
  title,
  onClose,
  onDetected,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [ready, setReady] = useState(false);
  /** guarda o texto já detectado para não disparar duas vezes no mesmo frame */
  const doneRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    doneRef.current = false;
    setError(null);
    setStarting(true);
    setReady(false);
    let controls: { stop: () => void } | null = null;
    let cancelled = false;

    const start = async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        if (cancelled || !videoRef.current) return;
        controls = await reader.decodeFromConstraints(
          { video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } },
          videoRef.current,
          (result) => {
            if (!result || doneRef.current) return;
            doneRef.current = true;
            playScanBeep(true);
            const text = result.getText().trim();
            controls?.stop();
            onDetected(text);
          },
        );
        if (cancelled) {
          controls.stop();
          return;
        }
        setStarting(false);
        setReady(true);
      } catch (e) {
        if (cancelled) return;
        setStarting(false);
        const msg = String((e as Error)?.message ?? e);
        setError(
          /permission|denied|NotAllowed/i.test(msg)
            ? "Permissão de câmera negada. Libere o acesso à câmera no navegador ou use o campo do leitor USB abaixo (bipe a etiqueta e dê Enter)."
            : /NotFound|no camera/i.test(msg)
              ? "Nenhuma câmera encontrada neste dispositivo. Use o campo do leitor USB abaixo ou lance a venda como Lançamento Sem Etiqueta (Auditoria)."
              : `Câmera indisponível: ${msg}. Use o campo do leitor USB abaixo ou o lançamento com auditoria.`,
        );
      }
    };
    void start();

    return () => {
      cancelled = true;
      try {
        controls?.stop();
      } catch {
        // stream já encerrado
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D7FF3E]/40 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-black/60 px-4 py-3">
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#D7FF3E]">
            <CameraIcon className="h-4 w-4" />
            {title}
          </p>
          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-600 px-2.5 py-1 text-[11px] font-extrabold text-zinc-300 transition-colors hover:border-zinc-400 hover:text-white"
          >
            Fechar
          </button>
        </div>

        <div className="relative bg-black">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            ref={videoRef}
            className="aspect-[4/3] w-full object-cover"
            muted
            playsInline
            autoPlay
          />
          {/* moldura de mira */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-72 max-w-[85%] rounded-xl border-2 border-[#D7FF3E]/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
          {!ready && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-center">
              <ScanBarcodeIcon className="h-7 w-7 animate-pulse text-[#D7FF3E]" />
              <p className="text-xs font-bold text-white">
                {starting ? "Abrindo câmera — aceite a permissão do navegador…" : "Iniciando leitor…"}
              </p>
            </div>
          )}
        </div>

        <div className="px-4 py-3">
          {error ? (
            <p className="flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-[11px] font-bold leading-relaxed text-amber-200">
              <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          ) : (
            <p className="text-[11px] leading-relaxed text-zinc-400">
              Aponte para o <b className="text-white">código de barras</b> ou <b className="text-white">QR Code</b> da
              etiqueta — ao reconhecer, a peça entra na venda com o selo verde <b className="text-[#D7FF3E]">Etiqueta Lida</b> e
              o bipe de confirmação toca.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
