import { buildBrief } from "../src/ask/brief.js";
import { askCloudflare } from "../src/server/cloudflare.js";
import { handleAsk } from "../src/server/handleAsk.js";
import { visitorLimit } from "../src/server/visitorLimit.js";

export const config = { maxDuration: 30 };

// Both are set in Vercel. Without them, visitors get the written answers.
const stream = askCloudflare(buildBrief(), {
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  token: process.env.CLOUDFLARE_API_TOKEN,
});

const allow = visitorLimit();

export async function POST(request: Request) {
  return handleAsk(request, { stream, allow });
}
