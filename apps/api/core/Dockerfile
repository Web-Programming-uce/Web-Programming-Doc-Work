# SkillCheck core API image.
# Build context must be apps/api (the Maven parent lives there):
#   docker build -f core/Dockerfile -t skillcheck-core:local .

# ---- Build stage: Maven + JDK 21 ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace

# Resolve dependencies first so they are cached between source changes.
COPY pom.xml ./pom.xml
COPY core/pom.xml ./core/pom.xml
COPY gateway/pom.xml ./gateway/pom.xml
RUN mvn -B -q -pl core -am dependency:go-offline

COPY core/src ./core/src
RUN mvn -B -q -pl core -am package -DskipTests

# ---- Runtime stage: JRE 21 only ----
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S skillcheck && adduser -S -G skillcheck -H -s /sbin/nologin skillcheck

COPY --from=build --chown=skillcheck:skillcheck /workspace/core/target/skillcheck-core.jar /app/app.jar

USER skillcheck

EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
