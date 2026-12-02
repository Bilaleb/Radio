type Props = {
  onClose: () => void;
};

const STEPS = [
  {
    platform: 'iPhone & iPad',
    browser: 'Safari',
    steps: [
      'Open televasty in Safari (Chrome on iOS cannot install apps).',
      'Tap the Share button — the square with an arrow.',
      'Scroll down and choose Add to Home Screen.',
      'Tap Add: the televasty icon appears with your other apps.',
    ],
  },
  {
    platform: 'Android',
    browser: 'Chrome, Edge or Samsung Internet',
    steps: [
      'Open televasty in your browser.',
      'Tap the menu (⋮) in the top right.',
      'Choose Install app or Add to Home screen.',
      'Confirm Install: the icon appears in your app drawer.',
    ],
  },
  {
    platform: 'Windows, macOS & Linux',
    browser: 'Chrome or Edge',
    steps: [
      'Open televasty in Chrome or Edge.',
      'Click the install icon in the address bar, next to the star.',
      'Or open the browser menu and pick Install televasty.',
      'Confirm Install: televasty opens in its own window.',
    ],
  },
];

export default function InstallGuide({ onClose }: Props) {
  return (
    <div
      className="modal guide-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Add televasty to your home screen"
      onClick={onClose}
    >
      <div className="modal-panel guide" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">
            <strong>Add televasty to your home screen</strong>
            <span>Install · works offline-ready</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close guide">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="guide-body">
          {STEPS.map((item) => (
            <section key={item.platform} className="guide-block">
              <h3>
                {item.platform}
                <small>{item.browser}</small>
              </h3>
              <ol>
                {item.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
          <p className="guide-note">
            No app store needed: televasty installs straight from the browser and keeps its own icon.
          </p>
          <button type="button" className="guide-skip" onClick={onClose}>
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
