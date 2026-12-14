import type { VercelRequest, VercelResponse } from "@vercel/node";

// Temporarily disabled until secure admin-session authentication is implemented.
export default function handler(_req: VercelRequest, res: VercelResponse) {
  return res.status(410).json({
    error: "Admin AI is temporarily disabled pending authentication."
  });
}
