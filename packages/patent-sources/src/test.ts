import { config } from "dotenv";
import path from "node:path";

config({ path: path.resolve(process.cwd(), "../../apps/backend/.env") });

// dynamic import — this line only runs when actually reached, after config() above has already run
const { bigqueryPatentsClient } = await import("./clients/bigquery-patents.client.js");

// const results = await bigqueryPatentsClient.search("color changing water bottle temperature");
const results = await bigqueryPatentsClient.search("battery");

console.log(JSON.stringify(results, null, 2));
