import { app } from "./app.js";

const PORT = 3001;

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log(`Server listening on http://localhost:${PORT}`);
});
