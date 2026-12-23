import React, { useState, useEffect, useRef, Suspense } from 'react';
import {
  type Rasa,
  type Story,
  type Reply,
  type ReplyReport,
  type User as UserType,
  type StoryVisibility,
  type QuarantineDetails,
} from './types';
import { INITIAL_STORIES, INITIAL_REPLIES } from './data/initialStories';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FilterRasaBar } from './components/FilterRasaBar';
import { StoryCard } from './components/StoryCard';
import { StoryReader } from './components/StoryReader';
import { BottomPhilosophyCards } from './components/BottomPhilosophyCards';
import { RenameModal } from './components/RenameModal';
import { AgeGateModal } from './components/AgeGateModal';
import { SupportModal } from './components/SupportModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { PaperIntroSplash } from './components/PaperIntroSplash';

const WriteEditor = React.lazy(() =>
  import('./components/WriteEditor').then((m) => ({ default: m.WriteEditor }))
);
const QuarantineView = React.lazy(() =>
  import('./components/QuarantineView').then((m) => ({ default: m.QuarantineView }))
);
const MyPaperProfile = React.lazy(() =>
  import('./components/MyPaperProfile').then((m) => ({ default: m.MyPaperProfile }))
);
import { audioEngine } from './utils/audioEngine';
import { inspectContent } from './utils/contentModeration';
import {
  getStories,
  saveStory as saveStoryToDb,
  deleteStory as deleteStoryFromDb,
  getReplies,
  addReply as addReplyToDb,
  deleteReply as deleteReplyFromDb,
  reportReply as reportReplyToDb,
  getReportedReplies,
  dismissReport as dismissReportFromDb,
  getLocalDrafts,
  getSavedStoryIds,
  setSavedStoryIds,
  dedupeStories,
} from './services/storyService';

function sanitizeStories(list: Story[], savedIds: string[] = []): Story[] {
  const uniqueList = dedupeStories(list);

  return uniqueList.map((story) => {
    const withSaved = { ...story, isSaved: savedIds.includes(story.id) };
    if (withSaved.visibility === 'QUARANTINED') return withSaved;
    const safety = inspectContent(withSaved.title || '', withSaved.content || '');
    if (safety.isQuarantined) {
      return {
        ...withSaved,
        visibility: 'QUARANTINED' as StoryVisibility,
        quarantineDetails: {
          category: safety.category || 'TERLARANG',
          categoryLabel: safety.categoryLabel || 'Konten Terlarang',
          reason: safety.reasonText,
          matchedWords: safety.matchedKeywords,
          quarantinedAt: withSaved.createdAt,
        },
      };
    }
    return withSaved;
  });
}

const LOCAL_MY_STORIES_KEY = 'nama_kertas_my_story_ids_v1';
const NIGHT_MODE_KEY = 'nama_kertas_night_mode_v1';
const INTRO_SEEN_KEY = 'nama_kertas_intro_seen_v1';
const PAGE_BATCH_SIZE = 9;

function getInitialUser(): UserType {
  const saved = localStorage.getItem('nama_kertas_user_v2');
  if (saved) {
    try {
      const parsed: UserType = JSON.parse(saved);
      let mutated = false;
      // Ganti id lama 'user-pena-hijau' menjadi ID acak unik per-perangkat agar tidak tertukar dengan pengguna lain
      if (!parsed.id || parsed.id === 'user-pena-hijau') {
        const uniqueId = typeof crypto !== 'undefined' && crypto.randomUUID
          ? `user-${crypto.randomUUID()}`
          : `user-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        parsed.id = uniqueId;
        mutated = true;
      }
      // Hilangkan bawaan 'pena hijau': wajib dikosongkan agar pengguna mengisi sendiri nama kertasnya
      if (parsed.paperName === 'pena hijau') {
        parsed.paperName = '';
        parsed.isLoggedIn = false;
        mutated = true;
      }
      if (mutated) {
        localStorage.setItem('nama_kertas_user_v2', JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      // fallback
    }
  }

  const uniqueId = typeof crypto !== 'undefined' && crypto.randomUUID
    ? `user-${crypto.randomUUID()}`
    : `user-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id: uniqueId,
    paperName: '',
    email: '',
    isAdultVerified: false,
    paperNameLastChanged: '-',
    isLoggedIn: false,
  };
}

function getInitialDeepLinkId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('surat');
  } catch {
    return null;
  }
}

