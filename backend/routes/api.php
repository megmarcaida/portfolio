<?php
use App\Http\Controllers\PortfolioController;
use Illuminate\Support\Facades\Route;
Route::middleware('throttle:portfolio')->group(function (): void {
    Route::get('/health', [PortfolioController::class, 'health']);
    Route::get('/portfolio', [PortfolioController::class, 'index']);
    Route::get('/profile', [PortfolioController::class, 'profile']);
    Route::get('/projects', [PortfolioController::class, 'projects']);
    Route::get('/projects/{slug}', [PortfolioController::class, 'show'])->where('slug', '[a-z0-9-]+');
});
