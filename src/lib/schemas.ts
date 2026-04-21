import { z } from 'zod';

export const RoleEnum = z.enum(['wholesaler', 'retailer', 'delivery', 'admin']);

export const SignupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character"),
  role: RoleEnum,
  phone: z.string().min(10, "Invalid phone number"),
  address: z.string().min(5, "Address must be descriptive"),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const ProductSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  basePrice: z.coerce.number().positive("Price must be positive"),
  stock: z.coerce.number().int().nonnegative("Stock cannot be negative"),
});

export const OrderSchema = z.object({
  wholesaler_id: z.string().uuid("Invalid wholesaler ID"),
  items: z.array(z.object({
    product_id: z.string().uuid("Invalid product ID"),
    quantity: z.number().int().positive("Quantity must be at least 1"),
  })).min(1, "At least one item is required"),
});

export const WalletTopupSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  payment_token: z.string().min(1, "Payment verification token required"),
});
