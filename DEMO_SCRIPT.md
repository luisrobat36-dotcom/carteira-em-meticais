# Carteira em Meticais — Roteiro do vídeo demo (≈3 minutos)

**Formato:** gravação de ecrã + voz (narração em português de Moçambique). Ter abertos: a app (link Vercel ou `localhost:3000`), de preferência em modo telemóvel (DevTools → toggle device, ex.: 390×844) para mostrar que é pensada para o celular, e a carteira Phantom ou Solflare instalada no browser.

**Dica:** antes de gravar, carregar uma vez a carteira de exemplo e o "Quanto vale?" para aquecer a cache. A API pública tem limite de chamadas.

---

## 0:00 – 0:20 · O problema

**Ecrã:** página inicial, em português, com o título "Carteira em Meticais".

**Narração:**
> "Olá, sou o Luis Robate, de Tete, Moçambique. Aqui pensamos em meticais, não em dólares. Mas as carteiras de cripto mostram tudo em dólares, e muitos tokens que recebemos, airdrops e memecoins, mostram um valor que não conseguimos vender porque ninguém os compra. Fiz a **Carteira em Meticais** para a track *Long Tail Consumer* da Superteam e da CoinGecko."

---

## 0:20 – 0:40 · Só leitura e segura

**Ecrã:** destacar o botão "Ligar carteira", a caixa "ou cole um endereço Solana" e a frase "Só leitura: a app nunca pede assinaturas nem move fundos".

**Narração:**
> "Posso ligar a minha carteira Phantom ou Solflare, ou simplesmente colar um endereço Solana. A app é só leitura: lê o saldo na blockchain e nunca pede para assinar nada."

---

## 0:40 – 1:30 · Carteira de exemplo

**Ecrã:** clicar **"Experimentar com carteira de exemplo"**. Mostrar o valor total em MZN, a variação 24h e a lista: USDC (Stablecoin), SOL, SMOG, SI, FATCAT e um token sem preço. Passar o rato pelos avisos.

**Narração:**
> "Vou usar uma carteira de exemplo, um endereço público da documentação da Solana. Em menos de um segundo tenho o total: cerca de 8 mil meticais. A app lê os saldos diretamente da **Solana** e vai buscar os preços à **API on-chain da CoinGecko**, todos de uma vez.
> Agora vejam os avisos. O USDC está marcado como stablecoin. Mas estes três, SMOG, SI e FATCAT, têm liquidez muito baixa e quase nenhum volume. O valor que aparece é teórico, porque na prática seria difícil vendê-los. E este último nem tem preço de mercado, provavelmente é spam de airdrop. É exatamente isto que um utilizador comum não vê noutras carteiras."

---

## 1:30 – 1:50 · Outras moedas

**Ecrã:** mudar a moeda de MZN para USD, depois BRL e EUR. Mostrar a linha "Câmbio usado" com a fonte.

**Narração:**
> "Também posso ver em dólares, reais ou euros. A CoinGecko não tem o metical como moeda, por isso converto de dólar para metical com uma API de câmbio, e mostro sempre a taxa e a fonte usadas. Transparência total."

---

## 1:50 – 2:30 · "Quanto vale?"

**Ecrã:** abrir o separador **"Quanto vale?"**. Clicar em SOL nos populares, escrever 1, e mostrar o valor em MZN. Depois escrever "bonk" na pesquisa, escolher o BONK e escrever 1 000 000.

**Narração:**
> "No segundo separador respondo à pergunta que mais me fazem: quanto vale isto em meticais? Um SOL vale tanto. E posso procurar qualquer token da Solana pelo nome ou pelo endereço. Um milhão de BONK, por exemplo, vale isto, com a liquidez e os avisos ao lado."

---

## 2:30 – 2:50 · Português primeiro, e API aberta

**Ecrã:** trocar o idioma para EN e voltar para PT. Depois abrir noutro separador `/api/portfolio?address=vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg&currency=MZN` e mostrar o JSON.

**Narração:**
> "A app está em português primeiro, para Moçambique, Brasil, Angola e Portugal, e também tem inglês. E tudo é uma API aberta, para outras apps usarem."

---

## 2:50 – 3:00 · Fecho

**Ecrã:** descer até ao rodapé "🦎 Dados por CoinGecko".

**Narração:**
> "Carteira em Meticais: os seus tokens Solana no seu dinheiro, com avisos claros sobre o que é arriscado. Dados por CoinGecko. Código aberto, licença MIT. Obrigado!"

---

### Checklist de gravação
- [ ] Resolução 1080p (ou vista de telemóvel com zoom legível)
- [ ] Aquecer a cache antes de gravar
- [ ] Não ligar uma carteira pessoal com saldo real no vídeo. Usar a carteira de exemplo.
- [ ] Mostrar "Dados por CoinGecko"
- [ ] Não mostrar chaves API nem `.env.local`
- [ ] Os valores mudam com o mercado. Ler o que aparece no ecrã, não os números deste roteiro.
