<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExtensionClient;
use App\Models\Rag;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ClientController extends Controller
{
    /**
     * Registrasi otomatis saat extensi pertama kali dijalankan.
     */
    public function register(Request $request)
    {
        // Generate unique key
        $apiKey = 'rpa_' . Str::random(40);
        
        $client = ExtensionClient::create([
            'api_key' => $apiKey,
            'browser_info' => $request->header('User-Agent'),
            'version' => $request->input('version', 'unknown'),
        ]);

        return response()->json([
            'status' => 'success',
            'api_key' => $apiKey,
            'message' => 'Extensi berhasil didaftarkan.'
        ]);
    }

    /**
     * Ambil RAG berdasarkan API Key yang valid.
     * Logika: 
     * - Jika client belum punya user_id -> Tampilkan RAG Global saja.
     * - Jika client sudah punya user_id (di-link via web) -> Tampilkan Global + Milik User tersebut.
     */
    public function getRags(Request $request)
    {
        $token = $request->header('X-API-Token');
        $client = ExtensionClient::where('api_key', $token)->first();

        if (!$client || !$client->is_active) {
            return response()->json(['error' => 'Invalid or inactive API Key'], 401);
        }

        $query = Rag::where('is_active', 1);

        if ($client->user_id) {
            // Jika sudah di-link dengan user web, tampilkan global + milik user itu
            $query->where(function($q) use ($client) {
                $q->whereNull('user_id') // Global
                  ->orWhere('user_id', $client->user_id);
            });
        } else {
            // Jika belum di-link, hanya tampilkan Global
            $query->whereNull('user_id');
        }

        // Filter domain jika diminta
        if ($request->has('domain')) {
            $query->where('domain', $request->query('domain'));
        }

        $rags = $query->get(['id', 'name', 'domain', 'prompt', 'description']);

        return response()->json([
            'status' => 'success',
            'linked_user' => $client->user_id ? true : false,
            'rags' => $rags
        ]);
    }

    /**
     * Ambil info profil sederhana (opsional)
     */
    public function getProfile(Request $request)
    {
        $token = $request->header('X-API-Token');
        $client = ExtensionClient::where('api_key', $token)->first();

        if (!$client) {
            return response()->json(['error' => 'Invalid API Key'], 401);
        }

        return response()->json([
            'status' => 'success',
            'linked' => !is_null($client->user_id),
            'user_name' => $client->user?->name,
            'registered_at' => $client->created_at
        ]);
    }
}