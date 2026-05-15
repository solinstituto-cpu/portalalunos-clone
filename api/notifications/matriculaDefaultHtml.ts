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
  <title>Boas-vindas e confirmação de matrícula</title>
</head>
<body style="margin:0; padding:0; background:#f4f6f9; font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6f9;">
    <tr>
      <td align="center" style="padding:28px 14px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:14px; overflow:hidden; box-shadow:0 6px 24px rgba(15,23,42,0.08);">
          <tr>
            <td style="height:5px; background:linear-gradient(90deg,#ea580c,#f97316,#fb923c);"></td>
          </tr>
          <tr>
            <td style="padding:36px 32px 28px;">
              <p style="margin:0 0 6px; font-size:12px; letter-spacing:0.06em; text-transform:uppercase; color:#64748b;">{nome_escola}</p>
              <h1 style="margin:0 0 20px; font-size:24px; line-height:1.25; color:#0f172a; font-weight:700;">Bem-vindo(a), {nome_aluno}!</h1>
              <p style="margin:0 0 18px; font-size:16px; line-height:1.65; color:#334155;">
                É um prazer ter você conosco. Sua <strong style="color:#c2410c;">matrícula foi registrada</strong> com sucesso na nossa instituição.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0; background:#fff7ed; border-radius:12px; border:1px solid #fed7aa;">
                <tr>
                  <td style="padding:20px 22px;">
                    <p style="margin:0 0 14px; font-size:14px; font-weight:700; color:#9a3412; text-transform:uppercase; letter-spacing:0.04em;">Resumo da matrícula</p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:15px; line-height:1.6; color:#1e293b;">
                      <tr>
                        <td style="padding:6px 0; color:#64748b; width:38%;">Aluno(a)</td>
                        <td style="padding:6px 0; font-weight:600;">{nome_aluno}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#64748b;">Data</td>
                        <td style="padding:6px 0; font-weight:600;">{data_matricula}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#64748b;">Curso</td>
                        <td style="padding:6px 0; font-weight:600;">{nome_curso}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0; color:#64748b;">Turma</td>
                        <td style="padding:6px 0; font-weight:600;">{nome_turma}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 14px; font-size:16px; line-height:1.65; color:#334155;">
                No <strong>portal do aluno</strong> você poderá acompanhar agenda, frequência, materiais e comunicados. Guarde seu acesso em local seguro.
              </p>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:10px; background:#ea580c;">
                    <a href="{link_portal}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:14px 28px; font-size:16px; font-weight:700; color:#ffffff; text-decoration:none;">Acessar o portal do aluno</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 22px; font-size:13px; line-height:1.5; color:#64748b;">
                Se o botão não funcionar, copie e cole no navegador:<br>
                <span style="color:#ea580c; word-break:break-all;">{link_portal}</span>
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc; border-radius:10px; border-left:4px solid #ea580c;">
                <tr>
                  <td style="padding:18px 20px;">
                    <p style="margin:0 0 8px; font-size:15px; font-weight:600; color:#0f172a;">Precisa de ajuda?</p>
                    <p style="margin:0; font-size:15px; line-height:1.6; color:#475569;">
                      Fale com a gente: <a href="{link_email_contato}" style="color:#c2410c; font-weight:600;">{email_contato}</a><br>
                      <span style="white-space:nowrap;">WhatsApp / telefone: <strong style="color:#0f172a;">{telefone_contato}</strong></span>
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:28px 0 8px; font-size:15px; line-height:1.65; color:#334155;">
                Mais uma vez: <strong style="color:#c2410c;">bem-vindo(a)</strong> à nossa comunidade. Conte conosco na sua jornada de aprendizado.
              </p>
              <p style="margin:0 0 4px; font-size:15px; color:#334155;">Com carinho,</p>
              <p style="margin:0; font-size:15px; font-weight:700; color:#ea580c;">{nome_remetente} — {nome_escola}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 26px; background:#0f172a; text-align:center;">
              <p style="margin:0; font-size:12px; line-height:1.5; color:#94a3b8;">
                Este e-mail foi enviado automaticamente em razão da sua matrícula.<br>
                © {nome_escola} — mensagem institucional, não responda a spam.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
