<?php
/**
 * MOD Zone - MySQL PDO Database Configuration
 * Credentials are read from the .env file in the project root (see .env.example).
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Reads the database settings from .env.
 */
function loadDbConfig(): array
{
    $envFile = dirname(__DIR__, 2) . '/.env';
    if (!is_file($envFile)) {
        throw new RuntimeException('.env file not found. Copy .env.example to .env and set your database details.');
    }

    $env = parse_ini_file($envFile, false, INI_SCANNER_RAW);
    if ($env === false) {
        throw new RuntimeException('.env file could not be read. Check its format.');
    }

    foreach (['DB_HOST', 'DB_NAME', 'DB_USER'] as $key) {
        if (($env[$key] ?? '') === '') {
            throw new RuntimeException("{$key} is missing in the .env file.");
        }
    }

    return $env;
}

/**
 * Returns a singleton PDO instance with strict error handling and prepared statements.
 */
function getDB(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $env = loadDbConfig();

        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=%s',
            $env['DB_HOST'],
            $env['DB_PORT'] ?? '3306',
            $env['DB_NAME'],
            $env['DB_CHARSET'] ?? 'utf8mb4'
        );

        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];

        $pdo = new PDO($dsn, $env['DB_USER'], $env['DB_PASS'] ?? '', $options);
    }

    return $pdo;
}
