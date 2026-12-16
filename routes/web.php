<?php

use App\Services\SeoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// XML Sitemap Route
Route::get('/sitemap.xml', function () {
    return response(SeoService::buildSitemapXml(), 200, [
        'Content-Type' => 'application/xml; charset=utf-8',
        'X-Robots-Tag' => 'noindex',
    ]);
});

// Machine-readable context for AI Search & LLMs (llmstxt.org standard)
Route::get('/llms.txt', function () {
    $path = public_path('llms.txt');
    if (file_exists($path)) {
        return response(file_get_contents($path), 200, [
            'Content-Type' => 'text/plain; charset=utf-8',
            'X-Robots-Tag' => 'noindex',
        ]);
    }
    abort(404);
});

Route::get('/', function (Request $request) {
    // If request expects JSON or is accessing the API host/root
    if ($request->expectsJson() || str_starts_with($request->getHost(), 'api.')) {
        return response()->json([
            'success' => true,
            'message' => 'RaabtaNow API is operational.',
            'version' => '1.0.0',
        ]);
    }

    $seo = SeoService::resolve('');
    return response()->view('welcome', ['seo' => $seo], $seo['http_status'] ?? 200);
});

// Safepay Hosted Checkout Browser Redirect Callback
Route::match(['get', 'post'], '/payments/{payment_uuid}/safepay/callback', [\App\Http\Controllers\Api\Payments\PaymentController::class, 'safepayCallback'])
    ->name('payments.safepay.callback');

// Named route for SPA login page to prevent RouteNotFoundException
Route::get('/login', function (Request $request) {
    if (str_starts_with($request->getHost(), 'api.')) {
        return response()->json([
            'success' => false,
            'message' => 'The requested API resource was not found.',
            'error_code' => 'NOT_FOUND',
        ], 404);
    }

    $seo = SeoService::resolve('login');
    return response()->view('welcome', ['seo' => $seo], $seo['http_status'] ?? 200);
})->name('login');

Route::get('/{any}', function (Request $request, string $any) {
    // If accessed from an API host, non-API web paths must NOT render Blade/Vite; return 404 JSON
    if (str_starts_with($request->getHost(), 'api.')) {
        return response()->json([
            'success' => false,
            'message' => 'The requested API resource was not found.',
            'error_code' => 'NOT_FOUND',
        ], 404);
    }

    $seo = SeoService::resolve($any);
    return response()->view('welcome', ['seo' => $seo], $seo['http_status'] ?? 200);
})->where('any', '^(?!api).*$');
