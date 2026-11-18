import { EditableText } from '../ui/UIElements';
import type { SavedChunk } from './savedChunks';

interface SavedChunkMenuProps {
  list: SavedChunk[];
  activeId: string | null;
  onLoad: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

// The Chunk segment's list: one item row per saved chunk (thumbnail, name, remove), the shown one outlined.
export function SavedChunkMenu({ list, activeId, onLoad, onRename, onRemove }: SavedChunkMenuProps) {
  return (
    <div className="saved-chunk-menu" role="menu" aria-label="Saved chunks">
      {list.map((chunk) => (
        <div
          key={chunk.id}
          role="menuitem"
          tabIndex={0}
          className={'noise-layer-row saved-chunk-row' + (chunk.id === activeId ? ' noise-layer-row--selected' : '')}
          onClick={() => onLoad(chunk.id)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.target === event.currentTarget) onLoad(chunk.id);
          }}
        >
          <div className="noise-layer-row-main">
            <button type="button" className="panel-text-btn" aria-label={`Remove ${chunk.name}`} onClick={(event) => {
              event.stopPropagation();
              onRemove(chunk.id);
            }}>
              ×
            </button>
            <span onDoubleClick={(event) => event.stopPropagation()}>
              <EditableText className="noise-layer-row-label" activateOn="doubleClick" value={chunk.name} onCommit={(name) => onRename(chunk.id, name)} />
            </span>
          </div>
          {chunk.thumbnail ? <img className="saved-chunk-thumb" src={chunk.thumbnail} alt="" /> : <span className="saved-chunk-thumb saved-chunk-thumb--empty" aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}
