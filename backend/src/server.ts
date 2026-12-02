import "dotenv/config";
import app from "./app.ts";

// Temporal (used for every timestamp) is built into Node >= 26.8.2, so no polyfill is loaded
const PORT = Number(process.env.PORT ?? 3000);

app.listen(PORT, () => console.log(`IELTStudy API listening on port ${PORT}`));
