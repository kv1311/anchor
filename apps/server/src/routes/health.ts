import { FastifyInstance } from "fastify";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/", async () => ({
    status: "ok",
    service: "anchor-server",
    timestamp: new Date().toISOString(),
  }));
}