<?php

use App\Enums\ReportReason;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    // Reports used to save the reason as free text. Now it must be one of the
    // ReportReason choices, so old rows become "other" and keep their words in the note.
    public function up(): void
    {
        $choices = array_column(ReportReason::cases(), 'value');

        $oldReports = DB::table('reports')->whereNotIn('reason', $choices)->get();

        foreach ($oldReports as $report) {
            $note = $report->details ? "{$report->reason}: {$report->details}" : $report->reason;

            DB::table('reports')->where('id', $report->id)->update([
                'reason' => ReportReason::Other->value,
                'details' => $note,
            ]);
        }
    }

    // The old free text is still in the note, so there is nothing to undo.
    public function down(): void {}
};
