import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Lang, Translations } from '../i18n/translations';
import type { ButtonBinding } from '../protocol/types';
import { BUTTON_PRESETS, FACTORY_BUTTONS, HID_KEY_OPTIONS } from '../protocol/xctech';

interface MouseButtonsCardProps {
  buttons: ButtonBinding[];
  saving: boolean;
  disabled: boolean;
  lang: Lang;
  t: Translations;
  onApply: (next: ButtonBinding[]) => Promise<void>;
}

const KEYBOARD_OPTION_ID = '__keyboard__';

function findPresetId(b: ButtonBinding): string {
  if (b.kind === 'keyboard' || b.b0 === 0x70) return KEYBOARD_OPTION_ID;
  const match = BUTTON_PRESETS.find(
    (p) => p.binding.b0 === b.b0 && p.binding.b1 === b.b1 && p.binding.b2 === b.b2
  );
  return match?.id ?? 'left';
}

function hasLeftClick(list: ButtonBinding[]): boolean {
  return list.some((b) => b.b0 === 0x10 && b.b1 === 0x01 && b.b2 === 0x00);
}

export function MouseButtonsCard({
  buttons,
  saving,
  disabled,
  lang,
  t,
  onApply,
}: MouseButtonsCardProps) {
  const [draft, setDraft] = useState<ButtonBinding[]>(buttons);

  useEffect(() => {
    setDraft(buttons);
  }, [buttons]);

  const isDirty = draft.some(
    (b, i) =>
      b.b0 !== buttons[i]?.b0 || b.b1 !== buttons[i]?.b1 || b.b2 !== buttons[i]?.b2
  );

  const validLeftClick = hasLeftClick(draft);

  const handleSelectChange = (index: number, presetId: string) => {
    if (presetId === KEYBOARD_OPTION_ID) {
      setDraft((prev) =>
        prev.map((item, idx) =>
          idx === index ? { kind: 'keyboard', b0: 0x70, b1: 0x00, b2: 0x04 } : item
        )
      );
      return;
    }
    const found = BUTTON_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setDraft((prev) => prev.map((item, idx) => (idx === index ? { ...found.binding } : item)));
  };

  const toggleModBit = (index: number, bit: number) => {
    setDraft((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, b1: item.b1 ^ bit } : item
      )
    );
  };

  const setKeyUsage = (index: number, usage: number) => {
    setDraft((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, b2: usage } : item))
    );
  };

  const handleReset = () => {
    setDraft(FACTORY_BUTTONS.map((b) => ({ ...b })));
  };

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2 className="card-title">{t.buttons.title}</h2>
          <p className="card-subtitle">{t.buttons.subtitle}</p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={disabled || saving}
          onClick={handleReset}
        >
          <RotateCcw size={13} />
          {t.buttons.resetDefaults}
        </button>
      </header>

      <div className="button-map-list">
        {draft.map((binding, idx) => {
          const selectedId = findPresetId(binding);
          const isKeyboard = selectedId === KEYBOARD_OPTION_ID;

          return (
            <div key={idx} className="button-map-row">
              <div className="button-map-name">
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  {t.buttons.names[idx] ?? `Button ${idx + 1}`}
                </span>
              </div>

              <div className="button-map-controls">
                <select
                  className="select-control"
                  value={selectedId}
                  disabled={disabled || saving}
                  onChange={(e) => handleSelectChange(idx, e.target.value)}
                >
                  {BUTTON_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {lang === 'tr' ? p.tr : p.en}
                    </option>
                  ))}
                  <option value={KEYBOARD_OPTION_ID}>{t.buttons.keyboardCombo}</option>
                </select>

                {isKeyboard && (
                  <>
                    <div className="mod-pill-group">
                      {[
                        { bit: 0x01, label: 'Ctrl' },
                        { bit: 0x02, label: 'Shift' },
                        { bit: 0x04, label: 'Alt' },
                        { bit: 0x08, label: 'Win' },
                      ].map((m) => (
                        <button
                          key={m.bit}
                          type="button"
                          disabled={disabled || saving}
                          className={`mod-pill ${(binding.b1 & m.bit) !== 0 ? 'active' : ''}`}
                          onClick={() => toggleModBit(idx, m.bit)}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <select
                      className="select-control tabular-nums"
                      value={binding.b2}
                      disabled={disabled || saving}
                      onChange={(e) => setKeyUsage(idx, Number(e.target.value))}
                    >
                      {HID_KEY_OPTIONS.map((k) => (
                        <option key={k.usage} value={k.usage}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="card-footer">
        <span className={`status-note ${!validLeftClick || isDirty ? 'unsaved' : ''}`}>
          {!validLeftClick
            ? t.buttons.leftRequiredHint
            : isDirty
              ? t.dpi.unsavedNote
              : t.dpi.syncedNote}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled || saving || !isDirty || !validLeftClick}
          onClick={() => void onApply(draft)}
        >
          {saving ? t.applying : t.apply}
        </button>
      </footer>
    </section>
  );
}
