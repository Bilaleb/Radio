import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import type { TvChannel } from '../lib/types';
import { resolveSnrtStream } from '../lib/snrt';
import { firstHealthyIndex, healthFor, type Health } from '../lib/health';
import { customProxyUrl, isAllowedUrl } from '../lib/streamProxy';
import Logo from './Logo';

type Props = {
  channel: TvChannel;
  channels: TvChannel[];
  health?: Health | null;
  onSelect: (channel: TvChannel) => void;
  onClose: () => void;
};

type State = 'loading' | 'ready' | 'error';
type Level = { index: number; label: string };

const SOURCE_KEY = 'televasty:v2:source:';

function sourcesOf(channel: TvChannel) {
  return channel.servers?.length ? channel.servers : [channel.url];
}

/** The source that worked last time for this channel, if it is still known. */
function rememberedSource(channel: TvChannel) {
  try {
    const raw = localStorage.getItem(SOURCE_KEY + channel.id);
    const index = raw ? Number(raw) : NaN;
    return Number.isInteger(index) ? index : 0;
  } catch {
    return 0;
  }
}

function rememberSource(channel: TvChannel, index: number) {
  try {
    localStorage.setItem(SOURCE_KEY + channel.id, String(index));
  } catch {
    // Ignore storage limits.
  }
}

/** Prefer the remembered source, then the first one the health report is sure about. */
function startSource(channel: TvChannel, health: Health | null | undefined) {
  const count = sourcesOf(channel).length;
  const remembered = rememberedSource(channel);
  const report = healthFor(health ?? null, channel.id);
  const healthy = firstHealthyIndex(report, count);
  if (remembered > 0 && remembered < count && report?.servers[remembered] !== false) {
    return remembered;
  }
  return healthy ?? remembered;
}

function reportUrl(channel: TvChannel, message: string) {
  const body = [
    `Channel: ${channel.name}`,
    `Group: ${channel.group}`,
    `Channel id: ${channel.id}`,
    `Source: ${channel.url}`,
    `Player message: ${message || 'never started'}`,
    `Build: ${typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'unknown'}`,
    `Device: ${navigator.userAgent}`,
  ].join('\n');
  const query = new URLSearchParams({
    title: `Channel not playing: ${channel.name}`,
    body,
  });
  return `https://github.com/Bilaleb/Radio/issues/new?${query}`;
}

