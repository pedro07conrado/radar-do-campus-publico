FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B dependency:copy-dependencies -DoutputDirectory=lib
COPY src src
RUN mvn -B package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/lib lib
COPY --from=build /app/target/email-consumer-1.0.0.jar app.jar
CMD ["java", "-cp", "app.jar:lib/*", "br.edu.utfpr.radar.Main"]
