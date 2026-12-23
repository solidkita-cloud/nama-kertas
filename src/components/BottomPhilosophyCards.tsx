import React from 'react';

export const BottomPhilosophyCards: React.FC = () => {
  return (
    <section className="py-12 border-t border-[var(--nk-border-soft)] mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-12">
        {/* 3 Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] space-y-2 shadow-2xs">
            <h4 className="font-serif text-lg font-bold text-[var(--nk-ink)]">
              Tulis senulisnya aja
            </h4>
            <p className="text-xs sm:text-sm text-[var(--nk-secondary)] leading-relaxed">
              Nggak perlu EYD, nggak perlu MD DM. Tulisanmu tidak sedang ujian.
            </p>
          </div>

          <div className="p-7 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] space-y-2 shadow-2xs">
            <h4 className="font-serif text-lg font-bold text-[var(--nk-ink)]">
              Musik untuk pembaca
            </h4>
            <p className="text-xs sm:text-sm text-[var(--nk-secondary)] leading-relaxed">
              Kamu cukup nulis. Biar pembaca yang dengerin tema yang kamu pilih.
            </p>
          </div>

          <div className="p-7 rounded-2xl border border-[var(--nk-border)] bg-[var(--nk-card)] space-y-2 shadow-2xs">
            <h4 className="font-serif text-lg font-bold text-[var(--nk-ink)]">
              Nama kertas, bukan nama asli
            </h4>
            <p className="text-xs sm:text-sm text-[var(--nk-secondary)] leading-relaxed">
              Yang tampil hanya nama samaranmu. Ceritamu yang dikenal, bukan identitasmu.
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-8 border-t border-[var(--nk-border-soft)] flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--nk-muted)] gap-3">
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            <span className="font-serif font-bold text-sm text-[var(--nk-ink)]">
              Nama Kertas
            </span>
            <span className="opacity-40">•</span>
            <a
              href="https://www.instagram.com/nama.kertas?cnvx=YmFlZTdjenQxdzgx"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--nk-border)] bg-[var(--nk-surface-soft)] text-[var(--nk-ink)] hover:bg-[var(--nk-hover)] transition-colors font-medium"
            >
              <span>Instagram @nama.kertas</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="font-serif italic">
            Tulis aja. Biar kertas yang kenal kamu.
          </div>
        </footer>
      </div>
    </section>
  );
};
