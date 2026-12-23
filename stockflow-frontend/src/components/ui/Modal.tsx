import {
    useEffect,
    useId,
    useRef,
    type ReactNode,
} from "react";

import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export type ModalSize =
    | "sm"
    | "md"
    | "lg"
    | "xl";

export interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: ModalSize;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    busy?: boolean;
}

export default function Modal({
                                  open,
                                  onClose,
                                  title,
                                  description,
                                  children,
                                  footer,
                                  size = "md",
                                  closeOnBackdrop = true,
                                  closeOnEscape = true,
                                  busy = false,
                              }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={
                description ? descriptionId : undefined
            }
            aria-busy={busy}
            className={cn(
                "sf-modal",
                `sf-modal--${size}`
            )}
            onCancel={(event) => {
                event.preventDefault();

                if (closeOnEscape && !busy) {
                    onClose();
                }
            }}
            onClick={(event) => {
                if (
                    event.target === event.currentTarget &&
                    closeOnBackdrop &&
                    !busy
                ) {
                    const rect =
                        event.currentTarget.getBoundingClientRect();

                    const outside =
                        event.clientX < rect.left ||
                        event.clientX > rect.right ||
                        event.clientY < rect.top ||
                        event.clientY > rect.bottom;

                    if (outside) onClose();
                }
            }}
        >
            <div className="sf-modal-header">
                <div>
                    <h2
                        id={titleId}
                        className="sf-modal-title"
                    >
                        {title}
                    </h2>

                    {description && (
                        <p
                            id={descriptionId}
                            className="sf-modal-description"
                        >
                            {description}
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    className="sf-icon-button"
                    onClick={onClose}
                    disabled={busy}
                    aria-label="Close dialog"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="sf-modal-body">
                {children}
            </div>

            {footer && (
                <div className="sf-modal-footer">
                    {footer}
                </div>
            )}
        </dialog>
    );
}