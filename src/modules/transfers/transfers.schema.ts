import { z } from "zod";

export const payeeDocumentSchema = z
  .string()
  .trim()
  .min(1, "El documento es obligatorio")
  .max(20, "El documento no puede superar 20 caracteres");

const createTransferSchema = z.object({
  value: z
    .number()
    .positive("El valor debe ser mayor que cero")
    .multipleOf(0.01, "El valor admite máximo 2 decimales")
    .max(999999999999.99, "El valor es demasiado alto"),

  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, "La moneda debe contener exactamente 3 letras mayúsculas"),

  payeerDocument: payeeDocumentSchema,

  transferDate: z.iso.date({
    error: "La fecha debe tener un formato válido YYYY-MM-DD",
  }),
});

export default createTransferSchema