export default function TvPlayer({ channel, channels, health, onSelect, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [state, setState] = useState<State>('loading');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [serverIndex, setServerIndex] = useState(() => startSource(channel, health));
  const [streamUrl, setStreamUrl] = useState(channel.url);
  const [listOpen, setListOpen] = useState(false);
  const [levels, setLevels] = useState<Level[]>([]);
  const [level, setLevel] = useState(-1);
  const [pipSupported, setPipSupported] = useState(false);
  const others = channels.filter((item) => item.id !== channel.id);

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  // Start from the healthiest remembered source whenever the viewer picks
  // a channel, instead of walking the dead mirrors again from the top.
  useEffect(() => {
    setServerIndex(startSource(channel, health));
    setLevels([]);
    setLevel(-1);
  }, [channel, health]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const sources = sourcesOf(channel);
    const sourceUrl = sources[Math.min(serverIndex, sources.length - 1)];

    setState('loading');
    setMessage('');
    setStreamUrl(sourceUrl);
    setLevels([]);

    if (window.location.protocol === 'https:' && sourceUrl.startsWith('http:')) {
      setState('error');
      setMessage('This channel is only offered over insecure HTTP, which browsers block on a secure page.');
      return;
    }

    let hls: Hls | null = null;
    let cancelled = false;
    let everPlayed = false;
    let failureHandled = false;

    const fail = (text: string) => {
      if (cancelled) return;
      setState('error');
      setMessage(text);
    };

    // Move on to the next fallback source while one is left. Mirror workers
    // are often taken down without notice, so retrying the next source usually
    // keeps the channel playing instead of leaving the viewer with an error.
    const failOrNext = (text: string) => {
      if (cancelled || failureHandled) return;
      failureHandled = true;
      if (serverIndex < sources.length - 1) {
        setState('loading');
        setMessage('Trying another source…');
        setServerIndex((value) => value + 1);
        return;
      }
      fail(text);
    };

    // hls.js reports its own fatal errors, while the native player (iOS Safari)
    // only emits a media error, so both paths fail over from here, once.
    const onVideoPlaying = () => {
      everPlayed = true;
      rememberSource(channel, serverIndex);
    };
    const onVideoError = () => {
      if (cancelled) return;
      if (hls && !everPlayed) return;
      failOrNext(
        everPlayed
          ? 'The stream stopped. It may be offline or geo-restricted.'
          : 'The stream could not be loaded. It may be offline or geo-restricted.',
      );
    };
    video.addEventListener('playing', onVideoPlaying);
    video.addEventListener('error', onVideoError);

    const start = async () => {
      let url = sourceUrl;
      let tokenQuery = '';

      if (channel.snrt) {
        try {
          const stream = await resolveSnrtStream(channel);
          url = stream.url;
          tokenQuery = stream.tokenQuery;
        } catch {
          fail('The channel could not be authorised. Check your connection and try again.');
          return;
        }
        if (cancelled) return;
        setStreamUrl(url);
      }

      // SNRT manifests are token-signed and a native player would drop the
      // token from nested playlists, so those channels always use hls.js.
      // Every other channel prefers the native player: iOS Safari has no
      // MediaSource at all, and starting playback without awaiting the hls.js
      // import keeps it inside the tap that opened the player.
      const nativeHls = Boolean(video.canPlayType('application/vnd.apple.mpegurl'));
      const needHlsJs = channel.snrt || Boolean(tokenQuery);

      if (!needHlsJs && nativeHls) {
        video.src = url;
        void video.play().catch(() => {
          // iOS may still want a second tap; the native controls stay usable.
        });
        return;
      }

      const { default: HlsPlayer } = await import('hls.js');
      if (cancelled) return;

      if (HlsPlayer.isSupported()) {
        hls = new HlsPlayer({
          enableWorker: true,
          xhrSetup: tokenQuery
            ? (xhr, requestUrl) => {
                if (requestUrl.includes('.m3u8') && !requestUrl.includes('token=')) {
                  xhr.open('GET', `${requestUrl}${requestUrl.includes('?') ? '&' : '?'}${tokenQuery}`);
                }
              }
            : undefined,
        });
        hlsRef.current = hls;
        hls.on(HlsPlayer.Events.MANIFEST_PARSED, () => {
          if (cancelled || !hls) return;
          setLevels(
            hls.levels.map((item, index) => ({
              index,
              label: item.height ? `${item.height}p` : `${Math.round(item.bitrate / 1000)}k`,
            })),
          );
        });
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR) {
            failOrNext('The stream could not be reached. It may be offline, or limited to Morocco.');
          } else {
            failOrNext('This stream cannot be played in this browser. Trying another source…');
          }
        });
      } else if (nativeHls) {
        video.src = url;
      } else {
        fail('This browser does not support HLS video playback.');
        return;
      }

      if (cancelled) return;
      void video.play().catch(() => {
        // Autoplay may be blocked; the native controls remain available.
      });
    };

    void start();

    return () => {
      cancelled = true;
      hlsRef.current = null;
      video.removeEventListener('playing', onVideoPlaying);
      video.removeEventListener('error', onVideoError);
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [channel, attempt, serverIndex]);

  useEffect(() => {
    if (hlsRef.current) hlsRef.current.currentLevel = level;
  }, [level]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Picture-in-picture can be refused; the controls still work.
    }
  };

  const addCustomStream = () => {
    const url = prompt('Enter playlist or channel URL:', 'https://');
    if (!url || !url.trim()) return;
    const trimmed = url.trim();
    // A pasted playlist usually lives on a host the allowlist does not know,
    // so it goes through the custom proxy, which accepts any public host.
    const playable = isAllowedUrl(trimmed) ? trimmed : customProxyUrl(trimmed);
    onSelect({
      id: `custom-${Date.now()}`,
      name: 'Custom Stream',
      group: 'Custom',
      url: playable,
      secure: true,
    });
  };

  return (
    <div
      className="modal cinema"
      role="dialog"
      aria-modal="true"
      aria-label={`${channel.name} player`}
      onClick={onClose}
    >
      <div className="modal-panel cinema-panel" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head cinema-head">
          <Logo src={channel.logo} name={channel.name} className="cinema-logo" />
          <div className="modal-title">
            <strong>{channel.name}</strong>
            <span>{channel.group} · live stream</span>
          </div>
          {levels.length > 1 && (
            <label className="quality">
              <span>Quality</span>
              <select
                value={level}
                onChange={(event) => setLevel(Number(event.target.value))}
                aria-label="Stream quality"
              >
                <option value={-1}>Auto</option>
                {levels.map((item) => (
                  <option key={item.index} value={item.index}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {pipSupported && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => void togglePip()}
              aria-label="Picture in picture"
              title="Picture in picture"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
                <rect x="11.5" y="11.5" width="7.5" height="5.5" rx="1.2" fill="currentColor" />
              </svg>
            </button>
          )}
          {others.length > 0 && (
            <button
              type="button"
              className={`icon-btn channels-toggle${listOpen ? ' is-on' : ''}`}
              aria-expanded={listOpen}
              aria-label={listOpen ? 'Hide other channels' : 'Show other channels'}
              onClick={() => setListOpen((value) => !value)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="5" width="7" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.7" fill="none" />
                <rect x="13.5" y="5" width="7" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.7" fill="none" />
                <rect x="3.5" y="13" width="7" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.7" fill="none" />
                <rect x="13.5" y="13" width="7" height="6" rx="1.6" stroke="currentColor" strokeWidth="1.7" fill="none" />
              </svg>
            </button>
          )}
          <button type="button" className="modal-plus" onClick={addCustomStream} aria-label="Add custom playlist/channel URL">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close player">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {listOpen && others.length > 0 && (
          <div className="channel-switch" aria-label="Other channels">
            {others.map((item) => (
              <button
                key={item.id}
                type="button"
                className="switch-item"
                onClick={() => {
                  setListOpen(false);
                  onSelect(item);
                }}
              >
                <Logo src={item.logo} name={item.name} />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        )}

        <div className="video-wrap">
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            poster={channel.logo?.startsWith('https:') ? channel.logo : undefined}
            onPlaying={() => setState('ready')}
          />

          {state === 'loading' && (
            <div className="video-overlay">
              <Logo src={channel.logo} name={channel.name} className="cinema-watermark" />
              <span className="spinner" aria-hidden="true" />
              <p>{message || 'Connecting to the stream…'}</p>
            </div>
          )}

          {state === 'error' && (
            <div className="video-overlay is-error">
              <strong>Stream unavailable</strong>
              <p>{message}</p>
              <div className="overlay-actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setServerIndex(0);
                    setAttempt((value) => value + 1);
                  }}
                >
                  Try again
                </button>
                <a className="btn ghost" href={streamUrl} target="_blank" rel="noreferrer">
                  Open stream
                </a>
              </div>
              <a
                className="report-link"
                href={reportUrl(channel, message)}
                target="_blank"
                rel="noreferrer"
              >
                Report this channel
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
