import Logo from './Logo';
import { healthFor, type Health } from '../lib/health';
import type { TvChannel } from '../lib/types';

type Props = {
  channels: TvChannel[];
  favoriteIds: string[];
  health?: Health | null;
  onSelect: (channel: TvChannel) => void;
  onToggleFavorite: (id: string) => void;
};

export default function TvGrid({
  channels,
  favoriteIds,
  health,
  onSelect,
  onToggleFavorite,
}: Props) {
  return (
    <div className="grid tv-grid">
      {channels.map((channel) => {
        const favorite = favoriteIds.includes(channel.id);
        const down = healthFor(health ?? null, channel.id)?.state === 'down';
        return (
          <article
            key={channel.id}
            className="tv-card"
            role="button"
            tabIndex={0}
            onClick={() => onSelect(channel)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(channel);
              }
            }}
          >
            <div className="tv-media">
              <Logo src={channel.logo} name={channel.name} />
              <div className="play-badge">
                <span className="play-button">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
                  </svg>
                </span>
              </div>
              <span className={`live-tag${down ? ' is-down' : ''}`}>
                <span className="live-dot" />
                {down ? 'Down' : 'Live'}
              </span>
              <button
                type="button"
                className={`heart${favorite ? ' is-on' : ''}`}
                aria-pressed={favorite}
                aria-label={favorite ? `Remove ${channel.name} from favorites` : `Add ${channel.name} to favorites`}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFavorite(channel.id);
                }}
              >
                ★
              </button>
            </div>
            <div className="card-body">
              <h3>{channel.name}</h3>
              <p>
                {channel.group}
                {channel.quality ? ` · ${channel.quality}p` : ''}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
