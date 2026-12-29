FROM nginx:alpine
COPY index.html styles.css app.js /usr/share/nginx/html/
COPY vendor /usr/share/nginx/html/vendor
COPY data/providers.json data/borders.json data/checks.json /usr/share/nginx/html/data/
