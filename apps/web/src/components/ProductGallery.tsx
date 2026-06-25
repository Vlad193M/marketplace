import { useState } from 'react';
import type { ProductImageDto } from '@marketplace/shared';
import { resolveImageUrl } from '../lib/images';

/** Product-detail gallery: a large cover image with a thumbnail strip; click a
 * thumbnail to switch the main image. Falls back to a placeholder when the
 * product has no photos, so the layout never collapses. */
export function ProductGallery({ images, title }: { images: ProductImageDto[]; title: string }) {
  const cover = images.find((image) => image.isCover) ?? images[0];
  const [activeId, setActiveId] = useState(cover?.id);
  const active = images.find((image) => image.id === activeId) ?? cover;

  if (!active) {
    return (
      <div className="gallery gallery--empty">
        <div className="gallery__main gallery__placeholder">
          <span>No photos yet</span>
        </div>
      </div>
    );
  }

  return (
    <div className="gallery">
      <div className="gallery__main">
        <img src={resolveImageUrl(active.url)} alt={title} />
      </div>
      {images.length > 1 && (
        <ul className="gallery__thumbs">
          {images.map((image) => (
            <li key={image.id}>
              <button
                type="button"
                className={`gallery__thumb${image.id === active.id ? ' is-active' : ''}`}
                aria-label={`Show photo ${image.position + 1}`}
                aria-pressed={image.id === active.id}
                onClick={() => setActiveId(image.id)}
              >
                <img src={resolveImageUrl(image.url)} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
