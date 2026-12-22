# Velhinho da IA

| Pasta | O que tem |
|---|---|
| `conteudo/posts.json` | Os 12 carrosséis: slides, legenda, data e aprovação |
| `conteudo/roteiros-reels.json` | 4 roteiros de Reels |
| `midia/` | As 72 imagens prontas, 1080x1350 |
| `marca/` | Seu retrato desenhado e a foto de perfil |
| `skills/` | A skill grátis, aberta e em `.zip` |
| `automacao/` | Gerador de imagens e publicador |
| `.github/workflows/publicar.yml` | O relógio que publica todo dia às 18h17 |

## Ligar a postagem automática

Senha, token e criação de contas ficam com você. Nunca cole o token no chat nem em arquivo.

1. **Instagram:** em Configurações, mude para conta profissional (Criador de conteúdo).
2. **Meta:** em developers.facebook.com, crie um app e adicione o Instagram. Em "API setup with Instagram business login", adicione sua conta, aceite o convite de testador no Instagram e gere o token com as permissões `instagram_business_basic` e `instagram_business_content_publish`. Ele aparece uma vez só. Anote também o ID da conta.
3. **GitHub:** crie um repositório **público** e envie esta pasta inteira, incluindo a pasta oculta `.github`. Ele precisa ser público porque o Instagram baixa as imagens por um link aberto. Por isso, nunca coloque nele skill paga nem segredo.
4. **Segredos:** no repositório, Settings > Secrets and variables > Actions, crie `IG_TOKEN` e `IG_ID`.
5. **Aprovar:** em `conteudo/posts.json`, troque `"aprovado": false` por `true` no post que você leu e gostou. Sem isso, nada sai.
6. **Testar:** em Actions > Publicar no Instagram > Run workflow. Só publica se houver post aprovado com data vencida. Confira no perfil.

O token vale 60 dias. Marque na agenda para gerar outro no painel da Meta a cada 50 dias e trocar o segredo `IG_TOKEN`.

Sai no máximo um post por dia. Se a automação ficar parada, os aprovados atrasados saem um por dia, na ordem.

## Comandos no Mac

Refazer as imagens de um post depois de mudar o texto:

```bash
node automacao/gerar-imagens.mjs 01-nunca-e-tarde
```

Ensaio, sem publicar:

```bash
node automacao/publicar.mjs
```

## Regra do rótulo de IA

O perfil mostra você, uma pessoa real, então não precisa do rótulo "perfil gerado por IA". Se um post usar imagem ou vídeo realista feito com IA, adicione `"feitoComIA": true` nele.
