package com.teachme.importer;

record ImportConnections(DatabaseConnection auth, DatabaseConnection education, DatabaseConnection sessions) {
    static ImportConnections fromEnvironment() {
        return new ImportConnections(
                connection("AUTH_JDBC_URL", "AUTH_DB_USER", "AUTH_DB_PASSWORD"),
                connection("EDUCATION_JDBC_URL", "EDUCATION_DB_USER", "EDUCATION_DB_PASSWORD"),
                connection("SESSIONS_JDBC_URL", "SESSIONS_DB_USER", "SESSIONS_DB_PASSWORD")
        );
    }

    private static DatabaseConnection connection(String url, String user, String password) {
        return new DatabaseConnection(required(url), required(user), required(password));
    }

    private static String required(String key) {
        String value = System.getenv(key);
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Variable requise pour l’import : " + key);
        return value;
    }
}

record DatabaseConnection(String url, String user, String password) { }