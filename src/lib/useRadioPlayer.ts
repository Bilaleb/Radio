import { useCallback, useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { radioProxyUrl } from './streamProxy';
import type { RadioStation } from './types';

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export function useRadioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const playToken = useRef(0);
  const [station, setStation] = useState<RadioStation | null>(null);
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const element = new Audio();
    element.preload = 'none';
    element.volume = 0.85;
    audioRef.current = element;

    const onPlaying = () => setStatus('playing');
    const onWaiting = () => setStatus((current) => (current === 'error' ? current : 'loading'));
    const onPause = () => setStatus((current) => (current === 'error' ? current : 'paused'));
    const onError = () => {
      setStatus('error');
      setMessage('This station could not be reached. It may be offline right now.');
    };

    element.addEventListener('playing', onPlaying);
    element.addEventListener('waiting', onWaiting);
    element.addEventListener('stalled', onWaiting);
    element.addEventListener('pause', onPause);
    element.addEventListener('error', onError);

    return () => {
      element.removeEventListener('playing', onPlaying);
      element.removeEventListener('waiting', onWaiting);
      element.removeEventListener('stalled', onWaiting);
      element.removeEventListener('pause', onPause);
      element.removeEventListener('error', onError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
      element.pause();
      element.removeAttribute('src');
      element.load();
      audioRef.current = null;
    };
  }, []);

  const detachHls = useCallback(() => {
    hlsRef.current?.destroy();
    hlsRef.current = null;
  }, []);

  const play = useCallback(
    (next: RadioStation) => {
      const element = audioRef.current;
      if (!element) return;
      const token = playToken.current + 1;
      playToken.current = token;

      detachHls();
      element.pause();
      element.removeAttribute('src');
      setStation(next);
      setMessage(null);
      setStatus('loading');

      // HLS stations go straight to hls.js. A plain stream that is only
      // published over http:// cannot play on a secure page, so it is relayed
      // through the radio proxy instead of guessing at an https:// form that
      // only some hosts actually serve.
      const streamUrl = next.hls || next.secure ? next.url : radioProxyUrl(next.url);

      const start = async () => {
        if (next.hls) {
          const { default: HlsPlayer } = await import('hls.js');
          if (token !== playToken.current) return;
          if (HlsPlayer.isSupported()) {
            const hls = new HlsPlayer({ enableWorker: true });
            hlsRef.current = hls;
            hls.loadSource(streamUrl);
            hls.attachMedia(element);
            hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
              if (data.fatal) {
                setStatus('error');
                setMessage('The live stream could not be loaded. Try another station.');
              }
            });
          } else {
            element.src = streamUrl;
          }
        } else {
          element.src = streamUrl;
        }

        if (token !== playToken.current) return;
        element.volume = volume;
        element.muted = muted;
        void element.play().catch(() => {
          setStatus('error');
          setMessage(
            'Playback was blocked by the browser. Press play again, or try another station.',
          );
        });
      };

      void start();

      if ('mediaSession' in navigator && 'MediaMetadata' in window) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: next.name,
          artist: 'Televasty · Morocco',
          album: next.state ? `Live from ${next.state}` : 'Live radio',
          artwork: next.favicon?.startsWith('https:')
            ? [{ src: next.favicon, sizes: '512x512' }]
            : [],
        });
      }
    },
    [detachHls, muted, volume],
  );

  const toggle = useCallback(
    (next: RadioStation) => {
      const element = audioRef.current;
      if (!element) return;

      if (station?.id === next.id) {
        if (status === 'playing' || status === 'loading') {
          element.pause();
          setStatus('paused');
        } else {
          setMessage(null);
          setStatus('loading');
          void element.play().catch(() => {
            setStatus('error');
            setMessage('Playback failed. Try another station.');
          });
        }
        return;
      }

      play(next);
    },
    [play, station, status],
  );

  const stop = useCallback(() => {
    playToken.current += 1;
    detachHls();
    const element = audioRef.current;
    if (element) {
      element.pause();
      element.removeAttribute('src');
      element.load();
    }
    setStation(null);
    setStatus('idle');
    setMessage(null);
  }, [detachHls]);

  const changeVolume = useCallback((value: number) => {
    setVolume(value);
    setMuted(value === 0);
    if (audioRef.current) {
      audioRef.current.volume = value;
      audioRef.current.muted = value === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      if (audioRef.current) audioRef.current.muted = next;
      return next;
    });
  }, []);

  // The lock screen shows a "Now Playing" sheet on iOS and the media keys on
  // a desktop; without these handlers its buttons did nothing.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;

    const resume = () => {
      const element = audioRef.current;
      if (!element || !station) return;
      setMessage(null);
      setStatus('loading');
      void element.play().catch(() => {
        setStatus('error');
        setMessage('Playback failed. Try another station.');
      });
    };
    const pause = () => {
      audioRef.current?.pause();
      setStatus('paused');
    };

    try {
      session.setActionHandler('play', resume);
      session.setActionHandler('pause', pause);
      session.setActionHandler('stop', stop);
    } catch {
      // Older browsers support only a few of the actions.
    }

    return () => {
      try {
        session.setActionHandler('play', null);
        session.setActionHandler('pause', null);
        session.setActionHandler('stop', null);
      } catch {
        // Ignore: the handlers are being replaced anyway.
      }
    };
  }, [station, stop]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState =
      status === 'playing' || status === 'loading'
        ? 'playing'
        : status === 'paused'
          ? 'paused'
          : 'none';
  }, [status]);

  return { station, status, message, volume, muted, play, toggle, stop, changeVolume, toggleMute };
}
