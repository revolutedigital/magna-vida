# Natal no Magna

Galeria estática para o evento de 14/12/2026. A pasta site contém a interface, o índice e as fotos criptografadas. O original é preservado. A versão JPG tem até 2200 px no lado maior e as miniaturas são WebP.

## Publicação

No GitHub Pages, use a branch main e a pasta / (root). Abra o endereço HTTPS publicado, entre com a senha e clique em **Copiar link**. O link contém a chave de acesso no fragmento. Quem receber o link completo poderá abrir e baixar todas as fotos. Não publique o link completo no repositório ou em logs. Favoritos ficam apenas no navegador.

## Adicionar fotos

Use Node.js 24. Mantenha o arquivo de senha chamado `Senha da galeria.txt` um nível acima da pasta do repositório, fora do Git. Use a mesma senha aleatória do álbum.

1. Execute `npm ci` e `npm start`.
2. Abra http://127.0.0.1:4317/admin e selecione as fotos. O painel funciona apenas na máquina local. O envio ignora arquivos com conteúdo idêntico.
3. Confira em http://127.0.0.1:4317/ e execute `npm test`.
4. Envie as alterações com `git add site`, `git commit -m "Atualiza galeria"` e `git push origin main`. Verifique o site após a atualização.

Também é possível importar uma pasta com `node album.cjs "caminho"` com o servidor parado. Evite importações simultâneas. Os originais podem conter metadados da câmera. O histórico do Git preserva versões anteriores mesmo após a remoção de fotos.
