export const environment = {
  production: false,
  // Compatible con taskflow-backend (mysql2) y taskflow-sequelize (Sequelize)
  // Ambos exponen los mismos endpoints en el mismo puerto
  apiUrl: 'http://localhost:3000/api/v1'
};
