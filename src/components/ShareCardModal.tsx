import React, { useState, useEffect, useRef } from 'react';
import { X, Download, Share2, Check } from 'lucide-react';
import { type Story, RASA_DETAILS } from '../types';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  story: Story;
  initialNightMode?: boolean;
}

type CardRatio = 'STORY' | 'FEED';
type CardTheme = 'CREAM' | 'NIGHT';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
    lines.push('');
  }

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  isOpen,
  onClose,
  story,
  initialNightMode = false,
}) => {
  const paragraphs = story.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const [selectedParagraphIdx, setSelectedParagraphIdx] = useState(0);
  const [customExcerpt, setCustomExcerpt] = useState(() => {
    const first = paragraphs[0] || story.content;
    return first.length > 360 ? `${first.slice(0, 357).trim()}...` : first;
  });
  const [ratio, setRatio] = useState<CardRatio>('STORY');
  const [theme, setTheme] = useState<CardTheme>(initialNightMode ? 'NIGHT' : 'CREAM');
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen) {
      const p = paragraphs[selectedParagraphIdx] || story.content;
      setCustomExcerpt(p.length > 360 ? `${p.slice(0, 357).trim()}...` : p);
      setActionStatus(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, story.id]);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = ratio === 'STORY' ? 1920 : 1350;
    canvas.width = width;
    canvas.height = height;

    const isNight = theme === 'NIGHT';
    const bg = isNight ? '#131E33' : '#F9F6EE';
    const cardBg = isNight ? '#1B2942' : '#FFFFFF';
    const borderCol = isNight ? '#2B3D5E' : '#E8E2D2';
    const inkCol = isNight ? '#F5EFE4' : '#172132';
    const bodyCol = isNight ? '#EDE6D8' : '#2B2724';
    const mutedCol = isNight ? '#9AA8BF' : '#7A746A';
    const scriptCol = isNight ? '#92B8DE' : '#2C4A63';

    // Background canvas
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle paper card container
    const padX = 76;
    const padY = ratio === 'STORY' ? 170 : 95;
    const cardW = width - padX * 2;
    const cardH = height - padY * 2;
    const radius = 44;

    ctx.fillStyle = cardBg;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(padX, padY, cardW, cardH, radius);
    ctx.fill();
    ctx.stroke();

    const innerLeft = padX + 76;
    const innerWidth = cardW - 152;
    let cursorY = padY + (ratio === 'STORY' ? 110 : 88);

    // Rasa Pill
    const rasaMeta = RASA_DETAILS[story.rasa];
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    const labelText = rasaMeta.label;
    const pillWidth = ctx.measureText(labelText).width + 78;
    const pillHeight = 52;

    ctx.fillStyle = rasaMeta.tagBg;
    ctx.beginPath();
    ctx.roundRect(innerLeft, cursorY, pillWidth, pillHeight, 26);
    ctx.fill();

    ctx.fillStyle = rasaMeta.dotColor;
    ctx.beginPath();
    ctx.arc(innerLeft + 30, cursorY + pillHeight / 2, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#332F2A';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, innerLeft + 52, cursorY + pillHeight / 2 + 1);

    cursorY += pillHeight + (ratio === 'STORY' ? 70 : 48);

    // Quote mark ornament
    ctx.fillStyle = '#C49A50';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textBaseline = 'top';
    ctx.fillText('””', innerLeft, cursorY - 12);
    cursorY += 68;

    // Title
    ctx.fillStyle = inkCol;
    ctx.font = 'bold 54px "Playfair Display", Georgia, serif';
    const titleLines = wrapLines(ctx, story.title || 'Tanpa Judul', innerWidth).slice(0, 3);
    for (const line of titleLines) {
      ctx.fillText(line, innerLeft, cursorY);
      cursorY += 68;
    }

    cursorY += 28;

    // Excerpt body
    ctx.fillStyle = bodyCol;
    ctx.font = 'italic 38px Lora, Georgia, serif';
    const maxBodyLines = ratio === 'STORY' ? 15 : 9;
    const excerptLines = wrapLines(ctx, customExcerpt.trim(), innerWidth).slice(0, maxBodyLines);
    for (const line of excerptLines) {
      if (line === '') {
        cursorY += 26;
      } else {
        ctx.fillText(line, innerLeft, cursorY);
        cursorY += 58;
      }
    }

    // Bottom author & branding block
    const footerTop = padY + cardH - 190;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerLeft, footerTop);
    ctx.lineTo(innerLeft + innerWidth, footerTop);
    ctx.stroke();

    ctx.fillStyle = mutedCol;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NAMA KERTAS', innerLeft, footerTop + 34);

    ctx.fillStyle = inkCol;
    ctx.font = 'italic bold 34px Lora, Georgia, serif';
    ctx.fillText(story.authorPaperName || 'Anonim', innerLeft, footerTop + 72);

    ctx.textAlign = 'right';
    ctx.fillStyle = scriptCol;
    ctx.font = '46px "Alex Brush", cursive, serif';
    ctx.fillText('Nama Kertas', innerLeft + innerWidth, footerTop + 32);

    ctx.fillStyle = mutedCol;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('namakertas.vercel.app  •  @nama.kertas', innerLeft + innerWidth, footerTop + 92);
    ctx.textAlign = 'left';
  }, [isOpen, ratio, theme, customExcerpt, story]);

  if (!isOpen) return null;

  const getPngBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      canvasRef.current?.toBlob((blob) => resolve(blob), 'image/png');
    });

  const handleDownload = async () => {
    const blob = await getPngBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = (story.title || 'surat').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
    a.href = url;
    a.download = `namakertas-${safeSlug || 'kartu'}.png`;
    a.click();
    URL.revokeObjectURL(url);
    setActionStatus('Kartu (.png) berhasil diunduh ke folder Download perangkatmu. Siap diunggah ke IG Story / Feed!');
  };

  const handleNativeShare = async () => {
    const blob = await getPngBlob();
    if (!blob) return;
    const file = new File([blob], 'kartu-nama-kertas.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: story.title,
          text: `"${story.title}" — ${story.authorPaperName} di Nama Kertas (${window.location.origin}/?surat=${encodeURIComponent(story.id)})`,
        });
        setActionStatus('Menu berbagi perangkat dibuka.');
        return;
      } catch {
        // User canceled or browser blocked, fallback to download
      }
    }
    await handleDownload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="max-w-3xl w-full p-6 sm:p-8 rounded-3xl border border-[var(--nk-border)] bg-[var(--nk-card)] text-[var(--nk-ink)] shadow-2xl space-y-5 my-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--nk-divider)]">
          <div>
            <h3 className="font-editorial text-xl font-bold">Kartu Kertas untuk Instagram</h3>
            <p className="text-xs text-[var(--nk-muted)] mt-0.5">
              Unduh gambar estetik untuk IG Story atau Feed, tetap anonim tanpa identitas asli.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-[var(--nk-hover)] rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 text-[var(--nk-muted)]" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Preview Canvas */}
          <div className="md:col-span-5 flex justify-center bg-[var(--nk-surface)] p-4 rounded-2xl border border-[var(--nk-border)]">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[240px] h-auto rounded-xl shadow-md border border-[var(--nk-border)]"
            />
          </div>

          {/* Controls */}
          <div className="md:col-span-7 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-[var(--nk-muted)] mb-1.5">
                  Ukuran Kartu
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRatio('STORY')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      ratio === 'STORY'
                        ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] border-transparent'
                        : 'border-[var(--nk-border-strong)] bg-[var(--nk-surface)] text-[var(--nk-text)]'
                    }`}
                  >
                    Story 9:16
                  </button>
                  <button
                    type="button"
                    onClick={() => setRatio('FEED')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      ratio === 'FEED'
                        ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] border-transparent'
                        : 'border-[var(--nk-border-strong)] bg-[var(--nk-surface)] text-[var(--nk-text)]'
                    }`}
                  >
                    Feed 4:5
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-[var(--nk-muted)] mb-1.5">
                  Nuansa Kertas
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTheme('CREAM')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      theme === 'CREAM'
                        ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] border-transparent'
                        : 'border-[var(--nk-border-strong)] bg-[var(--nk-surface)] text-[var(--nk-text)]'
                    }`}
                  >
                    Kertas Krem
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('NIGHT')}
                    className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                      theme === 'NIGHT'
                        ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] border-transparent'
                        : 'border-[var(--nk-border-strong)] bg-[var(--nk-surface)] text-[var(--nk-text)]'
                    }`}
                  >
                    Biru Malam
                  </button>
                </div>
              </div>
            </div>

            {paragraphs.length > 1 && (
              <div>
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-[var(--nk-muted)] mb-1.5">
                  Pilih Bagian Paragraf
                </span>
                <div className="flex gap-1.5 flex-wrap">
                  {paragraphs.slice(0, 6).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedParagraphIdx(idx);
                        const p = paragraphs[idx];
                        setCustomExcerpt(p.length > 360 ? `${p.slice(0, 357).trim()}...` : p);
                      }}
                      className={`px-2.5 py-1 rounded-full border text-[11px] cursor-pointer ${
                        selectedParagraphIdx === idx
                          ? 'bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] border-transparent'
                          : 'border-[var(--nk-border-strong)] text-[var(--nk-secondary)] hover:bg-[var(--nk-hover)]'
                      }`}
                    >
                      Paragraf {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] uppercase tracking-wider font-semibold text-[var(--nk-muted)] mb-1.5">
                Kutipan yang Ditampilkan (Bisa dirapikan)
              </label>
              <textarea
                rows={4}
                maxLength={380}
                value={customExcerpt}
                onChange={(e) => setCustomExcerpt(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--nk-border-strong)] bg-[var(--nk-surface)] text-[var(--nk-body)] font-serif text-xs leading-relaxed outline-none focus:border-[var(--nk-ink)]"
              />
              <span className="text-[10px] text-[var(--nk-faint)]">
                Tip: Di IG Story, sertakan stiker tautan ke <strong>namakertas.vercel.app</strong> atau tag <strong>@nama.kertas</strong>.
              </span>
            </div>

            {actionStatus && (
              <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-900 text-[11px] flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{actionStatus}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-2 flex-wrap">
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[var(--nk-btn-bg)] text-[var(--nk-btn-text)] text-xs font-medium hover:bg-[var(--nk-btn-hover)] cursor-pointer shadow-xs"
              >
                {actionStatus ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Download className="w-3.5 h-3.5" />}
                <span>Unduh Kartu (.png)</span>
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--nk-border-strong)] bg-[var(--nk-surface-soft)] text-[var(--nk-ink)] text-xs font-medium hover:bg-[var(--nk-hover)] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Bagikan ke IG / HP</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
