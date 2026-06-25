import { useState } from 'react';
import type { ProductImageDto } from '@marketplace/shared';
import {
  useAddProductImage,
  useDeleteProductImage,
  useReorderProductImages,
  useSetCoverImage,
} from '../api/productImages';
import { getErrorMessage } from '../api/client';
import { MAX_IMAGES_PER_PRODUCT, resolveImageUrl, validateImageFile } from '../lib/images';
import { DropZone } from './DropZone';

/** A file being uploaded: shown with an instant local preview and a progress bar
 * until the server confirms it (then it appears via the refreshed `images`). */
interface PendingUpload {
  key: string;
  name: string;
  previewUrl: string;
  progress: number;
  error?: string;
}

/**
 * OLX-style image manager for an existing product. Drop or choose files to
 * upload (with a live preview + per-file progress); drag tiles — or use the
 * arrow buttons — to reorder; set any image as the cover; remove images. The
 * server is the source of truth; type/size are also checked here for fast
 * feedback.
 */
export function ProductImagesEditor({
  productId,
  images,
}: {
  productId: string;
  images: ProductImageDto[];
}) {
  const add = useAddProductImage();
  const remove = useDeleteProductImage();
  const setCover = useSetCoverImage();
  const reorder = useReorderProductImages();

  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const slotsLeft = MAX_IMAGES_PER_PRODUCT - images.length - pending.length;
  const busy = reorder.isPending || setCover.isPending || remove.isPending;

  const handleFiles = async (files: File[]) => {
    setError(null);
    if (files.length > slotsLeft) {
      setError(
        `You can add ${Math.max(0, slotsLeft)} more photo(s) — a product allows up to ${MAX_IMAGES_PER_PRODUCT}.`,
      );
      return;
    }
    for (const file of files) {
      const message = validateImageFile(file);
      if (message) {
        setError(message);
        return;
      }
    }

    // Upload one at a time so each file gets its own progress and the first
    // image of an empty product reliably becomes the cover.
    for (const file of files) {
      const key = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const previewUrl = URL.createObjectURL(file);
      setPending((list) => [...list, { key, name: file.name, previewUrl, progress: 0 }]);
      try {
        await add.mutateAsync({
          productId,
          file,
          onProgress: (percent) =>
            setPending((list) =>
              list.map((item) => (item.key === key ? { ...item, progress: percent } : item)),
            ),
        });
        setPending((list) => list.filter((item) => item.key !== key));
        URL.revokeObjectURL(previewUrl);
      } catch (err) {
        setPending((list) =>
          list.map((item) =>
            item.key === key ? { ...item, error: getErrorMessage(err, 'Upload failed') } : item,
          ),
        );
      }
    }
  };

  const runReorder = async (imageIds: string[]) => {
    setError(null);
    try {
      await reorder.mutateAsync({ productId, imageIds });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reorder photos'));
    }
  };

  const moveBy = (imageId: string, direction: -1 | 1) => {
    const ids = images.map((image) => image.id);
    const index = ids.indexOf(imageId);
    const target = index + direction;
    const current = ids[index];
    const swap = ids[target];
    if (current === undefined || swap === undefined) return;
    ids[index] = swap;
    ids[target] = current;
    void runReorder(ids);
  };

  const dropOnto = (targetId: string) => {
    const sourceId = dragId;
    setDragId(null);
    if (!sourceId || sourceId === targetId) return;
    const ids = images.map((image) => image.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;
    const moved = ids[from];
    if (moved === undefined) return;
    ids.splice(from, 1);
    ids.splice(to, 0, moved);
    void runReorder(ids);
  };

  const handleRemove = async (imageId: string) => {
    setError(null);
    try {
      await remove.mutateAsync({ productId, imageId });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not remove photo'));
    }
  };

  const handleSetCover = async (imageId: string) => {
    setError(null);
    try {
      await setCover.mutateAsync({ productId, imageId });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not set cover'));
    }
  };

  return (
    <div className="img-editor">
      <DropZone
        onFiles={handleFiles}
        disabled={slotsLeft <= 0}
        hint={
          slotsLeft > 0
            ? `JPEG, PNG, or WebP · up to 5 MB · ${slotsLeft} slot(s) left`
            : `Maximum of ${MAX_IMAGES_PER_PRODUCT} photos reached`
        }
      />

      {error && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}

      {(images.length > 0 || pending.length > 0) && (
        <ul className="img-grid">
          {images.map((image, index) => (
            <li
              key={image.id}
              className={`img-tile${image.isCover ? ' img-tile--cover' : ''}${dragId === image.id ? ' img-tile--dragging' : ''}`}
              draggable={!busy}
              onDragStart={() => setDragId(image.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => dropOnto(image.id)}
            >
              <div className="img-tile__media">
                <img src={resolveImageUrl(image.url)} alt="" draggable={false} />
                {image.isCover && <span className="img-tile__badge">Cover</span>}
              </div>
              <div className="img-tile__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  disabled={image.isCover || busy}
                  onClick={() => handleSetCover(image.id)}
                >
                  {image.isCover ? 'Cover' : 'Make cover'}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Move left"
                  disabled={index === 0 || busy}
                  onClick={() => moveBy(image.id, -1)}
                >
                  ◀
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Move right"
                  disabled={index === images.length - 1 || busy}
                  onClick={() => moveBy(image.id, 1)}
                >
                  ▶
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label="Remove photo"
                  disabled={busy}
                  onClick={() => handleRemove(image.id)}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}

          {pending.map((item) => (
            <li key={item.key} className="img-tile img-tile--pending">
              <div className="img-tile__media">
                <img src={item.previewUrl} alt="" draggable={false} />
                {!item.error && (
                  <div className="img-tile__progress" aria-hidden="true">
                    <span style={{ width: `${item.progress}%` }} />
                  </div>
                )}
              </div>
              <div className="img-tile__actions">
                {item.error ? (
                  <small className="field__error">{item.error}</small>
                ) : (
                  <span className="img-tile__status">Uploading… {item.progress}%</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
