import React from "react";
import { cn } from "../utils/cn";

interface ModalProps {
  onClose: () => void;
  closeOnBackdrop?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const Modal = ({
  onClose,
  closeOnBackdrop = true,
  className,
  children,
}: ModalProps) => (
  <div
    className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
    onClick={closeOnBackdrop ? onClose : undefined}
    role="dialog"
  >
    <div
      className={cn(
        `bg-zinc-900 border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden`,
        className && className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  </div>
);
