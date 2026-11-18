import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ViewMode } from './landChunk';
import { SavedChunkMenu } from './SavedChunkMenu';
import type { SavedChunk } from './savedChunks';

const OPTIONS: { value: ViewMode; label: string }[] = [
  { value: 'planet', label: 'Planet' },
  { value: 'landChunk', label: 'Chunk' },
  { value: 'split', label: 'Split' },
  { value: 'tree', label: 'Tree' },
];

interface SavedChunkControls {
  list: SavedChunk[];
  activeId: string | null;
  load: (id: string) => void;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
}

interface ViewModeControlProps {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
  leading?: ReactNode; // a mode button at the strip's start, such as Select Area
  beside?: ReactNode; // a control left of the strip (the chunk's debug view)
  savedChunks: SavedChunkControls;
}

// Small floating control over the viewport itself, not buried in the left
// panel (Dana, 2026-09-23 — "add a small button to change view to a land
// chunk or split screen"), replacing the earlier plain on/off toggle.
// Switching to "Land Chunk" replaces the planet pane entirely rather than opening a dark overlay on top of it.
// The Chunk segment's chevron opens the saved chunks; picking one loads it in the chunk view.
export function ViewModeControl({ viewMode, onChange, leading, beside, savedChunks }: ViewModeControlProps) {
  const [menuWanted, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const empty = savedChunks.list.length === 0;
  const menuOpen = menuWanted && !empty; // removing the last chunk closes it
  const activeName = savedChunks.list.find((chunk) => chunk.id === savedChunks.activeId)?.name ?? null;

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <div className="view-mode-anchor">
      <div ref={rootRef} className="view-mode-stack">
      <div className="view-mode-control">
        {leading}
        {OPTIONS.map((option) => {
          const active = option.value === viewMode;
          const button = (
            <button key={option.value} type="button" className={'view-mode-btn' + (active ? ' view-mode-btn--active' : '')} onClick={() => onChange(option.value)}>
              {option.value === 'landChunk' && activeName ? <span className="view-mode-chunk-name">{activeName}</span> : option.label}
            </button>
          );
          if (option.value !== 'landChunk') return button;
          return (
            <span key={option.value} className="view-mode-segment">
              {button}
              <span className="ui-tooltip-anchor view-mode-chevron-anchor">
                <button
                  type="button"
                  className={'view-mode-btn view-mode-btn--chevron' + (active ? ' view-mode-btn--active' : '') + (menuOpen ? ' view-mode-btn--open' : '')}
                  aria-label="Saved chunks"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  disabled={empty}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <span className={'ui-accordion-chevron' + (menuOpen ? ' ui-accordion-chevron--open' : '')}>▾</span>
                </button>
                <span className="ui-tooltip">{empty ? 'No saved chunks yet: draw one with Select Area, then save it' : 'Saved chunks'}</span>
              </span>
            </span>
          );
        })}
      </div>
      {menuOpen && (
        <SavedChunkMenu
          list={savedChunks.list}
          activeId={savedChunks.activeId}
          onLoad={(id) => {
            savedChunks.load(id);
            onChange(viewMode === 'split' ? 'split' : 'landChunk');
          }}
          onRename={savedChunks.rename}
          onRemove={savedChunks.remove}
        />
      )}
      </div>
      {beside}
    </div>
  );
}
