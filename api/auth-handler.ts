import type { IncomingMessage, ServerResponse } from "node:http";
import { authHandler } from "../src/server/auth-handler.js";

// Better Auth consumes the raw request body itself.
export const config = {
  api: {
    bodyParser: false
  }
};

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return authHandler(req, res);
}
