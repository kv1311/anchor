import { FastifyInstance } from "fastify";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async () => {
    return {
      status: "ok",
      service: "anchor-server",
      timestamp: new Date().toISOString(),
    };
  });
}