# 🚀 Guia de Migração: localStorage → Supabase

## 📋 Pré-requisitos

1. **Conta Supabase criada** ✅ (você já fez isso)
2. **Projeto Supabase configurado**
3. **Credenciais do projeto**

## 🔧 Passo a Passo da Migração

### 1. Configurar Credenciais do Supabase

1. Acesse seu projeto no [Supabase Dashboard](https://app.supabase.com)
2. Vá em **Settings > API**
3. Copie:
   - `Project URL`
   - `anon public` key

4. Edite o arquivo `.env.local`:
```bash
VITE_SUPABASE_URL=https://seu-projeto-id.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica-anonima
```

### 2. Criar Schema do Banco de Dados

1. No Supabase Dashboard, vá em **SQL Editor**
2. Copie todo o conteúdo do arquivo `database-schema.sql`
3. Cole no SQL Editor e execute
4. Verifique se todas as tabelas foram criadas em **Table Editor**

### 3. Executar Migração dos Dados

**Opção A: Via Console do Navegador (Recomendado)**
```javascript
// 1. Abra o console do navegador (F12)
// 2. Cole e execute:
import('./src/lib/migration.js').then(({ migrateLocalStorageToSupabase }) => {
  migrateLocalStorageToSupabase();
});
```

**Opção B: Via Script Node.js**
```bash
cd d:\portalsolalunos
node src/lib/migration.js
```

### 4. Atualizar Código da Aplicação

**4.1. Substituir storage.ts**
Substitua as importações em todos os arquivos:
```typescript
// ANTES
import { getCourses, getDisciplinas } from '../lib/storage';

// DEPOIS  
import { getCourses, getDisciplinas } from '../lib/database';
```

**4.2. Principais arquivos para atualizar:**
- `src/pages/Provas.tsx`
- `src/staff/*.tsx`
- `src/features/secretaria/pages/*.tsx`
- `src/components/*.tsx`

### 5. Testar a Migração

1. Execute o servidor:
```bash
npm run dev
```

2. Verifique se:
   - Dados aparecem corretamente
   - Funcionalidades básicas funcionam
   - Não há erros de console

### 6. Limpar localStorage (Opcional)

Após confirmar que tudo funciona:
```javascript
// No console do navegador:
clearLocalStorageAfterMigration();
```

## 📊 Estrutura das Tabelas Criadas

```
users                    - Usuários base (auth)
├── students            - Dados específicos dos alunos
├── teachers            - Dados específicos dos professores
└── staff               - Dados específicos da secretaria

courses                 - Cursos
├── disciplinas         - Disciplinas dos cursos
├── turmas             - Turmas específicas
└── materials          - Materiais didáticos

events                  - Agendamentos/aulas
turma_exams            - Provas por turma
├── exam_questions     - Questões das provas
└── student_exam_attempts - Tentativas dos alunos
```

## 🔄 Funcionalidades Migradas

✅ **Sistema de Usuários**
- Alunos, Professores, Staff
- Autenticação básica

✅ **Gestão Acadêmica**
- Cursos e Disciplinas
- Turmas e Matrículas
- Agendamentos/Eventos

✅ **Sistema de Materiais**
- Upload e categorização
- Filtros por turma/disciplina

✅ **Sistema de Provas**
- Provas por turma
- Questões dinâmicas
- Tentativas e notas

## 🚨 Pontos de Atenção

1. **Backup**: Os dados originais ficam no localStorage até você executar a limpeza
2. **Autenticação**: Por enquanto usando usuários mock, implementar Supabase Auth depois
3. **RLS**: Row Level Security configurado mas algumas políticas precisam ajuste
4. **Performance**: Índices criados para consultas otimizadas

## 🛠️ Próximos Passos

1. **Implementar Supabase Auth** (substituir sistema mock)
2. **Configurar upload de arquivos** (Supabase Storage)
3. **Ajustar políticas RLS** conforme regras de negócio
4. **Implementar real-time** para atualizações automáticas
5. **Deploy em produção**

## 🆘 Solução de Problemas

**Erro de CORS:**
- Verificar se a URL do Supabase está correta
- Verificar se o projeto está ativo

**Erro de Schema:**
- Verificar se todas as tabelas foram criadas
- Executar novamente o script SQL

**Dados não aparecem:**
- Verificar se a migração foi executada
- Verificar logs do console
- Verificar se as credenciais estão corretas

**Performance lenta:**
- Verificar se os índices foram criados
- Otimizar consultas com select específicos

## 📞 Suporte

Se encontrar problemas durante a migração, verifique:
1. Console do navegador para erros
2. Logs do Supabase Dashboard
3. Se todas as dependências foram instaladas
4. Se as credenciais estão corretas no .env.local

---

**💡 Dica:** Mantenha o localStorage original até confirmar que tudo está funcionando perfeitamente no Supabase!
