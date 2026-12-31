import http from 'node:http';
import { handleApiRequest } from './api.mjs';

const PORT = Number(process.env.PORT || 3001);

const server = http.createServer((req, res) => {
  handleApiRequest(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });
});

server.listen(PORT, () => {
  console.log(`NearBite / MessKhoj API listening on http://localhost:${PORT}`);
});
