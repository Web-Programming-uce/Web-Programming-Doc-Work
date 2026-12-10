# Build from apps/api so the reactor can find both module POMs.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY core/pom.xml ./core/pom.xml
COPY gateway/pom.xml ./gateway/pom.xml
COPY gateway/src ./gateway/src
RUN mvn -B -ntp -pl gateway -am package -DskipTests

FROM eclipse-temurin:21-jre-alpine
# Refresh Alpine packages shipped by the base tag (see core/Dockerfile).
RUN apk upgrade --no-cache
WORKDIR /app
RUN addgroup -S skillcheck && adduser -S -G skillcheck -H -s /sbin/nologin skillcheck
COPY --from=build --chown=skillcheck:skillcheck /workspace/gateway/target/skillcheck-gateway.jar /app/app.jar
USER skillcheck
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
