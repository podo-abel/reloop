<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ActivityAction;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Setting;
use App\Services\DatabaseBackup;
use App\Services\ErrorLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Artisan;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

// The maintenance work: "back soon" mode, clearing the cache, backups and the error log.
class SystemController extends Controller
{
    public function show(ErrorLog $errorLog): JsonResponse
    {
        return response()->json([
            'data' => [
                'maintenance' => Setting::maintenanceIsOn(),
                'errors' => $errorLog->latest(),
            ],
        ]);
    }

    public function maintenance(Request $request): JsonResponse
    {
        $on = $request->validate(['on' => ['required', 'boolean']])['on'];

        // Clicking twice should not fill the activity log.
        if ((bool) $on !== Setting::maintenanceIsOn()) {
            Setting::updateOrCreate(['key' => 'maintenance'], ['value' => $on ? '1' : '0']);

            ActivityLog::record(
                $on ? ActivityAction::MaintenanceOn : ActivityAction::MaintenanceOff,
                $request->user()->name.($on ? ' turned maintenance mode on' : ' turned maintenance mode off'),
            );
        }

        return response()->json(['data' => ['maintenance' => (bool) $on]]);
    }

    public function clearCache(Request $request): Response
    {
        Artisan::call('cache:clear');
        Artisan::call('view:clear');

        ActivityLog::record(ActivityAction::CacheCleared, "{$request->user()->name} cleared the cache");

        return response()->noContent();
    }

    // The file has everyone's data in it, so the admin types their password again,
    // and the copy on the server is deleted once it is sent.
    public function backup(Request $request, DatabaseBackup $backup): BinaryFileResponse
    {
        $request->validate(
            ['password' => ['required', 'string', 'current_password:web']],
            ['password.current_password' => __('This password is not right.')],
        );

        abort_unless($backup->isPossible(), 422, __('Backups only work with a MySQL database.'));

        $file = $backup->create();

        ActivityLog::record(ActivityAction::BackupDownloaded, "{$request->user()->name} downloaded a database backup");

        return response()->download($file, basename($file), ['Content-Type' => 'application/sql'])->deleteFileAfterSend();
    }
}
