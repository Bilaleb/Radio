import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import type { TvChannel } from '../lib/types';

type Props = {
  channel: TvChannel;
  onClose: () => void;
};

type State = 'loading' | 'ready' | 'error';

export default function TvPlayer({ channel, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<State>('loading');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setState('loading');
    setMessage('');

    if (window.location.protocol === 'https:' && channel.url.startsWith('http:')) {
      setState('error');
      setMessage('This channel is only offered over insecure HTTP, which browsers block on a secure page.');
      return;
    }

    let hls: Hls | null = null;
    let cancelled = false;

    const fail = (text: string) => {
      if (cancelled) return;
      setState('error');
      setMessage(text);
    };

    const start = async () => {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = channel.url;
      } else {
        const { default: HlsPlayer } = await import('hls.js');
        if (cancelled) return;
        if (!HlsPlayer.isSupported()) {
          fail('This browser does not support HLS video playback.');
          return;
        }
        hls = new HlsPlayer({ enableWorker: true });
        hls.loadSource(channel.url);
        hls.attachMedia(video);
        hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          fail(
            data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR
              ? 'The stream could not be reached. It may be offline, or limited to Morocco.'
              : 'This stream cannot be played in this browser. Try another channel, or open the stream directly.',
          );
        });
      }

      if (cancelled) return;
      void video.play().catch(() => {
        // Autoplay may be blocked; the native controls remain available.
      });
    };

    void start();

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [channel, attempt]);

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

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${channel.name} player`}
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">
            <strong>{channel.name}</strong>
            <span>
              {channel.group} · live stream
            </span>
          </div>
          <a className="modal-link" href={channel.url} target="_blank" rel="noreferrer">
            Open stream
          </a>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close player">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="video-wrap">
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            poster={channel.logo?.startsWith('https:') ? channel.logo : undefined}
            onPlaying={() => setState('ready')}
            onError={() => {
              setState('error');
              setMessage('The stream stopped. It may be offline or geo-restricted.');
            }}
          />

          {state === 'loading' && (
            <div className="video-overlay">
              <span className="spinner" aria-hidden="true" />
              <p>Connecting to the stream…</p>
            </div>
          )}

          {state === 'error' && (
            <div className="video-overlay is-error">
              <strong>Stream unavailable</strong>
              <p>{message}</p>
              <div className="overlay-actions">
                <button type="button" className="btn" onClick={() => setAttempt((value) => value + 1)}>
                  Try again
                </button>
                <a className="btn ghost" href={channel.url} target="_blank" rel="noreferrer">
                  Open stream
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
