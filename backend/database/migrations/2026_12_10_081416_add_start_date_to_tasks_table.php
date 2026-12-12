<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->date('start_date')->nullable()->after('description');
            $table->string('status', 30)->default('Pending')->change();
            $table->string('priority', 20)->default('Medium')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropColumn('start_date');
            $table->string('status', 30)->default('pending')->change();
            $table->string('priority', 20)->default('medium')->change();
        });
    }
};
