import { createApp } from "./app.js";
const { app, db } = createApp(undefined, { seedDemo: false });
const port = Number(process.env.PORT) || 3001;
const server = app.listen(port, "127.0.0.1", () =>
  console.log(`Kariyerly API: http://127.0.0.1:${port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );
