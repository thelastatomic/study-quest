/**
 * Ponto único de acesso aos dados do StudyQuest.
 *
 * Hoje: localStorage (store.ts). Amanhã: Supabase.
 * Para migrar, reimplemente estas funções mantendo as mesmas assinaturas
 * (veja o README, seção "Migrando para o Supabase").
 */
export * from "./auth";
export * from "./subjects";
export * from "./sessions";
export * from "./tasks";
export * from "./profiles";
export * from "./achievements";
export * from "./stats";
