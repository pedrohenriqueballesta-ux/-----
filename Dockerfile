FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.mjs ./
COPY --chown=node:node server ./server
COPY --chown=node:node site ./site
COPY --chown=node:node public ./public
COPY --chown=node:node ferramentas/backup-jogo.mjs ./ferramentas/backup-jogo.mjs
COPY --chmod=755 infra/entrada.sh /usr/local/bin/dbz-entrada
USER node
ENTRYPOINT ["/usr/local/bin/dbz-entrada"]
CMD ["node", "server.mjs"]
