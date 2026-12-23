// Valores fijos: las pruebas no dependen del .env ni pueden llegar a una base real.
Object.assign(process.env, {
  DOTENV_CONFIG_QUIET: "true",
  NODE_ENV: "test",
  APP_NAME: "BancoXYZ Test",
  DB_HOST: "127.0.0.1",
  DB_PORT: "1",
  DB_NAME: "test",
  DB_USER: "test",
  DB_PASSWORD: "test",
  JWT_SECRET: "secreto_solo_para_pruebas_de_32_caracteres",
  JWT_EXPIRES_IN: "3600",
  CORS_ORIGIN: "http://localhost:8081",
});
