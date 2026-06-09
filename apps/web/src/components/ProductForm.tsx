import { useState } from 'react';
import { createProductSchema } from '@marketplace/shared';
import type { CreateProductInput, CategoryDto } from '@marketplace/shared';
import { validate, type FieldErrors } from '../lib/validation';

export interface ProductFormInitial {
  title: string;
  description: string;
  priceCents: number;
  stock: number;
  categoryId: string;
}

interface ProductFormProps {
  categories: CategoryDto[];
  /** Pre-filled values when editing; omit for a blank create form. */
  initial?: ProductFormInitial;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (input: CreateProductInput) => void;
  onCancel?: () => void;
}

/** Shared create/edit form. Prices are entered in dollars for usability and
 * converted to integer cents before validation against the shared schema. */
export function ProductForm({
  categories,
  initial,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [price, setPrice] = useState(initial ? (initial.priceCents / 100).toFixed(2) : '');
  const [stock, setStock] = useState(initial ? String(initial.stock) : '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const priceCents = Math.round(Number(price) * 100);
    const result = validate(createProductSchema, {
      title,
      description,
      priceCents: Number.isFinite(priceCents) ? priceCents : NaN,
      stock: Number(stock),
      categoryId,
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.data);
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span>Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
        {errors.title && <small className="field__error">{errors.title}</small>}
      </label>
      <label className="field">
        <span>Description</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        {errors.description && <small className="field__error">{errors.description}</small>}
      </label>
      <div className="form__row">
        <label className="field">
          <span>Price (USD)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          {errors.priceCents && <small className="field__error">{errors.priceCents}</small>}
        </label>
        <label className="field">
          <span>Stock</span>
          <input
            type="number"
            min={0}
            step="1"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
          {errors.stock && <small className="field__error">{errors.stock}</small>}
        </label>
      </div>
      <label className="field">
        <span>Category</span>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Select a category…</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.categoryId && <small className="field__error">{errors.categoryId}</small>}
      </label>
      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
