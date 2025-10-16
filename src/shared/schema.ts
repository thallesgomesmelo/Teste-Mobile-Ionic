import { pgTable, text, serial, integer, boolean, timestamp, decimal, date, json, unique, pgEnum, varchar } from "@drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations, sql } from "drizzle-orm";

// CPF validation function
function validateCPF(cpf: string): boolean {
  // Remove non-numeric characters
  cpf = cpf.replace(/[^\d]/g, '');
  
  // Check if has 11 digits
  if (cpf.length !== 11) return false;
  
  // Check if all digits are the same
  if (/^(\d)\1+$/.test(cpf)) return false;
  
  // Validate CPF algorithm
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let remainder = 11 - (sum % 11);
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.charAt(9))) return false;
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i)) * (11 - i);
  }
  remainder = 11 - (sum % 11);
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.charAt(10))) return false;
  
  return true;
}

export const cpfSchema = z.string()
  .min(11, "CPF deve ter 11 dígitos")
  .refine(validateCPF, { message: "CPF inválido" });

// ================ MÓDULO 0: INTEGRAÇÃO MONDAY.COM ================

// Types para Monday.com GV (Gestão à Vista)
export const gvIndicators = pgTable("gv_indicators", {
  id: serial("id").primaryKey(),
  indicator: text("indicator").notNull(), // nome do indicador
  value: decimal("value", { precision: 10, scale: 4 }), // valor atual com até 4 casas decimais (pode ser null)
  unit: text("unit"), // unidade (%, R$, etc)
  target: decimal("target", { precision: 10, scale: 4 }), // meta/objetivo com até 4 casas decimais
  workstreamSlug: text("workstream_slug").notNull(), // slug do workstream
  programSlug: text("program_slug").notNull(), // slug do programa
  period: text("period"), // período dos dados
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const gvWorkstreams = pgTable("gv_workstreams", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name"),
  programSlug: text("program_slug").notNull(),
});

export const gvPrograms = pgTable("gv_programs", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name"),
});

// Types para API
export type GVIndicator = typeof gvIndicators.$inferSelect;
export type GVWorkstream = typeof gvWorkstreams.$inferSelect;
export type GVProgram = typeof gvPrograms.$inferSelect;

export type InsertGVIndicator = typeof gvIndicators.$inferInsert;
export type InsertGVWorkstream = typeof gvWorkstreams.$inferInsert;
export type InsertGVProgram = typeof gvPrograms.$inferInsert;

export const insertGVIndicatorSchema = createInsertSchema(gvIndicators);
export const insertGVWorkstreamSchema = createInsertSchema(gvWorkstreams);
export const insertGVProgramSchema = createInsertSchema(gvPrograms);

// Types para resposta da API (formato do frontend)
export interface GVApiIndicator {
  indicator: string;
  value: number | null;
  unit: string | null;
  target: number | null;
}

export interface GVApiWorkstream {
  slug: string;
  indicators: GVApiIndicator[];
}

export interface GVApiProgram {
  slug: string;
  workstreams: GVApiWorkstream[];
}

export interface GVApiResponse {
  period: string | null;
  programs: GVApiProgram[];
}

// ================ MÓDULO 1: SISTEMA GERAL ================

// Dados de impacto dinâmicos para gestão
export const impactData = pgTable("impact_data", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(), // chave única para cada métrica
  title: text("title").notNull(), // título a ser exibido
  value: integer("value").notNull(), // valor numérico
  description: text("description"), // descrição complementar
  category: text("category"), // categoria (jovens, oficinas, eventos, etc)
  updatedBy: text("updated_by"), // quem atualizou
  updatedAt: timestamp("updated_at").defaultNow(),
  active: boolean("active").default(true),
});

// Tipos para dados de impacto
export type ImpactData = typeof impactData.$inferSelect;
export type InsertImpactData = typeof impactData.$inferInsert;
export const insertImpactDataSchema = createInsertSchema(impactData);

