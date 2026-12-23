import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";

import Modal from "./Modal";
import Button from "./Button";

export interface ConfirmDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    title: string;
    description: ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: "danger" | "primary";
    loading?: boolean;
}

export default function ConfirmDialog({
                                          open,
                                          onClose,
                                          onConfirm,
                                          title,
                                          description,
                                          confirmText = "Confirm",
                                          cancelText = "Cancel",
                                          variant = "danger",
                                          loading = false,
                                      }: ConfirmDialogProps) {
    const Icon =
        variant === "danger" ? AlertTriangle : Info;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            size="sm"
            busy={loading}
            closeOnBackdrop={false}
            footer={
                <>
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={loading}
                    >
                        {cancelText}
                    </Button>

                    <Button
                        variant={variant}
                        loading={loading}
                        onClick={() => {
                            void onConfirm();
                        }}
                    >
                        {confirmText}
                    </Button>
                </>
            }
        >
            <div className="sf-confirm-content">
                <div
                    className={
                        `sf-confirm-icon sf-confirm-icon--${variant}`
                    }
                >
                    <Icon size={25} aria-hidden="true" />
                </div>

                <div className="sf-confirm-description">
                    {description}
                </div>
            </div>
        </Modal>
    );
}