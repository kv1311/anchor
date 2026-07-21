import "dotenv/config";
import { buildApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3001);

async function start() {
  const app = await buildApp();

  try {
    await app.listen({
      host: "0.0.0.0",
      port: PORT,
    });

    console.log(`🚀 Anchor Server running on ${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();