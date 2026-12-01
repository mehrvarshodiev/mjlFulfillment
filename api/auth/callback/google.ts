import { authHandler } from "../../../src/server/auth-handler.js";

// Better Auth reads the raw request body itself.
export const config = {
  api: {
    bodyParser: false
  }
};

export default authHandler;
