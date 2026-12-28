# Demo pública: la app y su base de datos en un solo contenedor desechable
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends mariadb-server tzdata && rm -rf /var/lib/apt/lists/* /var/lib/mysql/* \
    && mkdir -p /run/mysqld && chown mysql:mysql /run/mysqld /var/lib/mysql
WORKDIR /agora
COPY Login/package*.json Login/
RUN npm ci --omit=dev --prefix Login
COPY --chown=mysql Login Login
COPY --chown=mysql base-de-datos base-de-datos
USER mysql
RUN mariadb-install-db --auth-root-authentication-method=normal --skip-test-db > /dev/null
ENV DEMO=1 NODE_ENV=production TZ=America/Mexico_City
EXPOSE 3000
CMD ["sh", "base-de-datos/iniciar-demo.sh"]
