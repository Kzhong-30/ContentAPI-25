const { Sequelize } = require('sequelize');
const initSqlJs = require('sql.js');

let dbInstance = null;

const createSequelizeWithSqlJs = async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  
  dbInstance = db;

  const originalQuery = Sequelize.prototype.query;
  Sequelize.prototype.query = async function(sql, options) {
    try {
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        const results = db.exec(sql);
        if (results.length > 0) {
          const columns = results[0].columns;
          const values = results[0].values;
          const rows = values.map(row => {
            const obj = {};
            columns.forEach((col, i) => {
              obj[col] = row[i];
            });
            return obj;
          });
          return [rows, { rowCount: rows.length }];
        }
        return [[], { rowCount: 0 }];
      } else {
        db.run(sql);
        const changes = db.getRowsModified();
        return [{ affectedRows: changes }, { rowCount: changes }];
      }
    } catch (error) {
      console.error('SQL Error:', error.message);
      throw error;
    }
  };

  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    dialectOptions: {
      mode: 'memory'
    }
  });

  sequelize.getDatabaseInstance = () => db;
  
  return sequelize;
};

module.exports = { createSequelizeWithSqlJs, dbInstance };
