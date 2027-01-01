<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

// Reads the newest errors and warnings from Laravel's log file.
class ErrorLog
{
    private const LEVELS = ['WARNING', 'ERROR', 'CRITICAL', 'ALERT', 'EMERGENCY'];

    // Only the end of the file is read, because a log can get very big.
    private const BYTES_TO_READ = 1024 * 1024;

    public function latest(int $limit = 50): array
    {
        // A line looks like: [2027-01-01 09:30:00] production.ERROR: Something broke {"userId":1}
        preg_match_all('/^\[([^\]]+)\] (\w+)\.(\w+): (.*)$/m', $this->endOfFile(), $lines, PREG_SET_ORDER);

        return collect($lines)
            // The tests write to the same file on a developer's computer.
            ->filter(fn ($line) => $line[2] === app()->environment() && in_array($line[3], self::LEVELS))
            ->reverse()
            ->take($limit)
            ->map(fn ($line) => $this->entry($line))
            ->values()
            ->all();
    }

    private function entry(array $line): array
    {
        [, $time, , $level, $text] = $line;

        $message = Str::before($text, ' {"');
        $context = Str::after($text, $message);

        // For a crash, the file and line are enough. The full story stays in the log file.
        if (str_contains($context, '"exception"')) {
            $context = preg_match('/ at (\S+:\d+)\)/', $context, $match)
                ? Str::after($match[1], base_path().'/')
                : '';
        }

        return [
            'time' => Carbon::parse($time)->toIso8601String(),
            'level' => strtolower($level),

            // Database errors repeat the whole query, with people's emails and other data in it.
            'message' => Str::limit(Str::before($message, ' (Connection:'), 500),
            'details' => Str::limit(trim($context), 300),
        ];
    }

    private function endOfFile(): string
    {
        $file = $this->newestFile();

        if (! $file) {
            return '';
        }

        $start = max(0, filesize($file) - self::BYTES_TO_READ);

        return (string) file_get_contents($file, offset: $start);
    }

    // With daily logs there is one file per day, like laravel-2027-01-01.log.
    private function newestFile(): ?string
    {
        $folder = dirname(config('logging.channels.single.path'));

        return collect(glob($folder.'/laravel*.log'))->sortByDesc(fn ($file) => filemtime($file))->first();
    }
}
