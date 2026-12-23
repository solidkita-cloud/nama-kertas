import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Story, User as UserType } from '../types';
import { StoryCard } from './StoryCard';

interface MyPaperProfileProps {
  currentUser: UserType;
  myPublishedStoryIds: string[];
  localDrafts: Story[];
  onUpdatePaperName: (newName: string) => void;
  stories: Story[];
  onSelectStory: (story: Story) => void;
  onEditDraft: (story: Story) => void;
  onToggleSave: (storyId: string, e: React.MouseEvent) => void;
  onDeleteStory?: (storyId: string, e: React.MouseEvent) => void;
  onBack: () => void;
}

export const MyPaperProfile: React.FC<MyPaperProfileProps> = ({
  currentUser,
  myPublishedStoryIds,
  localDrafts,
  onUpdatePaperName,
  stories,
  onSelectStory,
  onEditDraft,
  onToggleSave,
  onDeleteStory,
  onBack,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'MY_STORIES' | 'DRAFTS' | 'SAVED'>('MY_STORIES');
  const [isEditingName, setIsEditingName] = useState(false);
  const [newNameInput, setNewNameInput] = useState(currentUser.paperName);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const myPublished = stories.filter(
    (s) =>
      s.visibility !== 'DRAFT' &&
      s.visibility !== 'QUARANTINED' &&
      (myPublishedStoryIds.includes(s.id) ||
        (s.authorId === currentUser.id && s.authorPaperName === currentUser.paperName))
  );
  const myDrafts = localDrafts;
  const mySaved = stories.filter((s) => s.isSaved && s.visibility !== 'QUARANTINED');

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameInput.trim()) return;
    onUpdatePaperName(newNameInput.trim());
    setIsEditingName(false);
    setFeedbackMsg('Nama kertas diperbarui.');
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-16 space-y-8 animate-in fade-in">
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>

      {/* Profile Header Ledger */}
      <div className="p-7 sm:p-9 rounded-3xl border border-[var(--nk-border)] bg-[var(--nk-card)] font-serif space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[var(--nk-divider)]">
          <div>
            <span className="text-xs uppercase tracking-widest text-[var(--nk-muted)] font-mono">
              Lemari Kertas
            </span>
            <h2 className="text-3xl font-bold tracking-tight mt-0.5 text-[var(--nk-ink)]">
              {currentUser.paperName.trim() || 'Nama kertas belum dipasang'}
            </h2>
          </div>
        </div>

        <p className="text-xs italic text-[var(--nk-secondary)]">
          Identitas kedua yang hidup di atas kertas. Nama aslimu tidak pernah dicari tahu dan tidak pernah diungkap.
        </p>

        {/* Edit Paper Name */}
        <div className="pt-2 text-xs">
          {feedbackMsg && <p className="text-emerald-600 font-semibold mb-2">{feedbackMsg}</p>}

          {isEditingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-2 max-w-sm pt-1">
              <input
                type="text"
                value={newNameInput}
                onChange={(e) => setNewNameInput(e.target.value)}
                className="flex-1 bg-transparent border-b border-[var(--nk-ink)] text-[var(--nk-ink)] pb-1 outline-none text-xs"
                placeholder="Nama kertas baru..."
              />
              <button
                type="submit"
                className="px-3 py-1 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-[11px] cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setIsEditingName(false)}
                className="text-[11px] text-[var(--nk-muted)] hover:text-[var(--nk-ink)] cursor-pointer"
              >
                Batal
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between text-[var(--nk-muted)] text-[11px]">
              <span>
                {currentUser.paperName.trim()
                  ? `Diperbarui: ${currentUser.paperNameLastChanged}`
                  : 'Pasang nama samaran dulu sebelum menulis atau membalas surat.'}
              </span>
              <button
                onClick={() => setIsEditingName(true)}
                className="hover:underline text-[var(--nk-ink)] font-medium cursor-pointer"
              >
                {currentUser.paperName.trim() ? 'Ganti Nama Kertas' : 'Pasang Nama Kertas'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-6 text-xs font-serif pb-2 border-b border-[var(--nk-border-soft)]">
        <button
          onClick={() => setActiveSubTab('MY_STORIES')}
          className={`cursor-pointer pb-2 transition-colors ${
            activeSubTab === 'MY_STORIES'
              ? 'border-b-2 border-[var(--nk-ink)] text-[var(--nk-ink)] font-bold'
              : 'text-[var(--nk-muted)] hover:text-[var(--nk-ink)]'
          }`}
        >
          Surat Terbit ({myPublished.length})
        </button>

        <button
          onClick={() => setActiveSubTab('DRAFTS')}
          className={`cursor-pointer pb-2 transition-colors ${
            activeSubTab === 'DRAFTS'
              ? 'border-b-2 border-[var(--nk-ink)] text-[var(--nk-ink)] font-bold'
              : 'text-[var(--nk-muted)] hover:text-[var(--nk-ink)]'
          }`}
        >
          Draf Lokal ({myDrafts.length})
        </button>

        <button
          onClick={() => setActiveSubTab('SAVED')}
          className={`cursor-pointer pb-2 transition-colors ${
            activeSubTab === 'SAVED'
              ? 'border-b-2 border-[var(--nk-ink)] text-[var(--nk-ink)] font-bold'
              : 'text-[var(--nk-muted)] hover:text-[var(--nk-ink)]'
          }`}
        >
          Tersimpan ({mySaved.length})
        </button>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {activeSubTab === 'MY_STORIES' && (
          myPublished.length === 0 ? (
            <p className="col-span-full font-serif italic text-xs py-12 text-center text-[var(--nk-muted)] border border-dashed border-[var(--nk-border-strong)] rounded-2xl">
              Belum ada surat terbit dari perangkat ini.
            </p>
          ) : (
            myPublished.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                currentUser={currentUser}
                onSelect={onSelectStory}
                onToggleSave={onToggleSave}
                onDeleteStory={onDeleteStory}
              />
            ))
          )
        )}

        {activeSubTab === 'DRAFTS' && (
          myDrafts.length === 0 ? (
            <p className="col-span-full font-serif italic text-xs py-12 text-center text-[var(--nk-muted)] border border-dashed border-[var(--nk-border-strong)] rounded-2xl">
              Tidak ada draf yang sedang tersimpan di perangkat ini.
            </p>
          ) : (
            myDrafts.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                currentUser={currentUser}
                onSelect={onSelectStory}
                onToggleSave={onToggleSave}
                onDeleteStory={onDeleteStory}
                onEditDraft={onEditDraft}
              />
            ))
          )
        )}

        {activeSubTab === 'SAVED' && (
          mySaved.length === 0 ? (
            <p className="col-span-full font-serif italic text-xs py-12 text-center text-[var(--nk-muted)] border border-dashed border-[var(--nk-border-strong)] rounded-2xl">
              Belum ada surat yang kamu simpan untuk dibaca kembali.
            </p>
          ) : (
            mySaved.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                currentUser={currentUser}
                onSelect={onSelectStory}
                onToggleSave={onToggleSave}
                onDeleteStory={onDeleteStory}
              />
            ))
          )
        )}
      </div>
    </div>
  );
};
