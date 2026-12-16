
import "dotenv/config";

import { buildApp } from "./app.js";
import { checkDatabaseConnection, pool } from "./db/index.js";

const app = buildApp();

const start = async () => {
  try {
    await checkDatabaseConnection();

    await app.listen({
      port: Number(process.env.PORT ?? 3000),
      host: "0.0.0.0",
    });
  } catch (error) {
    app.log.error(error);
    await app.close();
    await pool.end();
    process.exit(1);
  }
};

void start();
