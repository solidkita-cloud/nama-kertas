import React, { useState, useEffect } from 'react';
import { CornerDownRight, X, ShieldAlert, AlertTriangle } from 'lucide-react';
import type { Reply, User as UserType } from '../types';
import { inspectContent } from '../utils/contentModeration';

interface ThreadRepliesProps {
  storyId: string;
  replies: Reply[];
  currentUser: UserType;
  onAddReply: (storyId: string, parentReplyId: string | null, tier: 1 | 2 | 3, content: string, paperNameOverride?: string) => void;
  onReportReply?: (reply: Reply, reason: string) => void;
  onSetPaperName?: (newName: string) => void;
  isNightMode: boolean;
  allowReplies: boolean;
}

const REPLY_COOLDOWN_MS = 30 * 1000;

export const ThreadReplies: React.FC<ThreadRepliesProps> = ({
  storyId,
  replies,
  currentUser,
  onAddReply,
  onReportReply,
  onSetPaperName,
  isNightMode,
  allowReplies,
}) => {
  const [replyingTo, setReplyingTo] = useState<{ id: string; paperName: string; tier: 1 | 2 } | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [inlinePaperName, setInlinePaperName] = useState(currentUser.paperName || '');
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);
  const [replyBlockedError, setReplyBlockedError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    setInlinePaperName(currentUser.paperName || '');
  }, [currentUser.paperName]);

  useEffect(() => {
    const checkCooldown = () => {
      const lastSent = sessionStorage.getItem('nama_kertas_last_reply_at');
      if (!lastSent) {
        setCooldownSeconds(0);
        return;
      }
      const diff = REPLY_COOLDOWN_MS - (Date.now() - parseInt(lastSent, 10));
      setCooldownSeconds(diff > 0 ? Math.ceil(diff / 1000) : 0);
    };

    checkCooldown();
    const timer = setInterval(checkCooldown, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    const finalPaperName = (currentUser.paperName || inlinePaperName).trim();
    if (!finalPaperName) {
      setReplyBlockedError('Isi dulu Nama Kertas (nama samaranmu) sebelum meninggalkan balasan.');
      return;
    }

    if (!currentUser.paperName.trim() && onSetPaperName) {
      onSetPaperName(finalPaperName);
    }

    if (cooldownSeconds > 0) {
      setReplyBlockedError(`Beri jeda napas sebentar. Kamu bisa mengirim balasan baru dalam ${cooldownSeconds} detik.`);
      return;
    }

    // LAYERED MODERATION CHECK ON REPLIES
    const modResult = inspectContent(finalPaperName, replyContent);
    if (modResult.isQuarantined) {
      setReplyBlockedError(
        `Balasan tertahan di karantina karena terdeteksi memuat ${modResult.categoryLabel} (${modResult.matchedKeywords.join(', ')}). Di Nama Kertas, percakapan harus bebas dari unsur terlarang.`
      );
      return;
    }

    setReplyBlockedError(null);
    sessionStorage.setItem('nama_kertas_last_reply_at', Date.now().toString());
    setCooldownSeconds(30);

    if (replyingTo) {
      const nextTier = (replyingTo.tier + 1) as 2 | 3;
      onAddReply(storyId, replyingTo.id, nextTier, replyContent.trim(), finalPaperName);
    } else {
      onAddReply(storyId, null, 1, replyContent.trim(), finalPaperName);
    }

    setReplyContent('');
    setReplyingTo(null);
  };

  const handleReport = (reply: Reply) => {
    if (reportSuccess === reply.id) return;
    onReportReply?.(reply, 'Dilaporkan pembaca karena mengganggu ketenangan / melanggar aturan.');
    setReportSuccess(reply.id);
  };

  const tier1Replies = replies.filter((r) => !r.parentReplyId || r.tier === 1);
  const getChildren = (parentId: string) => replies.filter((r) => r.parentReplyId === parentId);

  return (
    <div className="pt-6 space-y-6">
      {!allowReplies ? (
        <p className="font-serif italic text-xs text-center opacity-60 py-4">
          Penulis memilih menutup balasan untuk menjaga ketenangan surat ini.
        </p>
      ) : (
        <>
          {/* Reply Form */}
          <form onSubmit={handleSendReply} className="space-y-3">
            {replyBlockedError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">{replyBlockedError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyBlockedError(null)}
                  className="p-0.5 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {replyingTo && (
              <div className="flex items-center justify-between text-xs font-serif opacity-75 pb-1">
                <span>
                  Membalas kertas: <em>{replyingTo.paperName}</em>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="p-0.5 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div
              className={`p-4 border transition-colors ${
                isNightMode
                  ? 'bg-[#182233] border-[#233148] focus-within:border-[#8DA8C7]'
                  : 'bg-[#FAF7F0] border-[#E5DEC9] focus-within:border-[#3A5169]'
              }`}
            >
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder={
                  replyingTo
                    ? `Tulis balasanmu untuk ${replyingTo.paperName}...`
                    : 'Tulis balasan dengan nama kertasmu (santai, jujur, tanpa menghakimi)...'
                }
                rows={3}
                className="w-full bg-transparent resize-none border-none outline-none font-serif text-sm leading-relaxed placeholder:opacity-40"
              />

              <div className="flex items-center justify-between gap-3 flex-wrap pt-3 border-t border-current/10 text-xs font-serif">
                {currentUser.paperName.trim() ? (
                  <span className="opacity-60 text-[11px]">
                    Dari: <em>{currentUser.paperName}</em>
                  </span>
                ) : (
                  <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                    <span className="opacity-65 text-[11px] shrink-0">Nama kertas*:</span>
                    <input
                      type="text"
                      maxLength={80}
                      value={inlinePaperName}
                      onChange={(e) => setInlinePaperName(e.target.value)}
                      placeholder="Isi nama samaranmu..."
                      className="flex-1 bg-transparent border-b border-current/30 focus:border-current outline-none text-xs py-0.5 font-serif placeholder:opacity-45"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!replyContent.trim() || cooldownSeconds > 0}
                  className="px-3.5 py-1.5 rounded-full border border-[var(--nk-ink)] text-xs font-serif transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--nk-btn-bg)] hover:text-[var(--nk-btn-text)]"
                >
                  {cooldownSeconds > 0 ? `Tunggu ${cooldownSeconds}d` : 'Tinggalkan Balasan'}
                </button>
              </div>
            </div>
          </form>

          {/* List of Replies */}
          {replies.length === 0 ? (
            <p className="font-serif italic text-xs text-center py-6 opacity-50">
              Belum ada balasan. Jadilah kertas pertama yang meninggalkan jejak di sini.
            </p>
          ) : (
            <div className="space-y-5 pt-2">
              {tier1Replies.map((r1) => {
                const tier2Replies = getChildren(r1.id);
                return (
                  <div key={r1.id} className="space-y-3">
                    <ReplyItem
                      reply={r1}
                      onReplyClick={() => setReplyingTo({ id: r1.id, paperName: r1.authorPaperName, tier: 1 })}
                      onReportClick={() => handleReport(r1)}
                      isReported={reportSuccess === r1.id}
                      canReply={true}
                    />

                    {tier2Replies.map((r2) => {
                      const tier3Replies = getChildren(r2.id);
                      return (
                        <div key={r2.id} className="pl-4 sm:pl-6 border-l border-current/20 space-y-3 ml-2">
                          <ReplyItem
                            reply={r2}
                            onReplyClick={() => setReplyingTo({ id: r2.id, paperName: r2.authorPaperName, tier: 2 })}
                            onReportClick={() => handleReport(r2)}
                            isReported={reportSuccess === r2.id}
                            canReply={true}
                          />

                          {tier3Replies.map((r3) => (
                            <div key={r3.id} className="pl-4 sm:pl-6 border-l border-current/20 ml-2">
                              <ReplyItem
                                reply={r3}
                                onReplyClick={() => {}}
                                onReportClick={() => handleReport(r3)}
                                isReported={reportSuccess === r3.id}
                                canReply={false}
                                isDeepest={true}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface ReplyItemProps {
  reply: Reply;
  onReplyClick: () => void;
  onReportClick: () => void;
  isReported: boolean;
  canReply: boolean;
  isDeepest?: boolean;
}

const ReplyItem: React.FC<ReplyItemProps> = ({
  reply,
  onReplyClick,
  onReportClick,
  isReported,
  canReply,
  isDeepest,
}) => {
  return (
    <div className="p-4 border border-current/10 font-serif text-xs space-y-2">
      <div className="flex items-center justify-between text-[11px] opacity-60 pb-1 border-b border-current/10">
        <span className="font-bold">{reply.authorPaperName}</span>
        <span className="font-mono">{reply.createdAt}</span>
      </div>

      <p className="text-sm leading-relaxed whitespace-pre-wrap opacity-90">{reply.content}</p>

      <div className="flex items-center justify-between text-[11px] pt-1 opacity-70">
        <div>
          {canReply ? (
            <button
              onClick={onReplyClick}
              className="flex items-center gap-1 hover:underline cursor-pointer"
            >
              <CornerDownRight className="w-2.5 h-2.5" />
              <span>Balas catatan ini</span>
            </button>
          ) : (
            <span className="italic opacity-60">
              {isDeepest ? 'Batas balasan terdalam' : ''}
            </span>
          )}
        </div>

        <button
          onClick={onReportClick}
          title="Laporkan balasan jika melanggar ketentuan"
          className="flex items-center gap-1 hover:underline cursor-pointer opacity-60 hover:opacity-100"
        >
          <ShieldAlert className="w-2.5 h-2.5" />
          <span>{isReported ? 'Tercatat' : 'Lapor'}</span>
        </button>
      </div>
    </div>
  );
};
