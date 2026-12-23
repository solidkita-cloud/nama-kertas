import React from 'react';
import { Feather, ArrowRight, PenLine, Volume2, VolumeX, Play, Pause, Sparkles, ShieldAlert, ShieldCheck, Lock, FileEdit, Moon, Sun, BookOpen } from 'lucide-react';
import type { User as UserType, Rasa } from '../types';
import { audioEngine } from '../utils/audioEngine';

interface HeaderProps {
  currentUser: UserType;
  onOpenRename: () => void;
  onOpenWrite: () => void;
  onGoHome: () => void;
  onReplayIntro: () => void;
  onOpenQuarantine: () => void;
  quarantineCount: number;
  currentAmbientRasa: Rasa | null;
  onToggleAdmin: () => void;
  draftCount: number;
  onOpenDrafts: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onOpenRename,
  onOpenWrite,
  onGoHome,
  onReplayIntro,
  onOpenQuarantine,
  quarantineCount,
  currentAmbientRasa,
  onToggleAdmin,
  draftCount,
  onOpenDrafts,
  isNightMode,
  onToggleNightMode,
  onOpenProfile,
}) => {
  const [isPlaying, setIsPlaying] = React.useState(audioEngine.getIsPlaying());
  const [isMuted, setIsMuted] = React.useState(audioEngine.getIsMuted());
  const [volume, setVolume] = React.useState(audioEngine.getVolume());

  React.useEffect(() => {
    setIsPlaying(audioEngine.getIsPlaying());
    setIsMuted(audioEngine.getIsMuted());
  }, [currentAmbientRasa]);

  const togglePlay = () => {
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      audioEngine.play(currentAmbientRasa || 'GUNJING');
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    const m = audioEngine.toggleMute();
    setIsMuted(m);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    audioEngine.setVolume(v);
  };

  const hasPaperName = Boolean(currentUser.paperName.trim());

  return (
    <header className="w-full bg-[var(--nk-bg)] border-b border-[var(--nk-border-soft)] py-3.5 transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
        {/* Brand */}
        <div
          onClick={onGoHome}
          className="flex items-center gap-3 cursor-pointer select-none group"
        >
          <div className="w-9 h-9 rounded-full border border-[var(--nk-border-strong)] flex items-center justify-center bg-[var(--nk-hover)] text-[var(--nk-ink)] group-hover:scale-105 transition-transform">
            <Feather className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="font-editorial text-xl font-bold text-[var(--nk-ink)] leading-tight tracking-tight">
                Nama Kertas
              </h1>
              <span className="font-script text-base text-[var(--nk-script)] opacity-80 hidden sm:inline">
                catatan hati
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--nk-muted)] font-sans font-medium">
              SURAT YANG DITINGGAL DI MEJA
            </p>
          </div>
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* Mode Biru Malam Toggle */}
          <button
            onClick={onToggleNightMode}
            title={isNightMode ? 'Ganti ke Mode Kertas Terang' : 'Ganti ke Mode Biru Malam'}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-[var(--nk-border)] text-xs text-[var(--nk-secondary)] bg-[var(--nk-surface-soft)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            {isNightMode ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden md:inline text-[11px]">Kertas</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#3E5C76]" />
                <span className="hidden md:inline text-[11px]">Malam</span>
              </>
            )}
          </button>

          {/* Subtle Ambient Player + Volume */}
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-[var(--nk-border)] text-xs text-[var(--nk-secondary)] bg-[var(--nk-surface-soft)]">
            <button
              onClick={togglePlay}
              className="hover:text-[var(--nk-ink)] cursor-pointer flex items-center gap-1 text-[11px]"
              title={isPlaying ? 'Jeda Ambien' : 'Putar Ambien'}
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
              <span className="hidden md:inline font-serif italic">Musik</span>
            </button>
            {isPlaying && (
              <>
                <button onClick={toggleMute} title={isMuted ? 'Bunyikan' : 'Senyapkan'} className="p-0.5 hover:opacity-100 opacity-60 cursor-pointer">
                  {isMuted ? <VolumeX className="w-3 h-3 text-red-500" /> : <Volume2 className="w-3 h-3" />}
                </button>
                {!isMuted && (
                  <input
                    type="range"
                    min="0.05"
                    max="0.6"
                    step="0.05"
                    value={volume}
                    onChange={handleVolumeChange}
                    aria-label="Volume musik ambien"
                    className="w-12 h-1 accent-[#C49A50] cursor-pointer hidden sm:block"
                  />
                )}
              </>
            )}
          </div>

          {/* Lemari Kertas / Nama Kertas Pill */}
          {hasPaperName ? (
            <>
              <button
                onClick={onOpenProfile}
                title="Buka Lemari Kertas (Suratku, Draf & Simpanan)"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--nk-border)] text-xs text-[var(--nk-secondary)] bg-[var(--nk-surface-soft)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3 h-3 opacity-70" />
                <span className="max-w-[140px] truncate">
                  <strong className="font-semibold text-[var(--nk-ink)]">{currentUser.paperName}</strong>
                </span>
              </button>

              <button
                onClick={onOpenRename}
                title="Ganti Nama Kertas"
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nk-border)] text-xs text-[var(--nk-secondary)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer bg-[var(--nk-surface-soft)]"
              >
                <ArrowRight className="w-3 h-3" />
                <span>Ganti nama</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onOpenRename}
                title="Pasang Nama Kertas sebelum menulis atau membalas"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--nk-border-strong)] text-xs text-[var(--nk-ink)] bg-[var(--nk-surface-soft)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer font-medium"
              >
                <span>Pasang nama kertas</span>
              </button>
              <button
                onClick={onOpenProfile}
                title="Buka Lemari Kertas"
                className="p-1.5 rounded-full border border-[var(--nk-border)] text-[var(--nk-secondary)] bg-[var(--nk-surface-soft)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {/* User Drafts Indicator Pill */}
          {draftCount > 0 && (
            <button
              onClick={onOpenDrafts}
              title="Buka draf tulisan yang tersimpan secara lokal di perangkat ini"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer shadow-2xs"
            >
              <FileEdit className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden sm:inline">Draf Lokal</span>
              <span>({draftCount})</span>
            </button>
          )}

          {/* Write Button */}
          <button
            onClick={onOpenWrite}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs font-medium hover:bg-[var(--nk-btn-hover)] transition-all cursor-pointer shadow-xs"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Tulis</span>
          </button>

          {/* Quarantine Button - HANYA MUNCUL UNTUK ADMIN */}
          {currentUser.isAdmin && (
            <button
              onClick={onOpenQuarantine}
              title="Ruang Karantina Konten (Khusus Admin/Kurator)"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                quarantineCount > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  : 'border-[var(--nk-border)] text-[var(--nk-muted)] hover:bg-[var(--nk-hover)] bg-[var(--nk-surface-soft)]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Karantina{quarantineCount > 0 ? ` (${quarantineCount})` : ''}</span>
            </button>
          )}

          {/* Admin / Kurator Meja (Stealth / Discreet saat belum login) */}
          {currentUser.isAdmin ? (
            <button
              onClick={onToggleAdmin}
              title="Mode Kurator Meja Aktif (Klik untuk keluar)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border bg-[#172132] text-amber-300 border-amber-500/40 shadow-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Kurator (Aktif) • Keluar</span>
            </button>
          ) : (
            <button
              onClick={onToggleAdmin}
              title="Akses Kurator (Rahasia)"
              className="p-1.5 rounded-full text-[var(--nk-faint)] hover:text-[var(--nk-ink)] hover:bg-[var(--nk-hover)] transition-all cursor-pointer opacity-30 hover:opacity-100"
            >
              <Lock className="w-3 h-3" />
            </button>
          )}

          {/* Replay Intro Splash Button */}
          <button
            onClick={onReplayIntro}
            title="Lihat kembali pembuka latin Nama Kertas"
            className="p-1.5 rounded-full text-[var(--nk-muted)] hover:text-[var(--nk-ink)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
