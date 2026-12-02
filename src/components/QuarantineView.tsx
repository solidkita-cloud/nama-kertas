import React from 'react';
import { ShieldAlert, Trash2, ArrowLeft, AlertTriangle, CheckCircle2, MessageSquareWarning } from 'lucide-react';
import type { Story, ReplyReport } from '../types';

interface QuarantineViewProps {
  quarantinedStories: Story[];
  reportedReplies?: ReplyReport[];
  onBack: () => void;
  onDeleteStory: (storyId: string) => void;
  onDeleteReportedReply?: (report: ReplyReport) => void;
  onDismissReport?: (reportId: string) => void;
}

export const QuarantineView: React.FC<QuarantineViewProps> = ({
  quarantinedStories,
  reportedReplies = [],
  onBack,
  onDeleteStory,
  onDeleteReportedReply,
  onDismissReport,
}) => {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-16 space-y-8 animate-in fade-in">
      {/* Back button */}
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>

      {/* Header Banner */}
      <div className="p-7 sm:p-9 rounded-3xl border border-amber-300/60 bg-[var(--nk-card)] space-y-3">
        <div className="flex items-center gap-2 text-amber-600 text-xs font-bold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4 text-amber-600" />
          <span>Karantina Konten & Laporan Kurator</span>
        </div>

        <h2 className="font-editorial text-3xl font-bold text-[var(--nk-ink)]">
          Ruang Karantina Surat
        </h2>

        <p className="text-xs sm:text-sm text-[var(--nk-secondary)] leading-relaxed max-w-xl">
          Nama Kertas menerapkan filter berlapis otomatis untuk menjaga keheningan ruang. Tulisan yang terdeteksi memuat <strong>unsur SARA, pornografi, kata kotor, judi online (judol), ujaran kebencian, atau penyebaran data pribadi</strong>, serta balasan yang dilaporkan pembaca ditampung di sini.
        </p>
      </div>

      {/* Section 1: Reported Replies */}
      {reportedReplies.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--nk-muted)] px-1">
            <MessageSquareWarning className="w-4 h-4 text-amber-600" />
            <span>Balasan Dilaporkan Pengunjung ({reportedReplies.length})</span>
          </div>

          {reportedReplies.map((rep) => (
            <div
              key={rep.id}
              className="p-6 rounded-2xl border border-amber-300/60 bg-[var(--nk-card)] shadow-2xs space-y-3"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[var(--nk-divider)] text-xs">
                <div className="space-y-0.5">
                  <span className="font-semibold text-[var(--nk-ink)]">
                    Balasan oleh <em>{rep.replyAuthorPaperName}</em>
                  </span>
                  <span className="block text-[11px] text-[var(--nk-muted)]">
                    Di surat: "{rep.storyTitle}" • Dilaporkan oleh {rep.reporterPaperName} ({rep.createdAt})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onDismissReport?.(rep.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--nk-border-strong)] text-[11px] text-[var(--nk-secondary)] hover:bg-[var(--nk-hover)] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Abaikan</span>
                  </button>
                  <button
                    onClick={() => onDeleteReportedReply?.(rep)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-600 text-white text-[11px] hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Balasan</span>
                  </button>
                </div>
              </div>

              <p className="font-serif text-sm text-[var(--nk-body)] bg-[var(--nk-surface)] p-3.5 rounded-xl border border-[var(--nk-border)] leading-relaxed">
                "{rep.replyContent}"
              </p>
            </div>
          ))}
        </div>
      )}

      {/* List of Quarantined items */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--nk-muted)] px-1">
          <ShieldAlert className="w-4 h-4 text-rose-500" />
          <span>Surat Tertahan Filter ({quarantinedStories.length})</span>
        </div>

        {quarantinedStories.length === 0 ? (
          <div className="p-12 text-center border border-dashed border-[var(--nk-border-strong)] rounded-3xl bg-[var(--nk-surface)] space-y-2">
            <p className="font-serif italic text-sm text-[var(--nk-muted)]">
              Karantina kosong. Tidak ada surat yang tertahan saat ini.
            </p>
            <p className="text-xs text-[var(--nk-faint)]">
              Semua surat yang beredar memenuhi prinsip kejujuran yang sehat.
            </p>
          </div>
        ) : (
          quarantinedStories.map((story) => {
            const q = story.quarantineDetails;

            return (
              <div
                key={story.id}
                className="p-6 sm:p-7 rounded-2xl border border-red-300/60 bg-[var(--nk-card)] shadow-2xs space-y-4"
              >
                {/* Top Alert Badge */}
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[var(--nk-divider)] text-xs">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-red-100 text-red-900 font-semibold text-[11px]">
                      <AlertTriangle className="w-3 h-3 text-red-600" />
                      <span>Tertahan: {q?.categoryLabel || q?.category || 'Konten Terlarang'}</span>
                    </span>

                    <span className="text-[11px] text-[var(--nk-muted)]">
                      • {q?.quarantinedAt || story.createdAt}
                    </span>
                  </div>

                  <button
                    onClick={() => onDeleteStory(story.id)}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-400 transition-colors cursor-pointer"
                    title="Hapus permanen dari karantina"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Surat</span>
                  </button>
                </div>

                {/* Reason description */}
                <div className="text-xs text-red-900/90 leading-relaxed bg-red-50/90 p-3.5 rounded-xl border border-red-200 space-y-1.5">
                  <p className="font-medium">{q?.reason}</p>
                  {q?.matchedWords && q.matchedWords.length > 0 && (
                    <p className="text-[11px] text-red-700 font-mono">
                      Kata/pola terdeteksi: <strong>{q.matchedWords.join(', ')}</strong>
                    </p>
                  )}
                </div>

                {/* Quarantined Title & Content Preview */}
                <div className="space-y-1">
                  <h4 className="font-editorial text-xl font-bold text-[var(--nk-ink)]">
                    {story.title || 'Tanpa Judul'}
                  </h4>
                  <p className="font-serif text-sm text-[var(--nk-secondary)] line-clamp-3 leading-relaxed">
                    {story.content}
                  </p>
                </div>

                {/* Note */}
                <div className="pt-2 text-[11px] text-[var(--nk-faint)] italic border-t border-[var(--nk-divider)]">
                  Surat ini disimpan di ruang karantina dan tidak dapat diakses pembaca lain.
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
