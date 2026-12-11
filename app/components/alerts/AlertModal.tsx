"use client";

import { motion, AnimatePresence } from "motion/react";
import { AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/app/ui/button";

type AlertModalProps = {
  open: boolean;
  title: string;
  message: string;
  type: "success" | "error";
  onClose: () => void;
};

export default function AlertModal({
  open,
  title,
  message,
  type,
  onClose,
}: AlertModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="alert-modal"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center border border-gray-100"
          >
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
                type === "success" ? "bg-green-100" : "bg-red-100"
              }`}
            >
              {type === "success" ? (
                <CheckCircle className="h-12 w-12 text-green-600" />
              ) : (
                <AlertCircle className="h-12 w-12 text-red-600" />
              )}
            </div>

            <h3 className="text-2xl font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-600 mb-6">{message}</p>

            <Button
              type="button"
              onClick={onClose}
              className="w-full bg-[#2183AE] text-white hover:bg-[#1a6a8f] py-4 rounded-xl font-semibold"
            >
              Entendido
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}