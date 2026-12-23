import React, { useState, useEffect, Suspense } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Clock, Lock, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Music, Trash2, Share2, Check, PenLine, Image as ImageIcon } from 'lucide-react';
import { type Story, type Reply, type User as UserType, RASA_DETAILS } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { ThreadReplies } from './ThreadReplies';

const ShareCardModal = React.lazy(() =>
  import('./ShareCardModal').then((m) => ({ default: m.ShareCardModal }))
);

interface StoryReaderProps {
  story: Story;
  replies: Reply[];
  currentUser: UserType;
  myPublishedStoryIds?: string[];
  onBack: () => void;
  onToggleSave: (storyId: string) => void;
  onAddReply: (storyId: string, parentReplyId: string | null, tier: 1 | 2 | 3, content: string, paperNameOverride?: string) => void;
  onReportReply?: (reply: Reply, reason: string) => void;
  onSetPaperName?: (newName: string) => void;
  onRequestLogin: () => void;
  onDeleteStory?: (storyId: string) => void;
  onEditStory?: (story: Story) => void;
  isNightMode?: boolean;
  prevStory?: Story | null;
  nextStory?: Story | null;
  currentIndex?: number;
  totalStories?: number;
  onNavigateStory?: (story: Story) => void;
}

const FONT_SIZE_KEY = 'nama_kertas_font_size_v1';
type ReaderFontSize = 'SM' | 'MD' | 'LG';

