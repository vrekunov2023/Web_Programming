import app from './app.js';

// 3100 використовуємо локально; Render надає власний PORT.
const PORT = process.env.PORT || 3100;

const server = app.listen(PORT, '0.0.0.0', () => {
  const address = server.address();
  console.log(`Server is running on port ${address.port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the previous server or set another PORT.`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
});
