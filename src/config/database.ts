import { Sequelize } from 'sequelize';

const sequelize = new Sequelize({
  dialect: (process.env.DB_DIALECT as any) || 'sqlite',
  storage: process.env.DB_STORAGE || './database.sqlite',
  logging: process.env.NODE_ENV === 'development' ? console.log : false
});

export default sequelize;