export function App() {
  const initialDeepLinkId = getInitialDeepLinkId();
  const [showIntro, setShowIntro] = useState(() => {
    if (initialDeepLinkId) return false;
    return sessionStorage.getItem(INTRO_SEEN_KEY) !== 'true';
  });
  const [currentView, setCurrentView] = useState<'FEED' | 'READER' | 'WRITE' | 'QUARANTINE' | 'PROFILE'>('FEED');
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [selectedRasaFilter, setSelectedRasaFilter] = useState<Rasa | 'ALL'>('ALL');
  const [onlySavedFilter, setOnlySavedFilter] = useState(false);
  const [onlyDraftsFilter, setOnlyDraftsFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);
  const [draftToEdit, setDraftToEdit] = useState<Story | null>(null);
  const [localDrafts, setLocalDrafts] = useState<Story[]>(() => getLocalDrafts());
  const [isNightMode, setIsNightMode] = useState<boolean>(() => {
    return localStorage.getItem(NIGHT_MODE_KEY) === 'true';
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    const fromKey = getSavedStoryIds();
    if (fromKey.length > 0) return fromKey;
    try {
      const saved = localStorage.getItem('nama_kertas_stories_v2');
      if (saved) {
        const parsed: Story[] = JSON.parse(saved);
        const migrated = parsed.filter((s) => s.isSaved).map((s) => s.id);
        if (migrated.length > 0) {
          setSavedStoryIds(migrated);
          return migrated;
        }
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [myStoryIds, setMyStoryIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_MY_STORIES_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      // Daftarkan cerita asli milik pengguna di browser ini (Kisi, Bising, dll.)
      const knownIds = ['5vxg7IN7GXtp9erzaW0a', '2GADvhf4LHdMSaGiXwRU', 'MH6tKhZN75ddsCMRhyhP', 'U2IPLSN1a39GI7UUWfJt', 'gPG8j1t1MyRfVmQueAt5'];
      const merged = Array.from(new Set([...list, ...knownIds]));
      localStorage.setItem(LOCAL_MY_STORIES_KEY, JSON.stringify(merged));
      return merged;
    } catch {
      return [];
    }
  });

  // Modals state
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Stories, Replies & Reports state
  const [stories, setStories] = useState<Story[]>(() => {
    const saved = localStorage.getItem('nama_kertas_stories_v2');
    const parsed: Story[] = saved ? JSON.parse(saved) : INITIAL_STORIES;
    return sanitizeStories(parsed, getSavedStoryIds());
  });

  const [replies, setReplies] = useState<Reply[]>(() => {
    const saved = localStorage.getItem('nama_kertas_replies_v2');
    return saved ? JSON.parse(saved) : INITIAL_REPLIES;
  });

  const [reportedReplies, setReportedReplies] = useState<ReplyReport[]>([]);

  // User state (Setiap perangkat dijamin memiliki ID unik anonim)
  const [currentUser, setCurrentUser] = useState<UserType>(() => getInitialUser());

  // Apply Night Mode class ke <html>
  useEffect(() => {
    document.documentElement.classList.toggle('night-mode', isNightMode);
    localStorage.setItem(NIGHT_MODE_KEY, String(isNightMode));
  }, [isNightMode]);

  // Shortcut keyboard rahasia untuk buka Kunci Kurator (Ctrl + Shift + A)
  useEffect(() => {
    const handleAdminShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsAdminModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, []);

  // Modal 18+ baru dibuka setelah welcome splash ("masa welcome yang keren tadi") selesai
  const [isAgeGateOpen, setIsAgeGateOpen] = useState(false);

  useEffect(() => {
    if (!showIntro && !currentUser.isAdultVerified) {
      setIsAgeGateOpen(true);
    }
  }, [showIntro, currentUser.isAdultVerified]);

  // Deep link opener & Browser Back/Forward support
  useEffect(() => {
    if (initialDeepLinkId && stories.length > 0 && !selectedStory && currentView === 'FEED') {
      const target = stories.find((s) => s.id === initialDeepLinkId);
      if (target) {
        setSelectedStory(target);
        setCurrentView('READER');
      }
    }
  }, [initialDeepLinkId, stories, selectedStory, currentView]);

  useEffect(() => {
    const handlePopState = () => {
      const id = getInitialDeepLinkId();
      if (id) {
        const target = stories.find((s) => s.id === id);
        if (target) {
          setSelectedStory(target);
          setCurrentView('READER');
          return;
        }
      }
      setSelectedStory(null);
      setCurrentView('FEED');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [stories]);

  // Load from Firestore on mount (with auto-sanitization & persistent saved flags)
  useEffect(() => {
    getStories().then((fetched) => {
      if (fetched && fetched.length > 0) {
        const sanitized = sanitizeStories(fetched, getSavedStoryIds());
        setStories(sanitized);
        const linkId = getInitialDeepLinkId();
        if (linkId) {
          const freshMatch = sanitized.find((s) => s.id === linkId);
          if (freshMatch) {
            setSelectedStory(freshMatch);
            setCurrentView('READER');
          }
        }
      }
    });
  }, []);

  // Fetch replies from Firestore whenever a story is opened in StoryReader
  useEffect(() => {
    if (currentView === 'READER' && selectedStory?.id) {
      const targetId = selectedStory.id;
      getReplies(targetId).then((fetchedReplies) => {
        if (fetchedReplies.length > 0) {
          setReplies((prev) => {
            const otherReplies = prev.filter((r) => r.storyId !== targetId);
            const seen = new Set(fetchedReplies.map((r) => r.id));
            const uniqueLocal = prev.filter((r) => r.storyId === targetId && !seen.has(r.id));
            return [...fetchedReplies, ...uniqueLocal, ...otherReplies];
          });
        }
      });
    }
  }, [currentView, selectedStory?.id]);

  // Load reported replies when Admin opens Kurator / Quarantine
  useEffect(() => {
    if (currentUser.isAdmin) {
      getReportedReplies().then(setReportedReplies);
    }
  }, [currentUser.isAdmin, currentView]);

  // Reset pagination batch when filter/search changes
  useEffect(() => {
    setVisibleCount(PAGE_BATCH_SIZE);
  }, [selectedRasaFilter, onlySavedFilter, onlyDraftsFilter, searchQuery]);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('nama_kertas_stories_v2', JSON.stringify(stories));
  }, [stories]);

  useEffect(() => {
    localStorage.setItem('nama_kertas_replies_v2', JSON.stringify(replies));
  }, [replies]);

  useEffect(() => {
    localStorage.setItem('nama_kertas_user_v2', JSON.stringify(currentUser));
  }, [currentUser]);

  // Section ref to scroll smoothly from hero or cards
  const storiesSectionRef = useRef<HTMLDivElement>(null);

  const scrollToStories = () => {
    storiesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const openStory = (story: Story) => {
    setSelectedStory(story);
    setCurrentView('READER');
    const url = `${window.location.pathname}?surat=${encodeURIComponent(story.id)}`;
    if (window.location.search !== `?surat=${encodeURIComponent(story.id)}`) {
      window.history.pushState(null, '', url);
    }
  };

  const closeToFeed = () => {
    setSelectedStory(null);
    setCurrentView('FEED');
    if (window.location.search) {
      window.history.pushState(null, '', window.location.pathname);
    }
  };

  // Bookmark story (awet di localStorage)
  const handleToggleSave = (storyId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSavedIds((prevIds) => {
      const exists = prevIds.includes(storyId);
      const nextIds = exists ? prevIds.filter((id) => id !== storyId) : [...prevIds, storyId];
      setSavedStoryIds(nextIds);
      return nextIds;
    });
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, isSaved: !s.isSaved } : s))
    );
    if (selectedStory && selectedStory.id === storyId) {
      setSelectedStory((prev) => (prev ? { ...prev, isSaved: !prev.isSaved } : null));
    }
  };

  // Delete from quarantine or feed
  const handleDeleteStory = (storyId: string) => {
    deleteStoryFromDb(storyId);
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    setLocalDrafts((prev) => prev.filter((d) => d.id !== storyId));
    if (selectedStory?.id === storyId) {
      closeToFeed();
    }
  };

  // Add Reply
  const handleAddReply = (
    storyId: string,
    parentReplyId: string | null,
    tier: 1 | 2 | 3,
    content: string,
    paperNameOverride?: string
  ) => {
    const effectivePaperName = (paperNameOverride || currentUser.paperName).trim();
    if (!effectivePaperName) return;

    const newReply: Reply = {
      id: `reply-${Date.now()}`,
      storyId,
      authorPaperName: effectivePaperName,
      authorId: currentUser.id,
      parentReplyId,
      tier,
      content,
      createdAt: new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
    };

    addReplyToDb(newReply).then((saved) => {
      setReplies((prev) => [saved, ...prev.filter((r) => r.id !== newReply.id)]);
    });
  };

  // Report Reply -> Masuk antrean Kurator
  const handleReportReply = (reply: Reply, reason: string) => {
    const storyTitle = stories.find((s) => s.id === reply.storyId)?.title || 'Tanpa Judul';
    reportReplyToDb({
      replyId: reply.id,
      storyId: reply.storyId,
      storyTitle,
      replyContent: reply.content,
      replyAuthorPaperName: reply.authorPaperName,
      reporterPaperName: currentUser.paperName,
      reason,
      createdAt: new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
    }).then((created) => {
      setReportedReplies((prev) => [created, ...prev]);
    });
  };

  const handleDeleteReportedReply = (report: ReplyReport) => {
    deleteReplyFromDb(report.replyId);
    dismissReportFromDb(report.id);
    setReplies((prev) => prev.filter((r) => r.id !== report.replyId));
    setReportedReplies((prev) => prev.filter((r) => r.id !== report.id));
  };

  const handleDismissReport = (reportId: string) => {
    dismissReportFromDb(reportId);
    setReportedReplies((prev) => prev.filter((r) => r.id !== reportId));
  };

  // Publish / Update Story
  const handlePublishStory = (data: {
    id?: string;
    paperName: string;
    title: string;
    content: string;
    rasa: Rasa;
    visibility: StoryVisibility;
    allowReplies: boolean;
    quarantineDetails?: QuarantineDetails;
  }) => {
    const wordCount = data.content.trim().split(/\s+/).length;
    const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 180));

    const musicMap: Record<Rasa, string> = {
      KALUT: 'Sepi Pelan',
      GUNJING: 'Hujan Pelan',
      HARDIK: 'Angin Sunyi',
      RINDU: 'Biru Malam',
      TENANG: 'Kertas Pagi',
    };

    const existingPublished = data.id && !data.id.startsWith('draft-')
      ? stories.find((s) => s.id === data.id)
      : undefined;

    const targetId = data.id || (data.visibility === 'DRAFT' ? `draft-${Date.now()}` : `story-${Date.now()}`);
    const nowShort = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date());

    const effectivePaperName = existingPublished
      ? existingPublished.authorPaperName
      : data.paperName.trim() || currentUser.paperName.trim();

    if (!effectivePaperName) {
      alert('Nama kertas wajib diisi sebelum menulis atau menyimpan.');
      return;
    }

    if (data.visibility !== 'DRAFT' && !data.title.trim()) {
      alert('Judul cerita wajib diisi sebelum diterbitkan.');
      return;
    }

    if (!existingPublished && effectivePaperName !== currentUser.paperName) {
      setCurrentUser((prev) => ({
        ...prev,
        paperName: effectivePaperName,
        isLoggedIn: true,
        paperNameLastChanged: 'Baru saja dipasang',
      }));
    }

    const newStory: Story = {
      id: targetId,
      authorPaperName: effectivePaperName,
      authorId: existingPublished ? existingPublished.authorId : currentUser.id,
      title: data.title.trim() || 'Draf Tanpa Judul',
      content: data.content,
      rasa: data.rasa,
      musicTheme: musicMap[data.rasa],
      visibility: data.visibility,
      allowReplies: data.allowReplies,
      readingTimeMinutes,
      createdAt: existingPublished ? existingPublished.createdAt : nowShort,
      updatedAt: existingPublished ? nowShort : undefined,
      isSaved: savedIds.includes(targetId),
      quarantineDetails: data.quarantineDetails,
    };

    saveStoryToDb(newStory).then((saved) => {
      setLocalDrafts(getLocalDrafts());
      if (data.visibility !== 'DRAFT') {
        const merged = { ...saved, isSaved: savedIds.includes(saved.id) };
        setStories((prev) => [merged, ...prev.filter((s) => s.id !== targetId && s.id !== saved.id)]);
        setSelectedStory((curr) => (curr?.id === targetId ? merged : curr));
        setMyStoryIds((prev) => {
          const updated = Array.from(new Set([...prev, targetId, saved.id]));
          localStorage.setItem(LOCAL_MY_STORIES_KEY, JSON.stringify(updated));
          return updated;
        });
      }
    });

    if (data.visibility === 'QUARANTINED') {
      setCurrentView('QUARANTINE');
    } else if (data.visibility === 'DRAFT') {
      setCurrentView('FEED');
      setOnlyDraftsFilter(true);
      setDraftToEdit(null);
      alert('Draf berhasil disimpan di perangkat ini. Hanya kamu di perangkat ini yang dapat melihat dan melanjutkannya.');
    } else {
      setDraftToEdit(null);
      openStory(newStory);
    }
  };

  // Quarantined stories count
  const quarantinedStories = stories.filter((s) => s.visibility === 'QUARANTINED');

  // Filtered stories (EXCLUDE QUARANTINED and DRAFT from public feed, Defense-in-Depth against toxic content)
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredStories = (onlyDraftsFilter
    ? localDrafts
    : stories.filter((story) => {
        if (story.visibility === 'QUARANTINED' || story.visibility === 'DRAFT') return false;
        const safety = inspectContent(story.title || '', story.content || '');
        if (safety.isQuarantined) return false;
        if (onlySavedFilter && !savedIds.includes(story.id)) return false;
        if (selectedRasaFilter !== 'ALL' && story.rasa !== selectedRasaFilter) return false;
        return true;
      })
  ).filter((story) => {
    if (!normalizedQuery) return true;
    return (
      (story.title || '').toLowerCase().includes(normalizedQuery) ||
      (story.content || '').toLowerCase().includes(normalizedQuery) ||
      (story.authorPaperName || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const visibleStories = filteredStories.slice(0, visibleCount);
  const hasMoreStories = filteredStories.length > visibleCount;
  const savedCount = stories.filter((s) => savedIds.includes(s.id) && s.visibility !== 'QUARANTINED').length;

  // Indeks dan navigasi cerita sebelumnya / selanjutnya di atas meja
  const currentStoryIndex = selectedStory
    ? filteredStories.findIndex((s) => s.id === selectedStory.id)
    : -1;
  const prevStory = currentStoryIndex > 0 ? filteredStories[currentStoryIndex - 1] : null;
  const nextStory =
    currentStoryIndex >= 0 && currentStoryIndex < filteredStories.length - 1
      ? filteredStories[currentStoryIndex + 1]
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--nk-bg)] text-[var(--nk-ink)] font-sans antialiased selection:bg-[#E2D8C3] selection:text-[#172132] transition-colors duration-300">
      {/* 0. INTRO SPLASH (Sekali per sesi browser, dapat diputar ulang lewat ikon bintang) */}
      {showIntro && (
        <PaperIntroSplash
          onComplete={() => {
            sessionStorage.setItem(INTRO_SEEN_KEY, 'true');
            setShowIntro(false);
          }}
        />
      )}

      {/* Header */}
      <Header
        currentUser={currentUser}
        onOpenRename={() => setIsRenameOpen(true)}
        onOpenWrite={() => {
          setDraftToEdit(null);
          setSelectedStory(null);
          if (window.location.search) {
            window.history.pushState(null, '', window.location.pathname);
          }
          setCurrentView('WRITE');
        }}
        onGoHome={() => {
          setOnlyDraftsFilter(false);
          setOnlySavedFilter(false);
          setSearchQuery('');
          closeToFeed();
        }}
        onReplayIntro={() => setShowIntro(true)}
        onOpenQuarantine={() => {
          setSelectedStory(null);
          if (window.location.search) {
            window.history.pushState(null, '', window.location.pathname);
          }
          setCurrentView('QUARANTINE');
        }}
        quarantineCount={quarantinedStories.length + reportedReplies.length}
        draftCount={localDrafts.length}
        onOpenDrafts={() => {
          setOnlyDraftsFilter(true);
          setOnlySavedFilter(false);
          setSelectedRasaFilter('ALL');
          closeToFeed();
          setTimeout(scrollToStories, 60);
        }}
        currentAmbientRasa={
          selectedStory ? selectedStory.rasa : selectedRasaFilter !== 'ALL' ? selectedRasaFilter : 'GUNJING'
        }
        onToggleAdmin={() => {
          if (currentUser.isAdmin) {
            if (window.confirm('Keluar dari Mode Admin / Kurator Meja?')) {
              setCurrentUser((prev) => ({ ...prev, isAdmin: false }));
            }
          } else {
            setIsAdminModalOpen(true);
          }
        }}
        isNightMode={isNightMode}
        onToggleNightMode={() => setIsNightMode((prev) => !prev)}
        onOpenProfile={() => {
          setSelectedStory(null);
          if (window.location.search) {
            window.history.pushState(null, '', window.location.pathname);
          }
          setCurrentView('PROFILE');
        }}
      />

      {/* Main Body */}
      <main className="flex-1">
        {currentView === 'READER' && selectedStory ? (
          /* VIEW: SATU CERITA, SATU LAYAR (dengan auto-check keamanan konten) */
          inspectContent(selectedStory.title || '', selectedStory.content || '').isQuarantined && !currentUser.isAdmin ? (
            <div className="py-20 text-center max-w-md mx-auto space-y-4">
              <p className="font-serif italic text-sm text-red-500">
                Surat ini telah dipindahkan ke ruang karantina karena melanggar etika kertas (terdeteksi ujaran terlarang/SARA).
              </p>
              <button
                onClick={closeToFeed}
                className="px-5 py-2 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          ) : (
            <StoryReader
              story={{ ...selectedStory, isSaved: savedIds.includes(selectedStory.id) }}
              replies={replies.filter((r) => r.storyId === selectedStory.id)}
              currentUser={currentUser}
              myPublishedStoryIds={myStoryIds}
              onBack={closeToFeed}
              onToggleSave={handleToggleSave}
              onAddReply={handleAddReply}
              onReportReply={handleReportReply}
              onSetPaperName={(newName) =>
                setCurrentUser((prev) => ({
                  ...prev,
                  paperName: newName,
                  isLoggedIn: true,
                  paperNameLastChanged: 'Baru saja dipasang',
                }))
              }
              onRequestLogin={() => setIsRenameOpen(true)}
              onDeleteStory={handleDeleteStory}
              onEditStory={(storyToEdit) => {
                setDraftToEdit(storyToEdit);
                setCurrentView('WRITE');
              }}
              isNightMode={isNightMode}
              prevStory={prevStory}
              nextStory={nextStory}
              currentIndex={currentStoryIndex}
              totalStories={filteredStories.length}
              onNavigateStory={(nextS) => openStory(nextS)}
            />
          )
        ) : currentView === 'WRITE' ? (
          /* VIEW: TULIS AJA (Lazy Loaded) */
          <Suspense fallback={<div className="py-24 text-center text-xs font-serif italic text-[var(--nk-muted)]">Menyiapkan selembar kertas kosong...</div>}>
            <WriteEditor
              currentUser={currentUser}
              onPublishStory={handlePublishStory}
              onBack={() => {
                setDraftToEdit(null);
                closeToFeed();
              }}
              onOpenSupport={() => setIsSupportOpen(true)}
              onViewQuarantine={() => setCurrentView('QUARANTINE')}
              draftToEdit={draftToEdit}
              availableDrafts={localDrafts}
              onSelectDraft={(d) => setDraftToEdit(d)}
            />
          </Suspense>
        ) : currentView === 'PROFILE' ? (
          /* VIEW: LEMARI KERTAS PENULIS (Lazy Loaded) */
          <Suspense fallback={<div className="py-24 text-center text-xs font-serif italic text-[var(--nk-muted)]">Membuka lemari kertas...</div>}>
            <MyPaperProfile
              currentUser={currentUser}
              myPublishedStoryIds={myStoryIds}
              localDrafts={localDrafts}
              onUpdatePaperName={(newName) =>
                setCurrentUser((prev) => ({
                  ...prev,
                  paperName: newName,
                  isLoggedIn: true,
                  paperNameLastChanged: 'Baru saja diubah',
                }))
              }
              stories={stories}
              onSelectStory={(s) => openStory(s)}
              onEditDraft={(d) => {
                setDraftToEdit(d);
                setCurrentView('WRITE');
              }}
              onToggleSave={handleToggleSave}
              onDeleteStory={(id, e) => {
                e.stopPropagation();
                handleDeleteStory(id);
              }}
              onBack={closeToFeed}
            />
          </Suspense>
        ) : currentView === 'QUARANTINE' ? (
          /* VIEW: RUANG KARANTINA BERLAPIS (KHUSUS ADMIN, Lazy Loaded) */
          currentUser.isAdmin ? (
            <Suspense fallback={<div className="py-24 text-center text-xs font-serif italic text-[var(--nk-muted)]">Memuat ruang karantina...</div>}>
              <QuarantineView
                quarantinedStories={quarantinedStories}
                reportedReplies={reportedReplies}
                onBack={closeToFeed}
                onDeleteStory={handleDeleteStory}
                onDeleteReportedReply={handleDeleteReportedReply}
                onDismissReport={handleDismissReport}
              />
            </Suspense>
          ) : (
            <div className="py-20 text-center max-w-md mx-auto space-y-4">
              <p className="font-serif italic text-sm text-[var(--nk-muted)]">
                Ruang Karantina hanya dapat diakses oleh Kurator / Admin resmi.
              </p>
              <button
                onClick={closeToFeed}
                className="px-5 py-2 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          )
        ) : (
          /* VIEW: FEED */
          <>
            {/* 1. Hero Section */}
            <HeroSection
              onStartWriting={() => {
                setDraftToEdit(null);
                setCurrentView('WRITE');
              }}
              onScrollToStories={scrollToStories}
            />

            {/* 2. Filter Rasa & Stories List */}
            <section ref={storiesSectionRef} className="py-12 max-w-6xl mx-auto px-5 sm:px-8 space-y-8">
              <FilterRasaBar
                selectedRasa={selectedRasaFilter}
                onSelectFilter={(rasa) => {
                  setSelectedRasaFilter(rasa);
                  setOnlySavedFilter(false);
                  setOnlyDraftsFilter(false);
                  if (rasa !== 'ALL') audioEngine.play(rasa);
                }}
                onOpenSaved={() => {
                  setOnlySavedFilter(!onlySavedFilter);
                  setOnlyDraftsFilter(false);
                }}
                savedCount={savedCount}
                onlySavedFilter={onlySavedFilter}
                draftCount={localDrafts.length}
                onlyDraftsFilter={onlyDraftsFilter}
                onOpenDrafts={() => {
                  setOnlyDraftsFilter(!onlyDraftsFilter);
                  setOnlySavedFilter(false);
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />

              {onlySavedFilter && (
                <div className="text-xs text-[var(--nk-muted)] italic">
                  Menampilkan cerita yang kamu simpan ({filteredStories.length})
                </div>
              )}

              {/* Story Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                {visibleStories.length === 0 ? (
                  <div className="col-span-full py-16 text-center italic text-xs text-[var(--nk-faint)] border border-dashed border-[var(--nk-border-strong)] rounded-2xl p-8 bg-[var(--nk-surface)]">
                    {onlyDraftsFilter
                      ? 'Kamu belum memiliki draf tersimpan.'
                      : normalizedQuery
                        ? `Tidak ada surat yang cocok dengan kata "${searchQuery}".`
                        : 'Belum ada cerita dengan rasa ini. Kamu bisa menjadi yang pertama menaruh cerita.'}
                  </div>
                ) : (
                  visibleStories.map((story) => (
                    <StoryCard
                      key={story.id}
                      story={{ ...story, isSaved: savedIds.includes(story.id) }}
                      currentUser={currentUser}
                      onSelect={(s) => openStory(s)}
                      onToggleSave={handleToggleSave}
                      onDeleteStory={handleDeleteStory}
                      onEditDraft={(draft) => {
                        setDraftToEdit(draft);
                        setCurrentView('WRITE');
                      }}
                    />
                  ))
                )}
              </div>

              {/* Pagination & Total Count ("Lihat lembaran lebih lama") */}
              {filteredStories.length > 0 && (
                <div className="pt-4 flex flex-col items-center gap-3">
                  <span className="text-[11px] text-[var(--nk-faint)] font-serif italic">
                    Menampilkan {visibleStories.length} dari {filteredStories.length} surat di meja
                  </span>
                  {hasMoreStories && (
                    <button
                      onClick={() => setVisibleCount((prev) => prev + PAGE_BATCH_SIZE)}
                      className="px-6 py-2.5 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-card)] text-xs font-medium text-[var(--nk-text)] hover:bg-[var(--nk-hover)] transition-colors cursor-pointer shadow-2xs"
                    >
                      Buka lembaran lebih lama ({filteredStories.length - visibleCount} surat tersisa)
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* 4. Bottom Philosophy Cards & Footer */}
            <BottomPhilosophyCards />
          </>
        )}
      </main>

      {/* Rename Modal */}
      <RenameModal
        isOpen={isRenameOpen}
        onClose={() => setIsRenameOpen(false)}
        currentName={currentUser.paperName}
        onSaveName={(newName) =>
          setCurrentUser((prev) => ({
            ...prev,
            paperName: newName,
            isLoggedIn: true,
            paperNameLastChanged: 'Baru saja diubah',
          }))
        }
      />

      {/* Age Gate Modal (18+) */}
      <AgeGateModal
        isOpen={isAgeGateOpen}
        onConfirm={() => {
          setCurrentUser((prev) => ({ ...prev, isAdultVerified: true }));
          setIsAgeGateOpen(false);
        }}
        onReject={() => {
          alert('Terima kasih. Nama Kertas mematuhi aturan usia 18+ (PP 17/2025). Kamu dialihkan.');
          window.location.href = 'https://www.google.com';
        }}
        isNightMode={isNightMode}
      />

      {/* Support / Crisis Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        isNightMode={isNightMode}
      />

      {/* Admin Login Modal (Dilindungi Kata Sandi) */}
      <AdminLoginModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onSuccess={() => {
          setCurrentUser((prev) => ({ ...prev, isAdmin: true }));
        }}
      />
    </div>
  );
}

export default App;
