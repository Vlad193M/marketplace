import { useState } from 'react';
import type { CreateProductInput, ProductDto } from '@marketplace/shared';
import { useCategories } from '../api/products';
import { useMyProducts } from '../api/seller';
import { useCreateProduct, useUpdateProduct, useDeleteProduct } from '../api/products';
import { useAddProductImage } from '../api/productImages';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import { resolveImageUrl } from '../lib/images';
import { ProductForm } from '../components/ProductForm';
import { NewProductImages, type StagedImage } from '../components/NewProductImages';
import { ProductImagesEditor } from '../components/ProductImagesEditor';
import { Loading, ErrorState, EmptyState } from '../components/states';

export function SellerDashboardPage() {
  const categoriesQuery = useCategories();
  const myProducts = useMyProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const addImage = useAddProductImage();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Photos staged in the create form, uploaded once the product exists.
  const [newImages, setNewImages] = useState<StagedImage[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadingImages, setUploadingImages] = useState(false);

  const categories = categoriesQuery.data ?? [];

  const resetStaged = () => {
    newImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setNewImages([]);
    setUploadProgress({});
    setUploadingImages(false);
  };

  const handleCreate = async (input: CreateProductInput) => {
    setError(null);
    try {
      const product = await createProduct.mutateAsync(input);
      // Upload staged photos in order; the first becomes the cover automatically.
      if (newImages.length > 0) {
        setUploadingImages(true);
        for (const staged of newImages) {
          await addImage.mutateAsync({
            productId: product.id,
            file: staged.file,
            onProgress: (percent) =>
              setUploadProgress((prev) => ({ ...prev, [staged.key]: percent })),
          });
        }
      }
      resetStaged();
    } catch (err) {
      setUploadingImages(false);
      setError(getErrorMessage(err, 'Could not create product'));
    }
  };

  const handleUpdate = async (id: string, input: CreateProductInput) => {
    setError(null);
    try {
      await updateProduct.mutateAsync({ id, input });
      setEditingId(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update product'));
    }
  };

  const handleDelete = async (product: ProductDto) => {
    setError(null);
    if (!window.confirm(`Delete "${product.title}"? This cannot be undone.`)) return;
    try {
      await deleteProduct.mutateAsync(product.id);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete product'));
    }
  };

  return (
    <section className="seller">
      <h1>Seller dashboard</h1>
      {error && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}

      <div className="seller__new">
        <h2>Add a product</h2>
        {categoriesQuery.isLoading ? (
          <Loading label="Loading categories…" />
        ) : (
          <>
            <ProductForm
              categories={categories}
              submitLabel="Create product"
              submitting={createProduct.isPending || uploadingImages}
              onSubmit={handleCreate}
            />
            <div className="seller__photos">
              <h3 className="seller__photos-head">Photos</h3>
              <NewProductImages
                value={newImages}
                onChange={setNewImages}
                progressByKey={uploadProgress}
                uploading={uploadingImages}
                onError={setError}
              />
            </div>
          </>
        )}
      </div>

      <div className="seller__list">
        <h2>Your products</h2>
        {myProducts.isLoading ? (
          <Loading label="Loading your products…" />
        ) : myProducts.isError ? (
          <ErrorState message={getErrorMessage(myProducts.error, 'Could not load your products')} />
        ) : !myProducts.data || myProducts.data.length === 0 ? (
          <EmptyState message="You have not listed any products yet." />
        ) : (
          <ul className="seller__products">
            {myProducts.data.map((product) =>
              editingId === product.id ? (
                <li key={product.id} className="seller__product seller__product--editing">
                  <h3>Editing: {product.title}</h3>
                  <ProductForm
                    categories={categories}
                    initial={{
                      title: product.title,
                      description: product.description,
                      priceCents: product.priceCents,
                      stock: product.stock,
                      categoryId: product.categoryId,
                    }}
                    submitLabel="Save changes"
                    submitting={updateProduct.isPending}
                    onSubmit={(input) => handleUpdate(product.id, input)}
                    onCancel={() => setEditingId(null)}
                  />
                  <div className="seller__photos">
                    <h4 className="seller__photos-head">Photos</h4>
                    <ProductImagesEditor productId={product.id} images={product.images} />
                  </div>
                </li>
              ) : (
                <li key={product.id} className="seller__product">
                  <div className="seller__product-info">
                    <div className="seller__product-thumb">
                      {product.coverImageUrl ? (
                        <img src={resolveImageUrl(product.coverImageUrl)} alt="" />
                      ) : (
                        <span className="seller__product-thumb-empty">No photo</span>
                      )}
                    </div>
                    <div className="seller__product-meta">
                      <strong>{product.title}</strong>
                      <span className="eyebrow">{product.category?.name ?? 'Uncategorized'}</span>
                      <span className="price">
                        {formatPrice(product.priceCents)} · {product.stock} in stock ·{' '}
                        {product.images.length} photo{product.images.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <div className="seller__product-actions">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => setEditingId(product.id)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => handleDelete(product)}
                      disabled={deleteProduct.isPending}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
