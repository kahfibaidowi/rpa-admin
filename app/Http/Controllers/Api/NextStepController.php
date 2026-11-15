<?php
// app/Http/Controllers/Api/NextStepController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\NextStepService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class NextStepController extends Controller
{
    public function __construct(private NextStepService $service)
    {
    }

    public function handle(Request $request)
    {
        try {
            $result = $this->service->handle($request->all());

            return response()->json(array_merge(
                ['status' => 'success'],
                $result
            ));
        } catch (\InvalidArgumentException $e) {
            Log::warning('[next_step] Bad request: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 400);
        } catch (\RuntimeException $e) {
            Log::error('[next_step] Runtime error: ' . $e->getMessage());
            return response()->json(['error' => $e->getMessage()], 502);
        } catch (\Throwable $e) {
            Log::error('[next_step] Unexpected error: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);
            return response()->json(['error' => 'Internal server error'], 500);
        }
    }
}