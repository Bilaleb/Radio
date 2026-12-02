import Logo from './Logo';
import type { RadioStation } from '../lib/types';

type Props = {
  stations: RadioStation[];
  favoriteIds: string[];
  activeId: string | null;
  isPlaying: boolean;
  onSelect: (station: RadioStation) => void;
  onToggleFavorite: (id: string) => void;
};

export default function RadioGrid({
  stations,
  favoriteIds,
  activeId,
  isPlaying,
  onSelect,
  onToggleFavorite,
}: Props) {
  return (
    <div className="grid radio-grid">
      {stations.map((station) => {
        const favorite = favoriteIds.includes(station.id);
        const active = activeId === station.id;
        return (
          <article
            key={station.id}
            className={`radio-card${active ? ' is-active' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(station)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(station);
              }
            }}
          >
            <div className="radio-art">
              <Logo src={station.favicon} name={station.name} />
              <span className="radio-play" aria-hidden="true">
                {active && isPlaying ? (
                  <span className="equalizer">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  <svg viewBox="0 0 24 24">
                    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
                  </svg>
                )}
              </span>
              <button
                type="button"
                className={`heart${favorite ? ' is-on' : ''}`}
                aria-pressed={favorite}
                aria-label={favorite ? `Remove ${station.name} from favorites` : `Add ${station.name} to favorites`}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFavorite(station.id);
                }}
              >
                ★
              </button>
            </div>
            <div className="card-body">
              <h3>{station.name}</h3>
              <p>
                {[station.state, station.codec, station.bitrate ? `${station.bitrate} kbps` : null]
                  .filter(Boolean)
                  .join(' · ') || 'Live radio'}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
