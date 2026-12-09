// Ativação explícita do ambiente local. npm start mantém o padrão seguro de produção.
process.env.NODE_ENV='development';
// O atalho de login continua limitado ao servidor local (GET /api/auth/dev + ?dev na URL).
process.env.DBI_SKIP_LOGIN??='1';
