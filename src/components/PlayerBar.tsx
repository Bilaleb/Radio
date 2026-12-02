import Logo from './Logo';
import type { PlayerStatus } from '../lib/useRadioPlayer';
import type { RadioStation } from '../lib/types';

type Props = {
  station: RadioStation;
  status: PlayerStatus;
  message: string | null;
  volume: number;
  muted: boolean;
  isFavorite: boolean;
  onToggle: () => void;
  onStop: () => void;
  onVolume: (value: number) => void;
  onMute: () => void;
  onToggleFavorite: () => void;
};

function statusText(status: PlayerStatus, message: string | null) {
  if (status === 'error') return message ?? 'Stream unavailable';
  if (status === 'loading') return 'Connecting…';
  if (status === 'playing') return 'Live on air';
  if (status === 'paused') return 'Paused';
  return 'Ready';
}

export default function PlayerBar({
  station,
  status,
  message,
  volume,
  muted,
  isFavorite,
  onToggle,
  onStop,
  onVolume,
  onMute,
  onToggleFavorite,
}: Props) {
  const playing = status === 'playing' || status === 'loading';

  return (
    <div className="player" role="region" aria-label="Radio player">
      <div className="player-inner">
        <Logo src={station.favicon} name={station.name} className="player-logo" />

        <div className="player-meta">
          <strong>{station.name}</strong>
          <span className={`player-status is-${status}`}>
            {status === 'playing' && (
              <span className="equalizer small" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
            {statusText(status, message)}
          </span>
        </div>

        <div className="player-actions">
          <button
            type="button"
            className="icon-btn play-toggle"
            onClick={onToggle}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="7" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" />
                <rect x="13.4" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className={`icon-btn star${isFavorite ? ' is-on' : ''}`}
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            ★
          </button>

          <button type="button" className="icon-btn" onClick={onMute} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4z" fill="currentColor" />
                <path
                  d="m16 9.5 5 5m0-5-5 5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4z" fill="currentColor" />
                <path
                  d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            )}
          </button>

          <input
            className="volume"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            aria-label="Volume"
            onChange={(event) => onVolume(Number(event.target.value))}
          />

          <button type="button" className="icon-btn close" onClick={onStop} aria-label="Close player">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