// Users table (professores e demais usuários do sistema)
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  cpf: text("cpf").unique(),
  nome: text("nome"),
  sobrenome: text("sobrenome"),
  telefone: text("telefone").unique().notNull(),
  email: text("email"),
  fotoPerfil: text("foto_perfil"), // URL da foto de perfil do usuário
  verificado: boolean("verificado").default(false),
  ativo: boolean("ativo").default(true),
  plano: text("plano"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status"), // 'active', 'canceled', 'incomplete', 'past_due'
  role: text("role"), // 'professor', 'admin', 'colaborador', 'conselheiro', 'doador', 'aluno', 'responsavel'
  tipo: text("tipo"), // Campo unificado para tipo de usuário
  fonte: text("fonte"), // Origem do cadastro: 'doacao', 'educacao', 'familia', 'admin', 'referral', 'reativado_indicado'
  professorTipo: text("professor_tipo").default("professor"), // 'lider', 'professor'
  
  // Professor fields
  formacao: text("formacao"),
  especializacao: text("especializacao"),
  experiencia: text("experiencia"),
  disciplinas: text("disciplinas"),
  
  // Council approval status
  conselhoStatus: text("conselho_status").default("pendente"),
  conselhoApprovedBy: text("conselho_approved_by"),
  conselhoApprovedAt: timestamp("conselho_approved_at"),
  
  // Sistema de Gamificação - Gritos
  gritosTotal: integer("gritos_total").default(0),
  nivelAtual: text("nivel_atual").default("Aliado do Grito"),
  proximoNivel: text("proximo_nivel").default("Eco do Bem"),
  gritosParaProximoNivel: integer("gritos_para_proximo_nivel").default(300),
  
  // Sistema de Check-in Semanal
  diasConsecutivos: integer("dias_consecutivos").default(0), // 0-7
  ultimoCheckin: timestamp("ultimo_checkin"), // Mudando para timestamp para controle de 24h
  semanaAtual: integer("semana_atual").default(1), // para reset semanal
  
  // Sistema de Controle de Primeira Entrada e Onboarding - REMOVIDO TEMPORARIAMENTE
  // primeiraEntradaCompleta: boolean("primeira_entrada_completa").default(false),
  // beneficiosOnboardingVisto: boolean("beneficios_onboarding_visto").default(false),
  // dataPrimeiraEntrada: timestamp("data_primeira_entrada"),
  
  // Campos para Stripe Subscription Schedules (REMOVIDO TEMPORARIAMENTE)
  // subscriptionScheduleId: text("subscription_schedule_id"),
  
  // ✅ PROJETOS APOIADOS: Array de projetos que o usuário apoia
  projetosApoiados: text("projetos_apoiados").array().default(sql`'{}'::text[]`), // Array de slugs dos projetos
  
  dataCadastro: timestamp("data_cadastro").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Council Access Requests table
export const councilRequests = pgTable("council_requests", {
  id: serial("id").primaryKey(),
  telefone: text("telefone").notNull(),
  nome: text("nome"),
  status: text("status").default("pending"),
  requestedAt: timestamp("requested_at").defaultNow(),
  processedAt: timestamp("processed_at"),
  processedBy: text("processed_by"),
});

// Developer Access table
export const developers = pgTable("developers", {
  id: serial("id").primaryKey(),
  usuario: text("usuario").unique().notNull(),
  nome: text("nome").notNull(),
  email: text("email").unique(),
  senha: text("senha").notNull(),
  ativo: boolean("ativo").default(true),
  ultimoAcesso: timestamp("ultimo_acesso"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ================ MÓDULO 1.5: SISTEMA DE DOAÇÕES ================

// Tabela de doadores (dados específicos de doação)
export const doadores = pgTable("doadores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  plano: text("plano").notNull(), // 📊 VALORES PERMITIDOS: 'eco', 'voz', 'grito', 'platinum'
  valor: decimal("valor", { precision: 10, scale: 2 }).notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: text("status").default("pending"), // 🔄 VALORES PERMITIDOS: 'pending', 'paid', 'failed', 'cancelled'
  typeformResponseId: text("typeform_response_id"), // ID da resposta do Typeform
  dataDoacaoInicial: timestamp("data_doacao_inicial").defaultNow(),
  ultimaDoacao: timestamp("ultima_doacao"),
  ativo: boolean("ativo").default(true), // ✅ Campo para controle de ativo/inativo
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Histórico de doações/pagamentos
export const historicoDoacao = pgTable("historico_doacao", {
  id: serial("id").primaryKey(),
  doadorId: integer("doador_id").references(() => doadores.id),
  valor: decimal("valor", { precision: 10, scale: 2 }).notNull(),
  plano: text("plano").notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  status: text("status").notNull(), // 'succeeded', 'failed', 'cancelled'
  metadata: json("metadata"), // Dados extras do pagamento
  processedAt: timestamp("processed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Respostas do Typeform (backup dos dados)
export const typeformResponses = pgTable("typeform_responses", {
  id: serial("id").primaryKey(),
  responseId: text("response_id").unique().notNull(), // ID único do Typeform
  plano: text("plano").notNull(),
  valor: decimal("valor", { precision: 10, scale: 2 }),
  dadosResposta: json("dados_resposta").notNull(), // Todas as respostas do formulário
  processado: boolean("processado").default(false),
  userId: integer("user_id").references(() => users.id),
  doadorId: integer("doador_id").references(() => doadores.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const doadoresRelations = relations(doadores, ({ one, many }) => ({
  user: one(users, {
    fields: [doadores.userId],
    references: [users.id],
  }),
  historico: many(historicoDoacao),
}));

export const historicoRelations = relations(historicoDoacao, ({ one }) => ({
  doador: one(doadores, {
    fields: [historicoDoacao.doadorId],
    references: [doadores.id],
  }),
}));

// ================ MÓDULO 2: CADASTRO DE ALUNOS ================

// Tabela de pais
export const pais = pgTable("pais", {
  id: serial("id").primaryKey(),
  cpf: text("cpf").unique().notNull(),
  nome_completo: text("nome_completo").notNull(),
  profissao: text("profissao"),
  telefone: text("telefone"),
  mora_com_aluno: boolean("mora_com_aluno").default(false),
  e_responsavel: boolean("e_responsavel").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela de mães
export const maes = pgTable("maes", {
  id: serial("id").primaryKey(),
  cpf: text("cpf").unique().notNull(),
  nome_completo: text("nome_completo").notNull(),
  profissao: text("profissao"),
  telefone: text("telefone"),
  mora_com_aluno: boolean("mora_com_aluno").default(false),
  e_responsavel: boolean("e_responsavel").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela de responsáveis (quando não é pai nem mãe)
export const responsaveis = pgTable("responsaveis", {
  id: serial("id").primaryKey(),
  cpf: text("cpf").unique().notNull(),
  nome_completo: text("nome_completo").notNull(),
  grau_parentesco: text("grau_parentesco"), // avó, tio, tutor legal, etc
  profissao: text("profissao"),
  telefone: text("telefone"),
  email: text("email"),
  mora_com_aluno: boolean("mora_com_aluno").default(false),
  e_contato_emergencia: boolean("e_contato_emergencia").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela principal de alunos com CPF como chave primária - Estrutura completa conforme front-end
export const aluno = pgTable("aluno", {
  // 🟡 Dados principais
  cpf: text("cpf").primaryKey(),
  nome_completo: text("nome_completo").notNull(),
  foto_perfil: text("foto_perfil"),
  data_nascimento: date("data_nascimento").notNull(),
  genero: text("genero"),
  numero_matricula: text("numero_matricula"),
  familia_nome: text("familia_nome"),
  situacao_atendimento: text("situacao_atendimento"),
  estado_civil: text("estado_civil"),
  religiao: text("religiao"),
  naturalidade: text("naturalidade"),
  nacionalidade: text("nacionalidade"),
  pode_sair_sozinho: text("pode_sair_sozinho"),
  
  // 🟡 Dados complementares
  tamanho_calca: text("tamanho_calca"),
  tamanho_camiseta: text("tamanho_camiseta"),
  tamanho_calcado: text("tamanho_calcado"),
  cor_raca: text("cor_raca"),
  frequenta_projeto_social: text("frequenta_projeto_social"),
  acesso_internet: text("acesso_internet"),
  
  // 🟡 Endereço
  cep: text("cep"),
  logradouro: text("logradouro"),
  numero: text("numero"),
  bairro: text("bairro"),
  cidade: text("cidade"),
  estado: text("estado"),
  complemento: text("complemento"),
  ponto_referencia: text("ponto_referencia"),
  mora_desde: text("mora_desde"),
  
  // 🟡 Contato
  email: text("email"),
  telefone: text("telefone"),
  whatsapp: text("whatsapp"),
  contato_emergencia_nome: text("contato_emergencia_nome"),
  contato_emergencia_telefone: text("contato_emergencia_telefone"),
  contato_emergencia_whatsapp: text("contato_emergencia_whatsapp"),
  
  // 🟡 Documentos
  rg: text("rg"),
  orgao_emissor: text("orgao_emissor"),
  ctps_numero: text("ctps_numero"),
  ctps_serie: text("ctps_serie"),
  titulo_eleitor: text("titulo_eleitor"),
  nis_pis_pasep: text("nis_pis_pasep"),
  documentos_possui: json("documentos_possui"), // array ou JSON
  upload_identidade_frente: text("upload_identidade_frente"),
  upload_identidade_verso: text("upload_identidade_verso"),
  
  // 🟡 Benefícios Sociais
  cadunico: text("cadunico"),
  bolsa_familia: text("bolsa_familia"),
  bpc: text("bpc"),
  cartao_alimentacao: text("cartao_alimentacao"),
  outros_beneficios: text("outros_beneficios"),
  
  // 🟡 Saúde
  possui_deficiencia: text("possui_deficiencia"),
  possui_alergia: text("possui_alergia"),
  faz_uso_medicamento: text("faz_uso_medicamento"),
  observacoes_saude: text("observacoes_saude"),
  upload_laudo_medico: text("upload_laudo_medico"),
  
  // 🟡 Família e moradia
  quantidade_filhos: integer("quantidade_filhos"),
  com_quem_mora: text("com_quem_mora"),
  composicao_familiar: text("composicao_familiar"),
  renda_familiar_mensal: decimal("renda_familiar_mensal", { precision: 10, scale: 2 }),
  situacao_moradia: text("situacao_moradia"),
  tipo_moradia: text("tipo_moradia"),
  
  // 🟡 Educação
  escolaridade: text("escolaridade"),
  estuda_atualmente: text("estuda_atualmente"),
  observacoes_educacao: text("observacoes_educacao"),
  
  // 🟡 Relacionamentos com familiares
  id_pai: integer("id_pai").references(() => pais.id),
  id_mae: integer("id_mae").references(() => maes.id).notNull(), // Mãe obrigatória
  id_responsavel: integer("id_responsavel").notNull(), // Responsável obrigatório (pode ser pai, mãe ou outro)
  
  // 🟡 Observações finais
  observacoes_gerais: text("observacoes_gerais"),
  
  // Sistema
  professorId: integer("professor_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================ MÓDULO 3: TURMAS ================

// Tabela principal de turmas
export const turma = pgTable("turma", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  maxAlunos: integer("max_alunos").default(30),
  dataInicio: date("data_inicio"),
  dataFim: date("data_fim"),
  horarios: json("horarios"), // {"segunda": "08:00-10:00", "quarta": "14:00-16:00"}
  sala: text("sala"),
  status: text("status").default("ativa"), // ativa, concluida, cancelada
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela intermediária aluno-turma (many-to-many)
export const alunoTurma = pgTable("aluno_turma", {
  id: serial("id").primaryKey(),
  alunoCpf: text("aluno_cpf").references(() => aluno.cpf).notNull(),
  turmaId: integer("turma_id").references(() => turma.id).notNull(),
  dataMatricula: timestamp("data_matricula").defaultNow(),
  status: text("status").default("ativo"), // ativo, inativo, transferido, concluido
});

// ================ MÓDULO 4: CHAMADA ================

// Tabela que identifica uma chamada por turma e data
export const chamada = pgTable("chamada", {
  id: serial("id").primaryKey(),
  turmaId: integer("turma_id").references(() => turma.id).notNull(),
  data: date("data").notNull(),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  observacoes: text("observacoes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tabela que associa aluno à chamada, marcando presença/falta
export const chamadaAluno = pgTable("chamada_aluno", {
  id: serial("id").primaryKey(),
  chamadaId: integer("chamada_id").references(() => chamada.id).notNull(),
  alunoCpf: text("aluno_cpf").references(() => aluno.cpf).notNull(),
  status: text("status").notNull(), // presente, falta, falta_justificada, atrasado
  observacoes: text("observacoes"),
  horaRegistro: timestamp("hora_registro").defaultNow(),
});

// ================ MÓDULO 5: CALENDÁRIO ================

// Tabela de eventos do calendário (gerais ou por turma)
export const calendarioEvento = pgTable("calendario_evento", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  tipo: text("tipo").notNull(), // aula, prova, reuniao, feriado, lembrete
  data: date("data").notNull(),
  horaInicio: text("hora_inicio"),
  horaFim: text("hora_fim"),
  local: text("local"),
  turmaId: integer("turma_id").references(() => turma.id), // null = evento geral
  professorId: integer("professor_id").references(() => users.id).notNull(),
  temLembrete: boolean("tem_lembrete").default(false),
  minutosLembrete: integer("minutos_lembrete").default(15),
  recorrente: boolean("recorrente").default(false),
  padraoRecorrencia: text("padrao_recorrencia"), // semanal, mensal, etc
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================ MÓDULO 6: PLANO DE AULA ================

// Tabela de planos de aula por turma e data
export const planoAula = pgTable("plano_aula", {
  id: serial("id").primaryKey(),
  turmaId: integer("turma_id").references(() => turma.id).notNull(),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  data: date("data").notNull(),
  titulo: text("titulo").notNull(),
  objetivos: text("objetivos").notNull(),
  conteudo: text("conteudo").notNull(),
  metodologia: text("metodologia").notNull(),
  recursos: text("recursos"),
  avaliacao: text("avaliacao"),
  competencias: text("competencias").array(),
  duracaoMinutos: integer("duracao_minutos"),
  status: text("status").default("rascunho"), // rascunho, aprovado, aplicado
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela de aulas registradas (aulas que foram ministradas)
export const aulaRegistrada = pgTable("aula_registrada", {
  id: serial("id").primaryKey(),
  turmaId: integer("turma_id").references(() => turma.id).notNull(),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  data: date("data").notNull(),
  titulo: text("titulo").notNull(),
  conteudoMinistrado: text("conteudo_ministrado").notNull(),
  competenciasTrabalhas: text("competencias_trabalhas"),
  observacoes: text("observacoes"),
  duracaoMinutos: integer("duracao_minutos"),
  statusAula: text("status_aula").default("ministrada"), // ministrada, cancelada, adiada
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================ MÓDULO 7: ACOMPANHAMENTO ================

// Tabela de acompanhamento pedagógico dos alunos
export const acompanhamento = pgTable("acompanhamento", {
  id: serial("id").primaryKey(),
  alunoCpf: text("aluno_cpf").references(() => aluno.cpf).notNull(),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  turmaId: integer("turma_id").references(() => turma.id),
  titulo: text("titulo").notNull(), // Título do acompanhamento
  data: date("data").notNull(),
  tipoObservacao: text("tipo_observacao").notNull(), // comportamental, academico, social, familiar
  observacao: text("observacao").notNull(),
  progressoAcademico: text("progresso_academico"), // excelente, bom, regular, necessita_atencao
  areaDesenvolvimento: text("area_desenvolvimento"), // matematica, portugues, ciencias, comportamento
  metas: text("metas"),
  recomendacoes: text("recomendacoes"),
  dataProximaAvaliacao: date("data_proxima_avaliacao"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ================ MÓDULO 8: RELATÓRIOS GERENCIAIS ================

// Tabela para registrar relatórios gerados (log e histórico)
export const relatorioGerado = pgTable("relatorio_gerado", {
  id: serial("id").primaryKey(),
  professorId: integer("professor_id").references(() => users.id).notNull(),
  tipoRelatorio: text("tipo_relatorio").notNull(), // frequencia_mensal, faltas_recorrentes, planos_aplicados, progresso_alunos
  parametros: json("parametros"), // filtros aplicados: {"turmaId": 1, "dataInicio": "2025-01-01", "dataFim": "2025-01-31"}
  tituloRelatorio: text("titulo_relatorio").notNull(),
  descricao: text("descricao"),
  formatoRelatorio: text("formato_relatorio").default("pdf"), // pdf, excel, csv
  statusGeracao: text("status_geracao").default("processando"), // processando, concluido, erro
  urlArquivo: text("url_arquivo"), // caminho do arquivo gerado
  dataGeracao: timestamp("data_geracao").defaultNow(),
  dataExpiracaoArquivo: timestamp("data_expiracao_arquivo"), // para limpeza automática
});

// ================ MÓDULO 9: SISTEMA DE SORTEIO ================

// Tabela principal dos sorteios
export const sorteios = pgTable("sorteios", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(), // "Sorteio Mensal - Janeiro 2025"
  descricao: text("descricao"),
  premio: text("premio").notNull(), // "Vale-compras R$ 500"
  valorPremio: decimal("valor_premio", { precision: 10, scale: 2 }),
  dataInicio: timestamp("data_inicio"),
  dataFim: timestamp("data_fim"),
  dataSorteio: timestamp("data_sorteio").notNull(),
  status: text("status").default("ativo"), // ativo, finalizado, cancelado
  tipoSorteio: text("tipo_sorteio").default("mensal"), // mensal, trimestral, anual
  regras: text("regras"), // Texto com regras do sorteio
  ativo: boolean("ativo").default(true),
  maxParticipantes: integer("max_participantes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela de participações no sorteio
export const sorteioParticipacoes = pgTable("sorteio_participacoes", {
  id: serial("id").primaryKey(),
  sorteioId: integer("sorteio_id").references(() => sorteios.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  numeroChances: integer("numero_chances").notNull().default(1), // Baseado no plano
  numerosAtribuidos: json("numeros_atribuidos").$type<number[]>(), // Array de números atribuídos
  elegivel: boolean("elegivel").default(true),
  // motivoInelegibilidade: text("motivo_inelegibilidade"), // "Pagamento em atraso" (removido do SQL)
  planoAtual: text("plano_atual"), // Plano no momento da participação
  valorPlano: text("valor_plano"), // Alterado para text conforme banco
  participacaoConfirmada: boolean("participacao_confirmada").default(true),
  dataParticipacao: timestamp("data_participacao").defaultNow(),
});

// Tabela de histórico e resultados dos sorteios
export const sorteioResultados = pgTable("sorteio_resultados", {
  id: serial("id").primaryKey(),
  sorteioId: integer("sorteio_id").references(() => sorteios.id).notNull(),
  vencedorId: integer("vencedor_id").references(() => users.id).notNull(),
  numeroSorteado: integer("numero_sorteado").notNull(),
  valorPremio: decimal("valor_premio", { precision: 10, scale: 2 }),
  planoVencedor: text("plano_vencedor"), // Plano do vencedor
  observacoes: text("observacoes"),
  status: text("status"),
  dataSorteio: timestamp("data_sorteio").defaultNow(),
});

// Tabela para configurações do sistema de sorteio
export const sorteioConfiguracoes = pgTable("sorteio_configuracoes", {
  id: serial("id").primaryKey(),
  chave: text("chave").unique().notNull(), // "chances_plano_eco", "chances_plano_voz", etc
  valor: text("valor").notNull(),
  descricao: text("descricao"),
  tipo: text("tipo").default("string"), // string, number, boolean, json
  ativo: boolean("ativo").default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================ MÓDULO 10: SISTEMA DE DESENVOLVIMENTO ================

// Tabela para registrar todas as telas do sistema
export const sistemaTelas = pgTable("sistema_telas", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull().unique(), // nome da rota/tela
  titulo: text("titulo").notNull(), // título exibido
  rota: text("rota").notNull(), // caminho da rota (ex: /aluno, /professor)
  status: text("status").default("OK"), // OK, Erro, Em atenção
  descricao: text("descricao"),
  modulo: text("modulo"), // aluno, professor, admin, etc
  tipo: text("tipo").default("pagina"), // pagina, componente, api
  ultimaAtualizacao: timestamp("ultima_atualizacao").defaultNow(),
  atualizadoPor: text("atualizado_por"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tabela para histórico de alterações nas telas
export const sistemaAlteracoes = pgTable("sistema_alteracoes", {
  id: serial("id").primaryKey(),
  telaId: integer("tela_id").references(() => sistemaTelas.id).notNull(),
  tipoAlteracao: text("tipo_alteracao").notNull(), // componente, lógica, layout, bug_fix, feature
  descricao: text("descricao").notNull(),
  detalhes: text("detalhes"), // descrição técnica completa
  autor: text("autor").notNull(), // quem fez a alteração
  versao: text("versao"), // versão do sistema se aplicável
  dataAlteracao: timestamp("data_alteracao").defaultNow(),
});

// Tabela para registrar erros do sistema
export const sistemaErros = pgTable("sistema_erros", {
  id: serial("id").primaryKey(),
  telaId: integer("tela_id").references(() => sistemaTelas.id),
  codigoErro: text("codigo_erro").notNull(), // 404, 500, etc
  tipoErro: text("tipo_erro").notNull(), // client, server, network
  mensagem: text("mensagem").notNull(),
  stack: text("stack"), // stack trace completo
  userAgent: text("user_agent"),
  url: text("url"),
  parametros: json("parametros"), // query params, body, headers relevantes
  resolvido: boolean("resolvido").default(false),
  resolvidoPor: text("resolvido_por"),
  resolvidoEm: timestamp("resolvido_em"),
  dataErro: timestamp("data_erro").defaultNow(),
});

// Tabela para comentários técnicos nas telas
export const sistemaComentarios = pgTable("sistema_comentarios", {
  id: serial("id").primaryKey(),
  telaId: integer("tela_id").references(() => sistemaTelas.id).notNull(),
  comentario: text("comentario").notNull(),
  tipo: text("tipo").default("observacao"), // observacao, todo, bug, improvement
  prioridade: text("prioridade").default("baixa"), // baixa, media, alta, critica
  autor: text("autor").notNull(),
  resolvido: boolean("resolvido").default(false),
  resolvidoPor: text("resolvido_por"),
  resolvidoEm: timestamp("resolvido_em"),
  dataComentario: timestamp("data_comentario").defaultNow(),
});

// Tabela para logs de deploy e alterações globais
export const sistemaDeployLog = pgTable("sistema_deploy_log", {
  id: serial("id").primaryKey(),
  versao: text("versao").notNull(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao").notNull(),
  tipoMudanca: text("tipo_mudanca").notNull(), // feature, bugfix, improvement, hotfix
  responsavel: text("responsavel").notNull(),
  commit: text("commit"), // hash do commit se aplicável
  ambiente: text("ambiente").default("development"), // development, production
  dataDeploy: timestamp("data_deploy").defaultNow(),
});

// Tabela para sessões de desenvolvimento (rastreamento de atividade)
export const sistemaAtividade = pgTable("sistema_atividade", {
  id: serial("id").primaryKey(),
  desenvolvedor: text("desenvolvedor").notNull(),
  acao: text("acao").notNull(), // login, logout, visualizar_tela, editar_status, etc
  recurso: text("recurso"), // qual tela/recurso foi acessado
  detalhes: json("detalhes"), // dados adicionais da ação
  ip: text("ip"),
  userAgent: text("user_agent"),
  dataAtividade: timestamp("data_atividade").defaultNow(),
});

// ================ SCHEMAS ZOD PARA SORTEIO ================

export const sorteioInsertSchema = createInsertSchema(sorteios);
export const sorteioParticipacaoInsertSchema = createInsertSchema(sorteioParticipacoes);
export const sorteioResultadoInsertSchema = createInsertSchema(sorteioResultados);
export const sorteioConfiguracaoInsertSchema = createInsertSchema(sorteioConfiguracoes);

export type SorteioInsert = z.infer<typeof sorteioInsertSchema>;
export type SorteioParticipacaoInsert = z.infer<typeof sorteioParticipacaoInsertSchema>;
export type SorteioResultadoInsert = z.infer<typeof sorteioResultadoInsertSchema>;
export type SorteioConfiguracaoInsert = z.infer<typeof sorteioConfiguracaoInsertSchema>;

export type Sorteio = typeof sorteios.$inferSelect;
export type SorteioParticipacao = typeof sorteioParticipacoes.$inferSelect;
export type SorteioResultado = typeof sorteioResultados.$inferSelect;
export type SorteioConfiguracao = typeof sorteioConfiguracoes.$inferSelect;

// ================ RELACIONAMENTOS (DRIZZLE RELATIONS) ================

export const usersRelations = relations(users, ({ many }) => ({
  turmas: many(turma),
  planosAula: many(planoAula),
  aulasRegistradas: many(aulaRegistrada),
  eventosCalendario: many(calendarioEvento),
  alunosSupervisionados: many(aluno),
  acompanhamentos: many(acompanhamento),
  relatoriosGerados: many(relatorioGerado),
}));

export const paisRelations = relations(pais, ({ many }) => ({
  filhos: many(aluno, { relationName: "AlunoPai" }),
}));

export const maesRelations = relations(maes, ({ many }) => ({
  filhos: many(aluno, { relationName: "AlunoMae" }),
}));

export const responsaveisRelations = relations(responsaveis, ({ many }) => ({
  alunos: many(aluno, { relationName: "AlunoResponsavel" }),
}));

export const alunoRelations = relations(aluno, ({ one, many }) => ({
  professor: one(users, {
    fields: [aluno.professorId],
    references: [users.id],
  }),
  pai: one(pais, {
    fields: [aluno.id_pai],
    references: [pais.id],
    relationName: "AlunoPai",
  }),
  mae: one(maes, {
    fields: [aluno.id_mae],
    references: [maes.id],
    relationName: "AlunoMae",
  }),
  turmas: many(alunoTurma),
  acompanhamentos: many(acompanhamento),
  chamadasAluno: many(chamadaAluno),
}));

export const turmaRelations = relations(turma, ({ one, many }) => ({
  professor: one(users, {
    fields: [turma.professorId],
    references: [users.id],
  }),
  alunos: many(alunoTurma),
  chamadas: many(chamada),
  planosAula: many(planoAula),
  aulasRegistradas: many(aulaRegistrada),
  eventosCalendario: many(calendarioEvento),
  acompanhamentos: many(acompanhamento),
}));

export const alunoTurmaRelations = relations(alunoTurma, ({ one }) => ({
  aluno: one(aluno, {
    fields: [alunoTurma.alunoCpf],
    references: [aluno.cpf],
  }),
  turma: one(turma, {
    fields: [alunoTurma.turmaId],
    references: [turma.id],
  }),
}));

export const chamadaRelations = relations(chamada, ({ one, many }) => ({
  turma: one(turma, {
    fields: [chamada.turmaId],
    references: [turma.id],
  }),
  professor: one(users, {
    fields: [chamada.professorId],
    references: [users.id],
  }),
  presencas: many(chamadaAluno),
}));

export const chamadaAlunoRelations = relations(chamadaAluno, ({ one }) => ({
  chamada: one(chamada, {
    fields: [chamadaAluno.chamadaId],
    references: [chamada.id],
  }),
  aluno: one(aluno, {
    fields: [chamadaAluno.alunoCpf],
    references: [aluno.cpf],
  }),
}));

// ================ SCHEMAS DE INSERÇÃO ================

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
}).extend({
  cpf: cpfSchema,
});

export const insertCouncilRequestSchema = createInsertSchema(councilRequests).pick({
  telefone: true,
  nome: true,
});

// Função para validar telefone brasileiro
function validateBrazilianPhone(phone: string): boolean {
  // Remove caracteres não numéricos
  const digits = phone.replace(/\D/g, '');
  
  // Aceita formatos brasileiros válidos:
  // - 11 dígitos: DDD + número celular (exemplo: 31981156288)
  // - 10 dígitos: DDD + número fixo (exemplo: 1133334444) 
  // - 13 dígitos: +55 + DDD + número (exemplo: +5531981156288)
  if (digits.length >= 10 && digits.length <= 13) {
    // Se tem 11 dígitos, deve ser celular (3º dígito = 9)
    if (digits.length === 11) {
      const ddd = digits.substring(0, 2);
      const ninthDigit = digits.charAt(2);
      // DDDs válidos brasileiros entre 11-99, celular deve ter 9 como 3º dígito
      return parseInt(ddd) >= 11 && parseInt(ddd) <= 99 && ninthDigit === '9';
    }
    return true;
  }
  
  return false;
}

// Schema específico para registro pós-pagamento (sem CPF obrigatório)
export const postPaymentRegisterSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório"),
  sobrenome: z.string().min(1, "Sobrenome é obrigatório"),
  telefone: z.string()
    .min(10, "Telefone deve ter pelo menos 10 dígitos")
    .refine(validateBrazilianPhone, { 
      message: "Formato de telefone inválido. Para celular use: DDD + 9 + 8 dígitos (ex: 31987654321)" 
    }),
  email: z.string().email("Email inválido").optional(),
  plano: z.string().optional(), // Opcional - quando presente indica que é um doador
});

export const insertDeveloperSchema = createInsertSchema(developers).omit({
  id: true,
  ultimoAcesso: true,
  createdAt: true,
});

// Schemas de inserção para as novas tabelas
export const insertPaiSchema = createInsertSchema(pais).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  cpf: cpfSchema,
});

export const insertMaeSchema = createInsertSchema(maes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  cpf: cpfSchema,
});

export const insertResponsavelSchema = createInsertSchema(responsaveis).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  cpf: cpfSchema,
});

export const insertAlunoSchema = createInsertSchema(aluno).omit({
  createdAt: true,
  updatedAt: true,
}).extend({
  cpf: cpfSchema,
});

export const insertTurmaSchema = createInsertSchema(turma).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAlunoTurmaSchema = createInsertSchema(alunoTurma).omit({
  id: true,
  dataMatricula: true,
});

// Schemas de inserção para tabelas de desenvolvimento
export const insertSistemaTelaSchema = createInsertSchema(sistemaTelas).omit({
  id: true,
  createdAt: true,
  ultimaAtualizacao: true,
});

export const insertSistemaAlteracaoSchema = createInsertSchema(sistemaAlteracoes).omit({
  id: true,
  dataAlteracao: true,
});

export const insertSistemaErroSchema = createInsertSchema(sistemaErros).omit({
  id: true,
  dataErro: true,
});

export const insertSistemaComentarioSchema = createInsertSchema(sistemaComentarios).omit({
  id: true,
  dataComentario: true,
});

export const insertSistemaDeployLogSchema = createInsertSchema(sistemaDeployLog).omit({
  id: true,
  dataDeploy: true,
});

export const insertSistemaAtividadeSchema = createInsertSchema(sistemaAtividade).omit({
  id: true,
  dataAtividade: true,
});

export const insertChamadaSchema = createInsertSchema(chamada).omit({
  id: true,
  createdAt: true,
});

export const insertChamadaAlunoSchema = createInsertSchema(chamadaAluno).omit({
  id: true,
  horaRegistro: true,
});

export const insertCalendarioEventoSchema = createInsertSchema(calendarioEvento).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPlanoAulaSchema = createInsertSchema(planoAula).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAulaRegistradaSchema = createInsertSchema(aulaRegistrada).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAcompanhamentoSchema = createInsertSchema(acompanhamento).omit({
  id: true,
  createdAt: true,
});

export const insertRelatorioGeradoSchema = createInsertSchema(relatorioGerado).omit({
  id: true,
  dataGeracao: true,
});

export const verificationSchema = z.object({
  telefone: z.string().min(10, "Telefone deve ter pelo menos 10 dígitos"),
  codigo: z.string().length(6, "Código deve ter 6 dígitos"),
});

// ================ TIPOS INFERIDOS ================

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// Tabela para armazenar as causas que cada usuário quer apoiar
export const userCausas = pgTable("user_causas", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  causa: text("causa").notNull(), // educacao, cultura, esporte, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export type UserCausa = typeof userCausas.$inferSelect;
export type InsertUserCausa = typeof userCausas.$inferInsert;
export type CouncilRequest = typeof councilRequests.$inferSelect;
export type InsertCouncilRequest = z.infer<typeof insertCouncilRequestSchema>;

export type Developer = typeof developers.$inferSelect;
export type InsertDeveloper = z.infer<typeof insertDeveloperSchema>;

export type Pai = typeof pais.$inferSelect;
export type InsertPai = z.infer<typeof insertPaiSchema>;

export type Mae = typeof maes.$inferSelect;
export type InsertMae = z.infer<typeof insertMaeSchema>;

export type Responsavel = typeof responsaveis.$inferSelect;
export type InsertResponsavel = z.infer<typeof insertResponsavelSchema>;

export type Aluno = typeof aluno.$inferSelect;
export type InsertAluno = z.infer<typeof insertAlunoSchema>;
export type Turma = typeof turma.$inferSelect;
export type InsertTurma = z.infer<typeof insertTurmaSchema>;
export type AlunoTurma = typeof alunoTurma.$inferSelect;
export type InsertAlunoTurma = z.infer<typeof insertAlunoTurmaSchema>;

export type Chamada = typeof chamada.$inferSelect;
export type InsertChamada = z.infer<typeof insertChamadaSchema>;
export type ChamadaAluno = typeof chamadaAluno.$inferSelect;
export type InsertChamadaAluno = z.infer<typeof insertChamadaAlunoSchema>;

export type CalendarioEvento = typeof calendarioEvento.$inferSelect;
export type InsertCalendarioEvento = z.infer<typeof insertCalendarioEventoSchema>;

export type PlanoAula = typeof planoAula.$inferSelect;
export type AulaRegistrada = typeof aulaRegistrada.$inferSelect;
export type InsertAulaRegistrada = z.infer<typeof insertAulaRegistradaSchema>;
export type InsertPlanoAula = z.infer<typeof insertPlanoAulaSchema>;

export type Acompanhamento = typeof acompanhamento.$inferSelect;
export type InsertAcompanhamento = z.infer<typeof insertAcompanhamentoSchema>;

// Tipos para sistema de desenvolvimento
export type SistemaTela = typeof sistemaTelas.$inferSelect;
export type InsertSistemaTela = z.infer<typeof insertSistemaTelaSchema>;

export type SistemaAlteracao = typeof sistemaAlteracoes.$inferSelect;
export type InsertSistemaAlteracao = z.infer<typeof insertSistemaAlteracaoSchema>;

export type SistemaErro = typeof sistemaErros.$inferSelect;
export type InsertSistemaErro = z.infer<typeof insertSistemaErroSchema>;

export type SistemaComentario = typeof sistemaComentarios.$inferSelect;
export type InsertSistemaComentario = z.infer<typeof insertSistemaComentarioSchema>;

export type SistemaDeployLog = typeof sistemaDeployLog.$inferSelect;
export type InsertSistemaDeployLog = z.infer<typeof insertSistemaDeployLogSchema>;

export type SistemaAtividade = typeof sistemaAtividade.$inferSelect;
export type InsertSistemaAtividade = z.infer<typeof insertSistemaAtividadeSchema>;

export type RelatorioGerado = typeof relatorioGerado.$inferSelect;
export type InsertRelatorioGerado = z.infer<typeof insertRelatorioGeradoSchema>;

// ================ SISTEMA DE GAMIFICAÇÃO - GRITOS ================

// Tabela para histórico de check-ins diários
export const checkins = pgTable("checkins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  dataCheckin: date("data_checkin").notNull(),
  gritosGanhos: integer("gritos_ganhos").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tabela para histórico de ganho de gritos (check-ins, missões, bônus)
export const gritosHistorico = pgTable("gritos_historico", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tipo: text("tipo").notNull(), // 'checkin', 'missao', 'bonus_inicial', 'bonus_nivel'
  gritosGanhos: integer("gritos_ganhos").notNull(),
  descricao: text("descricao"), // Ex: "Check-in diário", "Missão: Convide um amigo"
  dataGanho: timestamp("data_ganho").defaultNow(),
});

// Tabela para definir níveis e metas
export const niveis = pgTable("niveis", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(), // "Aliado do Grito", "Eco do Bem", etc.
  gritosMinimos: integer("gritos_minimos").notNull(),
  gritosProximoNivel: integer("gritos_proximo_nivel"),
  proximoNivel: text("proximo_nivel"),
  recompensas: json("recompensas"), // JSON com benefícios do nível
  ativo: boolean("ativo").default(true),
  ordem: integer("ordem").notNull(),
});

// Schemas de inserção para gamificação
export const insertCheckinsSchema = createInsertSchema(checkins).omit({
  id: true,
  createdAt: true,
});

export const insertGritosHistoricoSchema = createInsertSchema(gritosHistorico).omit({
  id: true,
  dataGanho: true,
});

export const insertNiveisSchema = createInsertSchema(niveis).omit({
  id: true,
});

// Tipos para gamificação
export type Checkin = typeof checkins.$inferSelect;
export type InsertCheckin = z.infer<typeof insertCheckinsSchema>;

export type GritosHistorico = typeof gritosHistorico.$inferSelect;
export type InsertGritosHistorico = z.infer<typeof insertGritosHistoricoSchema>;

export type Nivel = typeof niveis.$inferSelect;
export type InsertNivel = z.infer<typeof insertNiveisSchema>;

// ================ SISTEMA DE BENEFÍCIOS DINÂMICOS ================

// Tabela para prêmios gerenciados pelo dev-marketing
export const beneficios = pgTable("beneficios", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao").notNull(),
  imagem: text("imagem"), // caminho para arquivo de imagem
  categoria: text("categoria").notNull(), // 'financeiro', 'educacional', 'saude', 'lazer'
  planosDisponiveis: text("planos_disponiveis").array().default([]), // array de planos: ['eco', 'voz', 'grito', 'platinum']
  pontosNecessarios: text("pontos_necessarios"), // descrição dos pontos necessários
  valorEstimado: decimal("valor_estimado", { precision: 10, scale: 2 }), // valor estimado do prêmio em R$
  gritosMinimos: integer("gritos_minimos").default(100), // gritos mínimos para participar
  inicioLeilao: timestamp("inicio_leilao"), // data de início do leilão
  prazoLances: timestamp("prazo_lances"), // data limite para fazer lances
  ativo: boolean("ativo").default(true),
  ordem: integer("ordem").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela para imagens dos benefícios (separada para melhor organização)
export const beneficioImagens = pgTable("beneficio_imagens", {
  id: serial("id").primaryKey(),
  beneficioId: integer("beneficio_id").references(() => beneficios.id).notNull(),
  tipo: text("tipo").notNull().default("card"), // "card" ou "detalhes" para diferentes usos
  nomeArquivo: text("nome_arquivo").notNull(), // nome único gerado pelo multer
  caminhoCompleto: text("caminho_completo").notNull(), // /uploads/filename.ext
  nomeOriginal: text("nome_original"), // nome original do arquivo enviado
  tipoMime: text("tipo_mime"), // image/jpeg, image/png, etc
  tamanhoBytes: integer("tamanho_bytes"), // tamanho em bytes
  largura: integer("largura"), // largura da imagem em pixels
  altura: integer("altura"), // altura da imagem em pixels
  ativo: boolean("ativo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema de inserção para benefícios
export const insertBeneficiosSchema = createInsertSchema(beneficios).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schema de inserção para imagens de benefícios
export const insertBeneficioImagensSchema = createInsertSchema(beneficioImagens).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Tipos para prêmios
export type Beneficio = typeof beneficios.$inferSelect;
export type InsertBeneficio = z.infer<typeof insertBeneficiosSchema>;

// Tipos para imagens de benefícios
export type BeneficioImagem = typeof beneficioImagens.$inferSelect;
export type InsertBeneficioImagem = z.infer<typeof insertBeneficioImagensSchema>;

// ================ SISTEMA DE LANCES EM PRÊMIOS ================

// Tabela para lances dos usuários em prêmios
export const beneficioLances = pgTable("beneficio_lances", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  beneficioId: integer("beneficio_id").references(() => beneficios.id).notNull(),
  pontosOfertados: integer("pontos_ofertados").notNull(),
  status: text("status").default("ativo"), // 'ativo', 'vencido', 'ganho'
  dataResultado: timestamp("data_resultado"), // quando foi decidido o resultado
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schema de inserção para lances
export const insertBeneficioLancesSchema = createInsertSchema(beneficioLances).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Tipos para lances
export type BeneficioLance = typeof beneficioLances.$inferSelect;
export type InsertBeneficioLance = z.infer<typeof insertBeneficioLancesSchema>;

// Relations para lances
export const beneficioLancesRelations = relations(beneficioLances, ({ one }) => ({
  usuario: one(users, {
    fields: [beneficioLances.userId],
    references: [users.id],
  }),
  beneficio: one(beneficios, {
    fields: [beneficioLances.beneficioId],
    references: [beneficios.id],
  }),
}));

// ================ SISTEMA DE MISSÕES DA SEMANA ================

// Tabela para missões semanais (sistema profissional)
export const missoesSemanais = pgTable("missoes_semanais", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao").notNull(),
  recompensaGritos: integer("recompensa_gritos").default(150),
  tipoMissao: text("tipo_missao").notNull(), // 'convite_amigo', 'check_in_consecutivo', 'compartilhar', 'pagamento', etc
  automatico: boolean("automatico").default(false), // Se a missão é verificada automaticamente pelo sistema
  evidenceType: text("evidence_type").notNull().default("comentario"), // 'comentario', 'print', 'link', 'checkin', 'video', 'quiz', 'pagamento'
  imagemUrl: text("imagem_url"), // URL da imagem da missão
  planoMinimo: text("plano_minimo").default("eco"), // 'eco', 'voz', 'grito', 'platinum', 'diamante'
  nivelMinimo: integer("nivel_minimo").default(1), // Nível mínimo do usuário
  limiteEnvios: integer("limite_envios").default(1), // Quantas vezes pode enviar evidência
  reviewRequired: boolean("review_required").default(false), // Se precisa validação humana
  autoApprove: boolean("auto_approve").default(true), // Se aprova automaticamente
  habilitarLinkCompartilhamento: boolean("habilitar_link_compartilhamento").default(false), // Para missões tipo "convite_amigo"
  criteriosElegibilidade: json("criterios_elegibilidade").$type<Record<string, any>>(), // Critérios específicos
  dominiosPermitidos: json("dominios_permitidos").$type<string[]>(), // Para evidence_type 'link'
  distanciaMaxima: integer("distancia_maxima").default(500), // Para evidence_type 'checkin' (metros)
  duracaoMaximaVideo: integer("duracao_maxima_video").default(60), // Para evidence_type 'video' (segundos)
  perguntasQuiz: json("perguntas_quiz").$type<Array<{pergunta: string, opcoes: string[], resposta_correta: number}>>(), // Para evidence_type 'quiz'
  percentualAcertoMinimo: integer("percentual_acerto_minimo").default(70), // Para evidence_type 'quiz'
  quantidadeAmigos: integer("quantidade_amigos").default(1), // Para evidence_type 'link' - quantidade de amigos necessários (1-10)
  valorPagamento: decimal("valor_pagamento", { precision: 10, scale: 2 }), // Valor para missões de pagamento (R$)
  semanaInicio: date("semana_inicio").notNull(),
  semanaFim: date("semana_fim").notNull(),
  ativo: boolean("ativo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Nova tabela para envios de evidências (sistema profissional)
export const missaoEnvios = pgTable("missao_envios", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  missaoId: integer("missao_id").references(() => missoesSemanais.id).notNull(),
  status: text("status").default("pendente_validacao"), // 'pendente_validacao', 'aprovado', 'reprovado', 'expirado'
  evidenceType: text("evidence_type").notNull(), // 'comentario', 'print', 'link', 'checkin', 'video', 'quiz'
  evidenciaData: json("evidencia_data").$type<Record<string, any>>(), // Dados da evidência conforme tipo
  hashAntiFreude: text("hash_anti_fraude"), // Hash para evitar reutilização
  tentativasRealizadas: integer("tentativas_realizadas").default(1),
  motivoReprovacao: text("motivo_reprovacao"), // Se reprovado, motivo
  moderadorId: integer("moderador_id").references(() => users.id), // Quem validou
  podeRefazer: boolean("pode_refazer").default(true), // Se pode tentar novamente
  gritosRecebidos: integer("gritos_recebidos").default(0), // Gritos ganhos se aprovado
  validadoEm: timestamp("validado_em"), // Quando foi validado
  expiradoEm: timestamp("expirado_em"), // Quando expira
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela para tracking de missões completadas pelos usuários (mantida para compatibilidade)
export const missoesConcluidas = pgTable("missoes_concluidas", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  missaoId: integer("missao_id").references(() => missoesSemanais.id).notNull(),
  concluidaEm: timestamp("concluida_em").defaultNow(),
  gritosRecebidos: integer("gritos_recebidos").default(150),
  fotoComprovante: text("foto_comprovante"), // URL base64 da foto
}, (table) => ({
  // 🔐 UNIQUE CONSTRAINT: Previne dupla conclusão da mesma missão pelo mesmo usuário
  userMissaoUnique: unique("missoes_concluidas_user_missao_unique").on(table.userId, table.missaoId),
}));

// Tabela para transações de pagamento das missões
export const missaoTransacoes = pgTable("missao_transacoes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  missaoId: integer("missao_id").references(() => missoesSemanais.id).notNull(),
  stripePaymentIntentId: text("stripe_payment_intent_id").unique().notNull(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  valor: decimal("valor", { precision: 10, scale: 2 }).notNull(), // Valor cobrado
  status: text("status").default("pending"), // 'pending', 'succeeded', 'failed', 'cancelled'
  descricao: text("descricao").notNull(), // Descrição da transação
  metadata: json("metadata").$type<Record<string, any>>(), // Dados extras do pagamento
  stripeWebhookProcessed: boolean("stripe_webhook_processed").default(false), // Se webhook foi processado
  gritosAtribuidos: boolean("gritos_atribuidos").default(false), // Se gritos foram dados
  errorMessage: text("error_message"), // Mensagem de erro se falhou
  processedAt: timestamp("processed_at"), // Quando foi processado
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations para missões
export const missoesSemanaisRelations = relations(missoesSemanais, ({ many }) => ({
  conclusoes: many(missoesConcluidas),
  envios: many(missaoEnvios),
  transacoes: many(missaoTransacoes),
}));

export const missoesConcluidasRelations = relations(missoesConcluidas, ({ one }) => ({
  usuario: one(users, {
    fields: [missoesConcluidas.userId],
    references: [users.id],
  }),
  missao: one(missoesSemanais, {
    fields: [missoesConcluidas.missaoId],
    references: [missoesSemanais.id],
  }),
}));

export const missaoEnviosRelations = relations(missaoEnvios, ({ one }) => ({
  usuario: one(users, {
    fields: [missaoEnvios.userId],
    references: [users.id],
  }),
  missao: one(missoesSemanais, {
    fields: [missaoEnvios.missaoId],
    references: [missoesSemanais.id],
  }),
  moderador: one(users, {
    fields: [missaoEnvios.moderadorId],
    references: [users.id],
  }),
}));

export const missaoTransacoesRelations = relations(missaoTransacoes, ({ one }) => ({
  usuario: one(users, {
    fields: [missaoTransacoes.userId],
    references: [users.id],
  }),
  missao: one(missoesSemanais, {
    fields: [missaoTransacoes.missaoId],
    references: [missoesSemanais.id],
  }),
}));

// 🔒 Schemas para missões com validações críticas de segurança
export const insertMissoesSemanaisSchema = createInsertSchema(missoesSemanais)
  .omit({
    id: true,
    createdAt: true,
  })
  .refine(
    (data) => {
      // 🔥 VALIDAÇÃO CRÍTICA: Se tipoMissao = 'pagamento', valorPagamento deve ser > 0
      if (data.tipoMissao === 'pagamento') {
        const valor = data.valorPagamento;
        return valor && parseFloat(valor.toString()) > 0;
      }
      return true;
    },
    {
      message: "Missões de pagamento devem ter valorPagamento maior que 0",
      path: ["valorPagamento"]
    }
  )
  .refine(
    (data) => {
      // 🔥 VALIDAÇÃO: Se tipoMissao = 'pagamento', evidenceType deve ser 'pagamento'
      if (data.tipoMissao === 'pagamento') {
        return data.evidenceType === 'pagamento';
      }
      return true;
    },
    {
      message: "Missões de pagamento devem ter evidenceType = 'pagamento'",
      path: ["evidenceType"]
    }
  )
  .refine(
    (data) => {
      // 🔥 VALIDAÇÃO: Limite máximo de pagamento por segurança
      if (data.tipoMissao === 'pagamento' && data.valorPagamento) {
        const valor = parseFloat(data.valorPagamento.toString());
        return valor <= 500; // R$ 500 máximo por transação
      }
      return true;
    },
    {
      message: "Valor de pagamento não pode exceder R$ 500,00",
      path: ["valorPagamento"]
    }
  );

export const insertMissoesConcluidasSchema = createInsertSchema(missoesConcluidas).omit({
  id: true,
  concluidaEm: true,
});

export const insertMissaoEnviosSchema = createInsertSchema(missaoEnvios).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// 🔒 Schema para transações com validações de segurança
export const insertMissaoTransacoesSchema = createInsertSchema(missaoTransacoes)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .refine(
    (data) => {
      // 🔥 VALIDAÇÃO: Valor deve ser positivo
      const valor = parseFloat(data.valor.toString());
      return valor > 0;
    },
    {
      message: "Valor da transação deve ser maior que 0",
      path: ["valor"]
    }
  )
  .refine(
    (data) => {
      // 🔥 VALIDAÇÃO: Valor máximo por transação
      const valor = parseFloat(data.valor.toString());
      return valor <= 500;
    },
    {
      message: "Valor máximo por transação: R$ 500,00",
      path: ["valor"]
    }
  );

// Tipos para missões
export type MissaoSemanal = typeof missoesSemanais.$inferSelect;
export type InsertMissaoSemanal = z.infer<typeof insertMissoesSemanaisSchema>;
export type MissaoConcluida = typeof missoesConcluidas.$inferSelect;
export type InsertMissaoConcluida = z.infer<typeof insertMissoesConcluidasSchema>;
export type MissaoEnvio = typeof missaoEnvios.$inferSelect;
export type InsertMissaoEnvio = z.infer<typeof insertMissaoEnviosSchema>;
export type MissaoTransacao = typeof missaoTransacoes.$inferSelect;
export type InsertMissaoTransacao = z.infer<typeof insertMissaoTransacoesSchema>;

// Tipos de evidência suportados
export type EvidenceType = 'comentario' | 'print' | 'link' | 'checkin' | 'video' | 'quiz' | 'pagamento';
export type MissaoStatus = 'disponivel' | 'pendente_validacao' | 'aprovado' | 'reprovado' | 'expirado';

// Estruturas de dados por tipo de evidência
export interface EvidenciaComentario {
  comentario: string; // 20-600 caracteres
}

export interface EvidenciaPrint {
  imagens: string[]; // URLs das imagens (1-3)
  observacao?: string; // até 140 caracteres
}

export interface EvidenciaLink {
  url: string; // URL validada
  comentario?: string; // até 140 caracteres
}

export interface EvidenciaCheckin {
  latitude: number;
  longitude: number;
  precisao?: number; // em metros
  enderecoDetectado?: string;
}

export interface EvidenciaVideo {
  videoUrl: string; // URL do vídeo ou upload
  duracao: number; // em segundos
  thumbnail?: string; // URL da thumbnail
}

export interface EvidenciaQuiz {
  respostas: number[]; // índices das respostas selecionadas
  pontuacao: number; // percentual de acerto (0-100)
  questoesCorretas: number;
  totalQuestoes: number;
}

export interface EvidenciaPagamento {
  stripePaymentIntentId: string; // ID do payment intent no Stripe
  valorPago: number; // Valor pago em R$
  transacaoId: string; // ID da transação no banco local
  statusPagamento: 'succeeded' | 'failed' | 'cancelled';
  dataProcessamento: string; // ISO date string
}

// ================ SISTEMA DE HISTÓRIAS QUE INSPIRAM ================

// Tabela para histórias inspiradoras
export const historiasInspiradoras = pgTable("historias_inspiradoras", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  nome: text("nome").notNull(),
  texto: text("texto"), // Campo para o conteúdo/descrição da história
  imagemBox: text("imagem_box"), // Imagem para o card/box (329x201px)
  imagemStory: text("imagem_story"), // Imagem para o story completo (1080x1920px)
  ativo: boolean("ativo").default(true),
  ordem: integer("ordem").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela para slides das histórias
export const historiasSlides = pgTable("historias_slides", {
  id: serial("id").primaryKey(),
  historiaId: integer("historia_id").references(() => historiasInspiradoras.id).notNull(),
  tipo: text("tipo").notNull(), // 'image' ou 'text'
  titulo: text("titulo"),
  conteudo: text("conteudo"),
  imagem: text("imagem"),
  corFundo: text("cor_fundo"),
  duracao: integer("duracao").default(5), // duração em segundos
  ordem: integer("ordem").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const historiasSlidesRelations = relations(historiasSlides, ({ one }) => ({
  historia: one(historiasInspiradoras, {
    fields: [historiasSlides.historiaId],
    references: [historiasInspiradoras.id],
  }),
}));

// Schemas para histórias
export const insertHistoriasInspiradorasSchema = createInsertSchema(historiasInspiradoras).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHistoriasSlidesSchema = createInsertSchema(historiasSlides).omit({
  id: true,
  createdAt: true,
});

// Tabela para interações com as histórias (curtidas, comentários, compartilhamentos)
export const historiasInteracoes = pgTable("historias_interacoes", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  historiaId: integer("historia_id").references(() => historiasInspiradoras.id).notNull(),
  tipo: text("tipo").notNull(), // 'curtida', 'comentario', 'compartilhamento'
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations para interações
export const historiasInteracoesRelations = relations(historiasInteracoes, ({ one }) => ({
  usuario: one(users, {
    fields: [historiasInteracoes.usuarioId],
    references: [users.id],
  }),
  historia: one(historiasInspiradoras, {
    fields: [historiasInteracoes.historiaId],
    references: [historiasInspiradoras.id],
  }),
}));

// Atualizar relations das histórias para incluir interações
export const historiasInspiradorasRelations = relations(historiasInspiradoras, ({ many }) => ({
  slides: many(historiasSlides),
  interacoes: many(historiasInteracoes),
}));

// Schema para interações
export const insertHistoriasInteracoesSchema = createInsertSchema(historiasInteracoes).omit({
  id: true,
  createdAt: true,
});

// Tipos para histórias
export type HistoriaInspiradora = typeof historiasInspiradoras.$inferSelect;
export type InsertHistoriaInspiradora = z.infer<typeof insertHistoriasInspiradorasSchema>;
export type HistoriaSlide = typeof historiasSlides.$inferSelect;
export type InsertHistoriaSlide = z.infer<typeof insertHistoriasSlidesSchema>;
export type HistoriaInteracao = typeof historiasInteracoes.$inferSelect;
export type InsertHistoriaInteracao = z.infer<typeof insertHistoriasInteracoesSchema>;

// ================ SISTEMA DE LEILÕES DE PONTOS ================

// Tabela para prêmios dos leilões
export const premios = pgTable("premios", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  categoria: text("categoria").notNull(), // 'Produtos', 'Experiências', 'Serviços'
  imagemUrl: text("imagem_url"),
  estoque: integer("estoque").default(1),
  ativo: boolean("ativo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela para leilões ativos/finalizados
export const leiloes = pgTable("leiloes", {
  id: serial("id").primaryKey(),
  premioId: integer("premio_id").notNull().references(() => premios.id),
  inicioEm: timestamp("inicio_em").notNull(),
  fimEm: timestamp("fim_em").notNull(),
  incrementoMinimo: integer("incremento_minimo").default(10), // pontos
  lanceAtual: integer("lance_atual").default(0),
  liderAtual: text("lider_atual"), // user ID do líder atual
  status: text("status").notNull().default('ativo'), // 'ativo', 'finalizado', 'cancelado'
  regrasEspecificas: text("regras_especificas"),
  notificarSeguidores: boolean("notificar_seguidores").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tabela para lances individuais
export const lances = pgTable("lances", {
  id: serial("id").primaryKey(),
  leilaoId: integer("leilao_id").notNull().references(() => leiloes.id),
  userId: text("user_id").notNull(), // referencia users.id
  valor: integer("valor").notNull(), // valor do lance em pontos
  eraLider: boolean("era_lider").default(false), // se era líder no momento do lance
  devolvido: boolean("devolvido").default(false), // se os pontos foram devolvidos
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations para leilões
export const premiosRelations = relations(premios, ({ many }) => ({
  leiloes: many(leiloes),
}));

export const leiloesRelations = relations(leiloes, ({ one, many }) => ({
  premio: one(premios, {
    fields: [leiloes.premioId],
    references: [premios.id],
  }),
  lances: many(lances),
}));

export const lancesRelations = relations(lances, ({ one }) => ({
  leilao: one(leiloes, {
    fields: [lances.leilaoId],
    references: [leiloes.id],
  }),
}));

// Schemas para leilões
export const insertPremiosSchema = createInsertSchema(premios).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeiloesSchema = createInsertSchema(leiloes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLancesSchema = createInsertSchema(lances).omit({
  id: true,
  createdAt: true,
});

// Tipos para leilões
export type Premio = typeof premios.$inferSelect;
export type InsertPremio = z.infer<typeof insertPremiosSchema>;
export type Leilao = typeof leiloes.$inferSelect;
export type InsertLeilao = z.infer<typeof insertLeiloesSchema>;
export type Lance = typeof lances.$inferSelect;
export type InsertLance = z.infer<typeof insertLancesSchema>;

// ================ SISTEMA DE REFERRALS ================

// Tabela para rastreamento de referrals/indicações
export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerUserId: integer("referrer_user_id").references(() => users.id).notNull(), // Quem fez a indicação
  referredUserId: integer("referred_user_id").references(() => users.id), // Quem foi indicado (null até se cadastrar)
  linkConvite: text("link_convite").notNull(), // Link de convite gerado
  codigoConvite: text("codigo_convite").notNull().unique(), // Código único para rastreamento
  status: text("status").default("pendente"), // 'pendente', 'cadastrou', 'doou_completou', 'expirado'
  missaoId: integer("missao_id").references(() => missoesSemanais.id), // Qual missão gerou este referral
  gritosRecompensa: integer("gritos_recompensa").default(200), // Gritos a serem dados quando completar
  cadastrouEm: timestamp("cadastrou_em"), // Quando o referido se cadastrou
  doouEm: timestamp("doou_em"), // Quando o referido fez a primeira doação
  completadoEm: timestamp("completado_em"), // Quando a missão foi completada (doação confirmada)
  expiradoEm: timestamp("expirado_em"), // Quando expira (30 dias por padrão)
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations para referrals
export const referralsRelations = relations(referrals, ({ one }) => ({
  referrerUser: one(users, {
    fields: [referrals.referrerUserId],
    references: [users.id],
  }),
  referredUser: one(users, {
    fields: [referrals.referredUserId], 
    references: [users.id],
  }),
  missao: one(missoesSemanais, {
    fields: [referrals.missaoId],
    references: [missoesSemanais.id],
  }),
}));

// Schemas para referrals
export const insertReferralsSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
});

// Tipos para referrals
export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = z.infer<typeof insertReferralsSchema>;

// ================ INTERFACES PARA MÉTRICAS DE REFERRALS ================

// Interface para estatísticas gerais de referrals
export interface ReferralStats {
  range: string; // Período analisado
  totalLinks: number; // Total de links gerados
  totalClicks: number; // Total de cliques nos links
  totalRegistrations: number; // Total de cadastros via referrals
  totalDonations: number; // Total de doações de referidos
  clickRate: number; // Taxa de cliques (%)
  conversionRate: number; // Taxa de conversão cadastro (%)
  donationRate: number; // Taxa de conversão doação (%)
  averageReward: number; // Recompensa média em gritos
  topReferrers: Array<{
    userId: number;
    nome: string;
    totalLinks: number;
    totalConversions: number;
    totalRewards: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    links: number;
    clicks: number;
    registrations: number;
    donations: number;
  }>;
  recentActivity: ReferralEvent[];
}

// Interface para links individuais de referral
export interface ReferralLink {
  id: number;
  referrerUserId: number;
  referrerName: string;
  referrerEmail: string | null;
  linkCode: string; // codigoConvite
  linkUrl: string; // linkConvite
  status: 'pendente' | 'completo' | 'expirado';
  clickCount: number; // Calculado baseado em eventos
  registrationCount: number; // Calculado baseado em referredUserId
  donationCount: number; // Calculado baseado em doações dos referidos
  rewardPoints: number; // gritosRecompensa
  createdAt: string;
  completedAt: string | null;
  expiresAt: string | null;
  conversionRate: number; // Calculado (registrations / clicks * 100)
  isActive: boolean; // Status baseado em expiração
  referredUsers: Array<{
    userId: number | null;
    nome: string | null;
    telefone: string | null;
    registeredAt: string | null;
    isDonor: boolean;
  }>;
}

// Interface para eventos de referral
export interface ReferralEvent {
  id: number;
  type: 'link_created' | 'link_clicked' | 'user_registered' | 'donation_made' | 'reward_given';
  referralId: number;
  referrerUserId: number;
  referrerName: string;
  referredUserId: number | null;
  referredName: string | null;
  eventValue: number | null; // Valor da doação, gritos dados, etc
  description: string;
  timestamp: string;
  metadata: Record<string, any> | null; // Dados extras do evento
}

// ================ TIPOS PARA DOADORES (ainda não criados) ================
// Definindo tipos básicos dos doadores que serão implementados
export type Doador = typeof doadores.$inferSelect;
export type InsertDoador = typeof doadores.$inferInsert;
export type HistoricoDoacao = typeof historicoDoacao.$inferSelect;
export type InsertHistoricoDoacao = typeof historicoDoacao.$inferInsert;

// ================ SCHEMAS DE VALIDAÇÃO PARA DOADORES ================

// 🔒 Schema de validação para filtros de query parameters nas rotas de doadores
// ⚠️  IMPORTANTE: Valores alinhados com schema da tabela doadores
export const donorFiltersSchema = z.object({
  busca: z.string().trim().max(100, 'Termo de busca deve ter no máximo 100 caracteres').optional(),
  plano: z.enum(['eco', 'voz', 'grito', 'platinum'], {
    errorMap: () => ({ message: 'Plano deve ser: eco, voz, grito ou platinum' })
  }).optional(),
  status: z.enum(['pending', 'paid', 'failed', 'cancelled'], {
    errorMap: () => ({ message: 'Status deve ser: pending, paid, failed ou cancelled' })
  }).optional(),
  periodo: z.enum(['hoje', 'semana', '30dias', '90dias', 'ano', 'total'], {
    errorMap: () => ({ message: 'Período deve ser: hoje, semana, 30dias, 90dias, ano ou total' })
  }).optional(),
  limite: z.coerce.number().int('Limite deve ser um número inteiro').min(1, 'Limite deve ser pelo menos 1').max(100, 'Limite máximo é 100').default(50),
  offset: z.coerce.number().int('Offset deve ser um número inteiro').min(0, 'Offset não pode ser negativo').default(0),
  ordenacao: z.enum(['recente', 'antigo', 'nome_asc', 'nome_desc', 'valor_asc', 'valor_desc', 'plano', 'status'], {
    errorMap: () => ({ message: 'Ordenação deve ser: recente, antigo, nome_asc, nome_desc, valor_asc, valor_desc, plano ou status' })
  }).default('recente')
});

// Schema para validação de ID do doador
export const donorIdSchema = z.object({
  id: z.coerce.number().int('ID deve ser um número inteiro').positive('ID deve ser positivo')
});

// Tipos derivados dos schemas
export type DonorFilters = z.infer<typeof donorFiltersSchema>;
export type DonorIdParams = z.infer<typeof donorIdSchema>;

// ================ INTERFACES PARA DASHBOARD DE DOADORES ================

// Interface para estatísticas gerais de doadores
export interface DonorStats {
  totalDoadores: number;
  doadoresAtivos: number;
  doadoresInativos: number;
  receitaMensal: number;
  distribuicaoPlanos: {
    eco: number;
    voz: number;
    grito: number;
    platinum: number;
    diamante: number;
  };
  metricasGamificacao: {
    totalCheckIns: number;
    missoesCompletadas: number;
    gritosTotaisDistribuidos: number;
    usuariosAtivos: number;
  };
}

// Interface para dados detalhados de um doador individual
export interface DonorDetails extends User {
  dadosDoacao: {
    plano: string;
    valor: number;
    status: string;
    stripeSubscriptionId: string | null;
    dataInicio: string;
    ultimoPagamento: string | null;
    totalDoacoes: number;
  };
  historicoCompleto: HistoricoDoacao[];
  dadosGamificacao: {
    gritosAtuais: number;
    nivelAtual: number;
    diasConsecutivos: number;
    ultimoCheckin: string | null;
    missoesCompletadas: number;
    beneficiosResgatados: number;
  };
  atividade: {
    ultimaAtividade: string;
    frequenciaCheckin: number;
    engajamentoMissoes: number;
  };
}

// Interface para dados resumidos na lista de doadores
export interface DonorSummary {
  id: number;
  nome: string;
  sobrenome: string | null;
  telefone: string;
  email: string | null;
  plano: string;
  status: string;
  valor: number;
  dataInicio: string;
  gritosTotal: number;
  diasConsecutivos: number;
  ultimoCheckin: string | null;
  ativo: boolean;
}

// Interface para filtros de pesquisa no dashboard
export interface DonorSearchFilters {
  searchTerm?: string;
  planoFilter?: string;
  statusFilter?: string;
  nivelFilter?: number;
  dataInicioFrom?: string;
  dataInicioTo?: string;
  ativoOnly?: boolean;
}

// ================ SISTEMA DE RASTREAMENTO DE ATIVIDADE ================

// Tabela para eventos de atividade do usuário para recomendações personalizadas
export const activityEvents = pgTable("activity_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  eventType: text("event_type").notNull(), // 'view', 'click', 'duration', 'complete', 'share', 'like', 'comment'
  entityType: text("entity_type").notNull(), // 'noticia', 'historia', 'beneficio', 'missao', 'leilao'
  entityId: text("entity_id").notNull(), // ID da entidade (pode ser string)
  entityTitle: text("entity_title"), // Título/nome da entidade para facilitar análise
  entityCategory: text("entity_category"), // Categoria da entidade (financeiro, educacional, etc)
  entityTags: text("entity_tags").array().default([]), // Tags da entidade para recomendações
  duration: integer("duration"), // Tempo em segundos (para eventos de duração)
  metadata: json("metadata"), // Dados adicionais do evento (posição, contexto, etc)
  sessionId: text("session_id"), // ID da sessão para análise de jornada
  userAgent: text("user_agent"), // Para análise de dispositivo
  ip: text("ip"), // Para análise geográfica se necessário
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Tabela para interesses inferidos do usuário
export const userInterests = pgTable("user_interests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  category: text("category").notNull(), // Categoria principal (financeiro, educacional, saude, lazer, etc)
  tag: text("tag").notNull(), // Tag específica (investimento, curso, academia, etc)
  score: decimal("score", { precision: 10, scale: 4 }).notNull().default("0"), // Score de interesse (0-1)
  lastInteraction: timestamp("last_interaction").defaultNow().notNull(),
  interactionCount: integer("interaction_count").default(1).notNull(), // Número de interações
  decayFactor: decimal("decay_factor", { precision: 4, scale: 3 }).default("0.95"), // Fator de decaimento temporal
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueUserCategoryTag: unique("unique_user_category_tag").on(table.userId, table.category, table.tag),
}));

// Schemas de inserção para atividades
export const insertActivityEventSchema = createInsertSchema(activityEvents).omit({
  id: true,
  createdAt: true,
});

export const insertUserInterestSchema = createInsertSchema(userInterests).omit({
  id: true,
  updatedAt: true,
});

// Tipos para atividades
export type ActivityEvent = typeof activityEvents.$inferSelect;
export type InsertActivityEvent = z.infer<typeof insertActivityEventSchema>;

export type UserInterest = typeof userInterests.$inferSelect;
export type InsertUserInterest = z.infer<typeof insertUserInterestSchema>;

// Enum para tipos de evento
export const ActivityEventType = {
  VIEW: 'view',
  CLICK: 'click', 
  DURATION: 'duration',
  COMPLETE: 'complete',
  SHARE: 'share',
  LIKE: 'like',
  COMMENT: 'comment',
  START: 'start',
  PAUSE: 'pause',
  RESUME: 'resume',
  EXIT: 'exit'
} as const;

export type ActivityEventTypeEnum = typeof ActivityEventType[keyof typeof ActivityEventType];

// Enum para tipos de entidade
export const EntityType = {
  NOTICIA: 'noticia',
  HISTORIA: 'historia', 
  BENEFICIO: 'beneficio',
  MISSAO: 'missao',
  LEILAO: 'leilao',
  PREMIO: 'premio',
  PAGE: 'page'
} as const;

export type EntityTypeEnum = typeof EntityType[keyof typeof EntityType];

// Interface para recomendações
export interface RecommendationItem {
  entityType: EntityTypeEnum;
  entityId: string;
  title: string;
  category?: string;
  tags: string[];
  score: number;
  reason: string; // Por que foi recomendado
  metadata?: Record<string, any>;
}

export interface RecommendationResponse {
  recommendations: RecommendationItem[];
  userProfile: {
    topCategories: Array<{ category: string; score: number }>;
    topTags: Array<{ tag: string; score: number }>;
    totalInteractions: number;
    lastActivity: string | null;
  };
  debug?: {
    algorithm: string;
    totalCandidates: number;
    filters: string[];
    scoringFactors: Record<string, number>;
  };
}

// ================ TABELA DE CÓDIGOS DE VERIFICAÇÃO SMS ================
export const verificationCodes = pgTable("verification_codes", {
  id: serial("id").primaryKey(),
  telefone: text("telefone").notNull(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  used: boolean("used").default(false).notNull()
});

// Schemas para validação
export const insertVerificationCodeSchema = createInsertSchema(verificationCodes).omit({
  id: true,
  createdAt: true
});

export type VerificationCode = typeof verificationCodes.$inferSelect;
export type InsertVerificationCode = z.infer<typeof insertVerificationCodeSchema>;

// ================ MÓDULO PEC: SISTEMA DE PROJETOS EDUCACIONAIS ================

// Enums para o sistema PEC
export const activityStatus = pgEnum("activity_status", ["ativa", "inativa"]);
export const activitySituation = pgEnum("activity_situation", ["execucao", "planejamento", "encerrada"]);
export const periodOfDay = pgEnum("period_of_day", ["matutino", "vespertino", "noturno"]);
export const sessionStatus = pgEnum("session_status", ["realizado", "cancelado", "reagendado"]);

// Tabela de projetos (ex.: Casa Sonhar Patrimar 2025)
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),                    // Casa Sonhar Patrimar 2025
  description: text("description"),
  category: varchar("category", { length: 120 }),                      // SCFV
  who_can_participate: text("who_can_participate"),                     // Qualquer atendido
  period_start: date("period_start"),
  period_end: date("period_end"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow()
});

// Tabela de atividades (ex.: Contraturno, Dança, Circo, etc.)
export const pecActivities = pgTable("pec_activities", {
  id: serial("id").primaryKey(),
  project_id: integer("project_id").references(() => projects.id).notNull(),
  name: varchar("name", { length: 160 }).notNull(),                    // Contraturno, Dança, Circo...
  description: text("description"),
  period: periodOfDay("period"),
  control_presence: boolean("control_presence").default(true),
  status: activityStatus("status").default("ativa"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow()
});

// Tabela de instâncias de atividades (turmas específicas)
export const activityInstances = pgTable("activity_instances", {
  id: serial("id").primaryKey(),
  activity_id: integer("activity_id").references(() => pecActivities.id).notNull(),
  title: varchar("title", { length: 220 }).notNull(),                  // Contraturno Manhã M1 2025 | 6–8 anos
  code: varchar("code", { length: 40 }),                               // M1, T2, etc (opcional)
  location: varchar("location", { length: 160 }),                      // Casa Sonhar Patrimar
  situation: activitySituation("situation").default("execucao"),
  period_label: periodOfDay("period_label"),                           // Matutino
  age_min: integer("age_min"),
  age_max: integer("age_max"),
  occurrence_start: date("occurrence_start"),
  occurrence_end: date("occurrence_end"),
  expected_total_hours: decimal("expected_total_hours", { precision: 6, scale: 2 }),
  notes: text("notes"),
  created_on: date("created_on"),                                      // "Criado em" (12/12/2024)
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow()
});

// Tabela de atribuições de equipe (monitores, coordenadores, educadores)
export const staffAssignments = pgTable("staff_assignments", {
  id: serial("id").primaryKey(),
  activity_instance_id: integer("activity_instance_id").references(() => activityInstances.id).notNull(),
  person_id: integer("person_id").references(() => users.id).notNull(), // Referencia tabela users existente
  role: varchar("role", { length: 60 }).notNull()                       // "Monitor PEC", "Coordenadora PEC", "Educador"
});

// Tabela de inscrições (lista de inscritos na turma)
export const enrollments = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  activity_instance_id: integer("activity_instance_id").references(() => activityInstances.id).notNull(),
  person_id: integer("person_id").references(() => users.id).notNull(), // Referencia tabela users existente
  gender: varchar("gender", { length: 20 }),
  birthdate: date("birthdate"),
  enrollment_date: date("enrollment_date").defaultNow(),
  active: boolean("active").default(true)
});

// Tabela de sessões (cada encontro do diário)
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  activity_instance_id: integer("activity_instance_id").references(() => activityInstances.id).notNull(),
  date: date("date").notNull(),
  hours: decimal("hours", { precision: 4, scale: 2 }).notNull(),        // Carga horária (ex.: 3.00)
  title: varchar("title", { length: 200 }),                            // "Aula de circo..." (opcional)
  description: text("description"),                                     // Descrição do dia
  observations: text("observations"),
  status: sessionStatus("status").default("realizado"),
  location: varchar("location", { length: 160 }),
  educator_names: text("educator_names")                               // captura rápida do(s) educador(es) do dia
});

// Tabela de presença (presença por aluno por sessão)
export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  session_id: integer("session_id").references(() => sessions.id).notNull(),
  enrollment_id: integer("enrollment_id").references(() => enrollments.id).notNull(),
  present: boolean("present").default(false)
});

// Tabela de fotos (galeria da turma e/ou sessão)
export const photos = pgTable("photos", {
  id: serial("id").primaryKey(),
  activity_instance_id: integer("activity_instance_id").references(() => activityInstances.id).notNull(),
  session_id: integer("session_id").references(() => sessions.id),
  filename: varchar("filename", { length: 255 }).notNull(),
  original_filename: varchar("original_filename", { length: 255 }).notNull(),
  file_size: integer("file_size").notNull(),
  mime_type: varchar("mime_type", { length: 100 }).notNull(),
  upload_date: timestamp("upload_date").defaultNow(),
  description: text("description"),
  uploaded_by: integer("uploaded_by").references(() => users.id).notNull(),
});

// ================ TIPOS TYPESCRIPT PARA PEC ================

// Tipos para seleção de dados
export type Project = typeof projects.$inferSelect;
export type Activity = typeof pecActivities.$inferSelect;
export type ActivityInstance = typeof activityInstances.$inferSelect;
export type StaffAssignment = typeof staffAssignments.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Attendance = typeof attendance.$inferSelect;
export type Photo = typeof photos.$inferSelect;

// Tipos para inserção de dados
export type InsertProject = typeof projects.$inferInsert;
export type InsertActivity = typeof pecActivities.$inferInsert;
export type InsertActivityInstance = typeof activityInstances.$inferInsert;
export type InsertStaffAssignment = typeof staffAssignments.$inferInsert;
export type InsertEnrollment = typeof enrollments.$inferInsert;
export type InsertSession = typeof sessions.$inferInsert;
export type InsertAttendance = typeof attendance.$inferInsert;
export type InsertPhoto = typeof photos.$inferInsert;

// Schemas Zod para validação
export const insertProjectSchema = createInsertSchema(projects).omit({ id: true, created_at: true, updated_at: true });
export const insertActivitySchema = createInsertSchema(pecActivities).omit({ id: true, created_at: true, updated_at: true });
export const insertActivityInstanceSchema = createInsertSchema(activityInstances).omit({ id: true, created_at: true, updated_at: true });
export const insertStaffAssignmentSchema = createInsertSchema(staffAssignments).omit({ id: true });
export const insertEnrollmentSchema = createInsertSchema(enrollments).omit({ id: true });
export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true });
export const insertAttendanceSchema = createInsertSchema(attendance).omit({ id: true });
export const insertPhotoSchema = createInsertSchema(photos).omit({ id: true });

