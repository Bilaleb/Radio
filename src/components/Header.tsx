type Props = {
  tab: 'tv' | 'radio';
  onTabChange: (tab: 'tv' | 'radio') => void;
  canInstall: boolean;
  onInstall: () => void;
  onShowGuide: () => void;
};

export default function Header({
  tab,
  onTabChange,
  canInstall,
  onInstall,
  onShowGuide,
}: Props) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <path
                d="M10.5 10.4 8.6 7.8M21.5 10.4l1.9-2.6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              <rect x="5" y="10" width="22" height="14.5" rx="4" fill="currentColor" opacity="0.16" />
              <path d="M14 14.4v5.6l5-2.8z" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-text">
            <strong>televasty</strong>
            <small>TV &amp; radio · Morocco</small>
          </span>
        </div>

        <nav className="tabs" aria-label="Sections">
          <button
            type="button"
            className={`tab${tab === 'tv' ? ' is-on' : ''}`}
            aria-pressed={tab === 'tv'}
            onClick={() => onTabChange('tv')}
          >
            TV
          </button>
          <button
            type="button"
            className={`tab${tab === 'radio' ? ' is-on' : ''}`}
            aria-pressed={tab === 'radio'}
            onClick={() => onTabChange('radio')}
          >
            Radio
          </button>
        </nav>

        <button
          type="button"
          className="install"
          aria-label="Add televasty to your home screen"
          title="Add televasty to your home screen"
          onClick={canInstall ? onInstall : onShowGuide}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 4v10m0 0 4-4m-4 4-4-4M5 19h14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <span>{canInstall ? 'Install' : 'Add to home'}</span>
        </button>
      </div>
    </header>
  );
}
