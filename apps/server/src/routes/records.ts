import { FastifyInstance } from "fastify";
import { z } from "zod";

import { RecordService } from "../services/record.service.js";

const createRecordSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string().optional(),
  purchaseDate: z.string().optional(),
  purchasePrice: z.number().optional(),
});

export async function recordRoutes(app: FastifyInstance) {
  app.get("/records", async () => {
    return RecordService.getAll();
  });

  app.post("/records", async (request, reply) => {
    const body = createRecordSchema.parse(request.body);

    const record = await RecordService.create(body);

    return reply.code(201).send(record);
  });
}