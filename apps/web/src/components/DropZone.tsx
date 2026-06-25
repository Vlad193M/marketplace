import { useRef, useState, type ReactNode } from 'react';
import { IMAGE_ACCEPT } from '../lib/images';

interface DropZoneProps {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  hint?: ReactNode;
}

/** A drag-and-drop zone plus a "Choose files" button for selecting images.
 * Purely presentational: it hands the picked File list to the parent, which
 * decides what to do with them. */
export function DropZone({ onFiles, disabled = false, hint }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const pick = (list: FileList | null) => {
    if (list && list.length > 0) {
      onFiles(Array.from(list));
    }
  };

  return (
    <div
      className={`dropzone${over ? ' dropzone--over' : ''}${disabled ? ' dropzone--disabled' : ''}`}
      onDragOver={(event) => {
        if (!disabled) {
          event.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (!disabled) {
          pick(event.dataTransfer.files);
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files);
          // Reset so picking the same file again still fires onChange.
          event.target.value = '';
        }}
      />
      <p className="dropzone__lead">Drag photos here</p>
      <button
        type="button"
        className="btn btn--ghost"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        Choose files
      </button>
      {hint && <p className="dropzone__hint">{hint}</p>}
    </div>
  );
}
