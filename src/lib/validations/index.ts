import { z } from 'zod';
import { MAX_PRODUCT_IMAGES } from '@/lib/product-images';

// Emails are trimmed and lowercased before checking: "Ade@Gmail.com " is the same account as ade@gmail.com.
const emailField = z.string().trim().toLowerCase().email('Invalid email address');
// Names: letters (any language), spaces, hyphens and apostrophes, like "Ade-Ola", "Mary Jane" or "O'Brien".
const nameField = (required: string) => z.string().trim().min(1, required).max(60, 'Keep it under 60 characters')
  .regex(/^[\p{L}][\p{L}\p{M} .'’-]*$/u, 'Use letters, spaces, hyphens or apostrophes');

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  firstName: nameField('First name is required'),
  lastName: nameField('Last name is required'),
  email: emailField,
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Z]/, 'Must include uppercase')
    .regex(/[a-z]/, 'Must include lowercase')
    .regex(/[0-9]/, 'Must include number')
    .regex(/[^A-Za-z0-9]/, 'Must include special character'),
  phoneNumber: z
    .string()
    .min(10, 'Minimum 10 digits')
    .max(15, 'Maximum 15 digits')
    .regex(/^[0-9]+$/, 'Numbers only'),
  country: z.string().optional(),
  sector: z.string().optional(),
});

/** Longest descriptions, in characters (the server and database use the same limits). */
export const PRODUCT_DESCRIPTION_MAX = 1000;
export const BUSINESS_DESCRIPTION_MAX = 500;
const productDescription = z.string().max(PRODUCT_DESCRIPTION_MAX, 'Keep the description to 1,000 characters or fewer');
const businessDescription = z.string().max(BUSINESS_DESCRIPTION_MAX, 'Keep the description to 500 characters or fewer');

export const registerBusinessSchema = z.object({
  name: z.string().min(1, 'Business name is required').max(60, 'Keep the business name to 60 characters or fewer'),
  description: businessDescription.optional(),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .max(50, 'Slug must be at most 50 characters')
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and single hyphens between words (e.g. green-harvest)',
    ),
});

export const updateSettingsSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  description: businessDescription.optional(),
  themeColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color (e.g. #16a34a)')
    .optional(),
});

export const themeColorSchema = z.object({
  themeColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color (e.g. #16a34a)'),
});

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  type: z.string().optional(),
  description: productDescription.optional(),
  category: z.number().optional(),
  /** Photos in order, cover first. The edit form sends them only when the seller changed them. */
  images: z.array(z.string().url('Must be a valid URL')).max(MAX_PRODUCT_IMAGES).optional(),
  status: z.enum(['COMING_SOON', 'IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK']).optional(),
});

export const quickProductSchema = z.object({
  name: z.string().trim().min(1, 'Give your product a name'),
  description: productDescription.optional(),
  category: z.number().optional(),
  images: z.array(z.string().url('Must be a valid URL')).max(MAX_PRODUCT_IMAGES).optional(),
  unitName: z.string().trim().min(1, 'Say how it is sold, like Bag or Kg'),
  price: z.number({ message: 'Enter a price' }).positive('Price must be more than 0'),
  stock: z.number({ message: 'Enter a number' }).min(0, 'Stock cannot be negative').optional(),
});

export const addPriceSchema = z.object({
  unitName: z.string().min(1, 'Unit name is required (e.g. Bag, Carton, Piece)'),
  price: z.number().positive('Price must be greater than 0'),
  currency: z.enum(['NGN', 'USD']),
  conversionFactor: z.number().positive('Conversion factor must be greater than 0').optional(),
});

export const inviteTeammateSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'MEMBER']),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

export const deliveryLocationSchema = z.object({
  location: z.string().min(1, 'Location is required'),
  amount: z.number().positive('Amount must be positive'),
});

export const checkoutSchema = z.object({
  orderType: z.enum(['PICKUP', 'DELIVERY']),
  locationId: z.number().optional(),
  courierRequestToken: z.string().optional(),
  courierServiceCode: z.string().optional(),
  courierId: z.number().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be numeric'),
  newPassword: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Z]/, 'Must include uppercase')
    .regex(/[a-z]/, 'Must include lowercase')
    .regex(/[0-9]/, 'Must include number'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type RegisterBusinessFormValues = z.infer<typeof registerBusinessSchema>;
export type UpdateSettingsFormValues = z.infer<typeof updateSettingsSchema>;
export type ThemeColorFormValues = z.infer<typeof themeColorSchema>;
export type CreateProductFormValues = z.infer<typeof createProductSchema>;
export type QuickProductFormValues = z.infer<typeof quickProductSchema>;
export type InviteTeammateFormValues = z.infer<typeof inviteTeammateSchema>;
export type AcceptInviteFormValues = z.infer<typeof acceptInviteSchema>;
export type DeliveryLocationFormValues = z.infer<typeof deliveryLocationSchema>;
export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
export type AddPriceFormValues = z.infer<typeof addPriceSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
