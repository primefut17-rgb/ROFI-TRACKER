import React from 'react';
import { HelpCircle, Lock, SlidersHorizontal, Unlock } from 'lucide-react';

interface FooterProps {
  navigate: (route: string) => void;
  onOpenFixModal: () => void;
  onOpenAdminModal: () => void;
  onOpenAdminStudio?: () => void;
  siteName?: string;
  isAdmin?: boolean;
}

export const Footer: React.FC<FooterProps> = ({
  navigate,
  onOpenFixModal,
  onOpenAdminModal,
  onOpenAdminStudio,
  siteName,
  isAdmin = false,
}) => {
  return (
    <>
      <footer className="border-t border-white/[0.08] bg-[#0D0D0F] mt-12">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-extrabold text-white">{siteName || 'ROFI26'}</span>
            <span>Season 11 Clubs database · Credits: @kenclampsz</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/support')}
              className="text-zinc-200 hover:text-white font-semibold cursor-pointer"
            >
              Support the site
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="hover:text-white cursor-pointer"
            >
              About
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="hover:text-white cursor-pointer"
            >
              Privacy &amp; cookies
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => navigate('/terms')}
              className="hover:text-white cursor-pointer"
            >
              Terms
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hover:text-white cursor-pointer"
            >
              Contact
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onOpenAdminModal}
              className={`inline-flex items-center gap-1 cursor-pointer ${
                isAdmin ? 'text-emerald-400 font-semibold hover:text-emerald-300' : 'hover:text-white'
              }`}
            >
              {isAdmin ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>{isAdmin ? 'Admin Active' : 'Admin'}</span>
            </button>
            {isAdmin && onOpenAdminStudio && (
              <>
                <span aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={onOpenAdminStudio}
                  className="inline-flex items-center gap-1 text-white font-semibold hover:text-zinc-200 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Admin Studio</span>
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Floating Suggest a Fix Button */}
      <button
        type="button"
        onClick={onOpenFixModal}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 inline-flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-full bg-white hover:bg-zinc-200 text-[11px] sm:text-xs font-bold text-[#09090B] shadow-xl border border-black/15 transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        <span>Suggest a fix</span>
      </button>
    </>
  );
};
