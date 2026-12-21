import 'dotenv/config';

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const WEB_ORIGIN = process.env.WEB_ORIGIN || 'http://localhost:3000';

app.use(helmet());
app.use(cors({ origin: WEB_ORIGIN }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'commerceExe API is running.',
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`commerceExe API running at http://localhost:${PORT}`);
});
