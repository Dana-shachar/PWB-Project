import { ProgressBar, Select } from '../ui/UIElements';
import type { TrackProgress } from './worldClock';
import { PauseIcon, PlayIcon, StopIcon, TimeZoomInIcon, TimeZoomOutIcon } from '../ui/icons';
import type { TimelineUnit } from './timeRuler';

const UNIT_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'years', label: 'Years' },
  { value: 'thousand', label: 'Thousand years' },
  { value: 'million', label: 'Million years' },
];

interface TimelineFooterProps {
  readoutYear: number;
  readoutTotal: string; // e.g. "/ 4,966 years"
  readoutMax?: number; // the largest year the box can hold: it widens to fit it
  status?: string; // a note when nothing runs, e.g. every track off
  progress?: TrackProgress; // a run in progress: the design system's progress bar, with what is happening
  onReadoutCommit: (year: number) => void;
  playing: boolean;
  transportDisabled: boolean;
  transportNote?: string; // why the transport is off, shown as its tooltip
  onPlayPause: () => void;
  onStop: () => void;
  unit: TimelineUnit;
  onUnitChange: (unit: TimelineUnit) => void;
  zoomLevel: number; // 0 the whole span, 1 the closest zoom
  onZoomTo: (level: number) => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  disabled?: boolean; // nothing to show yet
  minimized?: boolean; // the World Clock minimized: Play and the year only
  hideTransport?: boolean; // the open World Clock draws Stop and Play beside its tracks instead
  trailing?: React.ReactNode; // the minimized timeline's expand button, at the row's end
}

// The bottom row both timelines share: the transport, the unit and After Effects' time zoom (small mountain, slider,
// large mountain) on the left, the exact year on the right (Dana, 2026-12-11).
export function TimelineFooter(props: TimelineFooterProps) {
  const { disabled = false } = props;
  const minimized = props.minimized ?? false;

  return (
    <div className={'timeline-footer' + (minimized ? ' timeline-footer--minimized' : '')}>
      {!props.hideTransport && <TimelineTransport {...props} />}
      <div className="timeline-footer-rest">
        <div className="timeline-view-controls">
          {!minimized && (
          <>
          <Select inline label="Unit" value={props.unit} onChange={(value) => props.onUnitChange(value as TimelineUnit)} options={UNIT_OPTIONS} disabled={disabled} />
          <div className="timeline-zoom">
            <button type="button" className="erosion-timeline-zoom-btn ui-tooltip-anchor" onClick={props.onZoomOut} disabled={disabled}>
              <TimeZoomOutIcon />
              <span className="ui-tooltip">Zoom out</span>
            </button>
            <input
              type="range"
              className="ui-slider-track timeline-zoom-slider"
              aria-label="Time zoom"
              min={0}
              max={1}
              step={0.001}
              value={props.zoomLevel}
              disabled={disabled}
              onChange={(event) => props.onZoomTo(Number(event.target.value))}
            />
            <button type="button" className="erosion-timeline-zoom-btn ui-tooltip-anchor" onClick={props.onZoomIn} disabled={disabled}>
              <TimeZoomInIcon />
              <span className="ui-tooltip">Zoom in</span>
            </button>
          </div>
          </>
          )}
        </div>
      <div className="erosion-timeline-readout">
        {props.progress && <div className="timeline-progress"><ProgressBar label={props.progress.label} share={props.progress.share} secondsLeft={props.progress.secondsLeft} /></div>}
        {props.status && <span className="timeline-status" role="status">{props.status}</span>}
        <input
          type="text"
          className="ui-slider-field timeline-year-field"
          style={props.readoutMax !== undefined ? { width: `calc(${Math.round(props.readoutMax).toLocaleString().length}ch + 12px)` } : undefined}
          defaultValue={Math.round(props.readoutYear).toLocaleString()}
          key={props.readoutYear}
          disabled={disabled}
          onBlur={(event) => {
            const parsed = parseFloat(event.currentTarget.value.replace(/,/g, ''));
            if (!Number.isNaN(parsed)) props.onReadoutCommit(parsed);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <span className="erosion-timeline-readout-label">{props.readoutTotal}</span>
      </div>
      {props.trailing}
      </div>
    </div>
  );
}

// Stop and Play: in the bottom row, or beside the open World Clock's tracks.
export function TimelineTransport(props: TimelineFooterProps & { className?: string; style?: React.CSSProperties }) {
  const transportOff = (props.disabled ?? false) || props.transportDisabled;
  const transportTip = (label: string) => (transportOff && props.transportNote ? props.transportNote : label);
  return (
    <div className={'timeline-transport' + (props.className ? ' ' + props.className : '')} style={props.style}>
      {!props.minimized && (
        <button type="button" className="erosion-timeline-transport-btn timeline-transport-btn ui-tooltip-anchor" aria-disabled={transportOff} onClick={() => !transportOff && props.onStop()}>
          <StopIcon />
          <span className="ui-tooltip">{transportTip('Stop')}</span>
        </button>
      )}
      <button type="button" className="erosion-timeline-transport-btn timeline-transport-btn ui-tooltip-anchor" aria-disabled={transportOff} onClick={() => !transportOff && props.onPlayPause()}>
        {props.playing ? <PauseIcon /> : <PlayIcon />}
        <span className="ui-tooltip">{transportTip(props.playing ? 'Pause' : 'Play: trees and shrubs grow, age and evolve')}</span>
      </button>
    </div>
  );
}
