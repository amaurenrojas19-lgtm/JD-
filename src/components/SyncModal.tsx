import { Check, Copy, Download, Link2, RefreshCw, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { SyncState } from '../hooks/usePlannerStore';
import type { WorkspaceSnapshot } from '../types/planner';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: WorkspaceSnapshot;
  syncState: SyncState;
  lastSyncedAt: number | null;
  syncError: string | null;
  onSyncNow: () => Promise<void>;
  onConnectCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onImportJson: (raw: string) => boolean;
  onResetEmpty: () => void;
  onRestoreSample: () => void;
}

export function SyncModal({
  open,
  onClose,
  snapshot,
  syncState,
  lastSyncedAt,
  syncError,
  onSyncNow,
  onConnectCode,
  onImportJson,
  onResetEmpty,
  onRestoreSample,
}: SyncModalProps) {
  const [targetCode, setTargetCode] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const shareUrl = `${window.location.origin}/?sync=${encodeURIComponent(snapshot.syncId)}`;

  const handleCopy = async (value: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setFeedback({ type: 'err', text: 'No se pudo copiar al portapapeles.' });
    }
  };

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetCode.trim()) return;
    setBusy(true);
    const res = await onConnectCode(targetCode);
    setBusy(false);
    setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
    if (res.ok) setTargetCode('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jd-tasks-planner-${snapshot.syncId.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result || ''));
      setFeedback(
        ok
          ? { type: 'ok', text: 'Respaldo importado y sincronizado correctamente.' }
          : { type: 'err', text: 'El archivo JSON no tiene un formato válido de JD Tasks Planner.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 id="sync-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Sincronización multi-dispositivo
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Usa tu código o enlace en el móvil, tablet o cualquier navegador.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Current Workspace Code */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tu código de espacio activo</p>
                <p className="mt-1 font-mono text-xl font-semibold tracking-wider text-slate-900 dark:text-slate-50">
                  {snapshot.syncId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(snapshot.syncId, 'code')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copiedKey === 'code' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'code' ? 'Copiado' : 'Copiar código'}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>
                Estado:{' '}
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {syncState === 'syncing'
                    ? 'Sincronizando...'
                    : syncState === 'error'
                      ? syncError || 'Error de red'
                      : lastSyncedAt
                        ? `Sincronizado a las ${new Date(lastSyncedAt).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : 'Conectado'}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(shareUrl, 'link')}
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline whitespace-nowrap dark:text-indigo-400"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>{copiedKey === 'link' ? 'Enlace copiado' : 'Copiar enlace directo'}</span>
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onSyncNow()}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline whitespace-nowrap dark:text-slate-300"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>Forzar envío</span>
                </button>
              </div>
            </div>
          </div>

          {/* Link another device code */}
          <form onSubmit={handleConnect} className="space-y-2">
            <label htmlFor="sync-code-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Vincular con el código de otro dispositivo
            </label>
            <div className="flex gap-2">
              <input
                id="sync-code-input"
                type="text"
                value={targetCode}
                onChange={(e) => setTargetCode(e.target.value.toUpperCase())}
                placeholder="Ej. JD-8492-XK"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {busy ? 'Conectando...' : 'Vincular'}
              </button>
            </div>
          </form>

          {feedback && (
            <p
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {feedback.text}
            </p>
          )}

          {/* Export / Import & Data Management */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Respaldo portátil y datos</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar JSON</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" />
                <span>Importar JSON</span>
                <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
              </label>

              <button
                type="button"
                onClick={() => {
                  onRestoreSample();
                  setFeedback({ type: 'ok', text: 'Datos de demostración restaurados.' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Cargar ejemplo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetEmpty();
                  setFeedback({ type: 'ok', text: 'Espacio limpiado para empezar desde cero.' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Empezar vacío</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
