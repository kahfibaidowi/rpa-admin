// resources/js/lib/api.ts

export function csrfToken(): string {
    return (
        document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement
    )?.content || '';
}

interface ApiResult<T = any> {
    ok: boolean;
    status: number;
    data: T;
}

/**
 * Fetch wrapper untuk API admin (session auth + CSRF).
 * Otomatis set header Accept, Content-Type, X-CSRF-TOKEN.
 */
export async function apiFetch<T = any>(
    url: string,
    options: RequestInit = {}
): Promise<ApiResult<T>> {
    const res = await fetch(url, {
        ...options,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
            ...(options.headers || {}),
        },
    });

    let data: any = {};
    try {
        data = await res.json();
    } catch {
        data = {};
    }

    return { ok: res.ok, status: res.status, data };
}

/**
 * Handle error status umum. Return true kalau sudah ditangani
 * (401 → redirect login, 419 → reload), false kalau lanjut handle manual.
 */
export function handleAuthError(status: number): boolean {
    if (status === 401) {
        window.location.href = '/login';
        return true;
    }
    if (status === 419) {
        window.location.reload();
        return true;
    }
    return false;
}