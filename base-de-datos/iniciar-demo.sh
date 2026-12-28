#!/bin/sh
# Arranque de la demo (Dockerfile): vuelve a los datos de ejemplo al iniciar y cada 6 horas
set -e
mariadbd --bind-address=127.0.0.1 --innodb-buffer-pool-size=32M --max-connections=20 &
until mariadb-admin -u root ping --silent 2> /dev/null; do sleep 1; done

while :; do
    { echo 'DROP DATABASE IF EXISTS agora_db;'; cat base-de-datos/agora.sql base-de-datos/demo.sql; } | mariadb --default-character-set=utf8mb4 -u root
    timeout 6h node Login/server.js || [ $? -eq 124 ]
done
