import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import InstallGuide from './components/InstallGuide';
import PlayerBar from './components/PlayerBar';
import RadioGrid from './components/RadioGrid';
import TvGrid from './components/TvGrid';
import TvPlayer from './components/TvPlayer';
import { useAppUpdate } from './lib/appUpdate';
import { useHealth } from './lib/health';
import { useFavorites, useInstallPrompt, useRadioStations, useTvChannels } from './lib/hooks';
import { useRadioPlayer } from './lib/useRadioPlayer';
import type { RadioStation, TvChannel } from './lib/types';

type Tab = 'tv' | 'radio';

/** Groups that both list live sport, offered together as one chip. */
const SPORT_GROUPS = ['Sports', 'Alwan Sport'];
const ALL_SPORTS = 'all sports';

function initialTab(): Tab {
  return new URLSearchParams(window.location.search).get('tab') === 'radio' ? 'radio' : 'tv';
}

function labelFor(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function SkeletonGrid({ kind }: { kind: Tab }) {
  return (
    <div className={`grid ${kind === 'tv' ? 'tv-grid' : 'radio-grid'}`} aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="skeleton-card" />
      ))}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [activeChannel, setActiveChannel] = useState<TvChannel | null>(null);
  const [guideOpen, setGuideOpen] = useState(() => {
    // Show the install popup once on the first visit, then stay out of the way.
    try {
      return localStorage.getItem('televasty:guide-seen') !== '1';
    } catch {
      return true;
    }
  });

  const closeGuide = () => {
    setGuideOpen(false);
    try {
      localStorage.setItem('televasty:guide-seen', '1');
    } catch {
      // Ignore storage limits.
    }
  };

  const tv = useTvChannels();
  const radio = useRadioStations();
  const tvFavorites = useFavorites('tv');
  const radioFavorites = useFavorites('radio');
  const player = useRadioPlayer();
  const install = useInstallPrompt();
  const health = useHealth();
  const update = useAppUpdate();

  useEffect(() => {
    setCategory('All');
    setQuery('');
    setOnlyFavorites(false);
  }, [tab]);

  const categories = useMemo(() => {
    if (tab === 'tv') {
      const groups = [...new Set(tv.channels.map((channel) => channel.group))];
      const allSports = SPORT_GROUPS.every((group) => groups.includes(group));
      return ['All', ...(allSports ? [ALL_SPORTS] : []), ...groups];
    }

    const counts = new Map<string, number>();
    for (const station of radio.stations) {
      for (const raw of station.tags.split(',')) {
        const tag = raw.trim().toLowerCase();
        if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    return [
      'All',
      ...[...counts.entries()]
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag]) => tag),
    ];
  }, [tab, tv.channels, radio.stations]);

  const search = query.trim().toLowerCase();
  const { ids: tvFavoriteIds } = tvFavorites;
  const { ids: radioFavoriteIds } = radioFavorites;

  const visibleChannels = useMemo(() => {
    return tv.channels.filter((channel) => {
      if (onlyFavorites && !tvFavoriteIds.includes(channel.id)) return false;
      if (category === ALL_SPORTS) {
        if (!SPORT_GROUPS.includes(channel.group)) return false;
      } else if (category !== 'All' && channel.group !== category) {
        return false;
      }
      if (!search) return true;
      return `${channel.name} ${channel.group}`.toLowerCase().includes(search);
    });
  }, [tv.channels, onlyFavorites, tvFavoriteIds, category, search]);

  const visibleStations = useMemo(() => {
    return radio.stations.filter((station) => {
      if (onlyFavorites && !radioFavoriteIds.includes(station.id)) return false;
      if (category !== 'All') {
        const tags = station.tags
          .toLowerCase()
          .split(',')
          .map((tag) => tag.trim());
        if (!tags.includes(category.toLowerCase())) return false;
      }
      if (!search) return true;
      return [station.name, station.tags, station.state ?? '', station.language ?? '']
        .join(' ')
        .toLowerCase()
        .includes(search);
    });
  }, [radio.stations, onlyFavorites, radioFavoriteIds, category, search]);

  const currentStation = player.station;
  const loading = tab === 'tv' ? tv.loading : radio.loading;
  const error = tab === 'tv' ? tv.error : radio.error;
  const count = tab === 'tv' ? visibleChannels.length : visibleStations.length;

  const handleTvSelect = (channel: TvChannel) => {
    player.stop();
    setActiveChannel(channel);
  };

  const handleStationSelect = (station: RadioStation) => {
    setActiveChannel(null);
    player.toggle(station);
  };

  const reload = tab === 'tv' ? tv.reload : radio.reload;

  return (
    <div className={`shell${currentStation ? ' has-player' : ''}`}>
      <Header
        tab={tab}
        onTabChange={setTab}
        canInstall={install.canInstall}
        onInstall={install.install}
        onShowGuide={() => setGuideOpen(true)}
      />

      {update.ready && (
        <div className="update-bar" role="status">
          <p>A new version of televasty is ready.</p>
          <button type="button" className="btn" onClick={update.apply}>
            Reload
          </button>
        </div>
      )}

      <main className="content">
        <section className="intro">
          <p className="eyebrow">
            <span className="live-dot" />
            Morocco · live
          </p>
          <h1>
            {tab === 'tv'
              ? 'Moroccan television, streaming now'
              : 'Moroccan radio, live from anywhere'}
          </h1>
          <p className="lede">
            {tab === 'tv'
              ? 'Public and private channels from the Kingdom — news, sport, culture and family programming.'
              : 'Music, news and talk from across Morocco. Pick a station and press play.'}
          </p>
        </section>

        <div className="toolbar">
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tab === 'tv' ? 'Search channels…' : 'Search stations, cities, genres…'}
              aria-label={tab === 'tv' ? 'Search TV channels' : 'Search radio stations'}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <button
            type="button"
            className={`favorite-filter${onlyFavorites ? ' is-on' : ''}`}
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites((value) => !value)}
          >
            <span aria-hidden="true">★</span> Favorites
          </button>
        </div>

        <div className="chips" aria-label="Categories">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip${item === category ? ' is-on' : ''}`}
              aria-pressed={item === category}
              onClick={() => setCategory(item)}
            >
              {labelFor(item)}
            </button>
          ))}
        </div>

        <div className="result-row">
          <span>
            {loading
              ? 'Loading…'
              : `${count} ${tab === 'tv' ? 'channel' : 'station'}${count === 1 ? '' : 's'}`}
            {onlyFavorites && !loading ? ' in favorites' : ''}
          </span>
        </div>

        {error && !loading && (
          <div className="state">
            <strong>Something went wrong</strong>
            <p>{error}</p>
            <button type="button" className="btn" onClick={() => void reload()}>
              Retry
            </button>
          </div>
        )}

        {loading && <SkeletonGrid kind={tab} />}

        {!loading && !error && count === 0 && (
          <div className="state">
            <strong>{onlyFavorites ? 'No favorites yet' : 'Nothing matches that search'}</strong>
            <p>
              {onlyFavorites
                ? 'Tap the star on a channel or station to keep it here.'
                : 'Try a different name, city or genre.'}
            </p>
          </div>
        )}

        {!loading && !error && count > 0 && tab === 'tv' && (
          <TvGrid
            channels={visibleChannels}
            favoriteIds={tvFavoriteIds}
            health={health}
            onSelect={handleTvSelect}
            onToggleFavorite={tvFavorites.toggle}
          />
        )}

        {!loading && !error && count > 0 && tab === 'radio' && (
          <RadioGrid
            stations={visibleStations}
            favoriteIds={radioFavoriteIds}
            activeId={currentStation?.id ?? null}
            isPlaying={player.status === 'playing' || player.status === 'loading'}
            onSelect={handleStationSelect}
            onToggleFavorite={radioFavorites.toggle}
          />
        )}

        <footer className="foot">
          <p>
            Streams from{' '}
            <a href="https://www.radio-browser.info" target="_blank" rel="noreferrer">
              Radio Browser
            </a>
            ,{' '}
            <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noreferrer">
              iptv-org
            </a>{' '}
            and{' '}
            <a href="https://snrtlive.ma" target="_blank" rel="noreferrer">
              SNRT
            </a>
            . Some channels are only available inside Morocco.
          </p>
          <p>
            <button type="button" className="foot-link" onClick={() => setGuideOpen(true)}>
              How to add televasty to your home screen
            </button>
          </p>
          <p className="foot-version">Build {__BUILD_ID__}</p>
        </footer>
      </main>

      {currentStation && (
        <PlayerBar
          station={currentStation}
          status={player.status}
          message={player.message}
          volume={player.volume}
          muted={player.muted}
          isFavorite={radioFavoriteIds.includes(currentStation.id)}
          onToggle={() => player.toggle(currentStation)}
          onStop={player.stop}
          onVolume={player.changeVolume}
          onMute={player.toggleMute}
          onToggleFavorite={() => radioFavorites.toggle(currentStation.id)}
        />
      )}

      {activeChannel && (
        <TvPlayer
          channel={activeChannel}
          channels={tv.channels}
          health={health}
          onSelect={(channel) => {
            player.stop();
            setActiveChannel(channel);
          }}
          onClose={() => setActiveChannel(null)}
        />
      )}

      {guideOpen && <InstallGuide onClose={closeGuide} />}
    </div>
  );
}
