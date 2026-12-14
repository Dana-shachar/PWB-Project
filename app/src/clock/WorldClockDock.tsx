import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCompactYears, formatTickValue, rulerTicks, type TimelineUnit } from './timeRuler';
import { useTimelineView } from './timelineView';
import { spanTracks, trackEnd, type ClockTrack } from './worldClock';
import { TrackBar } from './TrackBar';
import { TimelineFooter, TimelineTransport } from './TimelineFooter';

interface WorldClockDockProps {
  tracks: ClockTrack[];
  year: number;
  onYearChange: (year: number) => void;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  expanded: boolean; // the full tracks; minimized shows only the year, Play and the expand button
  onExpandedChange: (expanded: boolean) => void;
}

// Room past the last track's end, so its end can be dragged longer; the lane grows again after each release.
const SPAN_HEADROOM = 1.25;
// Play crosses from the playhead to the Trees bar's end in this many seconds. TUNABLE
const PLAY_SECONDS = 20;

// The World Clock's dock: a ruler, a row per living system under one playhead (Unreal's Sequencer tracks), the
// navigator, and the shared bottom row. The year is committed on release, as erosion's scrub is.
export function WorldClockDock({ tracks, year, onYearChange, playing, onPlayingChange, expanded, onExpandedChange }: WorldClockDockProps) {
  const [unitOverride, setUnitOverride] = useState<TimelineUnit>('auto');
  const [dragYear, setDragYear] = useState<number | null>(null);
  const lanesRef = useRef<HTMLDivElement>(null);
  const view = useTimelineView();
  const lastEnd = Math.max(1, ...spanTracks(tracks).map(trackEnd));
  const spanYears = lastEnd * SPAN_HEADROOM;
  const viewStart = view.startFraction * spanYears;
  const viewYears = view.spanFraction * spanYears;
  const shownYear = Math.min(dragYear ?? year, lastEnd);
  const clampYear = (value: number) => Math.round(Math.min(lastEnd, Math.max(0, value)));
  const { ticks, unit } = useMemo(() => rulerTicks(viewStart, viewYears, unitOverride), [viewStart, viewYears, unitOverride]);

  // Play moves only the Trees track; the biome and erosion hold their year until pause (App.tsx's heldYear).
  const playTrack = tracks.find((track) => track.id === 'trees' && !track.offNote);
  const allOff = tracks.every((track) => track.offNote);
  const playEnd = playTrack ? trackEnd(playTrack) : null;
  const latest = useRef({ year, onYearChange, onPlayingChange, building: false });
  latest.current = { year, onYearChange, onPlayingChange, building: Boolean(playTrack?.progress) };
  useEffect(() => {
    if (!playing || playEnd === null) return;
    const fromYear = latest.current.year;
    const yearsPerSecond = Math.max(1, playEnd - fromYear) / PLAY_SECONDS;
    let current = fromYear;
    let shown = Math.round(fromYear);
    let prevTime = performance.now();
    let frame = 0;
    const step = (now: number) => {
      // While its evolved forms build, Play waits at the year, as Houdini's playbar waits for a frame to cook.
      if (!latest.current.building) current = Math.min(playEnd, current + ((now - prevTime) / 1000) * yearsPerSecond);
      prevTime = now;
      const rounded = Math.round(current);
      if (rounded !== shown) {
        shown = rounded;
        latest.current.onYearChange(rounded);
      }
      if (current >= playEnd) {
        latest.current.onPlayingChange(false);
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, playEnd]);

  function handlePlayPause() {
    if (playing) return onPlayingChange(false);
    if (!playTrack || playEnd === null) return;
    // From the playhead, or from the Trees bar's start when the playhead is at or past its end.
    const fromYear = shownYear >= playEnd || shownYear < playTrack.start ? playTrack.start : shownYear;
    onYearChange(fromYear);
    onPlayingChange(true);
  }

  function yearAt(clientX: number): number {
    const rect = lanesRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return clampYear(viewStart + ((clientX - rect.left) / rect.width) * viewYears);
  }

  function handleScrubDown(event: React.MouseEvent) {
    if (event.button !== 0) return;
    event.preventDefault();
    if (playing) onPlayingChange(false);
    setDragYear(yearAt(event.clientX));
    function onMove(moveEvent: MouseEvent) {
      setDragYear(yearAt(moveEvent.clientX));
    }
    function onUp(upEvent: MouseEvent) {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setDragYear(null);
      onYearChange(yearAt(upEvent.clientX));
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  const playheadShare = (shownYear - viewStart) / viewYears;
  // The first running track names what is happening and the time left, as the design system's Progress bar does.
  const running = tracks.find((track) => track.progress)?.progress;
  const status = allOff ? 'Nothing changes over time yet: turn on Biome, Trees or Erosion' : undefined;

  // The accordion's chevron with its words: at the minimized row's end, or at the top when open (Dana, 2026-12-11).
  const expandBtn = (
    <button type="button" className="panel-text-btn timeline-expand-btn" aria-expanded={expanded} onClick={() => onExpandedChange(!expanded)}>
      <span className={'ui-accordion-chevron' + (expanded ? '' : ' ui-accordion-chevron--open')}>▾</span>
      {expanded ? 'Hide timeline' : 'Show timeline'}
    </button>
  );

  const footer = (
    <TimelineFooter
      minimized={!expanded}
      hideTransport={expanded}
      trailing={expanded ? undefined : expandBtn}
      readoutYear={shownYear}
      readoutTotal={`/ ${formatCompactYears(lastEnd)} years`}
      readoutMax={lastEnd}
      status={status}
      progress={allOff ? undefined : running ?? undefined}
      onReadoutCommit={(value) => {
        if (playing) onPlayingChange(false);
        onYearChange(clampYear(value));
      }}
      playing={playing}
      disabled={allOff}
      transportDisabled={!playTrack}
      transportNote={allOff ? 'Nothing changes over time yet: turn on Biome, Trees or Erosion' : 'Play moves the trees: turn on trees or shrubs'}
      onPlayPause={handlePlayPause}
      onStop={() => {
        if (playing) onPlayingChange(false);
        onYearChange(0);
      }}
      unit={unitOverride}
      onUnitChange={setUnitOverride}
      zoomLevel={view.zoomLevel}
      onZoomTo={view.zoomTo}
      onZoomOut={view.zoomOut}
      onZoomIn={view.zoomIn}
    />
  );

  return (
    <div className={'world-clock' + (expanded ? '' : ' world-clock--minimized')}>
      {expanded && <div className="world-clock-header">{expandBtn}</div>}
      {expanded && (
      <div className="timeline-grid timeline-grid--transport" style={{ '--track-count': tracks.length } as React.CSSProperties}>
        {/* Stop and Play in their own column, centered on the track rows (Dana, 2026-12-11). */}
        <TimelineTransport {...(footer.props as React.ComponentProps<typeof TimelineTransport>)} className="world-clock-transport" style={{ gridRow: `2 / span ${tracks.length}`, gridColumn: 1 }} />
        <div className="erosion-timeline-ruler timeline-scrub" style={{ gridRow: 1, gridColumn: 3 }} onMouseDown={handleScrubDown} onWheel={view.handleWheel}>
          {ticks.map((tick) => (
            <span key={tick} className="erosion-timeline-tick" style={{ left: `${((tick - viewStart) / viewYears) * 100}%` }}>
              {formatTickValue(tick, unit)}
            </span>
          ))}
        </div>
        {tracks.map((track, index) => (
          <TrackBar
            key={track.id}
            row={index + 2}
            track={track}
            viewStart={viewStart}
            viewYears={viewYears}
            disabled={!!track.offNote}
            // Play moves only the trees; the others regrow once, when it stops.
            note={playing && track.id !== 'trees' && !track.offNote ? 'Pause player to update' : undefined}
            onScrubDown={handleScrubDown}
            onWheel={view.handleWheel}
          />
        ))}
        <div ref={lanesRef} className="world-clock-playhead-lane">
          {playheadShare >= 0 && playheadShare <= 1 && (
            <div className="erosion-timeline-playhead world-clock-playhead" style={{ left: `${playheadShare * 100}%` }} onMouseDown={handleScrubDown} />
          )}
        </div>
        <div ref={view.navigatorRef} className="erosion-timeline-navigator ui-tooltip-anchor" style={{ gridRow: tracks.length + 2, gridColumn: 3 }} onWheel={view.handleWheel}>
          <div className="erosion-timeline-navigator-track" />
          <div
            className="erosion-timeline-navigator-handle"
            style={{ left: `${view.startFraction * 100}%`, width: `${view.spanFraction * 100}%` }}
            onMouseDown={view.handleNavigatorPan}
          >
            <div className="erosion-timeline-navigator-edge" onMouseDown={view.handleNavigatorEdge('start')} />
            <div className="erosion-timeline-navigator-edge erosion-timeline-navigator-edge--end" onMouseDown={view.handleNavigatorEdge('end')} />
          </div>
          <span className="ui-tooltip">Drag to pan, drag its edges to zoom</span>
        </div>
        {footer}
      </div>
      )}
      {!expanded && footer}
    </div>
  );
}
