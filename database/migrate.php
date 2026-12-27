<?php
/**
 * MOD Zone - Database migrations
 *
 *   php database/migrate.php           Run new migrations
 *   php database/migrate.php --status  Show which have run, change nothing
 *
 * Runs database/migration/*.sql in name order (001_..., 002_...) and records each
 * one in the `migrations` table, so it only runs once per database.
 */

if (PHP_SAPI !== 'cli') {
    exit('Run this from the command line.');
}

require_once __DIR__ . '/../mod_zone/config/db.php';

function fail(string $message): never
{
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

$option = $argv[1] ?? '';
if (!in_array($option, ['', '--status'], true)) {
    fail("Unknown option: {$option}. Use --status or no option.");
}

$files = [];
foreach (glob(__DIR__ . '/migration/*') ?: [] as $path) {
    if (strtolower(pathinfo($path, PATHINFO_EXTENSION)) !== 'sql') {
        fail('Not a .sql file: ' . basename($path) . '. Rename it to end in .sql, or remove it.');
    }
    $files[basename($path)] = $path;
}
ksort($files, SORT_STRING);

try {
    $pdo = getDB();
    // Lets one file contain several SQL statements.
    $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);

    $hasTable = (bool)$pdo->query("SHOW TABLES LIKE 'migrations'")->fetchColumn();
    $done = $hasTable ? $pdo->query('SELECT name FROM migrations')->fetchAll(PDO::FETCH_COLUMN) : [];
} catch (Throwable $e) {
    fail('Could not connect to the database: ' . $e->getMessage());
}

if ($option === '--status') {
    foreach (array_keys($files) as $name) {
        echo (in_array($name, $done, true) ? '[done]    ' : '[pending] ') . $name . PHP_EOL;
    }
    exit(0);
}

$pending = array_diff_key($files, array_flip($done));
if (!$pending) {
    echo 'Nothing to migrate.' . PHP_EOL;
    exit(0);
}

try {
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS migrations (
            name   VARCHAR(190) NOT NULL PRIMARY KEY,
            ran_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $record = $pdo->prepare('INSERT INTO migrations (name) VALUES (?)');
} catch (Throwable $e) {
    fail('Could not create the migrations table: ' . $e->getMessage());
}

foreach ($pending as $name => $path) {
    try {
        $sql = trim((string)file_get_contents($path));
        if ($sql === '') {
            throw new RuntimeException('The file is empty.');
        }

        // Step through every result, so an error in a later statement is not missed.
        $stmt = $pdo->query($sql);
        while ($stmt->nextRowset()) {
        }
        $stmt->closeCursor();

        $record->execute([$name]);
    } catch (Throwable $e) {
        fail("FAILED   {$name}: " . $e->getMessage() . PHP_EOL
            . 'Stopped here. Statements before the error in this file may already be applied.');
    }
    echo "Migrated {$name}" . PHP_EOL;
}

echo count($pending) . ' migration(s) completed.' . PHP_EOL;
