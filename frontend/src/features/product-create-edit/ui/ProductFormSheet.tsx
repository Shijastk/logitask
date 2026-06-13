import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/shared/api";
import { useCategories } from "@/entities/category";
import type { Product, ProductCreate } from "@/entities/product";
import {
  Button,
  ConfirmDialog,
  Input,
  Label,
  MultiImageUpload,
  Select,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Spinner,
  Textarea,
  toast,
  type GalleryEntry,
} from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import {
  productFormSchema,
  toFormValues,
  toPayload,
  type ProductFormValues,
} from "../model/productFormSchema";
import {
  useCreateProduct,
  useSaveProductImages,
  useUpdateProduct,
} from "../api/mutations";

/** Build the initial sortable entries from a product's persisted gallery. */
function toGalleryEntries(product?: Product): GalleryEntry[] {
  if (!product) return [];
  return product.images
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((img) => ({
      key: `existing-${img.id}`,
      kind: "existing",
      id: img.id,
      url: img.url,
    }));
}

interface ProductFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present → edit that product; absent → create a new one. */
  product?: Product;
}

export function ProductFormSheet({
  open,
  onOpenChange,
  product,
}: ProductFormSheetProps) {
  const isEdit = product !== undefined;
  const categoriesQuery = useCategories();

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const { saveImages } = useSaveProductImages();
  const [savingImages, setSavingImages] = useState(false);
  const submitting =
    createMutation.isPending || updateMutation.isPending || savingImages;

  const [gallery, setGallery] = useState<GalleryEntry[]>(() =>
    toGalleryEntries(product)
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // The image ids the gallery started with — used to detect deletions/reorders
  // and to drive the reconciliation on save.
  const initialImageIds = (product?.images ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((img) => img.id);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toFormValues(product),
    mode: "onBlur",
  });

  // Reseed the form each time the sheet opens (or switches between products) so
  // create/edit never inherit stale values or a stale dirty state.
  useEffect(() => {
    if (!open) return;
    reset(toFormValues(product));
    setGallery(toGalleryEntries(product));
    setFormError(null);
  }, [open, product, reset]);

  // The gallery is dirty if any new file was added, an existing image removed,
  // or the order of existing images changed.
  const currentExistingIds = gallery
    .filter((e) => e.kind === "existing")
    .map((e) => (e as Extract<GalleryEntry, { kind: "existing" }>).id);
  const mediaDirty =
    gallery.some((e) => e.kind === "new") ||
    currentExistingIds.length !== initialImageIds.length ||
    currentExistingIds.some((id, i) => id !== initialImageIds[i]);
  const dirty = isDirty || mediaDirty;

  // Warn before a full page unload while there are unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function requestClose() {
    if (submitting) return;
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onOpenChange(false);
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const payload: ProductCreate = toPayload(values);

    try {
      let saved: Product;
      if (isEdit) {
        saved = await updateMutation.mutateAsync({
          id: product.id,
          payload,
        });
      } else {
        saved = await createMutation.mutateAsync(payload);
      }

      if (mediaDirty) {
        setSavingImages(true);
        await saveImages(saved.id, gallery, initialImageIds);
      }

      onOpenChange(false);
      toast.success(isEdit ? "Changes saved" : "Product created", {
        description: isEdit
          ? `${saved.name} was updated.`
          : `${saved.name} was added to your catalog.`,
      });
    } catch (error) {
      // A duplicate SKU is the one error worth pinning to its field; everything
      // else surfaces as a form-level banner.
      if (error instanceof ApiError && error.status === 409) {
        setError("sku", { type: "server", message: error.detail });
      } else if (error instanceof ApiError) {
        setFormError(error.detail);
      } else {
        setFormError("Something went wrong while saving. Please try again.");
      }
    } finally {
      setSavingImages(false);
    }
  });

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose();
        }}
      >
        <SheetContent
          className="sm:max-w-xl"
          onInteractOutside={(event) => {
            event.preventDefault();
            requestClose();
          }}
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            requestClose();
          }}
        >
          <SheetHeader>
            <SheetTitle>{isEdit ? "Edit product" : "New product"}</SheetTitle>
            <SheetDescription>
              {isEdit
                ? "Update the details for this product."
                : "Add a product to your catalog."}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={onSubmit}
            className="flex min-h-0 flex-1 flex-col"
            noValidate
          >
            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-5">
              {formError ? (
                <p
                  role="alert"
                  className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger"
                >
                  {formError}
                </p>
              ) : null}

              <Section title="Basics">
                <Field
                  label="Name"
                  htmlFor="product-name"
                  error={errors.name?.message}
                  required
                >
                  <Input
                    id="product-name"
                    placeholder="Aurora Wireless Headphones"
                    aria-invalid={Boolean(errors.name)}
                    {...register("name")}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="SKU"
                    htmlFor="product-sku"
                    error={errors.sku?.message}
                    required
                  >
                    <Input
                      id="product-sku"
                      placeholder="AUR-WH-001"
                      aria-invalid={Boolean(errors.sku)}
                      {...register("sku")}
                    />
                  </Field>

                  <Field
                    label="Category"
                    htmlFor="product-category"
                    error={errors.categoryId?.message}
                  >
                    <Controller
                      control={control}
                      name="categoryId"
                      render={({ field }) => (
                        <Select
                          id="product-category"
                          disabled={categoriesQuery.isLoading}
                          aria-invalid={Boolean(errors.categoryId)}
                          value={field.value}
                          onValueChange={(value) => field.onChange(String(value))}
                          options={[
                            { value: "", label: "Uncategorized" },
                            ...(categoriesQuery.data?.map((category) => ({
                              value: String(category.id),
                              label: category.name,
                            })) ?? []),
                          ]}
                        />
                      )}
                    />
                  </Field>
                </div>

                <Field
                  label="Description"
                  htmlFor="product-description"
                  error={errors.description?.message}
                >
                  <Textarea
                    id="product-description"
                    rows={4}
                    placeholder="Short summary shown on the product page."
                    aria-invalid={Boolean(errors.description)}
                    {...register("description")}
                  />
                </Field>

                <Field
                  label="Status"
                  htmlFor="product-status"
                  error={errors.status?.message}
                >
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <Select
                        id="product-status"
                        aria-invalid={Boolean(errors.status)}
                        value={field.value}
                        onValueChange={field.onChange}
                        options={[
                          { value: "draft", label: "Draft" },
                          { value: "active", label: "Active" },
                          { value: "archived", label: "Archived" },
                        ]}
                      />
                    )}
                  />
                </Field>
              </Section>

              <Section title="Pricing & inventory">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field
                    label="Price"
                    htmlFor="product-price"
                    error={errors.price?.message}
                    required
                  >
                    <Input
                      id="product-price"
                      inputMode="decimal"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.price)}
                      {...register("price")}
                    />
                  </Field>

                  <Field
                    label="Cost"
                    htmlFor="product-cost"
                    error={errors.cost?.message}
                  >
                    <Input
                      id="product-cost"
                      inputMode="decimal"
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.cost)}
                      {...register("cost")}
                    />
                  </Field>

                  <Field
                    label="Currency"
                    htmlFor="product-currency"
                    error={errors.currency?.message}
                  >
                    <Input
                      id="product-currency"
                      maxLength={3}
                      className="uppercase"
                      placeholder="USD"
                      aria-invalid={Boolean(errors.currency)}
                      {...register("currency")}
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Stock quantity"
                    htmlFor="product-stock"
                    error={errors.stockQuantity?.message}
                  >
                    <Input
                      id="product-stock"
                      inputMode="numeric"
                      placeholder="0"
                      aria-invalid={Boolean(errors.stockQuantity)}
                      {...register("stockQuantity")}
                    />
                  </Field>

                  <Field
                    label="Low-stock threshold"
                    htmlFor="product-threshold"
                    error={errors.lowStockThreshold?.message}
                    hint="Flag the product as low stock at or below this level."
                  >
                    <Input
                      id="product-threshold"
                      inputMode="numeric"
                      placeholder="5"
                      aria-invalid={Boolean(errors.lowStockThreshold)}
                      {...register("lowStockThreshold")}
                    />
                  </Field>
                </div>
              </Section>

              <Section title="Media">
                <MultiImageUpload
                  entries={gallery}
                  onChange={setGallery}
                  disabled={submitting}
                />
              </Section>
            </div>

            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                onClick={requestClose}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? <Spinner /> : null}
                {isEdit ? "Save changes" : "Create product"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        title="Discard changes?"
        description="You have unsaved changes. If you leave now, they'll be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => {
          setConfirmDiscard(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

function Field({ label, htmlFor, error, hint, required, children }: FieldProps) {
  const describedBy = error
    ? `${htmlFor}-error`
    : hint
      ? `${htmlFor}-hint`
      : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </Label>
      <div aria-describedby={describedBy}>{children}</div>
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className={cn("text-xs text-danger")}
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
