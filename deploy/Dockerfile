FROM nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY dist/ /srv/site/
USER 101:101
EXPOSE 8080
ENTRYPOINT ["nginx","-g","daemon off;"]
