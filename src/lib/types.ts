export type RadioStation = {
  id: string;
  name: string;
  url: string;
  homepage?: string;
  favicon?: string;
  tags: string;
  state?: string;
  language?: string;
  codec?: string;
  bitrate?: number;
  hls: boolean;
  secure: boolean;
};

export type TvChannel = {
  id: string;
  name: string;
  group: string;
  logo?: string;
  url: string;
  /** Fallback stream URLs tried in order when the primary source fails. */
  servers?: string[];
  quality?: number;
  secure: boolean;
  /** SNRT streams need a playback token from Easybroadcast before they load. */
  snrt?: boolean;
};
