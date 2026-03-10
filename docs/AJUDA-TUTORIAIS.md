# Central de Ajuda e Tutoriais

A **Central de Ajuda** fica no menu da gestão (**📚 AJUDA**) e reúne tutoriais organizados por categoria. Você pode ler todos os guias e, se for **administrador**, criar, editar e excluir categorias e tutoriais (texto, imagens e vídeos).

## Primeira vez: criar tabelas no Supabase

Se ao abrir **Gestão → 📚 Ajuda** não aparecer nenhuma categoria ou der erro de tabela:

1. Abra o **SQL Editor** do seu projeto no [Supabase](https://supabase.com/dashboard).
2. Copie **todo** o conteúdo do arquivo **`supabase-tutorials-ajuda.sql`** (na raiz do projeto).
3. Cole no editor e clique em **Run**.
4. Isso cria as tabelas `tutorial_categories` e `tutoriais` e insere **categorias e tutoriais iniciais** (gestão de usuários, cursos, agenda, notificadores, relatórios, etc.).

Depois disso, recarregue a página **Ajuda** no sistema: as categorias e os tutoriais passam a aparecer.

## Quem vê o quê

- **Todos** os usuários da gestão (admin, funcionário, coordenador) podem **ler** os tutoriais e buscar por texto.
- Apenas **administradores** veem os botões **+ Nova categoria**, **+ Novo tutorial**, **Editar** e **Excluir** (em categorias e tutoriais).

## Conteúdo dos tutoriais

- **Título** e **descrição curta** (esta aparece na listagem).
- **Conteúdo em HTML**: você pode usar:
  - Texto: `<p>`, `<strong>`, `<ul>`, `<ol>`, `<li>`, `<br>`, etc.
  - Imagens: `<img src="URL_DA_IMAGEM" alt="Descrição" />` (use uma URL pública).
  - Vídeos: cole o **código de incorporar** do YouTube ou Vimeo (a tag `<iframe>...</iframe>`).

Exemplo de conteúdo:

```html
<p>Assista ao vídeo abaixo:</p>
<iframe width="560" height="315" src="https://www.youtube.com/embed/VIDEO_ID" title="YouTube" frameborder="0" allowfullscreen></iframe>
<p>Para imagens, use:</p>
<img src="https://exemplo.com/sua-imagem.jpg" alt="Legenda" />
```

## Resumo

| Onde           | O que fazer |
|----------------|-------------|
| **Supabase**  | Executar o SQL em `supabase-tutorials-ajuda.sql` uma vez (se a página Ajuda estiver vazia ou der erro). |
| **Menu**      | **📚 AJUDA** no painel de gestão (todos os perfis da gestão veem). |
| **Admin**     | Só administradores veem **+ Nova categoria**, **+ Novo tutorial**, **Editar** e **Excluir**. |
| **Conteúdo**  | HTML: texto, imagens (`<img src="URL">`) e vídeos (cole o `<iframe>` do YouTube/Vimeo). |
