import { Button, Modal } from "../../components/ui";

export type PendingProductAction = "simulate";

const ACTION_COPY: Record<
  PendingProductAction,
  { title: string; description: string }
> = {
  simulate: {
    title: "Simular aumento de costo",
    description:
      "El simulador funcional todavía no está disponible. En el próximo paso se incorporará esta operación.",
  },
};

interface PendingActionModalProps {
  action: PendingProductAction | null;
  productName?: string;
  onClose: () => void;
}

export function PendingActionModal({
  action,
  productName,
  onClose,
}: PendingActionModalProps) {
  const copy = action ? ACTION_COPY[action] : null;

  return (
    <Modal
      open={action !== null}
      title={copy?.title ?? "Acción no disponible"}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Entendido
        </Button>
      }
    >
      <p>
        {productName ? `${productName}. ` : ""}
        {copy?.description}
      </p>
    </Modal>
  );
}
