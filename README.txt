BIZITZA — NÚCLEO DO SER

1. Extraia a pasta bizitza-site.
2. Abra o ficheiro index.html num navegador.
3. Não mova o index.html, style.css, script.js ou a pasta assets separadamente.
4. A reflexão em destaque pode ser alterada através de “Área do administrador”.


NOTA: A área de administração utiliza autenticação através do Supabase. A reflexão é guardada na base de dados e sincronizada com o site, permitindo que as alterações publicadas sejam visíveis a todos os visitantes.


NOVA PÁGINA DE EVENTOS
- A nova página está em eventos.html.
- Antes de a agenda funcionar, executar o ficheiro supabase-eventos.sql no SQL Editor do projeto Supabase.
- A página permite publicar fotografias/cartazes e vídeos públicos do YouTube ou Vimeo.
- As fotografias têm limite de 10 MB e aceitam JPG, PNG e WebP.
- O administrador entra com a mesma conta já utilizada na área reservada.
- Testar localmente com Live Server. Não publicar no GitHub até concluir os testes.


ATUALIZAÇÃO — PREÇOS E GESTÃO DE VAGAS
- No Supabase, executar novamente o ficheiro supabase-eventos.sql para criar os novos campos.
- Na administração de cada evento, definir os valores de participação, o limite total de vagas, as vagas atualmente disponíveis e o limite de alerta.
- Ao criar um evento, se o limite total for preenchido e as vagas disponíveis ficarem em branco, o sistema inicia as vagas disponíveis com o mesmo número do limite total.
- A contagem NÃO diminui automaticamente quando alguém abre ou envia um pedido pelo WhatsApp. Depois de confirmares a inscrição, entra na administração, edita o evento e reduz manualmente as vagas disponíveis.
- Quando as vagas chegarem ao limite de alerta, aparece “Últimas vagas disponíveis!”. Quando chegarem a zero, o botão de inscrição apresenta a mensagem de esgotado e surge o botão flutuante “VAGAS”.
- O formulário “VAGAS” abre o WhatsApp com o pedido preparado. O visitante ainda tem de carregar em Enviar no WhatsApp. O site não consegue confirmar que a mensagem foi efetivamente enviada.
- A resposta automática “Obrigado pela sua confiança...” não pode ser enviada por um simples link wa.me. Para essa automatização por pedido será necessária uma integração com a Plataforma/API do WhatsApp Business ou um fluxo externo compatível.


NOVA FERRAMENTA — RESPOSTAS PREPARADAS PARA WHATSAPP
- Na página eventos.html, depois de entrar na área de administração, existe a secção “Respostas preparadas para WhatsApp”.
- Permite copiar a resposta de inscrição ou a resposta de pedido de vagas para colar manualmente na conversa WhatsApp.
- A ferramenta não lê mensagens recebidas, não envia mensagens e não utiliza Make, Cloud API ou serviços externos.
- O envio continua sempre a ser feito manualmente pelo administrador no WhatsApp Business.

BIBLIOTECA DINÂMICA DE RESPOSTAS WHATSAPP
- A área de administração inclui agora uma biblioteca partilhada de respostas.
- É possível criar, editar, duplicar, copiar e eliminar respostas. O campo de atalho é opcional; se for preenchido sem “/”, o sistema acrescenta-o automaticamente.
- As respostas ficam guardadas na tabela respostas_whatsapp_bizitza do Supabase e sincronizadas entre dispositivos quando o administrador inicia sessão.
- Antes de utilizar a biblioteca, executar uma vez o ficheiro supabase-respostas-whatsapp.sql no SQL Editor do mesmo projeto Supabase utilizado pela agenda.
- O SQL cria uma tabela independente, com Row Level Security, e autoriza apenas a conta autenticada bizitzajarcastro@gmail.com. As tabelas e políticas da agenda de eventos não são alteradas por este ficheiro.
- O SQL adiciona inicialmente as duas respostas já existentes (/inscricao e /vagas), sem as duplicar se já existirem.
- A biblioteca não lê mensagens recebidas nem envia mensagens. A cópia e o envio no WhatsApp Business continuam a ser manuais.
- Testar primeiro localmente com Live Server e com a conta de administrador. Confirmar criação, edição, duplicação, cópia, eliminação e sincronização noutro dispositivo antes de publicar no GitHub.

FAVICON: O logótipo oficial está configurado em favicon.ico, PNGs de vários tamanhos, apple-touch-icon.png e site.webmanifest. As páginas index.html e eventos.html apontam para estes ficheiros.
