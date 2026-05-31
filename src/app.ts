import 'dotenv/config';
import express from 'express';
import routes from './routes';
import { sequelize } from './models';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';
import { xssSanitizer } from './middleware/xssSanitizer';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: process.env.MAX_BODY_SIZE || '10mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.MAX_BODY_SIZE || '10mb' }));

app.use('/api/', apiLimiter);
app.use(xssSanitizer);

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.json({ 
    success: true,
    message: 'Article management API is running' 
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    
    await sequelize.sync({ alter: true });
    console.log('Database synchronized successfully.');
    
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
