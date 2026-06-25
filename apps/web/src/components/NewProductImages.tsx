import { MAX_IMAGES_PER_PRODUCT, validateImageFile } from '../lib/images';
import { DropZone } from './DropZone';

/** A photo staged in the create form, previewed locally before the product
 * exists. The first item in the list is the cover. */
export interface StagedImage {
  key: string;
  file: File;
  previewUrl: string;
}

interface NewProductImagesProps {
  value: StagedImage[];
  onChange: (next: StagedImage[]) => void;
  /** Upload progress (0–100) per staged key, shown after the product is created. */
  progressByKey?: Record<string, number>;
  /** True while the staged files are being uploaded post-create. */
  uploading?: boolean;
  onError?: (message: string) => void;
}

/**
 * Image picker for the create form. Files are staged with instant previews
 * before any upload; the seller can reorder them (the first is the cover),
 * choose a different cover, or remove them. The actual upload happens after the
 * product is created (the parent drives it and feeds progress back here).
 */
export function NewProductImages({
  value,
  onChange,
  progressByKey,
  uploading = false,
  onError,
}: NewProductImagesProps) {
  const slotsLeft = MAX_IMAGES_PER_PRODUCT - value.length;

  const addFiles = (files: File[]) => {
    if (files.length > slotsLeft) {
      onError?.(
        `You can add ${Math.max(0, slotsLeft)} more photo(s) — up to ${MAX_IMAGES_PER_PRODUCT}.`,
      );
      return;
    }
    const staged: StagedImage[] = [];
    for (const file of files) {
      const message = validateImageFile(file);
      if (message) {
        onError?.(message);
        return;
      }
      staged.push({
        key: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    onChange([...value, ...staged]);
  };

  const removeAt = (index: number) => {
    const item = value[index];
    if (!item) return;
    URL.revokeObjectURL(item.previewUrl);
    onChange(value.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    const next = [...value];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    onChange(next);
  };

  const makeCover = (index: number) => {
    if (index <= 0) return;
    const next = [...value];
    const item = next[index];
    if (!item) return;
    next.splice(index, 1);
    next.unshift(item);
    onChange(next);
  };

  return (
    <div className="img-editor">
      <DropZone
        onFiles={addFiles}
        disabled={uploading || slotsLeft <= 0}
        hint={
          slotsLeft > 0
            ? `JPEG, PNG, or WebP · up to 5 MB · the first photo is the cover`
            : `Maximum of ${MAX_IMAGES_PER_PRODUCT} photos reached`
        }
      />

      {value.length > 0 && (
        <ul className="img-grid">
          {value.map((item, index) => {
            const progress = progressByKey?.[item.key];
            return (
              <li key={item.key} className={`img-tile${index === 0 ? ' img-tile--cover' : ''}`}>
                <div className="img-tile__media">
                  <img src={item.previewUrl} alt="" draggable={false} />
                  {index === 0 && <span className="img-tile__badge">Cover</span>}
                  {uploading && progress !== undefined && (
                    <div className="img-tile__progress" aria-hidden="true">
                      <span style={{ width: `${progress}%` }} />
                    </div>
                  )}
                </div>
                <div className="img-tile__actions">
                  {uploading ? (
                    <span className="img-tile__status">
                      {progress !== undefined ? `Uploading… ${progress}%` : 'Waiting…'}
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn--ghost btn--xs"
                        disabled={index === 0}
                        onClick={() => makeCover(index)}
                      >
                        {index === 0 ? 'Cover' : 'Make cover'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Move left"
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Move right"
                        disabled={index === value.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        ▶
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        aria-label="Remove photo"
                        onClick={() => removeAt(index)}
                      >
                        ✕
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
