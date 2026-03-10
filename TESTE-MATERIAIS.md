# 🔧 Como Testar a Vinculação de Materiais do Aluno

## 📋 Passos para Teste

### 1. **Resetar Dados (Importante!)**
- Abra o navegador em `http://localhost:5173` (ou porta que estiver rodando)
- Pressione **F12** para abrir as ferramentas de desenvolvedor
- Vá na aba **Console**
- Execute o conteúdo do arquivo `reset-data.js` para limpar dados antigos

### 2. **Login e Navegação**
- Faça login com `admin` / `admin`
- Vá para a seção **ALUNOS**
- Encontre o aluno **"João Pedro Silva"**
- Clique no botão **"Visualizar como Aluno"**

### 3. **Verificar Materiais do Aluno**
- No menu do aluno, clique em **MATERIAIS**
- Verifique se aparecem os seguintes materiais específicos da **Turma A**:
  - ✅ **Introdução ao Python - Aula 01** (Programação I)
  - ✅ **Exercícios Python - Lista 01** (Programação I)  
  - ✅ **HTML e CSS Básico** (Desenvolvimento Web)
  - ✅ **Metodologias Ágeis - Scrum** (Engenharia de Software)

### 4. **O que NÃO deve aparecer**
- ❌ Materiais de **"Engenharia"** ou **"Direito"** (cursos que não são do aluno)
- ❌ **"Conceitos de Banco de Dados"** (este é da Turma B, João está na Turma A)

## 🔍 Debug no Console

Abra o Console (F12) e verifique os logs quando navegar para Materiais:
```
🔍 Debug - loadStudentMaterials called
📝 currentStudent: {name: "João Pedro Silva", courseId: "...", turmaId: "..."}
🎓 previewTurma: {name: "ADS 2024.1 - Turma A", ...}
📚 previewCourse: {name: "Análise e Desenvolvimento de Sistemas", ...}
✅ Materiais filtrados para o aluno: [array com 4 materiais]
```

## 🎯 Resultado Esperado

O João Pedro Silva deve ver:
- **Curso**: Análise e Desenvolvimento de Sistemas
- **Turma**: ADS 2024.1 - Turma A  
- **Materiais**: 4 materiais específicos da sua turma e disciplinas
- **Filtros**: Botões das disciplinas do seu curso (Programação I, Desenvolvimento Web, etc.)

## ❗ Se Não Funcionar

1. Certifique-se de ter executado o reset dos dados
2. Verifique os logs no console
3. Confirme que está logado como admin primeiro
4. Verifique se selecionou o aluno correto (João Pedro Silva)

## 📞 Testado e Funcionando? 
Se tudo estiver funcionando corretamente, você pode testar com outros alunos também:
- **Maria Fernanda Costa** (Turma A) - deve ver os mesmos materiais do João
- **Carlos Eduardo Santos** (Turma B) - deve ver o material de Banco de Dados
