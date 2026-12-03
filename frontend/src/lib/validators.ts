import { z } from "zod";

export const PlanTypeSchema = z.enum(["ONE_TIME_WEEKLY", "FOUR_WEEK_MONTHLY"]);
export type PlanType = z.infer<typeof PlanTypeSchema>;

export const AddonFrequencySchema = z.enum(["ONCE", "ALL_FOUR_WEEKS"]);
export type AddonFrequency = z.infer<typeof AddonFrequencySchema>;

export const SubstitutionPreferenceSchema = z.enum([
  "CALL_APPROVE",
  "AUTO_REFUND",
]);
export type SubstitutionPreference = z.infer<
  typeof SubstitutionPreferenceSchema
>;

export const PaymentGatewaySchema = z.enum(["PAYSTACK", "FLUTTERWAVE"]);
export type PaymentGateway = z.infer<typeof PaymentGatewaySchema>;

export const StockStatusSchema = z.enum([
  "IN_STOCK",
  "LIMITED",
  "OUT_OF_STOCK",
]);
export type StockStatus = z.infer<typeof StockStatusSchema>;

export const FulfilmentStatusSchema = z.enum([
  "SCHEDULED",
  "PAUSED",
  "LOCKED_FOR_PROCUREMENT",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
]);
export type FulfilmentStatus = z.infer<typeof FulfilmentStatusSchema>;

export const CheckoutFormSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name."),
    phone: z
      .string()
      .trim()
      .min(8, "Please enter a valid Nigerian phone number."),
    email: z.string().trim().email("Please enter a valid email address."),
    isGift: z.boolean(),
    recipientName: z.string().trim().optional(),
    recipientPhone: z.string().trim().optional(),
    giftNote: z.string().trim().max(240).optional(),
    zoneId: z.string().min(1, "Please select an Abuja delivery zone."),
    streetAddress: z
      .string()
      .trim()
      .min(5, "Please enter your street address and house or flat number."),
    landmark: z.string().trim().min(2, "Please enter the nearest landmark."),
    gatePassNote: z.string().trim().max(200).optional(),
    produceHandlingNote: z.string().trim().max(280).optional(),
    slotId: z.string().min(1, "Please select an open Abuja delivery window."),
    substitutionPreference: SubstitutionPreferenceSchema,
    gateway: PaymentGatewaySchema,
    acceptedPolicy: z.literal(true, {
      errorMap: () => ({
        message:
          "You must agree to the Thursday 6:00 PM WAT cut-off and cancellation policy.",
      }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.isGift) {
      if (!data.recipientName || data.recipientName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["recipientName"],
          message: "Please enter the gift recipient's full name.",
        });
      }
      if (!data.recipientPhone || data.recipientPhone.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["recipientPhone"],
          message: "Please enter the gift recipient's Abuja phone number.",
        });
      }
    }
  });

export type CheckoutFormValues = z.infer<typeof CheckoutFormSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});
export type LoginFormValues = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().min(8, "Enter a valid +234 phone number."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});
export type RegisterFormValues = z.infer<typeof RegisterSchema>;

export const AddressFormSchema = z.object({
  label: z.string().trim().min(2, "Enter a label (e.g., Home, Maitama)."),
  zoneId: z.string().min(1, "Select an Abuja delivery zone."),
  streetAddress: z.string().trim().min(5, "Enter your street address."),
  landmark: z.string().trim().min(2, "Enter the nearest landmark."),
  gatePassNote: z.string().trim().max(200).optional(),
  produceHandlingNote: z.string().trim().max(280).optional(),
  isDefault: z.boolean().optional(),
});
export type AddressFormValues = z.infer<typeof AddressFormSchema>;