export const StoryReader: React.FC<StoryReaderProps> = ({
  story,
  replies,
  currentUser,
  myPublishedStoryIds = [],
  onBack,
  onToggleSave,
  onAddReply,
  onReportReply,
  onSetPaperName,
  onRequestLogin,
  onDeleteStory,
  onEditStory,
  isNightMode = false,
  prevStory,
  nextStory,
  currentIndex = -1,
  totalStories = 0,
  onNavigateStory,
}) => {
  const [showReplies, setShowReplies] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => {
    const saved = localStorage.getItem(FONT_SIZE_KEY);
    return saved === 'SM' || saved === 'LG' ? saved : 'MD';
  });
  const rasaMeta = RASA_DETAILS[story.rasa];
  // Penulis asli: hanya jika ID cerita tercatat di perangkat ini ATAU (ID unik user dan nama kertas cocok secara bersamaan)
  const isAuthor = Boolean(
    myPublishedStoryIds.includes(story.id) ||
    (story.authorId && story.authorId === currentUser.id && story.authorPaperName === currentUser.paperName)
  );
  const canDelete = isAuthor || Boolean(currentUser.isAdmin);

  useEffect(() => {
    setShowReplies(false);
    setCopiedLink(false);
  }, [story.id]);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/?surat=${encodeURIComponent(story.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt('Salin tautan surat ini:', shareUrl);
    }
  };

  useEffect(() => {
    audioEngine.play(story.rasa);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [story.id, story.rasa]);

  // Keyboard shortcut: Panah Kiri (←) & Panah Kanan (→) untuk ganti surat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowLeft' && prevStory) {
        onNavigateStory?.(prevStory);
      } else if (e.key === 'ArrowRight' && nextStory) {
        onNavigateStory?.(nextStory);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prevStory, nextStory, onNavigateStory]);

  const handleFontChange = (nextSize: ReaderFontSize) => {
    setFontSize(nextSize);
    localStorage.setItem(FONT_SIZE_KEY, nextSize);
  };

  const bodyFontClass =
    fontSize === 'SM'
      ? 'text-base sm:text-[17px]'
      : fontSize === 'LG'
        ? 'text-xl sm:text-[23px]'
        : 'text-lg sm:text-xl';

  const isRestricted = story.visibility === 'MEMBERS_ONLY' && !currentUser.paperName.trim();
  const storyIndexBadge =
    currentIndex >= 0 && totalStories > 0 ? `${currentIndex + 1} dari ${totalStories}` : null;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-16 space-y-8 animate-in fade-in">
      {/* Navigation / Back Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </button>

        {/* Quick Prev / Next Switcher in Header */}
        <div className="flex items-center gap-1.5 text-xs text-[var(--nk-secondary)]">
          <button
            disabled={!prevStory}
            onClick={() => prevStory && onNavigateStory?.(prevStory)}
            title={prevStory ? `Goresan Baru: ${prevStory.title || 'Tanpa Judul'}` : 'Goresan paling baru di meja'}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-serif">Goresan Baru</span>
          </button>

          {storyIndexBadge && (
            <span className="text-[11px] text-[var(--nk-faint)] px-2 font-mono">
              {storyIndexBadge}
            </span>
          )}

          <button
            disabled={!nextStory}
            onClick={() => nextStory && onNavigateStory?.(nextStory)}
            title={nextStory ? `Goresan Lama: ${nextStory.title || 'Tanpa Judul'}` : 'Goresan paling awal di meja'}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline font-serif">Goresan Lama</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isAuthor && onEditStory && (
            <button
              onClick={() => onEditStory(story)}
              title="Sunting ulang surat milikmu"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-ink)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}

          {canDelete && (
            <button
              onClick={() => {
                if (window.confirm(`Yakin ingin menarik surat "${story.title || 'Tanpa Judul'}" ini dari meja dan menghapusnya secara permanen?`)) {
                  onDeleteStory?.(story.id);
                  onBack();
                }
              }}
              title={currentUser.isAdmin && !isAuthor ? 'Hapus Cerita (Hak Akses Admin)' : 'Hapus Surat Saya'}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-rose-300 bg-rose-50 text-rose-800 text-xs font-medium hover:bg-rose-100 transition-colors cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>{currentUser.isAdmin && !isAuthor ? 'Hapus (Admin)' : 'Hapus'}</span>
            </button>
          )}

          <button
            onClick={() => setIsShareCardOpen(true)}
            title="Buat kartu estetik untuk Instagram Story / Feed"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Kartu IG</span>
          </button>

          <button
            onClick={handleCopyShareLink}
            title="Salin tautan khusus ke surat ini"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Tautan Disalin' : 'Bagikan'}</span>
          </button>

          <button
            onClick={() => onToggleSave(story.id)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
          >
            <Bookmark className={`w-3.5 h-3.5 ${story.isSaved ? 'fill-[var(--nk-ink)] text-[var(--nk-ink)]' : ''}`} />
            <span>{story.isSaved ? 'Tersimpan' : 'Simpan Surat'}</span>
          </button>
        </div>
      </div>

      {/* Main Reading Sheet Card */}
      <article className="p-8 sm:p-12 rounded-3xl border border-[var(--nk-border)] bg-[var(--nk-card)] shadow-xs space-y-8">
        {/* Top Meta Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-6 border-b border-[var(--nk-divider)] text-xs">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
            style={{ backgroundColor: rasaMeta.tagBg, color: '#332F2A' }}
          >
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: rasaMeta.dotColor }}
            />
            <span>{rasaMeta.label}</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-[var(--nk-muted)] flex-wrap">
            {/* Ukuran Huruf */}
            <div className="inline-flex items-center rounded-full border border-[var(--nk-border)] bg-[var(--nk-surface)] px-1 py-0.5 text-[11px]" title="Atur ukuran teks bacaan">
              <button
                type="button"
                onClick={() => handleFontChange('SM')}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${fontSize === 'SM' ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] font-bold' : 'hover:text-[var(--nk-ink)]'}`}
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => handleFontChange('MD')}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${fontSize === 'MD' ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] font-bold' : 'hover:text-[var(--nk-ink)]'}`}
              >
                A
              </button>
              <button
                type="button"
                onClick={() => handleFontChange('LG')}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${fontSize === 'LG' ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] font-bold' : 'hover:text-[var(--nk-ink)]'}`}
              >
                A+
              </button>
            </div>

            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{story.readingTimeMinutes} mnt baca</span>
            </span>

            <span className="flex items-center gap-1 font-serif italic">
              <Music className="w-3.5 h-3.5" />
              <span>Tema: {story.musicTheme}</span>
            </span>

            <span>
              • {story.createdAt}
              {story.updatedAt ? ` (disunting ${story.updatedAt})` : ''}
            </span>
          </div>
        </div>

        {/* Title */}
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[var(--nk-ink)] leading-tight tracking-tight">
          {story.title || 'Tanpa Judul'}
        </h2>

        {/* Content */}
        {isRestricted ? (
          <div className="my-10 p-8 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-surface)] text-center space-y-3">
            <Lock className="w-5 h-5 mx-auto text-[var(--nk-muted)]" />
            <h3 className="font-serif text-lg font-bold text-[var(--nk-ink)]">
              Surat Khusus Sesama Pemilik Kertas
            </h3>
            <p className="text-xs text-[var(--nk-secondary)] max-w-md mx-auto leading-relaxed">
              Penulis memilih menyimpan isi cerita ini hanya bagi sesama anggota yang telah memiliki nama kertas.
            </p>
            <button
              onClick={onRequestLogin}
              className="mt-2 px-5 py-2 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs font-medium cursor-pointer"
            >
              Pasang Nama Kertas
            </button>
          </div>
        ) : (
          <div className={`font-serif ${bodyFontClass} text-[var(--nk-body)] leading-[2.1] space-y-6 pt-2 text-justify sm:text-left transition-all`}>
            {story.content.split('\n\n').map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-wrap">
                {paragraph}
              </p>
            ))}
          </div>
        )}

        {/* Author Sign-off */}
        <div className="pt-8 border-t border-[var(--nk-divider)] flex items-center justify-between text-sm">
          <div className="text-xs text-[var(--nk-muted)]">
            <span className="uppercase text-[10px] tracking-wider block font-semibold">DITULIS OLEH</span>
            <span className="font-serif text-base font-bold text-[var(--nk-ink)] italic">
              {story.authorPaperName}
            </span>
          </div>

          <div className="text-xs text-[var(--nk-muted)] italic">
            Tulis aja. Biar kertas yang kenal kamu.
          </div>
        </div>
      </article>

      {/* Previous / Next Story Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {prevStory ? (
          <button
            onClick={() => onNavigateStory?.(prevStory)}
            className="group p-5 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] hover:border-[var(--nk-ink)] hover:shadow-xs transition-all text-left flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs text-[var(--nk-muted)] group-hover:text-[var(--nk-ink)] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
              <span className="font-serif font-bold text-sm tracking-tight text-[var(--nk-ink)]">Goresan Baru</span>
              <span className="text-[10px] opacity-60">• {RASA_DETAILS[prevStory.rasa].label}</span>
            </div>
            <div className="font-editorial text-base sm:text-lg font-bold text-[var(--nk-ink)] line-clamp-1">
              {prevStory.title || 'Tanpa Judul'}
            </div>
            <div className="text-xs text-[var(--nk-faint)] font-sans">
              Oleh {prevStory.authorPaperName}
            </div>
          </button>
        ) : (
          <div className="p-5 rounded-2xl border border-dashed border-[var(--nk-border-strong)] text-[var(--nk-faint)] text-xs font-serif italic flex items-center justify-center text-center bg-[var(--nk-surface)]">
            Ini goresan paling baru di atas meja
          </div>
        )}

        {nextStory ? (
          <button
            onClick={() => onNavigateStory?.(nextStory)}
            className="group p-5 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] hover:border-[var(--nk-ink)] hover:shadow-xs transition-all text-right flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-end gap-1.5 text-xs text-[var(--nk-muted)] group-hover:text-[var(--nk-ink)] transition-colors">
              <span className="text-[10px] opacity-60">{RASA_DETAILS[nextStory.rasa].label} •</span>
              <span className="font-serif font-bold text-sm tracking-tight text-[var(--nk-ink)]">Goresan Lama</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="font-editorial text-base sm:text-lg font-bold text-[var(--nk-ink)] line-clamp-1">
              {nextStory.title || 'Tanpa Judul'}
            </div>
            <div className="text-xs text-[var(--nk-faint)] font-sans">
              Oleh {nextStory.authorPaperName}
            </div>
          </button>
        ) : (
          <div className="p-5 rounded-2xl border border-dashed border-[var(--nk-border-strong)] text-[var(--nk-faint)] text-xs font-serif italic flex items-center justify-center text-center bg-[var(--nk-surface)]">
            Sudah membaca sampai goresan paling awal di meja
          </div>
        )}
      </div>

      {/* 3-Tier Replies Section */}
      <section className="p-8 rounded-3xl border border-[var(--nk-border)] bg-[var(--nk-card)] shadow-xs">
        <button
          onClick={() => setShowReplies(!showReplies)}
          className="w-full flex items-center justify-between text-sm font-serif font-bold text-[var(--nk-ink)] pb-4 border-b border-[var(--nk-divider)] cursor-pointer"
        >
          <span>
            {showReplies
              ? `Balasan dengan Kertas (${replies.length})`
              : replies.length > 0
                ? `Buka ${replies.length} Balasan Kertas`
                : 'Tinggalkan Balasan dengan Kertas'}
          </span>
          <span className="flex items-center gap-1 text-xs font-sans font-normal text-[var(--nk-muted)]">
            {showReplies ? 'Tutup balasan' : 'Buka ruang balas'}
            {showReplies ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showReplies && (
          <div className="pt-4">
            <ThreadReplies
              storyId={story.id}
              replies={replies}
              currentUser={currentUser}
              onAddReply={onAddReply}
              onReportReply={onReportReply}
              onSetPaperName={onSetPaperName}
              isNightMode={isNightMode}
              allowReplies={story.allowReplies}
            />
          </div>
        )}
      </section>

      {isShareCardOpen && (
        <Suspense fallback={null}>
          <ShareCardModal
            isOpen={isShareCardOpen}
            onClose={() => setIsShareCardOpen(false)}
            story={story}
            initialNightMode={isNightMode}
          />
        </Suspense>
      )}
    </div>
  );
};
