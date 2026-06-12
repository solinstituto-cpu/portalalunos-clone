/**
 * Corpo HTML padrão quando `notification_types.body_template` do tipo matrícula está vazio.
 * Mantido alinhado a docs/email-boas-vindas-matricula-template.html (placeholders {snake_case}).
 */
export const DEFAULT_MATRICULA_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Bem-vindo(a) à Família Sol</title>
</head>
<body style="margin:0; padding:0; background:#f4f6f9; font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6f9;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 8px 32px rgba(15,23,42,0.1);">
          <tr>
            <td style="padding:32px 36px 24px; background:linear-gradient(135deg,#ea580c 0%,#f97316 50%,#fb923c 100%); text-align:center;">
              <p style="margin:0 0 8px; font-size:13px; letter-spacing:0.12em; text-transform:uppercase; color:rgba(255,255,255,0.9); font-weight:600;">{nome_escola}</p>
              <p style="margin:0; font-size:28px; line-height:1.2; color:#ffffff; font-weight:700;">☀️ Família Sol</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 28px;">
              <h1 style="margin:0 0 22px; font-size:22px; line-height:1.35; color:#0f172a; font-weight:700;">Olá, {nome_aluno}!</h1>

              <p style="margin:0 0 18px; font-size:16px; line-height:1.7; color:#334155;">
                É com muita alegria que recebemos você na <strong style="color:#c2410c;">Família Sol</strong>!
              </p>
              <p style="margin:0 0 18px; font-size:16px; line-height:1.7; color:#334155;">
                Parabéns por dar este importante passo em direção ao seu crescimento profissional e pessoal. A sua <strong style="color:#c2410c;">matrícula foi confirmada com sucesso</strong> e, a partir de agora, você faz parte de uma comunidade que acredita no poder da educação para transformar vidas.
              </p>
              <p style="margin:0 0 24px; font-size:16px; line-height:1.7; color:#334155;">
                Aqui, você não será apenas mais um aluno. Nossa equipe estará ao seu lado durante toda a sua jornada, oferecendo suporte, orientação e incentivo para que você alcance seus objetivos.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 26px; background:#fff7ed; border-radius:12px; border:1px solid #fed7aa;">
                <tr>
                  <td style="padding:22px 24px;">
                    <p style="margin:0 0 16px; font-size:14px; font-weight:700; color:#9a3412; text-transform:uppercase; letter-spacing:0.05em;">Confira os dados da sua matrícula</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:15px; line-height:1.65; color:#1e293b;">
                      <tr>
                        <td style="padding:8px 0; color:#64748b; width:42%; vertical-align:top;">Curso</td>
                        <td style="padding:8px 0; font-weight:600; color:#0f172a;">{nome_curso}</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0; color:#64748b; vertical-align:top;">Data de início</td>
                        <td style="padding:8px 0; font-weight:600; color:#0f172a;">{data_matricula}</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0; color:#64748b; vertical-align:top;">Turma</td>
                        <td style="padding:8px 0; font-weight:600; color:#0f172a;">{nome_turma}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 18px; font-size:16px; line-height:1.7; color:#334155;">
                Em breve você receberá mais informações sobre acesso às aulas, materiais e demais orientações para começar seus estudos com tranquilidade.
              </p>
              <p style="margin:0 0 18px; font-size:16px; line-height:1.7; color:#334155;">
                Enquanto isso, queremos que saiba que estamos muito felizes em ter você conosco.
              </p>
              <p style="margin:0 0 24px; font-size:16px; line-height:1.7; color:#334155; font-weight:600;">
                Conte com a gente nessa caminhada!
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 28px; background:#f8fafc; border-radius:10px; border-left:4px solid #ea580c;">
                <tr>
                  <td style="padding:18px 20px;">
                    <p style="margin:0; font-size:15px; line-height:1.65; color:#475569;">
                      Se tiver qualquer dúvida, nossa equipe está à disposição para ajudar.<br>
                      <a href="{link_email_contato}" style="color:#c2410c; font-weight:600; text-decoration:none;">{email_contato}</a>
                      <span style="color:#94a3b8;"> · </span>
                      <strong style="color:#0f172a;">{telefone_contato}</strong>
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 6px; font-size:16px; line-height:1.65; color:#334155;">Um grande abraço,</p>
              <p style="margin:0 0 4px; font-size:17px; font-weight:700; color:#ea580c;">Equipe Instituto Sol ☀️</p>
              <p style="margin:0; font-size:14px; font-style:italic; color:#64748b;">Transformando conhecimento em oportunidades.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 28px; background:#0f172a; text-align:center;">
              <p style="margin:0; font-size:12px; line-height:1.55; color:#94a3b8;">
                Este e-mail foi enviado em razão da confirmação da sua matrícula.<br>
                © {nome_escola}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

export const DEFAULT_MATRICULA_SUBJECT = 'Olá, {nome_aluno}! Bem-vindo(a) à Família Sol — Matrícula confirmada';
