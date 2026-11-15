<?php
// app/Events/HermesTaskCompleted.php

namespace App\Events;

use App\Models\HermesTask;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class HermesTaskCompleted
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public HermesTask $task)
    {
    }
}
