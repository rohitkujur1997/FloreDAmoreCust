import { z } from "zod";

export const customerProfileSchema = z.object({
  firstName: z.string().trim().min(2, "First name is required").max(50),
  lastName: z.string().trim().max(50).optional(),
  phone: z.string().trim().max(20).optional(),
  dateOfBirth: z.string().optional(),
  marketingConsent: z.boolean(),
  pushNotificationsEnabled: z.boolean(),
});
