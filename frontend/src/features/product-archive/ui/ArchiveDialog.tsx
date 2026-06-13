import { useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, toast } from "@/shared/ui";
import type { Product } from "@/entities/product";
import { useArchiveProduct } from "../api/useArchiveProduct";

interface ArchiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function ArchiveDialog({ open, onOpenChange, product }: ArchiveDialogProps) {
  const archive = useArchiveProduct();
  const [error, setError] = useState<string | null>(null);

  // Clear any stale error whenever the dialog is (re)opened for a product.
  useEffect(() => {
    if (open) setError(null);
  }, [open, product]);

  function handleConfirm() {
    if (!product) return;
    setError(null);
    const name = product.name;
    archive.mutate(product.id, {
      onSuccess: () => {
        onOpenChange(false);
        toast.success("Product archived", {
          description: `${name} was moved to archived.`,
        });
      },
      onError: (err) =>
        setError(
          err instanceof ApiError
            ? err.detail
            : "Couldn't archive this product. Please try again."
        ),
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Archive product?"
      description={
        product ? (
          <>
            <span className="font-medium text-foreground">{product.name}</span>{" "}
            will be moved to archived and hidden from active listings. You can
            restore it later by editing its status.
          </>
        ) : null
      }
      confirmLabel="Archive"
      cancelLabel="Cancel"
      tone="danger"
      loading={archive.isPending}
      error={error}
      onConfirm={handleConfirm}
    />
  );
}
