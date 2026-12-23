// =========================================================
// CONFIGURAÇÃO
// Deixe SUPABASE_URL vazio para usar o MODO DEMONSTRAÇÃO
// (os dados ficam só neste navegador).
// Depois de criar o projeto no Supabase, cole aqui:
//   Supabase > Project Settings > API > Project URL e anon/publishable key
// A chave "anon/publishable" é pública por natureza: a proteção
// dos dados é feita pelo login + regras do banco (schema.sql).
// NUNCA cole aqui a chave "service_role" / "secret".
// =========================================================
window.APP_CONFIG = {
  SUPABASE_URL: "https://febfcammdyomgfkxumad.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_ALyq215ZhDH3PLKSy7QXyQ_sGjTTRIB",
  EMPRESA: "Gelo Vitória",
  VERSAO_APP: "2026-12-23 · pendências", // mostrada no Menu: confere se o aparelho está na versão nova
  OUTRA_FABRICA: "Fábrica Mesquita", // nome da outra fábrica (tela "Entre fábricas")
  // Login por nome de usuário: 'Admin' entra como admin@gelovitoria.app (crie esse usuário no Supabase)
  DOMINIO_LOGIN: "gelovitoria.app"
};
