import React from 'react';
import { Clock, ArrowRight, Bookmark, Trash2, FileEdit } from 'lucide-react';
import { type Story, type User, RASA_DETAILS } from '../types';

interface StoryCardProps {
  story: Story;
  currentUser: User;
  onSelect: (story: Story) => void;
  onToggleSave: (storyId: string, e: React.MouseEvent) => void;
  onDeleteStory?: (storyId: string, e: React.MouseEvent) => void;
  onEditDraft?: (story: Story) => void;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  story,
  currentUser: _currentUser,
  onSelect,
  onToggleSave,
  onDeleteStory,
  onEditDraft,
}) => {
  const rasaMeta = RASA_DETAILS[story.rasa];
  const isDraft = story.visibility === 'DRAFT';

  return (
    <article
      onClick={() => {
        if (isDraft && onEditDraft) {
          onEditDraft(story);
        } else {
          onSelect(story);
        }
      }}
      className={`p-6 sm:p-7 rounded-2xl border transition-all cursor-pointer shadow-2xs hover:shadow-sm space-y-4 flex flex-col justify-between ${
        isDraft
          ? 'bg-amber-50/90 text-[#172132] border-amber-300 hover:border-amber-400'
          : 'bg-[var(--nk-card)] border-[var(--nk-border)] hover:border-[var(--nk-border-strong)]'
      }`}
    >
      <div>
        {/* Top Meta: Rasa Tag & Reading Time */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          {isDraft ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200" title="Tersimpan di memori perangkat ini. Orang lain tidak bisa melihat atau mengedit draf ini.">
              <span className="w-2 h-2 rounded-full inline-block bg-amber-600 animate-pulse" />
              <span>Draf Lokal (Hanya di Perangkat Ini)</span>
            </div>
          ) : (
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
          )}

          <div className={`flex items-center gap-2 text-xs ${isDraft ? 'text-[#7A746A]' : 'text-[var(--nk-muted)]'}`}>
            <Clock className="w-3.5 h-3.5" />
            <span>{story.readingTimeMinutes} mnt baca</span>

            {!isDraft && (
              <button
                onClick={(e) => onToggleSave(story.id, e)}
                title={story.isSaved ? 'Hapus simpanan' : 'Simpan surat'}
                className="p-1 hover:text-[var(--nk-ink)] transition-colors cursor-pointer"
              >
                <Bookmark className={`w-3.5 h-3.5 ${story.isSaved ? 'fill-[var(--nk-ink)] text-[var(--nk-ink)]' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className={`font-editorial text-xl sm:text-2xl font-bold mb-3 leading-snug ${isDraft ? 'text-[#172132]' : 'text-[var(--nk-ink)]'}`}>
          {story.title || 'Tanpa Judul'}
        </h3>

        {/* Snippet */}
        <p className={`text-sm sm:text-base font-sans leading-relaxed line-clamp-4 ${isDraft ? 'text-[#524E48]' : 'text-[var(--nk-secondary)]'}`}>
          {story.content}
        </p>
      </div>

      <div className={`pt-4 border-t space-y-3 ${isDraft ? 'border-amber-200/80' : 'border-[var(--nk-divider)]'}`}>
        {/* Author Pen Name & Music Theme */}
        <div className="flex items-center justify-between text-xs">
          <div>
            <div className={`text-[10px] uppercase tracking-wider font-semibold ${isDraft ? 'text-[#8A847A]' : 'text-[var(--nk-faint)]'}`}>
              NAMA KERTAS
            </div>
            <div className={`font-medium ${isDraft ? 'text-[#172132]' : 'text-[var(--nk-ink)]'}`}>{story.authorPaperName}</div>
          </div>

          <div className="text-right">
            <div className={`text-[10px] uppercase tracking-wider font-semibold ${isDraft ? 'text-[#8A847A]' : 'text-[var(--nk-faint)]'}`}>
              {isDraft ? 'STATUS' : 'Musik'}
            </div>
            <div className={`font-medium ${isDraft ? 'text-[#172132]' : 'text-[var(--nk-ink)]'}`}>
              {isDraft ? 'Tersimpan di Perangkat' : story.musicTheme}
            </div>
          </div>
        </div>

        {/* Action Link & Delete Button */}
        <div className="pt-2 flex items-center justify-between">
          {isDraft ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEditDraft?.(story);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#172132] text-white text-xs font-medium hover:bg-[#23314A] transition-colors cursor-pointer shadow-xs"
            >
              <FileEdit className="w-3.5 h-3.5 text-amber-300" />
              <span>Lanjutkan Menulis</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-[var(--nk-ink)] flex items-center gap-1 hover:translate-x-1 transition-transform">
              <span>Baca sampai habis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          )}

          {/* Tombol Hapus HANYA untuk Draf Lokal. Surat publik di meja hanya bisa dihapus oleh pemiliknya dari DALAM lembar bacaan */}
          {isDraft && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Hapus draf "${story.title || 'Tanpa Judul'}" ini dari memori perangkat?`)) {
                  onDeleteStory?.(story.id, e);
                }
              }}
              title="Hapus draf dari perangkat"
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3 text-rose-600" />
              <span>Hapus Draf</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
