FROM node:24-alpine AS frontend
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY angular.json tsconfig*.json ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/ .
RUN dotnet publish ScoobyShop.Api/ScoobyShop.Api.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /out .
COPY --from=frontend /src/dist/meu-primeiro-app/browser ./wwwroot
RUN mkdir -p /data && chown app:app /data
ENV ASPNETCORE_URLS=http://+:8080
ENV ConnectionStrings__Shop="Data Source=/data/shop.db"
ENV ASPNETCORE_ENVIRONMENT=Production
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "ScoobyShop.Api.dll"]
