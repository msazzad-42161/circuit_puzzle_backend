import { z } from "zod";

export const ComponentSchema = z.object({
  id: z.string(),
  type: z.enum(["battery", "ground", "led", "resistor"]),
  properties: z.record(z.union([z.string(), z.number()])),
});

export const ConnectionSchema = z.object({
  from: z.string().regex(/^[^:]+:[^:]+$/), // componentId:terminal
  to: z.string().regex(/^[^:]+:[^:]+$/),
});

export const CircuitSchema = z.object({
  components: z.array(ComponentSchema),
  connections: z.array(ConnectionSchema),
  puzzleId: z.string(),
});

export type Component = z.infer<typeof ComponentSchema>;
export type Connection = z.infer<typeof ConnectionSchema>;
export type Circuit = z.infer<typeof CircuitSchema>;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  message?: string;
}
