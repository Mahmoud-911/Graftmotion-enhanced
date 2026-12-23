import { z } from "zod";
const short = z.string().trim().min(1).max(120);
export const briefSchema = z.object({
  name: short,
  email: z.string().trim().email().max(254),
  type: short,
  budget: short,
  duration: short,
  deadline: short,
  message: z.string().trim().min(10).max(3000),
  website: z.literal(""),
});
export type Brief = Omit<z.infer<typeof briefSchema>, "website"> & {
  id: string;
  time: number;
  read: boolean;
};
export type Day = {
  date: string;
  views: number;
  projects: Record<string, { title: string; plays: number; seconds: number }>;
};
export type EventData =
  | { kind: "visit" }
  | { kind: "video"; src: string; plays: 0 | 1; seconds: number };
