FROM maven:3.9.9-eclipse-temurin-21 AS build

ARG MODULE
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY platform-contracts/pom.xml platform-contracts/pom.xml
COPY gateway-service/pom.xml gateway-service/pom.xml
COPY auth-service/pom.xml auth-service/pom.xml
COPY education-service/pom.xml education-service/pom.xml
COPY sessions-service/pom.xml sessions-service/pom.xml
COPY historical-importer/pom.xml historical-importer/pom.xml
RUN mvn -B -ntp -pl "${MODULE}" -am dependency:go-offline
COPY platform-contracts/src platform-contracts/src
COPY gateway-service/src gateway-service/src
COPY auth-service/src auth-service/src
COPY education-service/src education-service/src
COPY sessions-service/src sessions-service/src
COPY historical-importer/src historical-importer/src
RUN mvn -B -ntp -pl "${MODULE}" -am package

FROM eclipse-temurin:21-jre-jammy AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && groupadd --system app \
    && useradd --system --gid app --uid 10001 --home-dir /app app \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ARG MODULE
COPY --from=build --chown=app:app /workspace/${MODULE}/target/${MODULE}.jar /app/app.jar
USER app
EXPOSE 8080 8081 8082 8083
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]