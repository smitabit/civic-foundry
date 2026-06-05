import * as dotenv from "dotenv";
import { resolve } from "path";

dotenv.config({ path: resolve(process.cwd(), ".env.local") });

import { refreshAllCitySignals } from "../signal-refresh.js";

async function main(): Promise<void> {
	console.log(`[${new Date().toISOString()}] Starting weekly signal refresh…`);
	const result = await refreshAllCitySignals();
	console.log(JSON.stringify(result, null, 2));
}

main().catch((e) => {
	console.error(e);
	process.exitCode = 1;
});
