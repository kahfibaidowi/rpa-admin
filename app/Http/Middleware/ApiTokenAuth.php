<?php
// app/Http/Middleware/ApiTokenAuth.php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class ApiTokenAuth
{
    public function handle(Request $request, Closure $next)
    {
        // ⭐ Handle CORS preflight (OPTIONS) tanpa auth
        if ($request->isMethod('OPTIONS')) {
            return response('', 204)
                ->header('Access-Control-Allow-Origin', '*')
                ->header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
                ->header('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        }

        // Auth
        $expected = config('rpa.api_token');
        $provided = $request->header('X-API-Token');

        if (!$expected) {
            return $this->corsResponse(
                response()->json(['error' => 'Server misconfigured'], 500)
            );
        }

        if (!$provided) {
            return $this->corsResponse(
                response()->json(['error' => 'Missing API token'], 401)
            );
        }

        if (!hash_equals($expected, $provided)) {
            return $this->corsResponse(
                response()->json(['error' => 'Invalid API token'], 401)
            );
        }

        $response = $next($request);

        return $this->corsResponse($response);
    }

    private function corsResponse($response)
    {
        $response->headers->set('Access-Control-Allow-Origin', '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        return $response;
    }
}