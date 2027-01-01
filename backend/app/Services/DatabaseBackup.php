<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;

// Copies the MySQL database into one .sql file, using MySQL's own mysqldump program.
class DatabaseBackup
{
    // These tables are backed up empty. Sign-in sessions and reset links
    // should not be in a file that leaves the server, and the rest is temporary.
    private const WITHOUT_ROWS = [
        'sessions',
        'password_reset_tokens',
        'personal_access_tokens',
        'cache',
        'cache_locks',
    ];

    public function isPossible(): bool
    {
        return DB::connection()->getDriverName() === 'mysql';
    }

    // Returns the path of the new file. Whoever asks for it must delete it after use.
    public function create(): string
    {
        $folder = storage_path('app/private/backups');
        File::ensureDirectoryExists($folder, 0700);

        $file = $folder.'/reloop-'.now(Statistics::TIMEZONE)->format('Y-m-d-His').'.sql';
        $rowsFile = $file.'.rows';

        try {
            // First all the tables, then the rows.
            $this->dump($file, ['--no-data']);
            $this->dump($rowsFile, ['--no-create-info', ...$this->ignoredTables()]);

            $rows = fopen($rowsFile, 'r');
            file_put_contents($file, $rows, FILE_APPEND);
            fclose($rows);
        } catch (RuntimeException $exception) {
            File::delete($file);

            throw $exception;
        } finally {
            File::delete($rowsFile);
        }

        return $file;
    }

    private function dump(string $file, array $options): void
    {
        $database = DB::connection()->getConfig();

        $connection = empty($database['unix_socket'])
            ? ['--host='.$database['host'], '--port='.$database['port']]
            : ['--socket='.$database['unix_socket']];

        $result = Process::timeout(300)
            // Not in the command itself, because other programs on the server can read commands.
            ->env(empty($database['password']) ? [] : ['MYSQL_PWD' => $database['password']])
            ->run([
                'mysqldump',
                ...$connection,
                '--user='.$database['username'],

                // Lets people keep using the site while the copy is made.
                '--single-transaction',
                '--no-tablespaces',

                // Keeps Amharic text correct.
                '--default-character-set=utf8mb4',
                '--result-file='.$file,
                ...$options,
                $database['database'],
            ]);

        if ($result->failed()) {
            throw new RuntimeException('The database backup failed: '.trim($result->errorOutput()));
        }
    }

    private function ignoredTables(): array
    {
        $database = DB::connection()->getDatabaseName();

        return array_map(fn ($table) => "--ignore-table={$database}.{$table}", self::WITHOUT_ROWS);
    }
}
