// Temporarily disabled until secure admin-session authentication is implemented.
export default function handler(_req, res) {
  return res.status(410).json({
    error: "Admin AI is temporarily disabled pending authentication."
  });
}
