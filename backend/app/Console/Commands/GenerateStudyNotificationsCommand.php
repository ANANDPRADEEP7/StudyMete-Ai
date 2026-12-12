<?php

namespace App\Console\Commands;

use App\Services\NotificationService;
use Illuminate\Console\Command;

class GenerateStudyNotificationsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'study:generate-notifications';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate scheduled study reminders for deadlines, overdue tasks, sessions, and exams.';

    /**
     * Execute the console command.
     */
    public function handle(NotificationService $notificationService): int
    {
        $created = $notificationService->generateForAllUsers();

        $this->info("Generated {$created} new study notification(s).");

        return self::SUCCESS;
    }
}
