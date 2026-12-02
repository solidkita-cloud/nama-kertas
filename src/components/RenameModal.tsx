import React, { useState } from 'react';
import { X, Check } from 'lucide-react';

interface RenameModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
  onSaveName: (newName: string) => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  isOpen,
  onClose,
  currentName,
  onSaveName,
}) => {
  const [name, setName] = useState(currentName);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveName(name.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/50 backdrop-blur-2xs animate-in fade-in">
      <div className="max-w-md w-full p-7 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] text-[var(--nk-ink)] shadow-xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--nk-divider)]">
          <div>
            <h3 className="font-serif text-xl font-bold">Ganti Nama Kertas</h3>
            <p className="text-xs text-[var(--nk-muted)] mt-0.5">
              Identitas samaran yang hidup di lembaran kertas.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[var(--nk-hover)] rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 text-[var(--nk-muted)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nk-muted)] mb-1.5">
              Nama Kertas Kamu
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: pena hijau, semauku, penjaga pantai..."
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--nk-border-strong)] font-serif text-sm outline-none focus:border-[var(--nk-ink)] transition-colors bg-[var(--nk-surface)] text-[var(--nk-ink)]"
              autoFocus
            />
            <p className="text-[11px] text-[var(--nk-faint)] mt-1.5">
              Nama ini yang akan muncul di semua tulisan dan balasanmu. Bukan nama aslimu.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[var(--nk-border-strong)] text-xs font-medium text-[var(--nk-secondary)] hover:bg-[var(--nk-hover)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs font-medium hover:bg-[var(--nk-btn-hover)] disabled:opacity-40 cursor-pointer shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Simpan Nama</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
