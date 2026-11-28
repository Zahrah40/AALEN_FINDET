import { z } from "zod";   //Zod to validate incoming data.

export const locationSchema = z.object({
  label: z.string().min(1).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const itemSchema = z.object({
  type: z.enum(["lost", "found"]),
  title: z.string().min(2).max(100),
  publicDescription: z.string().min(5).max(500),
  category: z.enum([
    "Electronics",
    "Key",
    "Clothing",
    "Bag",
    "Document",
    "Miscellaneous",
  ]),
  location: locationSchema,
});

export const matchSchema = z.object({
  description: z.string().min(3).max(500),
  category: z.string().optional(),
  location: locationSchema.optional(),
});

export const verificationSchema = z.object({
  itemId: z.string().min(1),
  answer: z.string().min(1).max(200),
});

export const messageSchema = z.object({
  sender: z.enum(["finder", "owner"]),
  text: z.string().min(1).max(1000),
});