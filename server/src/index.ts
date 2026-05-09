import express, { type Request, type Response } from 'express';

const app = express();
app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  res.type('text').send('OK');
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
