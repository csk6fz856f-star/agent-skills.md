// The contract between the feeder agent (or any other agent) and the outfit
// agent. Messages are JSON files dropped into the queue directory.

import { z } from "zod";
import { GARMENTS, STYLES } from "./catalog";

export const outfitRequestSchema = z.object({
  type: z.literal("outfit"),
  id: z.string().min(1).max(80).optional(),
  // a single style, "mix" for a fusion of two, or omit to follow preferences
  style: z.enum([...STYLES, "mix"]).optional(),
  bottom: z.enum(["jeans", "jogger"]).optional(),
  focus: z.enum(GARMENTS).optional(), // garment that gets the statement piece
  colorHint: z.string().max(40).optional(), // e.g. "navy", "olive", "rot"
  mood: z.string().max(120).optional(), // free text, ends up in the image prompt
  seed: z.number().int().optional(),
  count: z.number().int().min(1).max(6).default(1),
  photo: z.boolean().optional(), // ask for a photorealistic image (daily cap still applies)
});

export const linkRequestSchema = z.object({
  type: z.literal("link"),
  url: z.string().url(),
  note: z.string().max(500).optional(),
});

export const agentMessageSchema = z.discriminatedUnion("type", [
  outfitRequestSchema,
  linkRequestSchema,
]);

export type OutfitRequest = z.infer<typeof outfitRequestSchema>;
export type LinkRequest = z.infer<typeof linkRequestSchema>;
export type AgentMessage = z.infer<typeof agentMessageSchema>;
