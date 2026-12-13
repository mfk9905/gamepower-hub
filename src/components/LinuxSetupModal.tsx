import { Check, CheckCircle2, Copy, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { LauncherBridgeState } from '../hooks/useLauncherBridge';
import type { Translations } from '../i18n/translations';

interface LinuxSetupModalProps {
  open: boolean;
  launcher?: LauncherBridgeState;
  t: Translations;
  onClose: () => void;
}

const UDEV_COMMAND = `sudo tee /etc/udev/rules.d/50-gamepower-hub.rules <<'EOF'
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="249a", ATTRS{idProduct}=="5c2f", TAG+="uaccess"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5c2f", TAG+="uaccess"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5c2e", TAG+="uaccess"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5d2e", TAG+="uaccess"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="248a", ATTRS{idProduct}=="5e2e", TAG+="uaccess"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="32c2", ATTRS{idProduct}=="0015", TAG+="uaccess"
EOF
sudo udevadm control --reload-rules && sudo udevadm trigger`;

export function LinuxSetupModal({ open, launcher, t, onClose }: LinuxSetupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const isLocalLinux = Boolean(launcher?.info?.local && launcher.info.os === 'linux');
  const alreadyInstalled = Boolean(launcher?.info?.udevInstalled || launcher?.udevSuccess);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(UDEV_COMMAND);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const manualBlock = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 500 }}>
          {t.linuxModal.step1} &amp; {t.linuxModal.step2}
        </span>
        <pre className="code-block">{UDEV_COMMAND}</pre>
      </div>
      <p className="muted-note">{t.linuxModal.step3}</p>
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t.linuxModal.title}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <p className="muted-note">{t.linuxModal.intro}</p>

        {isLocalLinux ? (
          <>
            <div
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--outline-variant)',
                borderRadius: 10,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  {t.linuxModal.oneClickTitle}
                </span>
                {alreadyInstalled && (
                  <span
                    className="hw-badge"
                    style={{
                      background: 'var(--connected-container)',
                      color: 'var(--connected)',
                    }}
                  >
                    <CheckCircle2 size={13} />
                    {t.linuxModal.installedBadge}
                  </span>
                )}
              </div>

              {alreadyInstalled ? (
                <p className="muted-note" style={{ color: 'var(--connected)' }}>
                  {t.linuxModal.installedDone}
                </p>
              ) : (
                <>
                  <p className="muted-note">{t.linuxModal.oneClickBody}</p>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={launcher?.installingUdev}
                      onClick={() => void launcher?.installUdev()}
                    >
                      <ShieldCheck size={15} />
                      {launcher?.installingUdev
                        ? t.linuxModal.installing
                        : t.linuxModal.oneClickButton}
                    </button>
                  </div>
                </>
              )}

              {launcher?.udevError && (
                <p className="muted-note" style={{ color: 'var(--error)' }}>
                  {launcher.udevError}
                </p>
              )}
            </div>

            <details style={{ fontSize: 12 }}>
              <summary
                style={{
                  cursor: 'pointer',
                  color: 'var(--on-surface-variant)',
                  marginBottom: 8,
                }}
              >
                {t.linuxModal.manualToggle}
              </summary>
              {manualBlock}
            </details>
          </>
        ) : (
          manualBlock
        )}

        <p className="muted-note" style={{ color: 'var(--charging)' }}>
          {t.linuxModal.browserNote}
        </p>

        <div className="card-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleCopy()}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? t.linuxModal.copied : t.linuxModal.copy}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            {t.linuxModal.close}
          </button>
        </div>
      </div>
    </div>
  );
}
